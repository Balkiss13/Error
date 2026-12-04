import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { ErrorFilter } from '../../../core/models/error-filter.model';
import { ErrorLevel } from '../../../core/models/error-level.model';
import { ErrorSource, ErrorStatus } from '../../../core/models/error-log.model';

@Component({
  selector: 'eem-filter-bar',
  templateUrl: './filter-bar.component.html',
  styleUrls: ['./filter-bar.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class FilterBarComponent {
  @Input() filter: ErrorFilter = {};
  @Input() availableComponents: string[] = [];
  @Output() filterChange = new EventEmitter<ErrorFilter>();
  @Output() clearFilters = new EventEmitter<void>();

  readonly errorLevels: ErrorLevel[] = ['INFO', 'WARNING', 'ERROR', 'CRITICAL'];
  readonly errorSources: ErrorSource[] = ['ANGULAR', 'JAVASCRIPT', 'HTTP', 'INDEXEDDB', 'BUSINESS', 'NETWORK'];
  readonly errorStatuses: ErrorStatus[] = ['NEW', 'INVESTIGATING', 'RESOLVED'];

  onSearchChange(value: string): void {
    this.filterChange.emit({ ...this.filter, searchQuery: value });
  }

  toggleLevel(level: ErrorLevel): void {
    const levels = this.filter.levels || [];
    const newLevels = levels.includes(level)
      ? levels.filter((l) => l !== level)
      : [...levels, level];
    this.filterChange.emit({ ...this.filter, levels: newLevels });
  }

  toggleSource(source: ErrorSource): void {
    const sources = this.filter.sources || [];
    const newSources = sources.includes(source)
      ? sources.filter((s) => s !== source)
      : [...sources, source];
    this.filterChange.emit({ ...this.filter, sources: newSources });
  }

  toggleStatus(status: ErrorStatus): void {
    const statuses = this.filter.statuses || [];
    const newStatuses = statuses.includes(status)
      ? statuses.filter((s) => s !== status)
      : [...statuses, status];
    this.filterChange.emit({ ...this.filter, statuses: newStatuses });
  }

  toggleComponent(component: string): void {
    const components = this.filter.components || [];
    const newComponents = components.includes(component)
      ? components.filter((c) => c !== component)
      : [...components, component];
    this.filterChange.emit({ ...this.filter, components: newComponents });
  }

  onClear(): void {
    this.clearFilters.emit();
  }

  isLevelSelected(level: ErrorLevel): boolean {
    return (this.filter.levels || []).includes(level);
  }

  isSourceSelected(source: ErrorSource): boolean {
    return (this.filter.sources || []).includes(source);
  }

  isStatusSelected(status: ErrorStatus): boolean {
    return (this.filter.statuses || []).includes(status);
  }

  isComponentSelected(component: string): boolean {
    return (this.filter.components || []).includes(component);
  }
}
