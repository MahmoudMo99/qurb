import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowUpLeft,
  LucideBookMarked,
  LucideBookOpen,
  LucideCalendarDays,
  LucideClock3,
  LucideCompass,
  LucideHeart,
  LucideScrollText,
} from '@lucide/angular';

import { KHATMA_TOTAL_PAGES } from '../../../../core/constants/khatma';
import { KhatmaService } from '../../../../core/services/khatma';

@Component({
  selector: 'app-home-features',
  standalone: true,
  imports: [
    RouterLink,
    LucideArrowUpLeft,
    LucideBookMarked,
    LucideBookOpen,
    LucideCalendarDays,
    LucideClock3,
    LucideCompass,
    LucideHeart,
    LucideScrollText,
  ],
  templateUrl: './features-section.html',
  styleUrl: './features-section.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FeaturesSection {
  private readonly khatmaService = inject(KhatmaService);

  readonly activeKhatma = this.khatmaService.activePlan;
  readonly khatmaStorageError = this.khatmaService.storageError;
  readonly khatmaTotalPages = KHATMA_TOTAL_PAGES;

  readonly khatmaCompletedPages = computed(() => this.activeKhatma()?.completedThroughPage ?? 0);

  readonly khatmaProgressPercentage = computed(() =>
    Number(((this.khatmaCompletedPages() / this.khatmaTotalPages) * 100).toFixed(1)),
  );
}
