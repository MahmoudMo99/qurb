import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { PwaUpdateNotice } from './core/components/pwa-update-notice/pwa-update-notice';
import { Layout } from './core/layout/layout';
import { ApiCacheService } from './core/services/api-cache.service';
import { PwaUpdateService } from './core/services/pwa-update';
@Component({
  selector: 'app-root',
  imports: [Layout, PwaUpdateNotice],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  private readonly pwaUpdateService = inject(PwaUpdateService);
  private readonly apiCache = inject(ApiCacheService);

  constructor() {
    this.pwaUpdateService.init();
    this.runStorageDiagnostics();

    void this.apiCache.migrateLegacyCache().catch(() => {});
  }

  private runStorageDiagnostics(): void {
    const params = new URLSearchParams(window.location.search);

    if (params.get('storage-debug') !== '1') {
      return;
    }

    let totalSize = 0;
    let hadithSize = 0;
    let azkarSize = 0;
    let prayerTimesSize = 0;
    let otherSize = 0;
    let keysCount = 0;
    let storageStatus = 'OK';

    try {
      keysCount = localStorage.length;

      for (let i = 0; i < keysCount; i++) {
        const key = localStorage.key(i);

        if (!key) {
          continue;
        }

        const value = localStorage.getItem(key) ?? '';
        const size = (key.length + value.length) * 2;

        totalSize += size;

        if (key.startsWith('qurb_hadith_cache_') || key.startsWith('quran_sunnah_hadith_cache_')) {
          hadithSize += size;
        } else if (
          key.startsWith('qurb_azkar_cache_') ||
          key.startsWith('quran_sunnah_azkar_cache_')
        ) {
          azkarSize += size;
        } else if (
          key.startsWith('qurb_prayer_times_cache_') ||
          key.startsWith('quran_sunnah_prayer_times_cache_')
        ) {
          prayerTimesSize += size;
        } else {
          otherSize += size;
        }
      }

      const testKey = `__qurb_storage_test_${Date.now()}__`;

      localStorage.setItem(testKey, 'test');
      localStorage.removeItem(testKey);
    } catch (error) {
      storageStatus = error instanceof Error ? `${error.name}: ${error.message}` : String(error);
    }

    const toMB = (bytes: number): string => `${(bytes / 1024 / 1024).toFixed(3)} MB`;

    window.alert(
      [
        'Qurb Storage Diagnostics',
        '',
        `Storage status: ${storageStatus}`,
        `Total keys: ${keysCount}`,
        `Total size: ${toMB(totalSize)}`,
        '',
        `Hadith cache: ${toMB(hadithSize)}`,
        `Azkar cache: ${toMB(azkarSize)}`,
        `Prayer times cache: ${toMB(prayerTimesSize)}`,
        `Other data: ${toMB(otherSize)}`,
      ].join('\n'),
    );
  }
}
