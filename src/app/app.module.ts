import { NgModule, ErrorHandler } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { SharedModule } from './shared/shared.module';

import { GlobalErrorHandler } from './core/handlers/global-error.handler';
import { ErrorInterceptor } from './core/interceptors/error.interceptor';
import { ErrorDatabaseService } from './core/storage/error-database.service';
import { ErrorStoreService } from './core/services/error-store.service';
import { ErrorMonitorService } from './core/services/error-monitor.service';
import { ERROR_API } from './core/api/error-api.token';
import { HttpErrorApiService } from './core/api/http-error-api.service';

@NgModule({
  declarations: [AppComponent],
  imports: [BrowserModule, HttpClientModule, AppRoutingModule, SharedModule],
  providers: [
    { provide: ErrorHandler, useClass: GlobalErrorHandler },
    {
      provide: HTTP_INTERCEPTORS,
      useClass: ErrorInterceptor,
      multi: true
    },
    { provide: ERROR_API, useClass: HttpErrorApiService },
    ErrorDatabaseService,
    ErrorStoreService,
    ErrorMonitorService
  ],
  bootstrap: [AppComponent]
})
export class AppModule {}
