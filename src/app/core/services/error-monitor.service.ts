import { Injectable } from '@angular/core';
import { ErrorLog, CreateErrorLogDto, createErrorLog, ErrorSource } from '../models/error-log.model';
import { ErrorLevel } from '../models/error-level.model';
import { ErrorStoreService } from './error-store.service';

@Injectable({
  providedIn: 'root'
})
export class ErrorMonitorService {
  private isInternalLogging = false;
  private processedErrorIds = new Set<string>();

  constructor(private errorStore: ErrorStoreService) {}

  report(dto: CreateErrorLogDto): void {
    if (this.isInternalLogging) {
      return;
    }

    try {
      this.isInternalLogging = true;
      const errorLog = createErrorLog(dto);
      this.errorStore.addError(errorLog);
    } catch (error) {
      console.error('Failed to report error to monitor:', error);
    } finally {
      this.isInternalLogging = false;
    }
  }

  reportAngularError(error: unknown, component: string = 'Unknown'): void {
    const errorObj = error as Error;
    
    const dto: CreateErrorLogDto = {
      level: 'ERROR',
      component,
      source: 'ANGULAR',
      message: errorObj.message || 'Unknown Angular error',
      stackTrace: errorObj.stack,
      additionalContext: {
        name: errorObj.name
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
    const errorId = this.generateErrorId(message, fileName, lineNumber);
    
    if (this.processedErrorIds.has(errorId)) {
      return;
    }
    this.processedErrorIds.add(errorId);

    const dto: CreateErrorLogDto = {
      level: 'ERROR',
      component: this.extractComponentFromFileName(fileName) || 'JavaScript',
      source: 'JAVASCRIPT',
      message,
      fileName,
      lineNumber,
      columnNumber,
      stackTrace: error?.stack,
      url: window.location.href
    };

    this.report(dto);
  }

  reportUnhandledRejection(reason: unknown): void {
    const errorId = this.generateRejectionId(reason);
    
    if (this.processedErrorIds.has(errorId)) {
      return;
    }
    this.processedErrorIds.add(errorId);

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
      url: window.location.href,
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
    } else if (status === 401 || status === 403) {
      level = 'WARNING';
      source = 'NETWORK';
    } else if (status === 404) {
      level = 'WARNING';
    }

    const component = this.extractComponentFromUrl(url) || 'HTTP';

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
        error: error ? String(error) : undefined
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
      message: `Network error - ${method} ${url}`,
      url,
      httpMethod: method,
      operation: method,
      additionalContext: {
        error: error ? String(error) : undefined
      }
    };

    this.report(dto);
  }

  reportIndexedDBError(
    operation: string,
    error: unknown,
    component: string = 'IndexedDB'
  ): void {
    const dto: CreateErrorLogDto = {
      level: 'ERROR',
      component,
      source: 'INDEXEDDB',
      message: `IndexedDB error during ${operation}: ${String(error)}`,
      additionalContext: { operation, error: String(error) }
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

  private generateErrorId(message: string, fileName?: string, lineNumber?: number): string {
    return `${message}_${fileName}_${lineNumber}`;
  }

  private generateRejectionId(reason: unknown): string {
    return `rejection_${String(reason)}`;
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
      const urlObj = new URL(url);
      const pathParts = urlObj.pathname.split('/').filter(Boolean);
      return pathParts[0] || null;
    } catch {
      return null;
    }
  }

  clearProcessedErrors(): void {
    this.processedErrorIds.clear();
  }
}
