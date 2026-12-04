import { Injectable } from '@angular/core';
import { Observable, Subject, from, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { ErrorLog } from '../models/error-log.model';

const DB_NAME = 'ExplorerErrorMonitorDB';
const DB_VERSION = 1;
const STORE_NAME = 'error_logs';
const MAX_ERROR_COUNT = 10000;

export interface DatabaseErrorEvent {
  operation: string;
  error: unknown;
}

@Injectable({
  providedIn: 'root'
})
export class ErrorDatabaseService {
  private db: IDBDatabase | null = null;
  private dbReady: Promise<IDBDatabase | null>;
  private databaseErrorSubject = new Subject<DatabaseErrorEvent>();

  public readonly databaseError$: Observable<DatabaseErrorEvent> =
    this.databaseErrorSubject.asObservable();

  constructor() {
    this.dbReady = this.openDatabase().catch((error) => {
      console.error('IndexedDB initialization failed:', error);
      this.emitDatabaseError('openDatabase', error);
      return null;
    });
  }

  private emitDatabaseError(operation: string, error: unknown): void {
    this.databaseErrorSubject.next({ operation, error });
  }

  private openDatabase(): Promise<IDBDatabase> {
    if (typeof indexedDB === 'undefined') {
      return Promise.reject(new Error('IndexedDB is not supported in this environment'));
    }

    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error || new Error('IndexedDB open error'));
      request.onblocked = () => reject(new Error('IndexedDB open blocked'));
      request.onsuccess = () => {
        this.db = request.result;
        this.db.onversionchange = () => {
          this.db?.close();
          this.db = null;
        };
        resolve(request.result);
      };

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;

        if (!db.objectStoreNames.contains(STORE_NAME)) {
          const store = db.createObjectStore(STORE_NAME, { keyPath: 'id' });
          store.createIndex('timestamp', 'timestamp', { unique: false });
          store.createIndex('level', 'level', { unique: false });
          store.createIndex('status', 'status', { unique: false });
          store.createIndex('component', 'component', { unique: false });
        }
      };
    });
  }

  private async ensureDb(): Promise<IDBDatabase | null> {
    if (this.db) {
      return this.db;
    }
    return this.dbReady;
  }

  private getStore(db: IDBDatabase, mode: IDBTransactionMode = 'readonly'): IDBObjectStore {
    const transaction = db.transaction([STORE_NAME], mode);
    return transaction.objectStore(STORE_NAME);
  }

  addError(errorLog: ErrorLog): Observable<ErrorLog> {
    return from(this.performAdd(errorLog)).pipe(
      catchError((error) => {
        console.error('Failed to add error to IndexedDB:', error);
        this.emitDatabaseError('addError', error);
        return of(errorLog);
      })
    );
  }

  private async performAdd(errorLog: ErrorLog): Promise<ErrorLog> {
    const db = await this.ensureDb();
    if (!db) {
      throw new Error('IndexedDB store not available');
    }

    await this.checkAndEnforceMaxCount(db);

    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore(db, 'readwrite');
        const request = store.put(errorLog);
        request.onsuccess = () => resolve(errorLog);
        request.onerror = () => reject(request.error || new Error('IndexedDB add failed'));
      } catch (error) {
        reject(error);
      }
    });
  }

  private checkAndEnforceMaxCount(db: IDBDatabase): Promise<void> {
    return new Promise((resolve) => {
      try {
        const store = this.getStore(db, 'readonly');
        const countRequest = store.count();
        countRequest.onsuccess = () => {
          if (countRequest.result >= MAX_ERROR_COUNT) {
            this.deleteOldestErrors(db, countRequest.result - MAX_ERROR_COUNT + 100)
              .then(() => resolve())
              .catch(() => resolve());
          } else {
            resolve();
          }
        };
        countRequest.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  private deleteOldestErrors(db: IDBDatabase, countToDelete: number): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore(db, 'readwrite');
        const index = store.index('timestamp');
        const request = index.openCursor(null, 'next');
        let deleted = 0;

        request.onsuccess = (event) => {
          const cursor = (event.target as IDBRequest<IDBCursorWithValue | null>).result;
          if (cursor && deleted < countToDelete) {
            cursor.delete();
            deleted++;
            cursor.continue();
          } else {
            resolve();
          }
        };
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  getErrors(): Observable<ErrorLog[]> {
    return from(this.performGetAll()).pipe(
      catchError((error) => {
        console.error('Failed to get errors from IndexedDB:', error);
        this.emitDatabaseError('getErrors', error);
        return of([]);
      })
    );
  }

  private async performGetAll(): Promise<ErrorLog[]> {
    const db = await this.ensureDb();
    if (!db) {
      return [];
    }

    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore(db, 'readonly');
        const request = store.getAll();
        request.onsuccess = () => {
          const results: ErrorLog[] = request.result || [];
          results.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
          resolve(results);
        };
        request.onerror = () => reject(request.error || new Error('IndexedDB getAll failed'));
      } catch (error) {
        reject(error);
      }
    });
  }

  getErrorById(id: string): Observable<ErrorLog | null> {
    return from(this.performGetById(id)).pipe(
      catchError((error) => {
        this.emitDatabaseError('getErrorById', error);
        return of(null);
      })
    );
  }

  private async performGetById(id: string): Promise<ErrorLog | null> {
    const db = await this.ensureDb();
    if (!db) {
      return null;
    }

    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore(db, 'readonly');
        const request = store.get(id);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  updateError(errorLog: ErrorLog): Observable<ErrorLog> {
    return from(this.performUpdate(errorLog)).pipe(
      catchError((error) => {
        console.error('Failed to update error in IndexedDB:', error);
        this.emitDatabaseError('updateError', error);
        return of(errorLog);
      })
    );
  }

  private async performUpdate(errorLog: ErrorLog): Promise<ErrorLog> {
    const db = await this.ensureDb();
    if (!db) {
      throw new Error('IndexedDB store not available');
    }

    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore(db, 'readwrite');
        const request = store.put(errorLog);
        request.onsuccess = () => resolve(errorLog);
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  deleteError(id: string): Observable<void> {
    return from(this.performDelete(id)).pipe(
      catchError((error) => {
        console.error('Failed to delete error from IndexedDB:', error);
        this.emitDatabaseError('deleteError', error);
        return of(void 0);
      })
    );
  }

  private async performDelete(id: string): Promise<void> {
    const db = await this.ensureDb();
    if (!db) {
      return;
    }

    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore(db, 'readwrite');
        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  clearAllErrors(): Observable<void> {
    return from(this.performClearAll()).pipe(
      catchError((error) => {
        console.error('Failed to clear errors from IndexedDB:', error);
        this.emitDatabaseError('clearAllErrors', error);
        return of(void 0);
      })
    );
  }

  private async performClearAll(): Promise<void> {
    const db = await this.ensureDb();
    if (!db) {
      return;
    }

    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore(db, 'readwrite');
        const request = store.clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  reportSimulatedFailure(operation: string, reason: string): void {
    this.emitDatabaseError(operation, new Error(reason));
  }

  isAvailable(): boolean {
    return this.db !== null;
  }
}
