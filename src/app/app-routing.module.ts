import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './core/auth/auth.guard';

const routes: Routes = [
  { path: '', redirectTo: '/dashboard', pathMatch: 'full' },
  {
    path: 'login',
    loadChildren: () => import('./features/login/login.module').then((m) => m.LoginModule)
  },
  {
    path: 'dashboard',
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./features/dashboard/dashboard.module').then((m) => m.DashboardModule)
  },
  {
    path: 'errors',
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./features/error-list/error-list.module').then((m) => m.ErrorListModule)
  },
  {
    path: 'errors/:id',
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./features/error-details/error-details.module').then((m) => m.ErrorDetailsModule)
  },
  {
    path: 'simulator',
    canActivate: [AuthGuard],
    loadChildren: () =>
      import('./features/simulator/simulator.module').then((m) => m.SimulatorModule)
  },
  { path: '**', redirectTo: '/dashboard' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule {}
