import { Injectable } from '@angular/core';
import { Observable, from, throwError, of } from 'rxjs';
import { map, catchError, switchMap } from 'rxjs/operators';
import { ErrorLog } from '../models/error-log.model';

const DB_NAME = 'ExplorerErrorMonitorDB';
const DB_VERSION = 1;
const STORE_NAME = 'error_logs';
const MAX_ERROR_COUNT = 10000;

@Injectable({
  providedIn: 'root'
})
export class ErrorDatabaseService {
  private db: IDBDatabase | null = null;

  constructor() {
    this.initDatabase().subscribe({
      error: (err) => console.error('Failed to initialize ErrorDatabase:', err)
    });
  }

  private initDatabase(): Observable<IDBDatabase> {
    return from(this.openDatabase()).pipe(
      catchError((error) => {
        console.error('IndexedDB initialization failed:', error);
        return throwError(() => new Error('IndexedDB not available'));
      })
    );
  }

  private openDatabase(): Promise<IDBDatabase> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        this.db = request.result;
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

  private getStore(mode: IDBTransactionMode = 'readonly'): IDBObjectStore | null {
    if (!this.db) return null;
    
    const transaction = this.db.transaction([STORE_NAME], mode);
    return transaction.objectStore(STORE_NAME);
  }

  addError(errorLog: ErrorLog): Observable<ErrorLog> {
    if (!this.db) {
      return from(Promise.resolve(errorLog)).pipe(
        catchError(() => of(errorLog))
      );
    }

    return from(this.performAdd(errorLog)).pipe(
      catchError((error) => {
        console.error('Failed to add error to IndexedDB:', error);
        return of(errorLog);
      })
    );
  }

  private performAdd(errorLog: ErrorLog): Promise<ErrorLog> {
    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore('readwrite');
        if (!store) {
          reject(new Error('Store not available'));
          return;
        }

        // Check if we need to enforce max count
        this.checkAndEnforceMaxCount().then(() => {
          const request = store.add(errorLog);
          request.onsuccess = () => resolve(errorLog);
          request.onerror = () => reject(request.error);
        });
      } catch (error) {
        reject(error);
      }
    });
  }

  private checkAndEnforceMaxCount(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore('readonly');
        if (!store) {
          resolve();
          return;
        }

        const countRequest = store.count();
        countRequest.onsuccess = () => {
          if (countRequest.result > MAX_ERROR_COUNT) {
            this.deleteOldestErrors(countRequest.result - MAX_ERROR_COUNT + 100)
              .then(() => resolve())
              .catch(() => resolve());
          } else {
            resolve();
          }
        };
        countRequest.onerror = () => resolve();
      } catch (error) {
        resolve();
      }
    });
  }

  private deleteOldestErrors(countToDelete: number): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore('readwrite');
        if (!store) {
          resolve();
          return;
        }

        const index = store.index('timestamp');
        const request = index.openCursor(null, 'next');
        let deleted = 0;

        request.onsuccess = (event) => {
          const cursor = (event.target as IDBRequest).result;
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
    if (!this.db) {
      return of([]);
    }

    return from(this.performGetAll()).pipe(
      catchError((error) => {
        console.error('Failed to get errors from IndexedDB:', error);
        return of([]);
      })
    );
  }

  private performGetAll(): Promise<ErrorLog[]> {
    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore();
        if (!store) {
          resolve([]);
          return;
        }

        const request = store.getAll();
        request.onsuccess = () => resolve(request.result || []);
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  getErrorById(id: string): Observable<ErrorLog | null> {
    if (!this.db) {
      return of(null);
    }

    return from(this.performGetById(id)).pipe(
      catchError(() => of(null))
    );
  }

  private performGetById(id: string): Promise<ErrorLog | null> {
    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore();
        if (!store) {
          resolve(null);
          return;
        }

        const request = store.get(id);
        request.onsuccess = () => resolve(request.result || null);
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  updateError(errorLog: ErrorLog): Observable<ErrorLog> {
    if (!this.db) {
      return of(errorLog);
    }

    return from(this.performUpdate(errorLog)).pipe(
      catchError((error) => {
        console.error('Failed to update error in IndexedDB:', error);
        return of(errorLog);
      })
    );
  }

  private performUpdate(errorLog: ErrorLog): Promise<ErrorLog> {
    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore('readwrite');
        if (!store) {
          reject(new Error('Store not available'));
          return;
        }

        const request = store.put(errorLog);
        request.onsuccess = () => resolve(errorLog);
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  deleteError(id: string): Observable<void> {
    if (!this.db) {
      return of(void 0);
    }

    return from(this.performDelete(id)).pipe(
      catchError((error) => {
        console.error('Failed to delete error from IndexedDB:', error);
        return of(void 0);
      })
    );
  }

  private performDelete(id: string): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore('readwrite');
        if (!store) {
          resolve();
          return;
        }

        const request = store.delete(id);
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  clearAllErrors(): Observable<void> {
    if (!this.db) {
      return of(void 0);
    }

    return from(this.performClearAll()).pipe(
      catchError((error) => {
        console.error('Failed to clear errors from IndexedDB:', error);
        return of(void 0);
      })
    );
  }

  private performClearAll(): Promise<void> {
    return new Promise((resolve, reject) => {
      try {
        const store = this.getStore('readwrite');
        if (!store) {
          resolve();
          return;
        }

        const request = store.clear();
        request.onsuccess = () => resolve();
        request.onerror = () => reject(request.error);
      } catch (error) {
        reject(error);
      }
    });
  }

  isAvailable(): boolean {
    return this.db !== null;
  }
}
