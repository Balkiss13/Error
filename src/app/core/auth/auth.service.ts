import { Injectable } from '@angular/core';
import { HttpBackend, HttpClient, HttpErrorResponse } from '@angular/common/http';
import { BehaviorSubject, Observable, of, throwError } from 'rxjs';
import { catchError, map, tap, timeout } from 'rxjs/operators';

export interface AuthSession {
  username: string;
  role: string;
  token: string;
  loggedInAt: string;
}

export const DEMO_ADMIN_CREDENTIALS = {
  username: 'admin@explorer.dev',
  password: 'AdminMonitor2026!'
};

const AUTH_STORAGE_KEY = 'eem_auth_session';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly http: HttpClient;
  private sessionSubject: BehaviorSubject<AuthSession | null>;
  public readonly session$: Observable<AuthSession | null>;

  constructor(httpBackend: HttpBackend) {
    this.http = new HttpClient(httpBackend);
    this.sessionSubject = new BehaviorSubject<AuthSession | null>(this.loadStoredSession());
    this.session$ = this.sessionSubject.asObservable();
  }

  isAuthenticated(): boolean {
    return this.sessionSubject.value !== null;
  }

  getCurrentUser(): AuthSession | null {
    return this.sessionSubject.value;
  }

  login(username: string, password: string): Observable<AuthSession> {
    const trimmedUser = username.trim();

    return this.http
      .post<{ token: string; user: { username: string; role: string } }>('/api/auth/login', {
        username: trimmedUser,
        password
      })
      .pipe(
        timeout(2000),
        map((res) => ({
          username: res.user.username,
          role: res.user.role,
          token: res.token,
          loggedInAt: new Date().toISOString()
        })),
        catchError((err: HttpErrorResponse) => {
          // If backend rejected credentials with 401, propagate auth failure
          if (err instanceof HttpErrorResponse && err.status === 401) {
            return throwError(() => new Error('Identifiant ou mot de passe incorrect.'));
          }

          // Static deployment fallback (when /api/auth/login is unavailable)
          if (
            trimmedUser === DEMO_ADMIN_CREDENTIALS.username &&
            password === DEMO_ADMIN_CREDENTIALS.password
          ) {
            return of({
              username: trimmedUser,
              role: 'ADMIN',
              token: `local_${Date.now()}`,
              loggedInAt: new Date().toISOString()
            });
          }

          return throwError(() => new Error('Identifiant ou mot de passe incorrect.'));
        }),
        tap((session) => this.saveSession(session))
      );
  }

  logout(): void {
    this.sessionSubject.next(null);
    if (typeof localStorage !== 'undefined') {
      localStorage.removeItem(AUTH_STORAGE_KEY);
    }
  }

  private saveSession(session: AuthSession): void {
    this.sessionSubject.next(session);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    }
  }

  private loadStoredSession(): AuthSession | null {
    if (typeof localStorage === 'undefined') {
      return null;
    }
    try {
      const raw = localStorage.getItem(AUTH_STORAGE_KEY);
      if (!raw) {
        return null;
      }
      const parsed = JSON.parse(raw) as Partial<AuthSession>;
      if (parsed && typeof parsed.username === 'string' && typeof parsed.token === 'string') {
        return parsed as AuthSession;
      }
      return null;
    } catch {
      return null;
    }
  }
}
