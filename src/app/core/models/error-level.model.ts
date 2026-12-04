export type ErrorLevel = 'INFO' | 'WARNING' | 'ERROR' | 'CRITICAL';

export const ERROR_LEVELS: ErrorLevel[] = ['INFO', 'WARNING', 'ERROR', 'CRITICAL'];

export const ERROR_LEVEL_PRIORITY: Record<ErrorLevel, number> = {
  INFO: 1,
  WARNING: 2,
  ERROR: 3,
  CRITICAL: 4
};

export function getErrorLevelColor(level: ErrorLevel): string {
  switch (level) {
    case 'INFO':
      return '#3b82f6'; // blue
    case 'WARNING':
      return '#f59e0b'; // amber
    case 'ERROR':
      return '#ef4444'; // red
    case 'CRITICAL':
      return '#7f1d1d'; // dark red
    default:
      return '#6b7280'; // gray
  }
}

export function getErrorLevelIcon(level: ErrorLevel): string {
  switch (level) {
    case 'INFO':
      return 'info';
    case 'WARNING':
      return 'alert-triangle';
    case 'ERROR':
      return 'alert-circle';
    case 'CRITICAL':
      return 'alert-octagon';
    default:
      return 'help-circle';
  }
}
