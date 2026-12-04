import { InjectionToken } from '@angular/core';
import { Observable } from 'rxjs';
import { ErrorLog, CreateErrorLogDto } from '../models/error-log.model';

export interface ErrorApi {
  getErrors(): Observable<ErrorLog[]>;
  getErrorById(id: string): Observable<ErrorLog | null>;
  createError(dto: CreateErrorLogDto): Observable<ErrorLog>;
  updateError(id: string, updates: Partial<ErrorLog>): Observable<ErrorLog>;
  deleteError(id: string): Observable<void>;
  clearAllErrors(): Observable<void>;
  getErrorsByFilter(filter: unknown): Observable<ErrorLog[]>;
}

export const ERROR_API = new InjectionToken<ErrorApi>('ERROR_API');
