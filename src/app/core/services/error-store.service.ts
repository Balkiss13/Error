import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, combineLatest, of } from 'rxjs';
import { map, distinctUntilChanged, startWith } from 'rxjs/operators';
import { ErrorLog, ErrorStatus } from '../models/error-log.model';
import { ErrorLevel } from '../models/error-level.model';
import { ErrorFilter, isFilterActive } from '../models/error-filter.model';
import { ErrorDatabaseService } from '../storage/error-database.service';

interface ErrorStatistics {
  total: number;
  byLevel: Record<ErrorLevel, number>;
  byStatus: Record<ErrorStatus, number>;
  unresolved: number;
  last24Hours: number;
  last7Days: number;
}

@Injectable({
  providedIn: 'root'
})
export class ErrorStoreService {
  private errorsSubject = new BehaviorSubject<ErrorLog[]>([]);
  private filterSubject = new BehaviorSubject<ErrorFilter>({});
  private loadingSubject = new BehaviorSubject<boolean>(false);

  public errors$: Observable<ErrorLog[]> = this.errorsSubject.asObservable();
  public filteredErrors$: Observable<ErrorLog[]>;
  public statistics$: Observable<ErrorStatistics>;
  public loading$: Observable<boolean> = this.loadingSubject.asObservable();
  public filter$: Observable<ErrorFilter> = this.filterSubject.asObservable();

  constructor(private databaseService: ErrorDatabaseService) {
    this.filteredErrors$ = combineLatest([this.errors$, this.filter$]).pipe(
      map(([errors, filter]) => this.applyFilter(errors || [], filter)),
      distinctUntilChanged(),
      startWith([])
    );

    this.statistics$ = this.errors$.pipe(
      map((errors) => this.calculateStatistics(errors || [])),
      distinctUntilChanged()
    );

    this.loadErrors();
  }

  private loadErrors(): void {
    this.loadingSubject.next(true);
    this.databaseService.getErrors().subscribe({
      next: (errors) => {
        this.errorsSubject.next(errors);
        this.loadingSubject.next(false);
      },
      error: (error) => {
        console.error('Failed to load errors:', error);
        this.errorsSubject.next([]);
        this.loadingSubject.next(false);
      }
    });
  }

  addError(errorLog: ErrorLog): void {
    const currentErrors = this.errorsSubject.value;
    const updatedErrors = [errorLog, ...currentErrors];
    this.errorsSubject.next(updatedErrors);

    this.databaseService.addError(errorLog).subscribe({
      error: (err) => console.error('Failed to persist error:', err)
    });
  }

  updateError(id: string, updates: Partial<ErrorLog>): void {
    const currentErrors = this.errorsSubject.value;
    const index = currentErrors.findIndex((e) => e.id === id);
    
    if (index !== -1) {
      const updatedError = { ...currentErrors[index], ...updates };
      const updatedErrors = [...currentErrors];
      updatedErrors[index] = updatedError;
      this.errorsSubject.next(updatedErrors);

      this.databaseService.updateError(updatedError).subscribe({
        error: (err) => console.error('Failed to update error:', err)
      });
    }
  }

  deleteError(id: string): void {
    const currentErrors = this.errorsSubject.value;
    const updatedErrors = currentErrors.filter((e) => e.id !== id);
    this.errorsSubject.next(updatedErrors);

    this.databaseService.deleteError(id).subscribe({
      error: (err) => console.error('Failed to delete error:', err)
    });
  }

  clearAllErrors(): void {
    this.errorsSubject.next([]);
    this.databaseService.clearAllErrors().subscribe({
      error: (err) => console.error('Failed to clear errors:', err)
    });
  }

  updateFilter(filter: ErrorFilter): void {
    this.filterSubject.next(filter);
  }

  resetFilter(): void {
    this.filterSubject.next({});
  }

  getErrorById(id: string): ErrorLog | null {
    return this.errorsSubject.value.find((e) => e.id === id) || null;
  }

  private applyFilter(errors: ErrorLog[], filter: ErrorFilter): ErrorLog[] {
    if (!isFilterActive(filter)) {
      return errors;
    }

    return errors.filter((error) => {
      if (filter.searchQuery) {
        const query = filter.searchQuery.toLowerCase();
        const searchableText = [
          error.message,
          error.component,
          error.stackTrace || '',
          error.fileName || ''
        ].join(' ').toLowerCase();
        
        if (!searchableText.includes(query)) {
          return false;
        }
      }

      if (filter.levels && filter.levels.length > 0) {
        if (!filter.levels.includes(error.level)) {
          return false;
        }
      }

      if (filter.sources && filter.sources.length > 0) {
        if (!filter.sources.includes(error.source)) {
          return false;
        }
      }

      if (filter.statuses && filter.statuses.length > 0) {
        if (!filter.statuses.includes(error.status)) {
          return false;
        }
      }

      if (filter.components && filter.components.length > 0) {
        if (!filter.components.includes(error.component)) {
          return false;
        }
      }

      if (filter.startDate) {
        const errorDate = new Date(error.timestamp);
        const startDate = new Date(filter.startDate);
        if (errorDate < startDate) {
          return false;
        }
      }

      if (filter.endDate) {
        const errorDate = new Date(error.timestamp);
        const endDate = new Date(filter.endDate);
        if (errorDate > endDate) {
          return false;
        }
      }

      if (filter.minLevel) {
        const levelPriority: Record<ErrorLevel, number> = {
          INFO: 1,
          WARNING: 2,
          ERROR: 3,
          CRITICAL: 4
        };
        if (levelPriority[error.level] < levelPriority[filter.minLevel]) {
          return false;
        }
      }

      return true;
    });
  }

  private calculateStatistics(errors: ErrorLog[]): ErrorStatistics {
    const now = new Date();
    const last24Hours = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const last7Days = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);

    const byLevel: Record<ErrorLevel, number> = {
      INFO: 0,
      WARNING: 0,
      ERROR: 0,
      CRITICAL: 0
    };

    const byStatus: Record<ErrorStatus, number> = {
      NEW: 0,
      INVESTIGATING: 0,
      RESOLVED: 0
    };

    let last24HoursCount = 0;
    let last7DaysCount = 0;

    errors.forEach((error) => {
      byLevel[error.level]++;
      byStatus[error.status]++;

      const errorDate = new Date(error.timestamp);
      if (errorDate >= last24Hours) {
        last24HoursCount++;
      }
      if (errorDate >= last7Days) {
        last7DaysCount++;
      }
    });

    const unresolved = errors.filter(
      (e) => e.status !== 'RESOLVED'
    ).length;

    return {
      total: errors.length,
      byLevel,
      byStatus,
      unresolved,
      last24Hours: last24HoursCount,
      last7Days: last7DaysCount
    };
  }
}
