import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { ErrorLog, CreateErrorLogDto } from '../models/error-log.model';
import { ErrorFilter } from '../models/error-filter.model';

export interface ErrorApi {
  getErrors(): Observable<ErrorLog[] | null>;
  getErrorById(id: string): Observable<ErrorLog | null>;
  createError(errorLog: ErrorLog | CreateErrorLogDto): Observable<ErrorLog | null>;
  updateError(id: string, updates: Partial<ErrorLog>): Observable<ErrorLog | null>;
  deleteError(id: string): Observable<void>;
  clearAllErrors(): Observable<void>;
  getErrorsByFilter(filter: ErrorFilter): Observable<ErrorLog[] | null>;
}

export const ERROR_API = new InjectionToken<ErrorApi>('ERROR_API');
