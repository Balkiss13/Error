import {
  Component,
  OnInit,
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  OnDestroy
} from '@angular/core';
import { Router } from '@angular/router';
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

  constructor(
    private errorStore: ErrorStoreService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.errorStore.errors$.pipe(takeUntil(this.destroy$)).subscribe((errors) => {
      this.availableComponents = [...new Set(errors.map((e) => e.component))].sort();
      this.cdr.markForCheck();
    });

    this.filter$.pipe(takeUntil(this.destroy$)).subscribe((filter) => {
      this.currentFilter = filter;
      this.cdr.markForCheck();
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
    this.router.navigate(['/errors', error.id]);
  }

  onStatusChange(event: { error: ErrorLog; status: ErrorStatus }): void {
    this.errorStore.updateError(event.error.id, { status: event.status });
  }

  deleteError(error: ErrorLog): void {
    if (confirm('Confirmer la suppression de cette erreur ?')) {
      this.errorStore.deleteError(error.id);
    }
  }
}
