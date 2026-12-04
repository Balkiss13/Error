import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { ErrorLog, ErrorStatus, ERROR_STATUSES } from '../../../core/models/error-log.model';
import { ERROR_LEVEL_PRIORITY } from '../../../core/models/error-level.model';

type SortField = 'timestamp' | 'level' | 'component' | 'source' | 'status';

@Component({
  selector: 'eem-error-table',
  templateUrl: './error-table.component.html',
  styleUrls: ['./error-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ErrorTableComponent {
  @Input() errors: ErrorLog[] | null = null;
  @Input() showActions = true;
  @Output() rowClick = new EventEmitter<ErrorLog>();
  @Output() statusChange = new EventEmitter<{ error: ErrorLog; status: ErrorStatus }>();
  @Output() deleteClick = new EventEmitter<ErrorLog>();

  readonly statuses: ErrorStatus[] = ERROR_STATUSES;
  sortField: SortField = 'timestamp';
  sortDirection: 'asc' | 'desc' = 'desc';

  get sortedErrors(): ErrorLog[] {
    if (!this.errors) {
      return [];
    }
    const list = [...this.errors];
    const dir = this.sortDirection === 'asc' ? 1 : -1;

    return list.sort((a, b) => {
      switch (this.sortField) {
        case 'level':
          return (ERROR_LEVEL_PRIORITY[a.level] - ERROR_LEVEL_PRIORITY[b.level]) * dir;
        case 'component':
          return a.component.localeCompare(b.component) * dir;
        case 'source':
          return a.source.localeCompare(b.source) * dir;
        case 'status':
          return a.status.localeCompare(b.status) * dir;
        case 'timestamp':
        default:
          return a.timestamp.localeCompare(b.timestamp) * dir;
      }
    });
  }

  toggleSort(field: SortField): void {
    if (this.sortField === field) {
      this.sortDirection = this.sortDirection === 'desc' ? 'asc' : 'desc';
    } else {
      this.sortField = field;
      this.sortDirection = field === 'timestamp' ? 'desc' : 'asc';
    }
  }

  getSortIndicator(field: SortField): string {
    if (this.sortField !== field) {
      return '';
    }
    return this.sortDirection === 'desc' ? ' ↓' : ' ↑';
  }

  onRowClick(error: ErrorLog): void {
    this.rowClick.emit(error);
  }

  onStatusSelect(event: Event, error: ErrorLog): void {
    event.stopPropagation();
    const select = event.target as HTMLSelectElement;
    this.statusChange.emit({ error, status: select.value as ErrorStatus });
  }

  onDelete(event: Event, error: ErrorLog): void {
    event.stopPropagation();
    this.deleteClick.emit(error);
  }

  formatDateTime(timestamp: string): string {
    const date = new Date(timestamp);
    if (Number.isNaN(date.getTime())) {
      return timestamp;
    }
    return date.toLocaleString('fr-FR', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    });
  }

  getRelativeTime(timestamp: string): string {
    const now = new Date();
    const errorDate = new Date(timestamp);
    const diffMs = now.getTime() - errorDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "À l'instant";
    if (diffMins < 60) return `Il y a ${diffMins}m`;
    if (diffHours < 24) return `Il y a ${diffHours}h`;
    return `Il y a ${diffDays}j`;
  }
}
