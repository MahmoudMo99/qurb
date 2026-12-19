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

    void this.apiCache.migrateLegacyCache().catch(() => {
      // Keep the application running if cache migration fails
    });
  }
}
