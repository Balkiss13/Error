import { Component, ChangeDetectionStrategy, ChangeDetectorRef } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { ErrorMonitorService } from '../../core/services/error-monitor.service';
import { ErrorStoreService } from '../../core/services/error-store.service';
import { ErrorDatabaseService } from '../../core/storage/error-database.service';

@Component({
  selector: 'eem-simulator',
  templateUrl: './simulator.component.html',
  styleUrls: ['./simulator.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class SimulatorComponent {
  lastTriggered = '';
  errorsCount$ = this.errorStore.errors$;

  constructor(
    private http: HttpClient,
    private router: Router,
    private errorMonitor: ErrorMonitorService,
    private errorStore: ErrorStoreService,
    private databaseService: ErrorDatabaseService,
    private cdr: ChangeDetectorRef
  ) {}

  triggerAngularError(): void {
    this.setFeedback('Erreur Angular déclenchée (capturée par GlobalErrorHandler).');
    throw new Error('Simulated Angular component runtime exception in SimulatorComponent');
  }

  triggerJavaScriptError(): void {
    this.setFeedback('Erreur JavaScript globale déclenchée (capturée par window.onerror).');
    setTimeout(() => {
      throw new Error('Simulated global JavaScript ReferenceError in async callback');
    }, 0);
  }

  triggerPromiseRejection(): void {
    this.setFeedback('Rejet de promesse non géré déclenché (capturé par onunhandledrejection).');
    Promise.reject(new Error('Simulated unhandled Promise rejection while syncing telemetry'));
  }

  triggerHttpServerError(): void {
    this.http.get('/api/test/server-error').subscribe({
      error: (err) => {
        if (err.status === 404 || err.status === 0) {
          this.errorMonitor.reportHttpError(
            '/api/missions/dispatch',
            500,
            'Internal Server Error',
            'POST',
            'Simulated backend worker crash (fallback static mode)'
          );
        }
        this.setFeedback('Erreur HTTP / Serveur enregistrée via ErrorInterceptor.');
      }
    });
  }

  triggerSqlError(): void {
    this.http.get('/api/test/sql-error').subscribe({
      error: (err) => {
        if (err.status !== 500) {
          this.errorMonitor.reportSqlError(
            'SELECT id, robot_id, telemetry FROM robot_missions WHERE active = true;',
            'relation "robot_missions" does not exist (SQLSTATE 42P01)',
            'PostgreSQL',
            'CRITICAL',
            { mode: 'static-fallback' }
          );
        }
        this.setFeedback('Erreur requête SQL enregistrée (source SQL, niveau CRITICAL).');
      }
    });
  }

  triggerNetworkError(): void {
    this.http.get('http://127.0.0.1:59999/unreachable-endpoint').subscribe({
      error: () => {
        this.setFeedback('Erreur réseau (status 0) capturée via ErrorInterceptor.');
      }
    });
  }

  triggerIndexedDbError(): void {
    this.databaseService.reportSimulatedFailure(
      'writeTransaction',
      'QuotaExceededError: Simulated IndexedDB persistence failure'
    );
    this.setFeedback('Erreur base de données IndexedDB remontée vers ErrorMonitorService.');
  }

  triggerBusinessWarning(): void {
    this.errorMonitor.reportBusinessError(
      'RobotFleetService',
      'Communication avec le robot QrX16-07 interrompue pendant 30 secondes',
      'WARNING',
      { robotId: 'QrX16-07', batteryLevel: 14 }
    );
    this.setFeedback('Erreur métier WARNING enregistrée.');
  }

  triggerBusinessInfo(): void {
    this.errorMonitor.reportBusinessError(
      'SchedulerService',
      'Reprise automatique du flux de télémétrie après micro-coupure',
      'INFO',
      { retryCount: 2 }
    );
    this.setFeedback('Événement métier INFO enregistré.');
  }

  loadDemoDataset(): void {
    this.errorStore.seedDemoErrors();
    this.setFeedback('Jeu de données multi-jours (derniers 7 jours) chargé.');
  }

  goToErrorLog(): void {
    this.router.navigate(['/errors']);
  }

  private setFeedback(message: string): void {
    this.lastTriggered = `${new Date().toLocaleTimeString('fr-FR')} — ${message}`;
    this.cdr.markForCheck();
  }
}
