import { Injectable } from '@angular/core';
import {
  HttpInterceptor,
  HttpRequest,
  HttpHandler,
  HttpEvent,
  HttpErrorResponse,
  HttpEventType
} from '@angular/common/http';
import { Observable, throwError, of } from 'rxjs';
import { catchError, finalize } from 'rxjs/operators';
import { ErrorMonitorService } from '../services/error-monitor.service';

@Injectable()
export class ErrorInterceptor implements HttpInterceptor {
  private ignoredUrls: string[] = [];
  private ignoredStatuses: Set<number> = new Set([0]);

  constructor(private errorMonitor: ErrorMonitorService) {}

  intercept(
    request: HttpRequest<unknown>,
    next: HttpHandler
  ): Observable<HttpEvent<unknown>> {
    if (this.shouldIgnoreRequest(request)) {
      return next.handle(request);
    }

    return next.handle(request).pipe(
      catchError((error: HttpErrorResponse) => {
        if (error instanceof HttpErrorResponse) {
          this.handleHttpError(request, error);
        }
        return throwError(() => error);
      }),
      finalize(() => {
        // Can add timing metrics here if needed
      })
    );
  }

  private shouldIgnoreRequest(request: HttpRequest<unknown>): boolean {
    return this.ignoredUrls.some((url) => request.url.includes(url));
  }

  private handleHttpError(request: HttpRequest<unknown>, error: HttpErrorResponse): void {
    if (this.ignoredStatuses.has(error.status)) {
      return;
    }

    const url = request.urlWithParams || request.url;
    const method = request.method;

    if (error.status === 0) {
      this.errorMonitor.reportNetworkError(url, method, error.message);
    } else {
      this.errorMonitor.reportHttpError(
        url,
        error.status,
        error.statusText || 'Unknown Error',
        method,
        error.error
      );
    }
  }

  setIgnoredUrls(urls: string[]): void {
    this.ignoredUrls = urls;
  }

  setIgnoredStatuses(statuses: number[]): void {
    this.ignoredStatuses = new Set(statuses);
  }
}
