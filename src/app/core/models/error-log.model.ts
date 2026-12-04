import { ErrorLevel } from './error-level.model';

export type ErrorStatus = 'NEW' | 'INVESTIGATING' | 'RESOLVED';

export type ErrorSource = 'ANGULAR' | 'JAVASCRIPT' | 'HTTP' | 'INDEXEDDB' | 'BUSINESS' | 'NETWORK';

export interface ErrorLog {
  id: string;
  timestamp: string; // ISO 8601
  level: ErrorLevel;
  component: string;
  source: ErrorSource;
  message: string;
  status: ErrorStatus;
  
  // Optional fields
  stackTrace?: string;
  fileName?: string;
  lineNumber?: number;
  columnNumber?: number;
  url?: string;
  httpMethod?: string;
  httpStatus?: number;
  operation?: string;
  environment?: string;
  correlationId?: string;
  additionalContext?: Record<string, unknown>;
}

export interface CreateErrorLogDto {
  level: ErrorLevel;
  component: string;
  source: ErrorSource;
  message: string;
  stackTrace?: string;
  fileName?: string;
  lineNumber?: number;
  columnNumber?: number;
  url?: string;
  httpMethod?: string;
  httpStatus?: number;
  operation?: string;
  environment?: string;
  correlationId?: string;
  additionalContext?: Record<string, unknown>;
}

export function createErrorLog(dto: CreateErrorLogDto): ErrorLog {
  return {
    id: generateErrorId(),
    timestamp: new Date().toISOString(),
    status: 'NEW',
    ...dto
  };
}

function generateErrorId(): string {
  return `err_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
}

export function isErrorLog(obj: unknown): obj is ErrorLog {
  const log = obj as Partial<ErrorLog>;
  return (
    typeof log === 'object' &&
    log !== null &&
    typeof log.id === 'string' &&
    typeof log.timestamp === 'string' &&
    typeof log.level === 'string' &&
    typeof log.component === 'string' &&
    typeof log.source === 'string' &&
    typeof log.message === 'string' &&
    typeof log.status === 'string'
  );
}
