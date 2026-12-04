import { ErrorHandler, Injectable } from '@angular/core';
import { ErrorMonitorService } from '../services/error-monitor.service';

@Injectable()
export class GlobalErrorHandler implements ErrorHandler {
  constructor(private errorMonitor: ErrorMonitorService) {
    this.setupJavaScriptErrorHandlers();
  }

  handleError(error: unknown): void {
    console.error('Global error caught:', error);
    
    this.errorMonitor.reportAngularError(error, 'Angular');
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
