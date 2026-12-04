import { Component, OnInit, ChangeDetectionStrategy } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, combineLatest } from 'rxjs';
import { map } from 'rxjs/operators';
import { ErrorStoreService } from '../../core/services/error-store.service';
import { ErrorLog, ErrorStatus, ERROR_STATUSES } from '../../core/models/error-log.model';

@Component({
  selector: 'eem-error-details',
  templateUrl: './error-details.component.html',
  styleUrls: ['./error-details.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ErrorDetailsComponent implements OnInit {
  error$!: Observable<ErrorLog | null>;
  loading$ = this.errorStore.loading$;
  readonly statuses: ErrorStatus[] = ERROR_STATUSES;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private errorStore: ErrorStoreService
  ) {}

  ngOnInit(): void {
    this.error$ = combineLatest([this.route.paramMap, this.errorStore.errors$]).pipe(
      map(([params, errors]) => {
        const id = params.get('id');
        if (!id) {
          return null;
        }
        return errors.find((e) => e.id === id) || null;
      })
    );
  }

  updateStatus(error: ErrorLog, status: ErrorStatus): void {
    this.errorStore.updateError(error.id, { status });
  }

  deleteError(error: ErrorLog): void {
    if (confirm('Confirmer la suppression de cette erreur ?')) {
      this.errorStore.deleteError(error.id);
      this.router.navigate(['/errors']);
    }
  }

  goBack(): void {
    this.router.navigate(['/errors']);
  }

  formatDateTime(timestamp: string): string {
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) {
      return timestamp;
    }
    return date.toLocaleString('fr-FR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  formatContext(context?: Record<string, unknown>): string {
    if (!context) {
      return '';
    }
    return JSON.stringify(context, null, 2);
  }
}
