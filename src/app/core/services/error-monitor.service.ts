import { Injectable, OnDestroy } from '@angular/core';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';
import { CreateErrorLogDto, createErrorLog, ErrorSource } from '../models/error-log.model';
import { ErrorLevel } from '../models/error-level.model';
import { ErrorStoreService } from './error-store.service';
import { ErrorDatabaseService } from '../storage/error-database.service';

const DEDUP_WINDOW_MS = 2000;

@Injectable({
  providedIn: 'root'
})
export class ErrorMonitorService implements OnDestroy {
  private isInternalLogging = false;
  private recentErrorIds = new Map<string, number>();
  private destroy$ = new Subject<void>();

  constructor(
    private errorStore: ErrorStoreService,
    private databaseService: ErrorDatabaseService
  ) {
    this.databaseService.databaseError$
      .pipe(takeUntil(this.destroy$))
      .subscribe(({ operation, error }) => {
        this.reportIndexedDBError(operation, error, 'ErrorDatabaseService', true);
      });
  }

  ngOnDestroy(): void {
    this.destroy$.next();
    this.destroy$.complete();
  }

  report(dto: CreateErrorLogDto, skipDbPersist = false): void {
    if (this.isInternalLogging) {
      return;
    }

    try {
      this.isInternalLogging = true;
      const errorLog = createErrorLog(dto);
      this.errorStore.addError(errorLog, skipDbPersist);
    } catch (error) {
      console.error('Failed to report error to monitor:', error);
    } finally {
      this.isInternalLogging = false;
    }
  }

  reportAngularError(error: unknown, component: string = 'Angular'): void {
    const errorObj = error instanceof Error ? error : null;
    const message = errorObj?.message || (typeof error === 'string' ? error : 'Unknown Angular error');
    const errorId = `angular_${message}_${component}`;

    if (this.isDuplicateRecently(errorId)) {
      return;
    }

    const dto: CreateErrorLogDto = {
      level: 'ERROR',
      component,
      source: 'ANGULAR',
      message,
      stackTrace: errorObj?.stack,
      url: typeof window !== 'undefined' ? window.location.href : undefined,
      additionalContext: {
        name: errorObj?.name || typeof error
      }
    };

    this.report(dto);
  }

  reportJavaScriptError(
    message: string,
    fileName?: string,
    lineNumber?: number,
    columnNumber?: number,
    error?: Error
  ): void {
    const errorId = `js_${message}_${fileName}_${lineNumber}`;

    if (this.isDuplicateRecently(errorId)) {
      return;
    }

    const dto: CreateErrorLogDto = {
      level: 'ERROR',
      component: this.extractComponentFromFileName(fileName) || 'JavaScript',
      source: 'JAVASCRIPT',
      message,
      fileName,
      lineNumber,
      columnNumber,
      stackTrace: error?.stack,
      url: typeof window !== 'undefined' ? window.location.href : undefined
    };

    this.report(dto);
  }

  reportUnhandledRejection(reason: unknown): void {
    const errorId = `rejection_${String(reason)}`;

    if (this.isDuplicateRecently(errorId)) {
      return;
    }

    let message = 'Unhandled promise rejection';
    let stackTrace: string | undefined;

    if (reason instanceof Error) {
      message = reason.message;
      stackTrace = reason.stack;
    } else if (typeof reason === 'string') {
      message = reason;
    } else {
      message = String(reason);
    }

    const dto: CreateErrorLogDto = {
      level: 'ERROR',
      component: 'Promise',
      source: 'JAVASCRIPT',
      message,
      stackTrace,
      url: typeof window !== 'undefined' ? window.location.href : undefined,
      additionalContext: { reason: String(reason) }
    };

    this.report(dto);
  }

  reportHttpError(
    url: string,
    status: number,
    statusText: string,
    method: string = 'GET',
    error?: unknown
  ): void {
    let level: ErrorLevel = 'ERROR';
    let source: ErrorSource = 'HTTP';

    if (status >= 500) {
      level = 'CRITICAL';
      source = 'SERVER';
    } else if (status === 401 || status === 403) {
      level = 'WARNING';
      source = 'HTTP';
    } else if (status === 404) {
      level = 'WARNING';
    }

    const component = this.extractComponentFromUrl(url) || 'HTTP';
    const serializedBody = this.serializeErrorPayload(error);

    const dto: CreateErrorLogDto = {
      level,
      component,
      source,
      message: `HTTP ${status} ${statusText} - ${method} ${url}`,
      url,
      httpStatus: status,
      httpMethod: method,
      operation: method,
      additionalContext: {
        statusText,
        responseBody: serializedBody
      }
    };

    this.report(dto);
  }

  reportNetworkError(url: string, method: string = 'GET', error?: unknown): void {
    const component = this.extractComponentFromUrl(url) || 'Network';

    const dto: CreateErrorLogDto = {
      level: 'ERROR',
      component,
      source: 'NETWORK',
      message: `Network error (status 0) - ${method} ${url}`,
      url,
      httpStatus: 0,
      httpMethod: method,
      operation: method,
      additionalContext: {
        error: this.serializeErrorPayload(error)
      }
    };

    this.report(dto);
  }

  reportIndexedDBError(
    operation: string,
    error: unknown,
    component: string = 'IndexedDB',
    skipDbPersist = false
  ): void {
    const errMsg = error instanceof Error ? error.message : String(error);
    const dto: CreateErrorLogDto = {
      level: 'ERROR',
      component,
      source: 'INDEXEDDB',
      message: `IndexedDB error during ${operation}: ${errMsg}`,
      operation,
      stackTrace: error instanceof Error ? error.stack : undefined,
      additionalContext: { operation, error: errMsg }
    };

    this.report(dto, skipDbPersist);
  }

  reportSqlError(
    query: string,
    errorMessage: string,
    component: string = 'Database',
    level: ErrorLevel = 'CRITICAL',
    context?: Record<string, unknown>
  ): void {
    const dto: CreateErrorLogDto = {
      level,
      component,
      source: 'SQL',
      message: `SQL Error: ${errorMessage}`,
      operation: 'SQL_QUERY',
      additionalContext: {
        query,
        ...context
      }
    };

    this.report(dto);
  }

  reportBusinessError(
    component: string,
    message: string,
    level: ErrorLevel = 'WARNING',
    context?: Record<string, unknown>
  ): void {
    const dto: CreateErrorLogDto = {
      level,
      component,
      source: 'BUSINESS',
      message,
      additionalContext: context
    };

    this.report(dto);
  }

  private isDuplicateRecently(errorId: string): boolean {
    const now = Date.now();
    const lastSeen = this.recentErrorIds.get(errorId);
    if (lastSeen !== undefined && now - lastSeen < DEDUP_WINDOW_MS) {
      return true;
    }
    this.recentErrorIds.set(errorId, now);

    // Prevent unbounded map growth
    if (this.recentErrorIds.size > 200) {
      for (const [key, timestamp] of this.recentErrorIds.entries()) {
        if (now - timestamp > DEDUP_WINDOW_MS) {
          this.recentErrorIds.delete(key);
        }
      }
    }
    return false;
  }

  private serializeErrorPayload(error: unknown): string | Record<string, unknown> | undefined {
    if (error === undefined || error === null) {
      return undefined;
    }
    if (typeof error === 'string') {
      return error;
    }
    if (error instanceof Error) {
      return error.message;
    }
    if (typeof error === 'object') {
      return error as Record<string, unknown>;
    }
    return String(error);
  }

  private extractComponentFromFileName(fileName?: string): string | null {
    if (!fileName) return null;

    const parts = fileName.split(/[\/\\]/);
    const lastPart = parts[parts.length - 1];

    if (lastPart.endsWith('.js') || lastPart.endsWith('.ts')) {
      return lastPart.replace(/\.(js|ts)$/, '');
    }

    return lastPart || null;
  }

  private extractComponentFromUrl(url: string): string | null {
    try {
      const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost';
      const urlObj = new URL(url, origin);
      const pathParts = urlObj.pathname.split('/').filter(Boolean);
      return pathParts[0] || null;
    } catch {
      return null;
    }
  }

  clearProcessedErrors(): void {
    this.recentErrorIds.clear();
  }
}
