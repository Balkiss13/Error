import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SeverityBadgeComponent } from './components/severity-badge/severity-badge.component';
import { ErrorCardComponent } from './components/error-card/error-card.component';
import { FilterBarComponent } from './components/filter-bar/filter-bar.component';
import { EmptyStateComponent } from './components/empty-state/empty-state.component';
import { ErrorTableComponent } from './components/error-table/error-table.component';

@NgModule({
  declarations: [
    SeverityBadgeComponent,
    ErrorCardComponent,
    FilterBarComponent,
    EmptyStateComponent,
    ErrorTableComponent
  ],
  imports: [
    CommonModule
  ],
  exports: [
    SeverityBadgeComponent,
    ErrorCardComponent,
    FilterBarComponent,
    EmptyStateComponent,
    ErrorTableComponent
  ]
})
export class SharedModule {}
