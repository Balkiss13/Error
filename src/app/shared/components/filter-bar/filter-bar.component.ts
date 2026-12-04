import { Component, Input, Output, EventEmitter, ChangeDetectionStrategy } from '@angular/core';
import { ErrorFilter } from '../../../core/models/error-filter.model';
import { ErrorLevel, ERROR_LEVELS } from '../../../core/models/error-level.model';
import { ErrorSource, ErrorStatus, ERROR_SOURCES, ERROR_STATUSES } from '../../../core/models/error-log.model';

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

  readonly errorLevels: ErrorLevel[] = ERROR_LEVELS;
  readonly errorSources: ErrorSource[] = ERROR_SOURCES;
  readonly errorStatuses: ErrorStatus[] = ERROR_STATUSES;

  activePeriod: 'all' | '24h' | '7d' | '30d' | 'custom' = 'all';

  onSearchChange(value: string): void {
    this.filterChange.emit({ ...this.filter, searchQuery: value });
  }

  onStartDateChange(value: string): void {
    this.activePeriod = value || this.filter.endDate ? 'custom' : 'all';
    this.filterChange.emit({ ...this.filter, startDate: value || undefined });
  }

  onEndDateChange(value: string): void {
    this.activePeriod = this.filter.startDate || value ? 'custom' : 'all';
    this.filterChange.emit({ ...this.filter, endDate: value || undefined });
  }

  selectPeriod(preset: 'all' | '24h' | '7d' | '30d'): void {
    this.activePeriod = preset;
    if (preset === 'all') {
      this.filterChange.emit({ ...this.filter, startDate: undefined, endDate: undefined });
      return;
    }

    const now = new Date();
    const hours = preset === '24h' ? 24 : preset === '7d' ? 24 * 7 : 24 * 30;
    const start = new Date(now.getTime() - hours * 3600 * 1000);
    this.filterChange.emit({
      ...this.filter,
      startDate: start.toISOString(),
      endDate: undefined
    });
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
    this.activePeriod = 'all';
    this.clearFilters.emit();
  }

  getDateInputValue(isoOrDate?: string): string {
    if (!isoOrDate) {
      return '';
    }
    return isoOrDate.slice(0, 10);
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
