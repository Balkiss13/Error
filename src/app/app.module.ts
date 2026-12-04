import { NgModule, ErrorHandler } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { SharedModule } from './shared/shared.module';
import { DashboardModule } from './features/dashboard/dashboard.module';
import { ErrorListModule } from './features/error-list/error-list.module';

import { GlobalErrorHandler } from './core/handlers/global-error.handler';
import { ErrorInterceptor } from './core/interceptors/error.interceptor';
import { ErrorDatabaseService } from './core/storage/error-database.service';
import { ErrorStoreService } from './core/services/error-store.service';
import { ErrorMonitorService } from './core/services/error-monitor.service';

@NgModule({
  declarations: [
    AppComponent
  ],
  imports: [
    BrowserModule,
    HttpClientModule,
    AppRoutingModule,
    SharedModule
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
  ],
  bootstrap: [AppComponent]
})
export class AppModule { }
