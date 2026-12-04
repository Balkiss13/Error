import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ErrorListComponent } from './error-list.component';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [
    ErrorListComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
    RouterModule.forChild([
      { path: '', component: ErrorListComponent }
    ])
  ],
  exports: [
    ErrorListComponent
  ]
})
export class ErrorListModule {}
