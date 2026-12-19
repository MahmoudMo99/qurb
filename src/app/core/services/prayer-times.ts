import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, defer, map, of, switchMap, tap, throwError } from 'rxjs';

import {
  PrayerCoordinates,
  PrayerLocation,
  PrayerTimesApiResponse,
  PrayerTimesData,
} from '../models/prayer-times.model';
import { ApiCacheService } from './api-cache.service';
@Injectable({
  providedIn: 'root',
})
export class PrayerTimesService {
  private readonly http = inject(HttpClient);
  private readonly apiCache = inject(ApiCacheService);
  private readonly apiUrl = 'https://api.aladhan.com/v1';
  private readonly cachePrefix = 'qurb_prayer_times_cache';
  private readonly oldCachePrefix = 'quran_sunnah_prayer_times_cache';

  getPrayerTimesByCity(
    location: PrayerLocation,
    date: Date = new Date(),
  ): Observable<PrayerTimesData> {
    const dateString = this.formatDate(date);

    const cacheName = this.buildCacheName([
      'city',
      dateString,
      location.city,
      location.country,
      location.method,
    ]);

    const cacheKey = `${this.cachePrefix}_${cacheName}`;
    const oldCacheKey = `${this.oldCachePrefix}_${cacheName}`;

    const params = new HttpParams()
      .set('city', location.city)
      .set('country', location.country)
      .set('method', location.method.toString());

    return this.http
      .get<PrayerTimesApiResponse>(`${this.apiUrl}/timingsByCity/${dateString}`, { params })
      .pipe(
        map((response) => response.data),
        tap((data) => this.saveCache(cacheKey, oldCacheKey, data)),
        catchError(() => this.getCachedOrThrow(cacheKey, oldCacheKey)),
      );
  }

  getPrayerTimesByCoordinates(
    coordinates: PrayerCoordinates,
    date: Date = new Date(),
  ): Observable<PrayerTimesData> {
    const dateString = this.formatDate(date);
    const latitude = coordinates.latitude.toFixed(4);
    const longitude = coordinates.longitude.toFixed(4);
    const method = coordinates.method?.toString() ?? 'default';

    const cacheName = this.buildCacheName(['coordinates', dateString, latitude, longitude, method]);

    const cacheKey = `${this.cachePrefix}_${cacheName}`;
    const oldCacheKey = `${this.oldCachePrefix}_${cacheName}`;

    let params = new HttpParams()
      .set('latitude', coordinates.latitude.toString())
      .set('longitude', coordinates.longitude.toString());

    if (coordinates.method) {
      params = params.set('method', coordinates.method.toString());
    }

    return this.http
      .get<PrayerTimesApiResponse>(`${this.apiUrl}/timings/${dateString}`, { params })
      .pipe(
        map((response) => response.data),
        tap((data) => this.saveCache(cacheKey, oldCacheKey, data)),
        catchError(() => this.getCachedOrThrow(cacheKey, oldCacheKey)),
      );
  }

  private formatDate(date: Date): string {
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();

    return `${day}-${month}-${year}`;
  }

  private buildCacheName(parts: Array<string | number>): string {
    return parts
      .map((part) => {
        return String(part)
          .toLowerCase()
          .replace(/[^a-z0-9.-]+/g, '-');
      })
      .join('_');
  }

  private saveCache(key: string, oldKey: string, data: PrayerTimesData): void {
    void this.apiCache
      .set(key, data)
      .then(() => {
        localStorage.removeItem(key);
        localStorage.removeItem(oldKey);
      })
      .catch(() => {});
  }

  private getCachedOrThrow(key: string, oldKey: string): Observable<PrayerTimesData> {
    return defer(() => this.getCachedData(key, oldKey)).pipe(
      switchMap((cachedData) => {
        if (cachedData !== null) {
          return of(cachedData);
        }

        return throwError(() => new Error('No cached prayer times data available.'));
      }),
    );
  }

  private async getCachedData(key: string, oldKey: string): Promise<PrayerTimesData | null> {
    try {
      const cachedData = await this.apiCache.get<PrayerTimesData>(key);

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
        data: PrayerTimesData;
      };

      return parsedValue.data ?? null;
    } catch {
      return null;
    }
  }
}
