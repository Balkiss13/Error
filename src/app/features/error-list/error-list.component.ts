import { Component, OnInit, ChangeDetectionStrategy, OnDestroy } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { ErrorStoreService } from '../../core/services/error-store.service';
import { ErrorLog, ErrorStatus } from '../../core/models/error-log.model';
import { ErrorFilter } from '../../core/models/error-filter.model';

@Component({
  selector: 'eem-error-list',
  templateUrl: './error-list.component.html',
  styleUrls: ['./error-list.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ErrorListComponent implements OnInit, OnDestroy {
  private destroy$ = new Subject<void>();

  filteredErrors$: Observable<ErrorLog[]> = this.errorStore.filteredErrors$;
  loading$: Observable<boolean> = this.errorStore.loading$;
  filter$: Observable<ErrorFilter> = this.errorStore.filter$;

  availableComponents: string[] = [];
  currentFilter: ErrorFilter = {};

  constructor(private errorStore: ErrorStoreService) {}

  ngOnInit(): void {
    this.filteredErrors$.pipe(takeUntil(this.destroy$)).subscribe((errors) => {
      this.availableComponents = [...new Set(errors.map((e) => e.component))];
    });

    this.filter$.pipe(takeUntil(this.destroy$)).subscribe((filter) => {
      this.currentFilter = filter;
    });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  onFilterChange(filter: ErrorFilter): void {
    this.errorStore.updateFilter(filter);
  }

  onClearFilters(): void {
    this.errorStore.resetFilter();
  }

  onRowClick(error: ErrorLog): void {
    // Navigate to error details (to be implemented with routing)
    console.log('Navigate to error:', error.id);
  }

  updateErrorStatus(error: ErrorLog, status: ErrorStatus): void {
    this.errorStore.updateError(error.id, { status });
  }

  deleteError(error: ErrorLog): void {
    if (confirm(`Are you sure you want to delete this error?`)) {
      this.errorStore.deleteError(error.id);
    }
  }
}
