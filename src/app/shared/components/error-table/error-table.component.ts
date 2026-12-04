import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { ErrorLog } from '../../../core/models/error-log.model';

@Component({
  selector: 'eem-error-table',
  templateUrl: './error-table.component.html',
  styleUrls: ['./error-table.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ErrorTableComponent {
  @Input() errors: ErrorLog[] | null = null;
  @Output() rowClick = new EventEmitter<ErrorLog>();

  onRowClick(error: ErrorLog): void {
    this.rowClick.emit(error);
  }

  getRelativeTime(timestamp: string): string {
    const now = new Date();
    const errorDate = new Date(timestamp);
    const diffMs = now.getTime() - errorDate.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return errorDate.toLocaleDateString();
  }
}
