import { ViewportScroller } from '@angular/common';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  HostListener,
  inject,
  Injector,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import {
  LucideArrowRight,
  LucideBookmark,
  LucideBookOpen,
  LucideChevronLeft,
  LucideChevronRight,
  LucideCopy,
  LucideFlag,
  LucideList,
  LucideMinus,
  LucidePlus,
  LucideRotateCcw,
  LucideX,
} from '@lucide/angular';

import {
  catchError,
  distinctUntilChanged,
  forkJoin,
  map,
  of,
  switchMap,
  tap,
  type Subscription,
} from 'rxjs';

import { HotToastService } from '@ngxpert/hot-toast';
import { KHATMA_TOTAL_PAGES } from '../../../../core/constants/khatma';
import { FavoriteItem } from '../../../../core/models/favorite.model';
import {
  OfficialQuranAyah,
  QuranAyah,
  QuranSurah,
  QuranSurahDetails,
  SelectedQuranAyah,
} from '../../../../core/models/quran.model';
import { FavoritesService } from '../../../../core/services/favorites';
import { FocusModeService } from '../../../../core/services/focus-mode';
import { KhatmaService } from '../../../../core/services/khatma';
import { QuranService } from '../../../../core/services/quran';
import { QuranBookmarkService } from '../../../../core/services/quran-bookmark';
import { TafsirService } from '../../../../core/services/tafsir';
import { createAyahFavoriteItem } from '../../../../core/utils/ayah-favorite';
import { getLocalDateKey } from '../../../../core/utils/khatma-date';
import { FavoriteButton } from '../../../../shared/components/favorite-button/favorite-button';
import { PageState } from '../../../../shared/components/page-state/page-state';
import { SkeletonCard } from '../../../../shared/components/skeleton-card/skeleton-card';

type ReadingMode = 'surah' | 'mushaf';
type MushafIndexTab = 'surahs' | 'juz';

interface TafsirPart {
  text: string;
  isQuran: boolean;
}

@Component({
  selector: 'app-surah-details',
  imports: [
    RouterLink,
    PageState,
    SkeletonCard,
    FavoriteButton,
    LucideArrowRight,
    LucideBookOpen,
    LucideChevronLeft,
    LucideChevronRight,
    LucideList,
    LucideMinus,
    LucidePlus,
    LucideRotateCcw,
    LucideBookmark,
    LucideCopy,
    LucideX,
    LucideFlag,
  ],
  templateUrl: './surah-details.html',
  styleUrl: './surah-details.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SurahDetails implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  readonly isKhatmaReading = this.route.snapshot.data['khatmaReading'] === true;

  private readonly khatmaService = this.isKhatmaReading ? inject(KhatmaService) : null;

  private khatmaReaderSubscription: Subscription | null = null;
  private readonly khatmaPlanId = signal<string | null>(null);

  readonly khatmaTotalPages = KHATMA_TOTAL_PAGES;
  readonly khatmaCompleted = signal(false);

  readonly khatmaStorageError = computed(() => this.khatmaService?.storageError() ?? '');

  readonly khatmaPlan = computed(() => {
    const plan = this.khatmaService?.activePlan();

    return plan && plan.id === this.khatmaPlanId() ? plan : null;
  });

  readonly khatmaCompletedPages = computed(() =>
    this.khatmaCompleted() ? this.khatmaTotalPages : (this.khatmaPlan()?.completedThroughPage ?? 0),
  );

  readonly khatmaNextPage = computed(() => {
    const plan = this.khatmaPlan();

    return plan ? plan.completedThroughPage + 1 : null;
  });

  readonly khatmaProgressPercentage = computed(
    () => (this.khatmaCompletedPages() / this.khatmaTotalPages) * 100,
  );

  private readonly quranService = inject(QuranService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly viewportScroller = inject(ViewportScroller);
  private readonly focusModeService = inject(FocusModeService);
  private readonly toastService = inject(HotToastService);
  private readonly favoritesService = inject(FavoritesService);
  private readonly injector = inject(Injector);
  private readonly quranBookmarkService = inject(QuranBookmarkService);

  private readonly lastReadStorageKey = 'qurb_last_read_surah';
  private readonly oldLastReadStorageKey = 'quran_sunnah_last_read_surah';
  private readonly fontSizeStorageKey = 'qurb_reading_font_size';
  private readonly oldFontSizeStorageKey = 'quran_sunnah_reading_font_size';
  private readonly readingModeStorageKey = 'qurb_quran_reading_mode';
  private readonly mushafPageStoragePrefix = 'qurb_mushaf_page_surah_';
  private readonly focusTapMoveThreshold = 12;

  private focusControlsTimeoutId: ReturnType<typeof setTimeout> | null = null;

  private focusPointerStart: { x: number; y: number } | null = null;

  readonly surah = signal<QuranSurahDetails | null>(null);
  readonly allSurahs = signal<QuranSurah[]>([]);
  readonly currentSurahNumber = signal(0);
  readonly fontSizeLevel = signal(this.getStoredFontSizeLevel());

  readonly readingMode = signal<ReadingMode>(
    this.isKhatmaReading ? 'mushaf' : this.getStoredReadingMode(),
  );

  readonly currentMushafPage = signal(0);
  readonly isMushafIndexOpen = signal(false);
  readonly mushafIndexTab = signal<MushafIndexTab>('surahs');
  readonly mushafIndexSearch = signal('');
  readonly isLoading = signal(true);
  readonly errorMessage = signal('');
  readonly requestedAyahNumber = signal<number | null>(null);

  private pendingAyahNavigation = false;

  readonly isFocusMode = this.focusModeService.isEnabled;
  readonly isFocusControlsVisible = signal(false);

  readonly selectedAyah = signal<SelectedQuranAyah | null>(null);

  private readonly tafsirService = inject(TafsirService);

  readonly isTafsirOpen = signal(false);
  readonly isTafsirLoading = signal(false);
  readonly tafsirError = signal('');
  readonly tafsirText = signal('');

  readonly tafsirAyah = signal<SelectedQuranAyah | null>(null);

  private tafsirRequestId = 0;

  openAyahTafsir(): void {
    const ayah = this.selectedAyah();

    if (!ayah) return;

    const requestId = ++this.tafsirRequestId;

    this.tafsirAyah.set({ ...ayah });
    this.tafsirText.set('');
    this.tafsirError.set('');
    this.isTafsirLoading.set(true);
    this.isTafsirOpen.set(true);

    this.tafsirService
      .getAyahTafsir(ayah.surahNumber, ayah.ayahNumber)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (text) => {
          if (requestId !== this.tafsirRequestId) return;

          this.tafsirText.set(text);
          this.isTafsirLoading.set(false);
        },
        error: () => {
          if (requestId !== this.tafsirRequestId) return;

          this.tafsirError.set('تعذّر تحميل التفسير. حاول مرة أخرى.');
          this.isTafsirLoading.set(false);
        },
      });
  }

  closeAyahTafsir(): void {
    ++this.tafsirRequestId;

    this.isTafsirOpen.set(false);
    this.isTafsirLoading.set(false);
    this.tafsirAyah.set(null);
  }

  retryAyahTafsir(): void {
    const ayah = this.tafsirAyah();

    if (!ayah) return;

    this.selectedAyah.set(ayah);
    this.openAyahTafsir();
  }

  readonly isSelectedAyahSaved = computed(() => {
    const ayah = this.selectedAyah();

    if (!ayah) return false;

    return this.favoritesService.isFavorite(
      this.getAyahFavoriteId(ayah.surahNumber, ayah.ayahNumber),
    );
  });

  readonly isSelectedAyahBookmarked = computed(() => {
    const ayah = this.selectedAyah();

    if (!ayah) return false;

    return this.quranBookmarkService.isBookmarked(ayah.surahNumber, ayah.ayahNumber);
  });

  private getAyahFavoriteId(surahNumber: number, ayahNumber: number): string {
    return `ayah-${surahNumber}-${ayahNumber}`;
  }

  readonly tafsirParts = computed<TafsirPart[]>(() => {
    const raw = this.tafsirText();

    if (!raw) return [];

    const parts: TafsirPart[] = [];

    const regex = /<span\s+class=['"]aya['"]\s*>([\s\S]*?)<\/span>/gi;

    let lastIndex = 0;

    for (const match of raw.matchAll(regex)) {
      const index = match.index ?? 0;

      if (index > lastIndex) {
        parts.push({
          text: raw.slice(lastIndex, index),
          isQuran: false,
        });
      }

      parts.push({
        text: match[1],
        isQuran: true,
      });

      lastIndex = index + match[0].length;
    }

    if (lastIndex < raw.length) {
      parts.push({
        text: raw.slice(lastIndex),
        isQuran: false,
      });
    }

    return parts;
  });

  readonly canRetry = computed(() => {
    if (this.isKhatmaReading) return true;

    const surahNumber = this.currentSurahNumber();

    return surahNumber >= 1 && surahNumber <= 114;
  });

  readonly displayAyahs = computed(() => {
    const currentSurah = this.surah();

    if (!currentSurah) {
      return [];
    }

    return this.prepareAyahs(currentSurah.ayahs, currentSurah.number);
  });

  readonly isOfficialQuran = signal(true);
  readonly officialMushafAyahs = signal<OfficialQuranAyah[]>([]);

  readonly mushafPages = computed(() => {
    if (!this.officialMushafAyahs().length) {
      return [];
    }

    return Array.from({ length: 604 }, (_, index) => index + 1);
  });

  readonly mushafSurahOptions = computed(() => {
    const firstPages = new Map<number, { number: number; name: string; page: number }>();

    for (const ayah of this.officialMushafAyahs()) {
      if (!firstPages.has(ayah.sura_no)) {
        firstPages.set(ayah.sura_no, {
          number: ayah.sura_no,
          name: ayah.sura_name_ar,
          page: ayah.page,
        });
      }
    }

    return [...firstPages.values()].sort((a, b) => a.number - b.number);
  });

  readonly currentMushafLocation = computed(() => {
    const firstAyah = this.officialMushafAyahs().find(
      (ayah) => ayah.page === this.currentMushafPage(),
    );

    return firstAyah ? { surah: firstAyah.sura_no, juz: firstAyah.jozz } : null;
  });

  readonly filteredMushafSurahs = computed(() => {
    const search = this.normalizeArabic(this.mushafIndexSearch()).replace(/\s+/g, '');

    if (!search) return this.mushafSurahOptions();

    return this.mushafSurahOptions().filter(
      (item) =>
        this.normalizeArabic(item.name).replace(/\s+/g, '').includes(search) ||
        String(item.number).includes(search),
    );
  });

  readonly mushafJuzOptions = computed(() => {
    const firstPages = new Map<number, number>();

    for (const ayah of this.officialMushafAyahs()) {
      if (!firstPages.has(ayah.jozz)) {
        firstPages.set(ayah.jozz, ayah.page);
      }
    }

    return [...firstPages.entries()]
      .sort(([a], [b]) => a - b)
      .map(([number, page]) => ({ number, page }));
  });

  readonly firstMushafPage = computed(() => {
    return this.mushafPages()[0] ?? null;
  });

  readonly lastMushafPage = computed(() => {
    const pages = this.mushafPages();

    return pages[pages.length - 1] ?? null;
  });

  readonly surahPageRange = computed(() => {
    const ayahs = this.surah()?.ayahs;

    if (!ayahs?.length) return null;

    return {
      first: ayahs[0].page,
      last: ayahs[ayahs.length - 1].page,
    };
  });

  readonly totalMushafPages = computed(() => {
    return this.mushafPages().length;
  });

  readonly currentMushafPageIndex = computed(() => {
    const currentPage = this.currentMushafPage();
    const pageIndex = this.mushafPages().indexOf(currentPage);

    if (pageIndex === -1) {
      return 0;
    }

    return pageIndex + 1;
  });

  readonly currentMushafPageAyahs = computed(() => {
    return this.officialCurrentPageAyahs();
  });

  readonly officialCurrentPageAyahs = computed(() => {
    const page = this.currentMushafPage();

    if (!page) {
      return [];
    }

    return this.officialMushafAyahs()
      .filter((ayah) => ayah.page === page)
      .map((ayah) => ({
        number: ayah.id,
        text: ayah.aya_text_unicode,
        numberInSurah: ayah.aya_no,
        surahNumber: ayah.sura_no,
        juz: ayah.jozz,
        page: ayah.page,
      }));
  });

  readonly currentMushafPageInfo = computed(() => {
    const page = this.currentMushafPage();

    const pageAyahs = this.officialMushafAyahs().filter((ayah) => ayah.page === page);

    if (!pageAyahs.length) {
      return null;
    }

    const surahNames = [...new Set(pageAyahs.map((ayah) => ayah.sura_name_ar))];

    return {
      page,
      juz: pageAyahs[0].jozz,
      surahNames,
      ayahCount: pageAyahs.length,
    };
  });

  readonly favoriteTargetSurah = computed<QuranSurah | null>(() => {
    const currentSurah = this.surah();

    if (!currentSurah) {
      return null;
    }

    if (this.readingMode() === 'surah') {
      return currentSurah;
    }

    const firstAyah = this.officialMushafAyahs().find(
      (ayah) => ayah.page === this.currentMushafPage(),
    );

    if (!firstAyah) {
      return null;
    }

    if (firstAyah.sura_no === currentSurah.number) {
      return currentSurah;
    }

    return this.allSurahs().find((surah) => surah.number === firstAyah.sura_no) ?? null;
  });

  readonly mushafSurahStarts = computed(() => {
    const currentPage = this.currentMushafPage();

    return this.officialMushafAyahs()
      .filter((ayah) => ayah.page === currentPage && ayah.aya_no === 1)
      .map((ayah) => ({
        ayahId: ayah.id,
        surahNumber: ayah.sura_no,
        surahName: ayah.sura_name_ar,
        showBasmalah: ayah.sura_no !== 1 && ayah.sura_no !== 9,
      }));
  });

  getMushafSurahStart(ayahId: number) {
    return this.mushafSurahStarts().find((start) => start.ayahId === ayahId) ?? null;
  }

  readonly shouldShowBasmalahInView = computed(() => {
    const currentSurah = this.surah();

    if (!currentSurah) {
      return false;
    }

    if (this.readingMode() === 'surah') {
      return currentSurah.number !== 1 && currentSurah.number !== 9;
    }

    const pageAyahs = this.officialMushafAyahs().filter(
      (ayah) => ayah.page === this.currentMushafPage(),
    );

    const firstAyah = pageAyahs[0];

    if (!firstAyah) {
      return false;
    }

    return firstAyah.aya_no === 1 && firstAyah.sura_no !== 1 && firstAyah.sura_no !== 9;
  });

  readonly previousSurahNumber = computed(() => {
    const currentSurah = this.surah();

    if (!currentSurah || currentSurah.number <= 1) {
      return null;
    }

    return currentSurah.number - 1;
  });

  readonly nextSurahNumber = computed(() => {
    const currentSurah = this.surah();

    if (!currentSurah || currentSurah.number >= 114) {
      return null;
    }

    return currentSurah.number + 1;
  });

  readonly canGoToPreviousMushafPage = computed(() => {
    return this.currentMushafPageIndex() > 1;
  });

  readonly canGoToNextMushafPage = computed(() => {
    return this.currentMushafPageIndex() < this.totalMushafPages();
  });

  readonly isCurrentKhatmaPageCompleted = computed(() => {
    const page = this.currentMushafPage();

    return this.isKhatmaReading && page > 0 && page <= this.khatmaCompletedPages();
  });

  readonly canRecordKhatmaPage = computed(() => {
    const nextPage = this.khatmaNextPage();

    return (
      this.isKhatmaReading &&
      !this.isLoading() &&
      !this.errorMessage() &&
      !this.khatmaStorageError() &&
      nextPage !== null &&
      this.currentMushafPage() === nextPage &&
      this.officialCurrentPageAyahs().length > 0
    );
  });

  constructor() {
    effect(() => {
      const surah = this.surah();
      const requestedAyah = this.requestedAyahNumber();
      const mode = this.readingMode();
      const officialAyahs = this.officialMushafAyahs();

      if (!surah || !requestedAyah || this.isLoading()) {
        return;
      }

      if (mode === 'mushaf' && !officialAyahs.length) {
        return;
      }

      this.navigateToRequestedAyah();
    });
  }

  ngOnInit(): void {
    this.destroyRef.onDestroy(() => {
      this.leaveFocusModeSilently();
    });

    if (this.isKhatmaReading) {
      this.route.paramMap
        .pipe(
          map((params) => params.get('planId')),
          distinctUntilChanged(),
          takeUntilDestroyed(this.destroyRef),
        )
        .subscribe((planId) => {
          this.khatmaPlanId.set(planId);
          this.loadKhatmaReader();
        });

      return;
    }

    this.quranService
      .getOfficialQuranData()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (ayahs) => {
          this.officialMushafAyahs.set(ayahs);
        },
        error: () => {
          console.error('Failed to load official Mushaf data.');
        },
      });

    this.quranService
      .getSurahs()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (surahs) => {
          this.allSurahs.set(surahs);
        },
        error: () => {
          console.error('Failed to load surah metadata.');
        },
      });

    this.route.paramMap
      .pipe(
        map((params) => Number(params.get('surahNumber'))),
        tap((surahNumber) => {
          this.clearSelectedAyah();
          this.currentSurahNumber.set(surahNumber);
          this.isLoading.set(true);
          this.errorMessage.set('');
          this.surah.set(null);
          this.currentMushafPage.set(0);
          this.closeMushafIndex();
          this.leaveFocusModeSilently();
        }),
        switchMap((surahNumber) => {
          if (!surahNumber || surahNumber < 1 || surahNumber > 114) {
            this.errorMessage.set('رقم السورة غير صحيح.');
            this.isLoading.set(false);

            return of(null);
          }

          return this.quranService.getSurahDetails(surahNumber).pipe(
            catchError(() => {
              this.errorMessage.set('تعذر تحميل السورة الآن، حاول مرة أخرى لاحقًا.');

              return of(null);
            }),
          );
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((surah) => {
        this.handleSurahResponse(surah);
      });

    this.route.queryParamMap
      .pipe(
        map((params) => {
          const value = params.get('ayah');

          if (value === null || !/^[1-9]\d*$/.test(value)) {
            return null;
          }

          const ayahNumber = Number(value);

          return Number.isSafeInteger(ayahNumber) ? ayahNumber : null;
        }),
        distinctUntilChanged(),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe((ayahNumber) => {
        this.requestedAyahNumber.set(ayahNumber);
      });
  }

  private loadKhatmaReader(): void {
    this.khatmaReaderSubscription?.unsubscribe();

    this.khatmaCompleted.set(false);
    this.clearSelectedAyah();
    this.closeAyahTafsir();
    this.closeMushafIndex();
    this.leaveFocusModeSilently();

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.surah.set(null);
    this.currentSurahNumber.set(0);
    this.currentMushafPage.set(0);

    const plan = this.khatmaPlan();
    const storageError = this.khatmaStorageError();

    if (storageError) {
      this.errorMessage.set(storageError);
      this.isLoading.set(false);

      return;
    }

    if (!plan) {
      this.errorMessage.set('الختمة المطلوبة لم تعد متاحة.');
      this.isLoading.set(false);

      return;
    }

    if (getLocalDateKey() < plan.schedule.startDate) {
      this.errorMessage.set('لم يحن موعد بداية خطة القراءة بعد.');
      this.isLoading.set(false);

      return;
    }

    const nextPage = plan.completedThroughPage + 1;

    this.khatmaReaderSubscription = forkJoin({
      ayahs: this.quranService.getOfficialQuranData(),
      surahs: this.quranService.getSurahs(),
    })
      .pipe(
        switchMap(({ ayahs, surahs }) => {
          const firstAyah = ayahs.find((ayah) => ayah.page === nextPage);

          if (!firstAyah) {
            throw new Error('Invalid Khatma reading page.');
          }

          this.officialMushafAyahs.set(ayahs);
          this.allSurahs.set(surahs);
          this.currentSurahNumber.set(firstAyah.sura_no);

          return this.quranService.getSurahDetails(firstAyah.sura_no);
        }),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (surah) => {
          this.surah.set(surah);
          this.currentMushafPage.set(nextPage);
          this.isLoading.set(false);

          afterNextRender(() => this.viewportScroller.scrollToPosition([0, 0]), {
            injector: this.injector,
          });
        },
        error: () => {
          this.errorMessage.set('تعذر تحميل موضع قراءة الختمة. يرجى المحاولة مرة أخرى.');

          this.isLoading.set(false);
        },
      });
  }

  private navigateToRequestedAyah(): void {
    const surah = this.surah();
    const ayahNumber = this.requestedAyahNumber();

    if (!surah || !ayahNumber || this.pendingAyahNavigation) {
      return;
    }

    const ayah = surah.ayahs.find((item) => item.numberInSurah === ayahNumber);

    if (!ayah) {
      this.requestedAyahNumber.set(null);
      return;
    }

    this.pendingAyahNavigation = true;

    if (this.readingMode() === 'mushaf') {
      this.currentMushafPage.set(ayah.page);
      this.saveCurrentMushafPage(ayah.page);
    }

    const isResumeReading = this.route.snapshot.queryParamMap.get('resume') === 'true';

    if (isResumeReading) {
      this.clearSelectedAyah();
    } else {
      this.selectAyah(surah.number, ayah.numberInSurah, ayah.text, ayah.page);
    }

    afterNextRender(
      () => {
        requestAnimationFrame(() => {
          requestAnimationFrame(() => {
            const target = document.getElementById(`ayah-${surah.number}-${ayahNumber}`);

            if (target) {
              target.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
                inline: 'nearest',
              });
            }

            this.pendingAyahNavigation = false;
            this.requestedAyahNumber.set(null);
          });
        });
      },
      { injector: this.injector },
    );
  }

  @HostListener('window:keydown.escape')
  onEscape(): void {
    if (this.isTafsirOpen()) {
      this.closeAyahTafsir();
      return;
    }

    if (this.isMushafIndexOpen()) {
      this.closeMushafIndex();
      return;
    }

    if (this.isFocusMode()) {
      this.exitFocusMode();
    }
  }

  reloadSurah(): void {
    if (this.isKhatmaReading) {
      this.loadKhatmaReader();
      return;
    }

    const surahNumber = this.currentSurahNumber();

    if (surahNumber < 1 || surahNumber > 114) {
      this.errorMessage.set('رقم السورة غير صحيح.');
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.surah.set(null);
    this.currentMushafPage.set(0);

    this.quranService
      .getSurahDetails(surahNumber)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (surah) => {
          this.handleSurahResponse(surah);
        },
        error: () => {
          this.errorMessage.set('تعذر تحميل السورة الآن، حاول مرة أخرى لاحقًا.');

          this.isLoading.set(false);
        },
      });
  }

  getCurrentSurahFavoriteItem(surah: QuranSurah): Omit<FavoriteItem, 'createdAt'> {
    return {
      id: `surah-${surah.number}`,
      type: 'surah',
      title: surah.name,
      subtitle: `${surah.numberOfAyahs} آية - ${
        surah.revelationType === 'Meccan' ? 'سورة مكية' : 'سورة مدنية'
      }`,
      route: `/quran/${surah.number}`,
    };
  }

  setReadingMode(mode: ReadingMode): void {
    if (this.isKhatmaReading) return;

    this.clearSelectedAyah();
    this.closeMushafIndex();
    this.readingMode.set(mode);
    this.saveReadingMode(mode);

    if (mode === 'mushaf') {
      this.ensureCurrentMushafPage();
    }

    this.scrollToReadingCard();
  }

  goToPreviousMushafPage(): void {
    this.goToMushafPageByOffset(-1);
  }

  goToNextMushafPage(): void {
    this.goToMushafPageByOffset(1);
  }

  goToMushafPage(page: number): void {
    this.clearSelectedAyah();

    if (!Number.isInteger(page) || page < 1 || page > 604) {
      return;
    }

    if (!this.officialMushafAyahs().length) {
      return;
    }

    this.currentMushafPage.set(page);
    this.saveCurrentMushafPage(page);
    this.scrollToReadingCard();
  }

  goToKhatmaResumePage(): void {
    const page = this.khatmaNextPage();

    if (page === null || this.isLoading()) return;

    this.closeMushafIndex();
    this.closeAyahTafsir();
    this.goToMushafPage(page);
  }

  recordKhatmaPage(): void {
    const plan = this.khatmaPlan();
    const page = this.currentMushafPage();
    const service = this.khatmaService;

    if (!plan || !service || !this.canRecordKhatmaPage()) {
      return;
    }

    try {
      const completedKhatma = service.recordReading(plan.id, page, page);

      this.clearSelectedAyah();
      this.closeAyahTafsir();

      if (completedKhatma) {
        this.khatmaCompleted.set(true);
        this.leaveFocusModeSilently();

        this.toastService.success('أتممت ختم القرآن الكريم، تقبّل الله منك.');

        void this.router.navigate(['/khatma'], { replaceUrl: true }).catch(() => {
          this.toastService.error('تعذر العودة إلى صفحة الختمة.');
        });

        return;
      }

      this.goToMushafPage(page + 1);
    } catch (error) {
      this.toastService.error(
        error instanceof Error ? error.message : 'تعذر تسجيل تقدم القراءة. يرجى المحاولة مرة أخرى.',
      );
    }
  }

  openMushafIndex(): void {
    if (!this.officialMushafAyahs().length) return;

    this.mushafIndexTab.set('surahs');
    this.mushafIndexSearch.set('');
    this.isMushafIndexOpen.set(true);
  }

  closeMushafIndex(): void {
    this.isMushafIndexOpen.set(false);
    this.mushafIndexSearch.set('');
  }

  setMushafIndexTab(tab: MushafIndexTab): void {
    this.mushafIndexTab.set(tab);
    this.mushafIndexSearch.set('');
  }

  setMushafIndexSearch(value: string): void {
    this.mushafIndexSearch.set(value);
  }

  goToMushafSurah(surahNumber: number): void {
    if (!Number.isInteger(surahNumber)) {
      return;
    }

    const target = this.mushafSurahOptions().find((surah) => surah.number === surahNumber);

    if (target) {
      this.closeMushafIndex();
      this.goToMushafPage(target.page);
    }
  }

  goToMushafJuz(juzNumber: number): void {
    if (!Number.isInteger(juzNumber)) {
      return;
    }

    const target = this.mushafJuzOptions().find((juz) => juz.number === juzNumber);

    if (target) {
      this.closeMushafIndex();
      this.goToMushafPage(target.page);
    }
  }

  increaseFontSize(): void {
    const nextLevel = Math.min(this.fontSizeLevel() + 1, 2);

    this.updateFontSize(nextLevel);
  }

  decreaseFontSize(): void {
    const nextLevel = Math.max(this.fontSizeLevel() - 1, 0);

    this.updateFontSize(nextLevel);
  }

  resetFontSize(): void {
    this.updateFontSize(1);
  }

  toggleFocusMode(): void {
    if (this.isFocusMode()) {
      this.exitFocusMode();
      return;
    }

    this.enterFocusMode();
  }

  exitFocusMode(): void {
    this.focusModeService.disable();
    this.hideFocusControls();
    this.focusPointerStart = null;
  }

  onFocusPointerDown(event: PointerEvent): void {
    if (!this.isFocusMode()) {
      return;
    }

    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    this.focusPointerStart = {
      x: event.clientX,
      y: event.clientY,
    };
  }

  onFocusPointerMove(event: PointerEvent): void {
    if (!this.isFocusMode() || !this.focusPointerStart) {
      return;
    }

    const distance = Math.hypot(
      event.clientX - this.focusPointerStart.x,
      event.clientY - this.focusPointerStart.y,
    );

    if (distance > this.focusTapMoveThreshold) {
      this.focusPointerStart = null;
      this.hideFocusControls();
    }
  }

  onFocusPointerUp(event: PointerEvent): void {
    if (!this.isFocusMode() || !this.focusPointerStart) {
      return;
    }

    const distance = Math.hypot(
      event.clientX - this.focusPointerStart.x,
      event.clientY - this.focusPointerStart.y,
    );

    this.focusPointerStart = null;

    if (distance <= this.focusTapMoveThreshold) {
      this.showFocusControls();
    }
  }

  onFocusPointerCancel(): void {
    this.focusPointerStart = null;
  }

  showFocusControls(): void {
    if (!this.isFocusMode()) {
      return;
    }

    this.isFocusControlsVisible.set(true);
    this.clearFocusControlsTimer();

    this.focusControlsTimeoutId = setTimeout(() => {
      this.isFocusControlsVisible.set(false);
      this.focusControlsTimeoutId = null;
    }, 2600);
  }

  private handleSurahResponse(surah: QuranSurahDetails | null): void {
    this.clearSelectedAyah();
    this.surah.set(surah);

    if (surah) {
      this.saveLastReadSurah(surah);
      this.setInitialMushafPage(surah);
      this.viewportScroller.scrollToPosition([0, 0]);
    }

    this.isLoading.set(false);
  }

  private enterFocusMode(): void {
    this.closeMushafIndex();
    this.focusModeService.enable();
    this.showFocusControls();
    this.scrollToReadingCard();
  }

  private leaveFocusModeSilently(): void {
    this.focusModeService.disable();
    this.hideFocusControls();
    this.focusPointerStart = null;
  }

  private hideFocusControls(): void {
    this.isFocusControlsVisible.set(false);
    this.clearFocusControlsTimer();
  }

  private clearFocusControlsTimer(): void {
    if (!this.focusControlsTimeoutId) {
      return;
    }

    clearTimeout(this.focusControlsTimeoutId);

    this.focusControlsTimeoutId = null;
  }

  private goToMushafPageByOffset(offset: number): void {
    const pages = this.mushafPages();
    const currentIndex = pages.indexOf(this.currentMushafPage());
    const nextPage = pages[currentIndex + offset];

    if (!nextPage) {
      return;
    }

    this.goToMushafPage(nextPage);
  }

  private setInitialMushafPage(surah: QuranSurahDetails): void {
    const pages = Array.from(new Set(surah.ayahs.map((ayah) => ayah.page))).sort((a, b) => a - b);

    const storedPage = this.getStoredMushafPage(surah.number);

    const initialPage = storedPage && pages.includes(storedPage) ? storedPage : pages[0];

    this.currentMushafPage.set(initialPage ?? 0);
  }

  private ensureCurrentMushafPage(): void {
    const pages = this.mushafPages();

    if (!pages.length) {
      return;
    }

    if (!pages.includes(this.currentMushafPage())) {
      this.currentMushafPage.set(pages[0]);
    }
  }

  private saveCurrentMushafPage(page: number): void {
    if (this.isKhatmaReading) return;

    const currentSurah = this.surah();

    if (!currentSurah) {
      return;
    }

    try {
      localStorage.setItem(
        `${this.mushafPageStoragePrefix}${currentSurah.number}`,
        page.toString(),
      );
    } catch {
      return;
    }
  }

  private getStoredMushafPage(surahNumber: number): number | null {
    try {
      const storedPage = Number(
        localStorage.getItem(`${this.mushafPageStoragePrefix}${surahNumber}`),
      );

      if (Number.isInteger(storedPage) && storedPage > 0) {
        return storedPage;
      }

      return null;
    } catch {
      return null;
    }
  }

  private updateFontSize(level: number): void {
    this.fontSizeLevel.set(level);

    try {
      localStorage.setItem(this.fontSizeStorageKey, level.toString());

      localStorage.removeItem(this.oldFontSizeStorageKey);
    } catch {
      return;
    }
  }

  private getStoredFontSizeLevel(): number {
    try {
      const storedLevel = Number(
        localStorage.getItem(this.fontSizeStorageKey) ??
          localStorage.getItem(this.oldFontSizeStorageKey),
      );

      if ([0, 1, 2].includes(storedLevel)) {
        return storedLevel;
      }

      return 1;
    } catch {
      return 1;
    }
  }

  private saveReadingMode(mode: ReadingMode): void {
    if (this.isKhatmaReading) return;

    try {
      localStorage.setItem(this.readingModeStorageKey, mode);
    } catch {
      return;
    }
  }

  private getStoredReadingMode(): ReadingMode {
    try {
      const storedMode = localStorage.getItem(this.readingModeStorageKey);

      if (storedMode === 'surah' || storedMode === 'mushaf') {
        return storedMode;
      }

      return 'surah';
    } catch {
      return 'surah';
    }
  }

  private saveLastReadSurah(surah: QuranSurahDetails): void {
    if (this.isKhatmaReading) return;

    const value = JSON.stringify({
      number: surah.number,
      name: surah.name,
      englishName: surah.englishName,
      englishNameTranslation: surah.englishNameTranslation,
      numberOfAyahs: surah.numberOfAyahs,
      revelationType: surah.revelationType,
    });

    try {
      localStorage.setItem(this.lastReadStorageKey, value);
      localStorage.removeItem(this.oldLastReadStorageKey);
    } catch {
      return;
    }
  }

  private prepareAyahs(ayahs: QuranAyah[], surahNumber: number): QuranAyah[] {
    if (this.isOfficialQuran() || surahNumber === 1 || surahNumber === 9) {
      return ayahs;
    }

    return ayahs.map((ayah) => {
      if (ayah.numberInSurah !== 1) {
        return ayah;
      }

      return {
        ...ayah,
        text: this.removeBasmalahFromFirstAyah(ayah.text),
      };
    });
  }

  private scrollToReadingCard(): void {
    setTimeout(() => {
      this.viewportScroller.scrollToAnchor('reading-card');
    });
  }

  private removeBasmalahFromFirstAyah(text: string): string {
    const words = text.trim().split(/\s+/);

    if (words.length < 5) {
      return text;
    }

    const firstFourWords = words
      .slice(0, 4)
      .map((word) => this.normalizeArabic(word))
      .join(' ');

    if (firstFourWords === 'بسم الله الرحمن الرحيم') {
      return words.slice(4).join(' ');
    }

    return text;
  }

  private normalizeArabic(value: string): string {
    return value
      .replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, '')
      .replace(/\u0640/g, '')
      .replace(/[ٱأإآ]/g, 'ا')
      .replace(/ى/g, 'ي')
      .trim();
  }

  formatAyahText(text: string): string {
    return text.replace(/(۝[٠-٩]+)/g, '$1\u00A0');
  }

  selectAyah(surahNumber: number, ayahNumber: number, text: string, page: number): void {
    const current = this.selectedAyah();

    if (current?.surahNumber === surahNumber && current.ayahNumber === ayahNumber) {
      this.clearSelectedAyah();
      return;
    }

    this.selectedAyah.set({
      surahNumber,
      ayahNumber,
      text,
      page,
    });

    if (this.isFocusMode()) {
      this.hideFocusControls();
    }
  }

  clearSelectedAyah(): void {
    this.selectedAyah.set(null);
  }

  isAyahSelected(surahNumber: number, ayahNumber: number): boolean {
    const selected = this.selectedAyah();

    return selected?.surahNumber === surahNumber && selected.ayahNumber === ayahNumber;
  }

  isAyahBookmarked(surahNumber: number, ayahNumber: number): boolean {
    return this.quranBookmarkService.isBookmarked(surahNumber, ayahNumber);
  }

  async copySelectedAyah(): Promise<void> {
    const ayah = this.selectedAyah();

    if (!ayah) return;

    const surahName = this.getSurahName(ayah.surahNumber);

    const text = `${ayah.text}\n[سورة ${surahName} - الآية ${ayah.ayahNumber}]`;

    try {
      await navigator.clipboard.writeText(text);

      this.toastService.success('تم نسخ الآية بنجاح');
    } catch {
      this.toastService.error('تعذّر نسخ الآية، حاول مرة أخرى');
    }
  }

  saveSelectedAyah(): void {
    const ayah = this.selectedAyah();

    if (!ayah) return;

    const surahName = this.getSurahName(ayah.surahNumber);

    try {
      const isAdded = this.favoritesService.toggleFavorite(
        createAyahFavoriteItem({
          surahNumber: ayah.surahNumber,
          surahName,
          ayahNumber: ayah.ayahNumber,
          text: ayah.text,
          page: ayah.page,
        }),
      );

      if (isAdded) {
        this.toastService.success('تم حفظ الآية في المفضلة');
      } else {
        this.toastService.info('تمت إزالة الآية من المفضلة');
      }
    } catch {
      this.toastService.error('تعذر تحديث المفضلة، يرجى المحاولة مرة أخرى');
    }
  }

  toggleSelectedAyahBookmark(): void {
    const ayah = this.selectedAyah();

    if (!ayah) return;

    try {
      if (this.isSelectedAyahBookmarked()) {
        this.quranBookmarkService.removeBookmark();

        this.toastService.info('تمت إزالة علامة القراءة');

        return;
      }

      this.quranBookmarkService.setBookmark(ayah.surahNumber, ayah.ayahNumber, ayah.page);

      this.toastService.success('تم تحديد موضع القراءة');
    } catch {
      this.toastService.error('تعذّر تحديث علامة القراءة');
    }
  }

  getSurahName(surahNumber: number): string {
    return this.allSurahs().find((surah) => surah.number === surahNumber)?.name ?? '';
  }
}
