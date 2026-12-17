import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { LucideArrowLeft, LucideBookOpen, LucideClock3, LucideFlag } from '@lucide/angular';

import { QuranBookmarkService } from '../../../../core/services/quran-bookmark';

export interface HomeHeroPrayer {
  name: string;
  time: string;
}

@Component({
  selector: 'app-home-hero',
  standalone: true,
  imports: [RouterLink, LucideArrowLeft, LucideBookOpen, LucideClock3, LucideFlag],
  templateUrl: './hero.html',
  styleUrl: './hero.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeHero {
  private readonly quranBookmarkService = inject(QuranBookmarkService);

  readonly prayer = input<HomeHeroPrayer | null>(null);
  readonly prayerLoading = input(false);
  readonly locationLabel = input('');

  readonly readingBookmark = this.quranBookmarkService.bookmark;
}
