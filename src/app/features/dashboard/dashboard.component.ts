import { Component, OnInit, ChangeDetectionStrategy, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ErrorStoreService } from '../../core/services/error-store.service';
import { ErrorLog } from '../../core/models/error-log.model';
import { ErrorLevel } from '../../core/models/error-level.model';

interface StatCard {
  label: string;
  value: number;
  color: string;
  trend?: number;
}

@Component({
  selector: 'eem-dashboard',
  templateUrl: './dashboard.component.html',
  styleUrls: ['./dashboard.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class DashboardComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  statistics$ = this.errorStore.statistics$;
  filteredErrors$: Observable<ErrorLog[]> = this.errorStore.filteredErrors$;
  loading$: Observable<boolean> = this.errorStore.loading$;

  statCards: StatCard[] = [];
  levelDistribution: { level: ErrorLevel; count: number; percentage: number }[] = [];

  constructor(private errorStore: ErrorStoreService) {}

  ngOnInit(): void {
    this.statistics$.pipe(takeUntil(this.destroy$)).subscribe((stats) => {
      this.updateStatCards(stats);
      this.updateLevelDistribution(stats);
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateStatCards(stats: any): void {
    this.statCards = [
      {
        label: 'Total Errors',
        value: stats.total,
        color: '#3b82f6'
      },
      {
        label: 'Unresolved',
        value: stats.unresolved,
        color: '#ef4444'
      },
      {
        label: 'Last 24h',
        value: stats.last24Hours,
        color: '#f59e0b'
      },
      {
        label: 'Last 7 Days',
        value: stats.last7Days,
        color: '#10b981'
      }
    ];
  }

  private updateLevelDistribution(stats: any): void {
    const total = stats.total || 1;
    this.levelDistribution = [
      { level: 'INFO', count: stats.byLevel.INFO, percentage: (stats.byLevel.INFO / total) * 100 },
      { level: 'WARNING', count: stats.byLevel.WARNING, percentage: (stats.byLevel.WARNING / total) * 100 },
      { level: 'ERROR', count: stats.byLevel.ERROR, percentage: (stats.byLevel.ERROR / total) * 100 },
      { level: 'CRITICAL', count: stats.byLevel.CRITICAL, percentage: (stats.byLevel.CRITICAL / total) * 100 }
    ];
  }

  getLevelColor(level: ErrorLevel): string {
    switch (level) {
      case 'INFO': return '#3b82f6';
      case 'WARNING': return '#f59e0b';
      case 'ERROR': return '#ef4444';
      case 'CRITICAL': return '#7f1d1d';
      default: return '#6b7280';
    }
  }

  clearAllErrors(): void {
    if (confirm('Are you sure you want to clear all errors?')) {
      this.errorStore.clearAllErrors();
    }
  }
}
