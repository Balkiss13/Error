# Integration Guide: Explorer Error Monitor into Explorer Assistant

This document describes how to integrate the Explorer Error Monitor system into the main Explorer Assistant application.

## Overview

The Explorer Error Monitor is designed as a standalone system that can be integrated into Explorer Assistant without modifying the main application's existing code. The integration involves:

1. Copying the error monitor source code into Explorer Assistant
2. Configuring the Angular modules
3. Setting up the error handlers and interceptors
4. Adding the UI components to the application

## Step-by-Step Integration

### Step 1: Copy Source Code

Copy the following directories from `explorer-error-monitor/src/app/` to `explorer-assistant/src/app/`:

```
core/
shared/
features/error-monitor/  (rename from features/)
```

Recommended structure in Explorer Assistant:
```
explorer-assistant/src/app/
├── core/
│   ├── error-monitor/        # New: Error monitor core
│   │   ├── models/
│   │   ├── services/
│   │   ├── handlers/
│   │   ├── interceptors/
│   │   └── storage/
│   └── ...existing core modules
├── shared/
│   ├── error-monitor/        # New: Error monitor shared components
│   │   └── components/
│   └── ...existing shared modules
└── features/
    ├── error-monitor/         # New: Error monitor features
    │   ├── dashboard/
    │   ├── error-list/
    │   └── ...
    └── ...existing features
```

### Step 2: Update Imports

Update all import paths in the copied files to reflect the new structure:

**Before:**
```typescript
import { ErrorMonitorService } from '../services/error-monitor.service';
```

**After:**
```typescript
import { ErrorMonitorService } from '../../core/error-monitor/services/error-monitor.service';
```

### Step 3: Create Error Monitor Module

Create a new module file `src/app/core/error-monitor/error-monitor.module.ts`:

```typescript
import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { GlobalErrorHandler } from './handlers/global-error.handler';
import { ErrorInterceptor } from './interceptors/error.interceptor';
import { ErrorDatabaseService } from './storage/error-database.service';
import { ErrorStoreService } from './services/error-store.service';
import { ErrorMonitorService } from './services/error-monitor.service';

@NgModule({
  declarations: [],
  imports: [
    CommonModule,
    HttpClientModule
  ],
  providers: [
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    {
      provide: HTTP_INTERCEPTORS,
      useClass: ErrorInterceptor,
      multi: true
    },
    ErrorDatabaseService,
    ErrorStoreService,
    ErrorMonitorService
  ]
})
export class ErrorMonitorModule {}
```

### Step 4: Import ErrorMonitorModule in AppModule

Update `src/app/app.module.ts`:

```typescript
import { ErrorMonitorModule } from './core/error-monitor/error-monitor.module';

@NgModule({
  imports: [
    // ... existing imports
    ErrorMonitorModule
  ],
  // ...
})
export class AppModule {}
```

**Important**: The ErrorMonitorModule should be imported **after** any existing error handlers or HTTP interceptors to ensure proper error capture.

### Step 5: Add Error Monitor Routes

Add the error monitor routes to your existing routing configuration in `src/app/app-routing.module.ts` or your main routing file:

```typescript
const routes: Routes = [
  // ... existing routes
  {
    path: 'error-monitor',
    loadChildren: () => import('./features/error-monitor/error-monitor-routing.module')
      .then(m => m.ErrorMonitorRoutingModule)
  }
];
```

Create `src/app/features/error-monitor/error-monitor-routing.module.ts`:

```typescript
import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';
import { ErrorListComponent } from './error-list/error-list.component';

const routes: Routes = [
  { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
  { path: 'dashboard', component: DashboardComponent },
  { path: 'errors', component: ErrorListComponent }
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class ErrorMonitorRoutingModule {}
```

### Step 6: Add Navigation Link

Add a navigation link to your existing sidebar or navigation menu:

```html
<a routerLink="/error-monitor/dashboard" class="nav-link">
  <i class="icon">alert-circle</i>
  Error Monitor
</a>
```

### Step 7: Style Integration

The error monitor uses a dark theme with terracotta/ocre accents. To integrate with Explorer Assistant's existing theme:

**Option A: Use Error Monitor Styles As-Is**
- The error monitor styles are self-contained
- They will work alongside your existing styles
- No additional configuration needed

**Option B: Adapt to Explorer Assistant Theme**
Update the error monitor SCSS files to use Explorer Assistant's design tokens:

```scss
// Replace hardcoded colors with Explorer Assistant tokens
.error-card {
  background: var(--surface-color);  // Instead of #1e293b
  border-color: var(--border-color); // Instead of #334155
}
```

### Step 8: Configure Error Interceptor (Optional)

If you have existing HTTP interceptors or want to customize error detection:

```typescript
import { ErrorInterceptor } from './core/error-monitor/interceptors/error.interceptor';

// In your module or component
constructor(private errorInterceptor: ErrorInterceptor) {
  // Ignore specific URLs
  this.errorInterceptor.setIgnoredUrls(['/api/health', '/api/metrics']);
  
  // Ignore specific HTTP status codes
  this.errorInterceptor.setIgnoredStatuses([404]); // Don't log 404s
}
```

### Step 9: Report Business Errors

In your Explorer Assistant services, report important business events:

```typescript
import { ErrorMonitorService } from './core/error-monitor/services/error-monitor.service';

constructor(private errorMonitor: ErrorMonitorService) {}

// Example: Robot communication failure
onRobotCommunicationFailed(robotId: string, reason: string) {
  this.errorMonitor.reportBusinessError(
    'ROBOTS',
    `Communication with robot ${robotId} failed: ${reason}`,
    'WARNING',
    { robotId, reason }
  );
}
```

**Important**: This does NOT replace Explorer Assistant's existing alert rules engine. The error monitor is for technical error tracking, while the alert rules engine handles business alerts and emergency situations.

### Step 10: Test the Integration

1. Start the application
2. Navigate to the Error Monitor dashboard
3. Trigger some errors to verify capture:
   - Navigate to a non-existent route (404)
   - Call an API endpoint that returns an error
   - Throw an error in a component (for testing only)

## Configuration Options

### Disable Automatic Error Capture

If you want to manually control when errors are captured:

```typescript
// In app.module.ts
@NgModule({
  providers: [
    // Comment out or remove these lines
    // { provide: ErrorHandler, useClass: GlobalErrorHandler },
    // { provide: HTTP_INTERCEPTORS, useClass: ErrorInterceptor, multi: true }
  ]
})
```

Then manually report errors using `ErrorMonitorService`.

### Customize Error Levels

You can customize the severity of certain error types by modifying the `ErrorMonitorService` methods:

```typescript
// In error-monitor.service.ts
reportHttpError(url: string, status: number, ...) {
  let level: ErrorLevel = 'ERROR';
  
  // Customize: Treat 404 as INFO instead of WARNING
  if (status === 404) {
    level = 'INFO';
  }
  // ...
}
```

### Adjust Storage Limits

Modify the storage limit in `error-database.service.ts`:

```typescript
const MAX_ERROR_COUNT = 5000; // Default is 10,000
```

## Troubleshooting

### Errors Not Appearing in Dashboard

1. Check browser console for IndexedDB errors
2. Verify ErrorMonitorModule is imported in AppModule
3. Check that GlobalErrorHandler is properly provided
4. Verify HTTP_INTERCEPTORS includes ErrorInterceptor

### Duplicate Errors

The error monitor includes deduplication logic. If you still see duplicates:

1. Check if multiple error handlers are registered
2. Verify the deduplication keys are unique enough
3. Review the `processedErrorIds` Set in ErrorMonitorService

### Performance Issues

If the error monitor impacts performance:

1. Reduce MAX_ERROR_COUNT
2. Disable automatic error capture for non-critical errors
3. Use lazy loading for error monitor features (already configured)

### Style Conflicts

If styles conflict with Explorer Assistant:

1. Use ViewEncapsulation.ShadowDom for error monitor components
2. Prefix all error monitor CSS classes with `eem-`
3. Use CSS Modules for better isolation

## Separation of Concerns

### Technical Errors vs Business Alerts

**Explorer Error Monitor**:
- Technical errors (exceptions, HTTP failures, etc.)
- Debugging and troubleshooting
- Historical error analysis
- Developer/administrator focused

**Explorer Assistant Alert Rules**:
- Business alerts (low battery, robot offline, etc.)
- Real-time notifications
- Emergency situations
- User/explorer focused

Both systems can coexist without conflict. The error monitor can optionally log important business events, but it should not replace the alert rules engine.

## Rollback Plan

If integration causes issues:

1. Remove ErrorMonitorModule import from AppModule
2. Remove error monitor routes from routing
3. Delete the error monitor navigation link
4. Remove the copied source code directories

The main Explorer Assistant application will continue to function normally.

## Future Enhancements

After successful integration, consider:

1. Adding error monitor to the main application shell (always visible)
2. Creating custom error reports for Explorer Assistant specific errors
3. Integrating with the existing notification system
4. Adding error trends to the QG (headquarters) view
5. Exporting error logs for external analysis
