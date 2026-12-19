import { Injectable } from '@angular/core';

interface ApiCacheEntry<T> {
  key: string;
  data: T;
  cachedAt: string;
}

@Injectable({
  providedIn: 'root',
})
export class ApiCacheService {
  private readonly databaseName = 'qurb_api_cache';
  private readonly databaseVersion = 1;
  private readonly storeName = 'responses';

  private readonly cachePrefixes = [
    'qurb_hadith_cache_',
    'quran_sunnah_hadith_cache_',
    'qurb_azkar_cache_',
    'quran_sunnah_azkar_cache_',
    'qurb_prayer_times_cache_',
    'quran_sunnah_prayer_times_cache_',
  ] as const;

  private migrationPromise: Promise<void> | null = null;

  private databasePromise: Promise<IDBDatabase> | null = null;

  private openDatabase(): Promise<IDBDatabase> {
    if (this.databasePromise) {
      return this.databasePromise;
    }

    this.databasePromise = new Promise<IDBDatabase>((resolve, reject) => {
      let blocked = false;

      const request = indexedDB.open(this.databaseName, this.databaseVersion);

      request.onupgradeneeded = () => {
        const database = request.result;

        if (!database.objectStoreNames.contains(this.storeName)) {
          database.createObjectStore(this.storeName, {
            keyPath: 'key',
          });
        }
      };

      request.onsuccess = () => {
        const database = request.result;

        if (blocked) {
          database.close();
          return;
        }

        database.onversionchange = () => {
          database.close();
          this.databasePromise = null;
        };

        resolve(database);
      };

      request.onerror = () => {
        reject(request.error);
      };

      request.onblocked = () => {
        blocked = true;
        reject(new Error('IndexedDB connection is blocked.'));
      };
    }).catch((error) => {
      this.databasePromise = null;
      throw error;
    });

    return this.databasePromise;
  }

  async set<T>(key: string, data: T): Promise<void> {
    const database = await this.openDatabase();

    return new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(this.storeName, 'readwrite');

      const store = transaction.objectStore(this.storeName);

      const entry: ApiCacheEntry<T> = {
        key,
        data,
        cachedAt: new Date().toISOString(),
      };

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);

      store.put(entry);
    });
  }

  async get<T>(key: string): Promise<T | null> {
    const database = await this.openDatabase();

    return new Promise<T | null>((resolve, reject) => {
      const transaction = database.transaction(this.storeName, 'readonly');

      const store = transaction.objectStore(this.storeName);
      const request = store.get(key);

      request.onsuccess = () => {
        const entry = request.result as ApiCacheEntry<T> | undefined;

        resolve(entry?.data ?? null);
      };

      request.onerror = () => reject(request.error);
      transaction.onabort = () => reject(transaction.error);
    });
  }

  async remove(key: string): Promise<void> {
    const database = await this.openDatabase();

    return new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(this.storeName, 'readwrite');

      const store = transaction.objectStore(this.storeName);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);

      store.delete(key);
    });
  }

  migrateLegacyCache(): Promise<void> {
    if (!this.migrationPromise) {
      this.migrationPromise = this.runLegacyMigration().finally(() => {
        this.migrationPromise = null;
      });
    }

    return this.migrationPromise;
  }

  private async runLegacyMigration(): Promise<void> {
    const keys: string[] = [];

    try {
      for (let index = 0; index < localStorage.length; index++) {
        const key = localStorage.key(index);

        if (key && this.isApiCacheKey(key)) {
          keys.push(key);
        }
      }
    } catch {
      return;
    }

    keys.sort((first, second) => {
      return Number(second.startsWith('qurb_')) - Number(first.startsWith('qurb_'));
    });

    for (const key of keys) {
      try {
        const storedValue = localStorage.getItem(key);

        if (!storedValue) {
          continue;
        }

        const entry = JSON.parse(storedValue) as {
          cachedAt?: string;
          data?: unknown;
        };

        if (entry?.data == null) {
          continue;
        }

        const targetKey = key.replace(/^quran_sunnah_/, 'qurb_');

        await this.setIfAbsent(targetKey, entry.data, entry.cachedAt ?? new Date().toISOString());

        if (localStorage.getItem(key) === storedValue) {
          localStorage.removeItem(key);
        }
      } catch {
        continue;
      }
    }
  }

  private isApiCacheKey(key: string): boolean {
    return this.cachePrefixes.some((prefix) => key.startsWith(prefix));
  }

  private async setIfAbsent<T>(key: string, data: T, cachedAt: string): Promise<void> {
    const database = await this.openDatabase();

    return new Promise<void>((resolve, reject) => {
      const transaction = database.transaction(this.storeName, 'readwrite');

      const store = transaction.objectStore(this.storeName);
      const request = store.get(key);

      transaction.oncomplete = () => resolve();
      transaction.onerror = () => reject(transaction.error);
      transaction.onabort = () => reject(transaction.error);

      request.onsuccess = () => {
        if (request.result !== undefined) {
          return;
        }

        const entry: ApiCacheEntry<T> = {
          key,
          data,
          cachedAt,
        };

        store.put(entry);
      };
    });
  }
}
