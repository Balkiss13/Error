import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  OnDestroy
} from '@angular/core';
import { Router } from '@angular/router';
import { Observable, Subject } from 'rxjs';
import { map, takeUntil } from 'rxjs/operators';
import { ErrorStoreService, ErrorStatistics } from '../../core/services/error-store.service';
import { ErrorLog, ErrorStatus } from '../../core/models/error-log.model';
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
  recentErrors$: Observable<ErrorLog[]> = this.errorStore.errors$.pipe(
    map((errors) => errors.slice(0, 10))
  );
  loading$: Observable<boolean> = this.errorStore.loading$;

  statCards: StatCard[] = [];
  levelDistribution: { level: ErrorLevel; count: number; percentage: number }[] = [];

  constructor(
    private errorStore: ErrorStoreService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.statistics$.pipe(takeUntil(this.destroy$)).subscribe((stats) => {
      this.updateStatCards(stats);
      this.updateLevelDistribution(stats);
      this.cdr.markForCheck();
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  private updateStatCards(stats: ErrorStatistics): void {
    this.statCards = [
      {
        label: 'Total des erreurs',
        value: stats.total,
        color: '#3b82f6'
      },
      {
        label: 'Non résolues',
        value: stats.unresolved,
        color: '#ef4444'
      },
      {
        label: 'Dernières 24h',
        value: stats.last24Hours,
        color: '#f59e0b'
      },
      {
        label: '7 derniers jours',
        value: stats.last7Days,
        color: '#10b981'
      }
    ];
  }

  private updateLevelDistribution(stats: ErrorStatistics): void {
    const total = stats.total || 1;
    this.levelDistribution = [
      { level: 'INFO', count: stats.byLevel.INFO, percentage: (stats.byLevel.INFO / total) * 100 },
      {
        level: 'WARNING',
        count: stats.byLevel.WARNING,
        percentage: (stats.byLevel.WARNING / total) * 100
      },
      { level: 'ERROR', count: stats.byLevel.ERROR, percentage: (stats.byLevel.ERROR / total) * 100 },
      {
        level: 'CRITICAL',
        count: stats.byLevel.CRITICAL,
        percentage: (stats.byLevel.CRITICAL / total) * 100
      }
    ];
  }

  getLevelColor(level: ErrorLevel): string {
    switch (level) {
      case 'INFO':
        return '#3b82f6';
      case 'WARNING':
        return '#f59e0b';
      case 'ERROR':
        return '#ef4444';
      case 'CRITICAL':
        return '#7f1d1d';
      default:
        return '#6b7280';
    }
  }

  onRowClick(error: ErrorLog): void {
    this.router.navigate(['/errors', error.id]);
  }

  onStatusChange(event: { error: ErrorLog; status: ErrorStatus }): void {
    this.errorStore.updateError(event.error.id, { status: event.status });
  }

  onDeleteError(error: ErrorLog): void {
    if (confirm('Confirmer la suppression de cette erreur ?')) {
      this.errorStore.deleteError(error.id);
    }
  }

  clearAllErrors(): void {
    if (confirm('Voulez-vous vraiment supprimer toutes les erreurs ?')) {
      this.errorStore.clearAllErrors();
    }
  }
}
