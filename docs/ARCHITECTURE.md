# Explorer Error Monitor - Architecture Documentation

## Overview

Explorer Error Monitor is an Angular 14 application (with an optional lightweight Node.js backend) for centralized error logging, persistence, and administrative diagnostics.

## Architecture Principles

- **Separation of Concerns**: Core services, handlers/interceptors, storage/API adapters, shared UI components, and lazy-loaded feature modules.
- **Reactive State**: RxJS `BehaviorSubject` streams (`errors$`, `filteredErrors$`, `statistics$`) in `ErrorStoreService`.
- **Hybrid Persistence**: Local IndexedDB (`ErrorDatabaseService`) + optional REST API synchronization (`HttpErrorApiService` via `ERROR_API` InjectionToken using `HttpBackend` to avoid interceptor loops).
- **Performance**: `ChangeDetectionStrategy.OnPush` across components and lazy-loaded routes.

## Project Structure

```
explorer-error-monitor/
├── server/
│   └── server.js                    # Zero-dependency Node.js REST API & static host
├── src/
│   └── app/
│       ├── core/
│       │   ├── api/
│       │   │   ├── error-api.token.ts
│       │   │   └── http-error-api.service.ts
│       │   ├── auth/
│       │   │   ├── auth.guard.ts
│       │   │   └── auth.service.ts
│       │   ├── handlers/
│       │   │   └── global-error.handler.ts
│       │   ├── interceptors/
│       │   │   └── error.interceptor.ts
│       │   ├── models/
│       │   │   ├── error-filter.model.ts
│       │   │   ├── error-level.model.ts
│       │   │   └── error-log.model.ts
│       │   ├── services/
│       │   │   ├── error-monitor.service.ts
│       │   │   └── error-store.service.ts
│       │   └── storage/
│       │       └── error-database.service.ts
│       ├── features/                # Lazy-loaded feature modules
│       │   ├── dashboard/
│       │   ├── error-details/
│       │   ├── error-list/
│       │   ├── login/
│       │   └── simulator/
│       ├── shared/
│       │   ├── components/
│       │   │   ├── empty-state/
│       │   │   ├── error-card/
│       │   │   ├── error-table/
│       │   │   ├── filter-bar/
│       │   │   └── severity-badge/
│       │   └── shared.module.ts
│       ├── app-routing.module.ts
│       ├── app.component.ts
│       └── app.module.ts
├── docs/
├── proxy.conf.json
├── vercel.json
└── README.md
```

## Core Data Flow

### Error Collection Flow

```
Angular / window.onerror / Promise / HttpErrorResponse / IndexedDB / SQL / Business
        │
        ▼
ErrorMonitorService (deduplication window + normalization)
        │
        ▼
ErrorStoreService (in-memory BehaviorSubject sorted newest-first)
   ├──► ErrorDatabaseService (IndexedDB: ExplorerErrorMonitorDB / error_logs)
   └──► HttpErrorApiService (optional POST /api/errors -> server/data/errors.json)
```

### IndexedDB Safety & Self-Monitoring

- `ErrorDatabaseService` awaits `dbReady` before executing any read/write request, preventing startup race conditions.
- `performAdd()` enforces `MAX_ERROR_COUNT` (10,000) before opening the `readwrite` transaction, preventing `TransactionInactiveError`.
- Failures inside `ErrorDatabaseService` emit on `databaseError$`, which `ErrorMonitorService` subscribes to and logs in memory/remote API with `skipDbPersist = true` to avoid infinite recursion.

## Security & Authentication

- Protected routes (`/dashboard`, `/errors`, `/errors/:id`, `/simulator`) require `AuthGuard`.
- `AuthService` validates against `/api/auth/login` when the Node backend is active, with local fallback validation for static deployments.
- No `innerHTML` or `eval()` is used; stack traces and JSON context are rendered safely as text inside `<pre>` blocks.
