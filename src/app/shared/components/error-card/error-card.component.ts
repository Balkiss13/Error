import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { ErrorLog } from '../../../core/models/error-log.model';

@Component({
  selector: 'eem-error-card',
  templateUrl: './error-card.component.html',
  styleUrls: ['./error-card.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ErrorCardComponent {
  @Input() error!: ErrorLog;
  @Input() clickable = false;
  @Output() cardClick = new EventEmitter<ErrorLog>();

  onClick(): void {
    if (this.clickable) {
      this.cardClick.emit(this.error);
    }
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

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return errorDate.toLocaleDateString();
  }
}
