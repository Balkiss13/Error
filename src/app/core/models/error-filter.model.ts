import { ErrorLevel } from './error-level.model';
import { ErrorSource, ErrorStatus } from './error-log.model';

export interface ErrorFilter {
  searchQuery?: string;
  levels?: ErrorLevel[];
  sources?: ErrorSource[];
  statuses?: ErrorStatus[];
  components?: string[];
  startDate?: string; // ISO 8601
  endDate?: string; // ISO 8601
  minLevel?: ErrorLevel;
}

export interface FilterOptions {
  availableLevels: ErrorLevel[];
  availableSources: ErrorSource[];
  availableStatuses: ErrorStatus[];
  availableComponents: string[];
}

export function createDefaultFilter(): ErrorFilter {
  return {
    searchQuery: '',
    levels: [],
    sources: [],
    statuses: [],
    components: []
  };
}

export function isFilterActive(filter: ErrorFilter): boolean {
  return !!(
    filter.searchQuery ||
    (filter.levels && filter.levels.length > 0) ||
    (filter.sources && filter.sources.length > 0) ||
    (filter.statuses && filter.statuses.length > 0) ||
    (filter.components && filter.components.length > 0) ||
    filter.startDate ||
    filter.endDate
  );
}
