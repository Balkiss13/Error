import { ErrorHandler, Injectable } from '@angular/core';
import { ErrorMonitorService } from '../services/error-monitor.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  constructor(private errorMonitor: ErrorMonitorService) {
    this.setupJavaScriptErrorHandlers();
  }

  handleError(error: unknown): void {
    console.error('Global error caught:', error);
    const component = this.extractComponentName(error) || 'Angular';
    this.errorMonitor.reportAngularError(error, component);
  }

  private extractComponentName(error: unknown): string | null {
    if (error && typeof error === 'object') {
      const errObj = error as Record<string, unknown>;
      const context = errObj['ngDebugContext'] as Record<string, unknown> | undefined;
      if (context && context['component'] && typeof context['component'] === 'object') {
        const comp = context['component'] as { constructor?: { name?: string } };
        if (comp.constructor?.name) {
          return comp.constructor.name;
        }
      }
      if (errObj['stack'] && typeof errObj['stack'] === 'string') {
        const match = errObj['stack'].match(/at\s+([A-Z][A-Za-z0-9_]+Component)\./);
        if (match && match[1]) {
          return match[1];
        }
      }
    }
    return null;
  }

  private setupJavaScriptErrorHandlers(): void {
    if (typeof window === 'undefined') {
      return;
    }

    window.onerror = (
      message: string | Event,
      fileName?: string,
      lineNumber?: number,
      columnNumber?: number,
      error?: Error
    ) => {
      const messageStr = message instanceof Event ? (message as any).message || String(message) : String(message);
      this.errorMonitor.reportJavaScriptError(
        messageStr,
        fileName,
        lineNumber,
        columnNumber,
        error
      );
      return false;
    };

    window.onunhandledrejection = (event: PromiseRejectionEvent) => {
      this.errorMonitor.reportUnhandledRejection(event.reason);
      
      event.preventDefault();
    };
  }
}
