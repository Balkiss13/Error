import { Component, Input, ChangeDetectionStrategy } from '@angular/core';
import { ErrorLevel } from '../../../core/models/error-level.model';
import { getErrorLevelColor, getErrorLevelIcon } from '../../../core/models/error-level.model';

@Component({
  selector: 'eem-severity-badge',
  templateUrl: './severity-badge.component.html',
  styleUrls: ['./severity-badge.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SeverityBadgeComponent {
  @Input() level: ErrorLevel = 'INFO';
  @Input() showIcon = true;
  @Input() size: 'small' | 'medium' | 'large' = 'medium';

  get color(): string {
    return getErrorLevelColor(this.level);
  }

  get icon(): string {
    return getErrorLevelIcon(this.level);
  }

  get sizeClass(): string {
    return `size-${this.size}`;
  }
}
