import { Injectable } from '@angular/core';
import { HttpBackend, HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map, timeout } from 'rxjs/operators';
import { ErrorApi } from './error-api.token';
import { ErrorLog, CreateErrorLogDto, isErrorLog } from '../models/error-log.model';
import { ErrorFilter } from '../models/error-filter.model';

@Injectable({
  providedIn: 'root'
})
export class HttpErrorApiService implements ErrorApi {
  private readonly baseUrl = '/api/errors';
  private readonly http: HttpClient;
  private readonly requestTimeoutMs = 2500;

  constructor(httpBackend: HttpBackend) {
    // Bypass HttpInterceptors so monitor API traffic never loops into ErrorInterceptor
    this.http = new HttpClient(httpBackend);
  }

  getErrors(): Observable<ErrorLog[] | null> {
    return this.http.get<unknown>(this.baseUrl).pipe(
      timeout(this.requestTimeoutMs),
      map((res) => (Array.isArray(res) ? res.filter(isErrorLog) : null)),
      catchError(() => of(null))
    );
  }

  getErrorById(id: string): Observable<ErrorLog | null> {
    return this.http.get<unknown>(`${this.baseUrl}/${encodeURIComponent(id)}`).pipe(
      timeout(this.requestTimeoutMs),
      map((res) => (isErrorLog(res) ? res : null)),
      catchError(() => of(null))
    );
  }

  createError(errorLog: ErrorLog | CreateErrorLogDto): Observable<ErrorLog | null> {
    return this.http.post<unknown>(this.baseUrl, errorLog).pipe(
      timeout(this.requestTimeoutMs),
      map((res) => (isErrorLog(res) ? res : null)),
      catchError(() => of(null))
    );
  }

  updateError(id: string, updates: Partial<ErrorLog>): Observable<ErrorLog | null> {
    return this.http.patch<unknown>(`${this.baseUrl}/${encodeURIComponent(id)}`, updates).pipe(
      timeout(this.requestTimeoutMs),
      map((res) => (isErrorLog(res) ? res : null)),
      catchError(() => of(null))
    );
  }

  deleteError(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/${encodeURIComponent(id)}`).pipe(
      timeout(this.requestTimeoutMs),
      catchError(() => of(void 0))
    );
  }

  clearAllErrors(): Observable<void> {
    return this.http.delete<void>(this.baseUrl).pipe(
      timeout(this.requestTimeoutMs),
      catchError(() => of(void 0))
    );
  }

  getErrorsByFilter(_filter: ErrorFilter): Observable<ErrorLog[] | null> {
    return this.getErrors();
  }
}
