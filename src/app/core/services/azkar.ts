import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import {
  Observable,
  catchError,
  defer,
  finalize,
  map,
  of,
  shareReplay,
  switchMap,
  tap,
  throwError,
} from 'rxjs';
import { ApiCacheService } from './api-cache.service';

import {
  AzkarApiResponse,
  AzkarCategoriesData,
  AzkarCategoryDetailsData,
} from '../models/azkar.model';

@Injectable({
  providedIn: 'root',
})
export class AzkarService {
  private readonly http = inject(HttpClient);
  private readonly apiCache = inject(ApiCacheService);
  private readonly apiUrl = 'https://api.islamic.app/v1';
  private readonly cachePrefix = 'qurb_azkar_cache';
  private readonly oldCachePrefix = 'quran_sunnah_azkar_cache';

  private categoriesRequest$: Observable<AzkarCategoriesData> | null = null;

  private readonly categoryRequests = new Map<string, Observable<AzkarCategoryDetailsData>>();

  getCategories(): Observable<AzkarCategoriesData> {
    if (this.categoriesRequest$) {
      return this.categoriesRequest$;
    }

    const cacheKey = `${this.cachePrefix}_categories`;
    const oldCacheKey = `${this.oldCachePrefix}_categories`;

    const request$ = defer(() => {
      if (!this.isOnline()) {
        return this.getCachedOrThrow<AzkarCategoriesData>(cacheKey, oldCacheKey);
      }

      return this.http.get<AzkarApiResponse<AzkarCategoriesData>>(`${this.apiUrl}/dhikr`).pipe(
        map((response) => response.data),
        tap((data) => this.saveCache(cacheKey, oldCacheKey, data)),
        catchError(() => this.getCachedOrThrow<AzkarCategoriesData>(cacheKey, oldCacheKey)),
      );
    }).pipe(
      finalize(() => {
        this.categoriesRequest$ = null;
      }),
      shareReplay({ bufferSize: 1, refCount: true }),
    );

    this.categoriesRequest$ = request$;

    return request$;
  }

  getAzkarByCategory(category: string): Observable<AzkarCategoryDetailsData> {
    const cachedRequest = this.categoryRequests.get(category);

    if (cachedRequest) {
      return cachedRequest;
    }

    const cacheKey = `${this.cachePrefix}_category_${category}`;
    const oldCacheKey = `${this.oldCachePrefix}_category_${category}`;

    const request$ = defer(() => {
      if (!this.isOnline()) {
        return this.getCachedOrThrow<AzkarCategoryDetailsData>(cacheKey, oldCacheKey);
      }

      return this.http
        .get<AzkarApiResponse<AzkarCategoryDetailsData>>(`${this.apiUrl}/dhikr/${category}`)
        .pipe(
          map((response) => response.data),
          tap((data) => this.saveCache(cacheKey, oldCacheKey, data)),
          catchError(() => this.getCachedOrThrow<AzkarCategoryDetailsData>(cacheKey, oldCacheKey)),
        );
    }).pipe(
      finalize(() => {
        this.categoryRequests.delete(category);
      }),
      shareReplay({ bufferSize: 1, refCount: true }),
    );

    this.categoryRequests.set(category, request$);

    return request$;
  }

  private isOnline(): boolean {
    return typeof navigator === 'undefined' || navigator.onLine;
  }

  private saveCache<T>(key: string, oldKey: string, data: T): void {
    void this.apiCache
      .set(key, data)
      .then(() => {
        localStorage.removeItem(key);
        localStorage.removeItem(oldKey);
      })
      .catch(() => {});
  }

  private getCachedOrThrow<T>(key: string, oldKey: string): Observable<T> {
    return defer(() => this.getCachedData<T>(key, oldKey)).pipe(
      switchMap((cachedData) => {
        if (cachedData !== null) {
          return of(cachedData);
        }

        return throwError(() => new Error('No cached azkar data available.'));
      }),
    );
  }

  private async getCachedData<T>(key: string, oldKey: string): Promise<T | null> {
    try {
      const cachedData = await this.apiCache.get<T>(key);

      if (cachedData !== null) {
        return cachedData;
      }
    } catch {}

    try {
      const storedValue = localStorage.getItem(key) ?? localStorage.getItem(oldKey);

      if (!storedValue) {
        return null;
      }

      const parsedValue = JSON.parse(storedValue) as {
        cachedAt: string;
        data: T;
      };

      return parsedValue.data ?? null;
    } catch {
      return null;
    }
  }
}
