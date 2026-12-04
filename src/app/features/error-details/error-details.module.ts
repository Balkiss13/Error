import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SharedModule } from '../../shared/shared.module';
import { ErrorDetailsComponent } from './error-details.component';

@NgModule({
  declarations: [ErrorDetailsComponent],
  imports: [
    CommonModule,
    SharedModule,
    RouterModule.forChild([{ path: '', component: ErrorDetailsComponent }])
  ]
})
export class ErrorDetailsModule {}
