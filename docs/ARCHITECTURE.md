# Explorer Error Monitor - Architecture Documentation

## Overview

Explorer Error Monitor is a standalone Angular application for centralized error logging and monitoring. It provides a complete system for capturing, storing, and analyzing errors from various sources in a web application.

## Architecture Principles

- **Separation of Concerns**: Clear separation between core services, UI components, and feature modules
- **Reactive Programming**: Uses RxJS for asynchronous operations and data streams
- **Type Safety**: Strict TypeScript with no `any` types
- **Performance**: ChangeDetectionStrategy.OnPush for all components
- **Modularity**: Lazy-loaded feature modules for better initial load time

## Project Structure

```
explorer-error-monitor/
├── src/
│   ├── app/
│   │   ├── core/                  # Core business logic
│   │   │   ├── models/           # Data models and interfaces
│   │   │   ├── api/              # API abstractions (InjectionTokens)
│   │   │   ├── handlers/         # Global error handlers
│   │   │   ├── interceptors/     # HTTP interceptors
│   │   │   ├── services/         # Business services
│   │   │   ├── storage/          # IndexedDB persistence
│   │   │   └── mock/             # Mock implementations
│   │   ├── features/             # Feature modules (lazy-loaded)
│   │   │   ├── dashboard/       # Dashboard with statistics
│   │   │   ├── error-list/      # Error list with filtering
│   │   │   ├── error-details/   # Individual error details
│   │   │   ├── error-statistics/# Statistical analysis
│   │   │   └── settings/        # Application settings
│   │   ├── shared/               # Shared components
│   │   │   ├── components/      # Reusable UI components
│   │   │   └── pipes/           # Custom pipes
│   │   ├── app.config.ts         # Application configuration
│   │   ├── app.routes.ts         # Route configuration
│   │   └── app.component.ts      # Root component
│   ├── assets/                   # Static assets
│   └── styles/                   # Global styles
├── docs/                         # Documentation
└── README.md                     # Project README
```

## Core Modules

### 1. Models (`core/models/`)

#### ErrorLog Model
- **Purpose**: Defines the structure of an error log entry
- **Fields**:
  - `id`: Unique identifier
  - `timestamp`: ISO 8601 date/time
  - `level`: INFO | WARNING | ERROR | CRITICAL
  - `component`: Component where error occurred
  - `source`: ANGULAR | JAVASCRIPT | HTTP | INDEXEDDB | BUSINESS | NETWORK
  - `message`: Descriptive error message
  - `status`: NEW | INVESTIGATING | RESOLVED
  - Optional: stackTrace, fileName, lineNumber, httpStatus, etc.

#### ErrorLevel Model
- **Purpose**: Type-safe error level definitions
- **Utilities**:
  - `getErrorLevelColor()`: Returns color for UI
  - `getErrorLevelIcon()`: Returns icon name

#### ErrorFilter Model
- **Purpose**: Filtering and search criteria
- **Fields**: searchQuery, levels, sources, statuses, components, date ranges

### 2. Services (`core/services/`)

#### ErrorMonitorService
- **Purpose**: Centralized error collection service
- **Responsibilities**:
  - Receives errors from all sources
  - Prevents duplicate error logging
  - Delegates to ErrorStore for persistence
- **Methods**:
  - `report(dto)`: Generic error reporting
  - `reportAngularError()`: Angular-specific errors
  - `reportJavaScriptError()`: JavaScript errors
  - `reportHttpError()`: HTTP errors
  - `reportNetworkError()`: Network errors
  - `reportIndexedDBError()`: IndexedDB errors
  - `reportBusinessError()`: Business logic errors

#### ErrorStoreService
- **Purpose**: State management using RxJS BehaviorSubjects
- **Responsibilities**:
  - Manages error list state
  - Provides filtered error streams
  - Calculates statistics
  - Handles CRUD operations
- **Streams**:
  - `errors$`: All errors
  - `filteredErrors$`: Filtered errors
  - `statistics$`: Error statistics
  - `loading$`: Loading state
  - `filter$`: Current filter state

#### ErrorDatabaseService
- **Purpose**: IndexedDB persistence layer
- **Responsibilities**:
  - Initialize IndexedDB database
  - CRUD operations on error logs
  - Automatic cleanup (max 10,000 errors)
  - Graceful degradation if IndexedDB unavailable
- **Database**: `ExplorerErrorMonitorDB`, version 1
- **Store**: `error_logs` with indexes on timestamp, level, status, component

### 3. Handlers (`core/handlers/`)

#### GlobalErrorHandler
- **Purpose**: Angular ErrorHandler implementation
- **Responsibilities**:
  - Catches unhandled Angular exceptions
  - Sets up JavaScript error handlers (window.onerror, unhandledrejection)
  - Prevents duplicate error reporting

### 4. Interceptors (`core/interceptors/`)

#### ErrorInterceptor
- **Purpose**: HTTP error detection
- **Responsibilities**:
  - Intercepts all HTTP requests/responses
  - Detects HTTP 4xx, 5xx errors
  - Detects network errors and timeouts
  - Configurable ignored URLs and status codes

### 5. Storage (`core/storage/`)

#### ErrorDatabaseService
- See Services section above

## Feature Modules

### Dashboard Module
- **Purpose**: Overview of error statistics
- **Components**:
  - `DashboardComponent`: Main dashboard view
- **Features**:
  - Statistics cards (total, unresolved, 24h, 7d)
  - Error level distribution visualization
  - Recent errors table

### ErrorList Module
- **Purpose**: Browse and filter all errors
- **Components**:
  - `ErrorListComponent`: Main list view
- **Features**:
  - Advanced filtering (level, source, status, component)
  - Search functionality
  - Error table with sorting

## Shared Components

### SeverityBadge
- Displays error level with color and icon
- Configurable size (small, medium, large)

### ErrorCard
- Card display of error information
- Shows level, message, component, source, status, relative time
- Clickable for navigation

### FilterBar
- Advanced filtering interface
- Toggle-based filters for levels, sources, statuses, components
- Search input
- Clear all button

### EmptyState
- Placeholder when no data is available
- Configurable title, message, and icon

### ErrorTable
- Tabular display of errors
- Sortable columns
- Row click events

## Data Flow

### Error Collection Flow

```
Error Source → ErrorMonitorService → ErrorStoreService → ErrorDatabaseService → IndexedDB
                    ↓
              ErrorStore (state)
                    ↓
              UI Components (via observables)
```

### Error Filtering Flow

```
User Filter Input → FilterBar Component → ErrorStoreService
                                            ↓
                                    Apply Filter Logic
                                            ↓
                                    filteredErrors$ Observable
                                            ↓
                                    UI Components
```

## Error Sources

### Angular Errors
- Captured via `GlobalErrorHandler`
- Unhandled exceptions in Angular components/services
- Includes stack trace and component context

### JavaScript Errors
- Captured via `window.onerror`
- Global JavaScript errors
- Includes file name, line number, column number

### Promise Rejections
- Captured via `window.onunhandledrejection`
- Unhandled promise rejections
- Includes rejection reason

### HTTP Errors
- Captured via `ErrorInterceptor`
- HTTP 4xx and 5xx responses
- Network errors and timeouts
- Includes URL, method, status code

### IndexedDB Errors
- Captured in ErrorDatabaseService
- Database operation failures
- Transaction errors
- Quota exceeded errors

### Business Errors
- Explicit reporting via ErrorMonitorService
- Application-specific errors
- Custom context and severity

## Persistence Strategy

### IndexedDB
- **Database Name**: `ExplorerErrorMonitorDB`
- **Version**: 1
- **Object Store**: `error_logs`
- **Indexes**:
  - `timestamp`: For time-based queries
  - `level`: For filtering by severity
  - `status`: For filtering by resolution status
  - `component`: For filtering by component

### Retention Policy
- **Maximum Errors**: 10,000
- **Cleanup Strategy**: Delete oldest errors when limit exceeded
- **Automatic Cleanup**: Triggered on each new error insertion

### Fallback Strategy
- If IndexedDB is unavailable, errors are stored in memory only
- UI continues to function with current session data
- No errors are thrown to prevent cascading failures

## Performance Considerations

### Change Detection
- All components use `ChangeDetectionStrategy.OnPush`
- Reduces unnecessary change detection cycles
- Improves rendering performance

### Lazy Loading
- Feature modules are lazy-loaded via router
- Reduces initial bundle size
- Improves initial load time

### RxJS Operators
- Uses `takeUntil` pattern for subscription cleanup
- Prevents memory leaks
- Proper unsubscription in ngOnDestroy

### IndexedDB Optimization
- Uses indexes for common queries
- Batch operations where possible
- Asynchronous operations to avoid blocking UI

## Security Considerations

### XSS Prevention
- No use of `innerHTML` or `eval()`
- Angular's built-in sanitization for all user input
- Stack traces displayed as text, not HTML

### Data Privacy
- All data stored locally in IndexedDB
- No data sent to external servers
- User has full control over their data

### Error Context
- Sensitive information (passwords, tokens) should not be logged
- Stack traces may contain file paths (acceptable for client-side apps)

## Integration Points

### For Integration into Explorer Assistant

See `INTEGRATION-EXPLORER-ASSISTANT.md` for detailed integration instructions.

### API Abstraction
- `ERROR_API` InjectionToken allows for custom implementations
- Mock implementation available for testing
- Can be replaced with backend API in future versions

## Testing Strategy

### Unit Tests
- Service layer logic
- Component logic
- Model validation
- Filter logic

### Integration Tests
- Service interactions
- IndexedDB operations
- Error flow from source to storage

### E2E Tests
- User flows (dashboard navigation, filtering)
- Error reporting
- Persistence across page reloads

## Future Enhancements

### Potential Features
- Export errors to JSON/CSV
- Error grouping and deduplication
- Real-time error notifications
- Backend synchronization
- Advanced analytics and trends
- Error alerting rules
- Integration with external monitoring services

### Technical Improvements
- Angular Signals for state management (when stable in Angular 14+)
- Web Workers for heavy computations
- Service Worker for offline support
- IndexedDB schema migrations
