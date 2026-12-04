import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { SimulatorComponent } from './simulator.component';

@NgModule({
  declarations: [SimulatorComponent],
  imports: [
    CommonModule,
    RouterModule.forChild([{ path: '', component: SimulatorComponent }])
  ]
})
export class SimulatorModule {}
