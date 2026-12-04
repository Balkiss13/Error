import { Injectable, Inject, Optional } from '@angular/core';
import { BehaviorSubject, Observable, combineLatest } from 'rxjs';
import { map, distinctUntilChanged } from 'rxjs/operators';
import { ErrorLog, ErrorStatus, createErrorLog } from '../models/error-log.model';
import { ErrorLevel } from '../models/error-level.model';
import { ErrorFilter, isFilterActive } from '../models/error-filter.model';
import { ErrorDatabaseService } from '../storage/error-database.service';
import { ERROR_API, ErrorApi } from '../api/error-api.token';

export interface ErrorStatistics {
  total: number;
  byLevel: Record<ErrorLevel, number>;
  byStatus: Record<ErrorStatus, number>;
  unresolved: number;
  last24Hours: number;
  last7Days: number;
}

const DEMO_SEED_STORAGE_KEY = 'eem_demo_seeded';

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

  constructor(
    private databaseService: ErrorDatabaseService,
    @Optional() @Inject(ERROR_API) private errorApi?: ErrorApi
  ) {
    this.filteredErrors$ = combineLatest([this.errors$, this.filter$]).pipe(
      map(([errors, filter]) => this.applyFilter(errors || [], filter)),
      distinctUntilChanged()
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
      next: (localErrors) => {
        const sortedLocal = this.sortByTimestampDesc(localErrors);
        this.errorsSubject.next(sortedLocal);
        this.loadingSubject.next(false);

        if (this.errorApi) {
          this.syncWithRemoteApi(sortedLocal);
        } else if (sortedLocal.length === 0) {
          this.seedInitialDemoDataIfNeeded();
        }
      },
      error: (error) => {
        console.error('Failed to load errors:', error);
        this.errorsSubject.next([]);
        this.loadingSubject.next(false);
      }
    });
  }

  private syncWithRemoteApi(localErrors: ErrorLog[]): void {
    this.errorApi?.getErrors().subscribe((remoteErrors) => {
      if (!remoteErrors) {
        if (localErrors.length === 0) {
          this.seedInitialDemoDataIfNeeded();
        }
        return;
      }

      const mergedMap = new Map<string, ErrorLog>();
      for (const err of localErrors) {
        mergedMap.set(err.id, err);
      }
      for (const remoteErr of remoteErrors) {
        mergedMap.set(remoteErr.id, remoteErr);
        if (!localErrors.some((l) => l.id === remoteErr.id)) {
          this.databaseService.addError(remoteErr).subscribe();
        }
      }

      const merged = this.sortByTimestampDesc(Array.from(mergedMap.values()));
      this.errorsSubject.next(merged);

      if (merged.length === 0) {
        this.seedInitialDemoDataIfNeeded();
      }
    });
  }

  private seedInitialDemoDataIfNeeded(): void {
    if (typeof localStorage !== 'undefined' && localStorage.getItem(DEMO_SEED_STORAGE_KEY)) {
      return;
    }
    this.seedDemoErrors();
  }

  seedDemoErrors(): void {
    const now = Date.now();
    const hour = 3600 * 1000;
    const day = 24 * hour;

    const samples: ErrorLog[] = [
      createErrorLog({
        level: 'CRITICAL',
        component: 'PostgreSQL',
        source: 'SQL',
        message: 'SQL Error: relation "telemetry_missions" does not exist (SQLSTATE 42P01)',
        timestamp: new Date(now - 25 * 60 * 1000).toISOString(),
        status: 'NEW',
        operation: 'SQL_QUERY',
        stackTrace:
          'QueryFailedError: relation "telemetry_missions" does not exist\n    at PostgresQueryRunner.query (query-runner.ts:214:15)\n    at MissionRepository.findActive (mission.repository.ts:48:21)',
        additionalContext: {
          query: 'SELECT id, robot_id, status FROM telemetry_missions WHERE active = true;',
          code: '42P01',
          database: 'explorer_prod'
        }
      }),
      createErrorLog({
        level: 'CRITICAL',
        component: 'api',
        source: 'SERVER',
        message: 'HTTP 500 Internal Server Error - POST /api/missions/dispatch',
        timestamp: new Date(now - 2 * hour).toISOString(),
        status: 'INVESTIGATING',
        url: '/api/missions/dispatch',
        httpMethod: 'POST',
        httpStatus: 500,
        operation: 'POST',
        additionalContext: {
          statusText: 'Internal Server Error',
          workerNode: 'api-gateway-02',
          responseBody: 'Upstream mission orchestrator timed out after 15000ms'
        }
      }),
      createErrorLog({
        level: 'ERROR',
        component: 'TelemetryService',
        source: 'NETWORK',
        message: 'Network error (status 0) - GET https://telemetry.explorer.internal/stream',
        timestamp: new Date(now - 6 * hour).toISOString(),
        status: 'NEW',
        url: 'https://telemetry.explorer.internal/stream',
        httpMethod: 'GET',
        httpStatus: 0,
        operation: 'GET',
        additionalContext: { reason: 'ERR_CONNECTION_REFUSED / Timeout' }
      }),
      createErrorLog({
        level: 'ERROR',
        component: 'MissionControlComponent',
        source: 'ANGULAR',
        message: 'Cannot read properties of undefined (reading "batteryLevel")',
        timestamp: new Date(now - 1 * day - 3 * hour).toISOString(),
        status: 'INVESTIGATING',
        stackTrace:
          'TypeError: Cannot read properties of undefined (reading "batteryLevel")\n    at MissionControlComponent.updateTelemetry (mission-control.component.ts:87:31)\n    at SafeSubscriber._next (Subscriber.js:60:18)',
        additionalContext: { name: 'TypeError', robotId: 'QrX16-04' }
      }),
      createErrorLog({
        level: 'WARNING',
        component: 'Robots',
        source: 'BUSINESS',
        message: 'Communication with robot QrX16-02 interrupted for 45s',
        timestamp: new Date(now - 2 * day - 5 * hour).toISOString(),
        status: 'RESOLVED',
        additionalContext: { robotId: 'QrX16-02', sector: 'Zone-B4', batteryPct: 19 }
      }),
      createErrorLog({
        level: 'ERROR',
        component: 'ErrorDatabaseService',
        source: 'INDEXEDDB',
        message: 'IndexedDB error during writeBatch: QuotaExceededError',
        timestamp: new Date(now - 4 * day).toISOString(),
        status: 'RESOLVED',
        operation: 'writeBatch',
        additionalContext: { store: 'error_logs', attemptedRecords: 250 }
      }),
      createErrorLog({
        level: 'INFO',
        component: 'AuthService',
        source: 'HTTP',
        message: 'HTTP 404 Not Found - GET /api/robots/QrX99/profile',
        timestamp: new Date(now - 6 * day).toISOString(),
        status: 'RESOLVED',
        url: '/api/robots/QrX99/profile',
        httpMethod: 'GET',
        httpStatus: 404,
        operation: 'GET',
        additionalContext: { statusText: 'Not Found' }
      })
    ];

    for (const sample of samples) {
      this.addError(sample, false);
    }

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DEMO_SEED_STORAGE_KEY, 'true');
    }
  }

  addError(errorLog: ErrorLog, skipDbPersist = false): void {
    const currentErrors = this.errorsSubject.value;
    const updatedErrors = this.sortByTimestampDesc([errorLog, ...currentErrors]);
    this.errorsSubject.next(updatedErrors);

    if (!skipDbPersist) {
      this.databaseService.addError(errorLog).subscribe({
        error: (err) => console.error('Failed to persist error:', err)
      });
    }

    if (this.errorApi) {
      this.errorApi.createError(errorLog).subscribe();
    }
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

      if (this.errorApi) {
        this.errorApi.updateError(id, updates).subscribe();
      }
    }
  }

  deleteError(id: string): void {
    const currentErrors = this.errorsSubject.value;
    const updatedErrors = currentErrors.filter((e) => e.id !== id);
    this.errorsSubject.next(updatedErrors);

    this.databaseService.deleteError(id).subscribe({
      error: (err) => console.error('Failed to delete error:', err)
    });

    if (this.errorApi) {
      this.errorApi.deleteError(id).subscribe();
    }
  }

  clearAllErrors(): void {
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(DEMO_SEED_STORAGE_KEY, 'true');
    }
    this.errorsSubject.next([]);
    this.databaseService.clearAllErrors().subscribe({
      error: (err) => console.error('Failed to clear errors:', err)
    });

    if (this.errorApi) {
      this.errorApi.clearAllErrors().subscribe();
    }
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

  private sortByTimestampDesc(errors: ErrorLog[]): ErrorLog[] {
    return [...errors].sort((a, b) => b.timestamp.localeCompare(a.timestamp));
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
          error.source,
          error.stackTrace || '',
          error.fileName || '',
          error.url || ''
        ]
          .join(' ')
          .toLowerCase();

        if (!searchableText.includes(query)) {
          return false;
        }
      }

      if (filter.levels && filter.levels.length > 0 && !filter.levels.includes(error.level)) {
        return false;
      }

      if (filter.sources && filter.sources.length > 0 && !filter.sources.includes(error.source)) {
        return false;
      }

      if (filter.statuses && filter.statuses.length > 0 && !filter.statuses.includes(error.status)) {
        return false;
      }

      if (
        filter.components &&
        filter.components.length > 0 &&
        !filter.components.includes(error.component)
      ) {
        return false;
      }

      if (filter.startDate) {
        const errorDate = new Date(error.timestamp);
        const startDate = this.parseStartDate(filter.startDate);
        if (errorDate < startDate) {
          return false;
        }
      }

      if (filter.endDate) {
        const errorDate = new Date(error.timestamp);
        const endDate = this.parseEndDate(filter.endDate);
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

  private parseStartDate(value: string): Date {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m, d] = value.split('-').map(Number);
      return new Date(y, m - 1, d, 0, 0, 0, 0);
    }
    return new Date(value);
  }

  private parseEndDate(value: string): Date {
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      const [y, m, d] = value.split('-').map(Number);
      return new Date(y, m - 1, d, 23, 59, 59, 999);
    }
    return new Date(value);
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

    const unresolved = errors.filter((e) => e.status !== 'RESOLVED').length;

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
