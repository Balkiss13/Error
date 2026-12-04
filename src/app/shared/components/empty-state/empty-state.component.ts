import { Component, Input, ChangeDetectionStrategy } from '@angular/core';

@Component({
  selector: 'eem-empty-state',
  templateUrl: './empty-state.component.html',
  styleUrls: ['./empty-state.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class EmptyStateComponent {
  @Input() title = 'No errors found';
  @Input() message = 'There are no errors to display at this time.';
  @Input() icon = 'check-circle';
}
