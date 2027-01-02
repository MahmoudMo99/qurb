import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  HostListener,
  Injector,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import {
  LucideArrowLeft,
  LucideBookOpen,
  LucideCalendarDays,
  LucideCheck,
  LucideCircleAlert,
  LucideClock,
  LucideInfo,
  LucideShieldCheck,
} from '@lucide/angular';

import {
  KHATMA_DEFAULT_DURATION,
  KHATMA_MAX_DURATION,
  KHATMA_MIN_DURATION,
  KHATMA_PLAN_PRESETS,
  KHATMA_TOTAL_PAGES,
} from '../../../../core/constants/khatma';

import type {
  KhatmaPlanPreset,
  KhatmaQuranMetadata,
  KhatmaScheduleStatus,
} from '../../../../core/models/khatma.model';

import { KhatmaService } from '../../../../core/services/khatma';
import { getLocalDateKey } from '../../../../core/utils/khatma-date';

import { ViewportScroller } from '@angular/common';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import {
  createKhatmaSchedule,
  getKhatmaEndDate,
  getKhatmaPortionForDate,
  getKhatmaScheduleStatus,
  getRemainingDailyReading,
  isValidKhatmaPage,
} from '../../../../core/utils/khatma-engine';
import { getKhatmaReadingRange } from '../../../../core/utils/khatma-metadata';
import { getKhatmaJuzProgress, getKhatmaProgress } from '../../../../core/utils/khatma-progress';
import { ConfirmationDialog } from '../../../../shared/components/confirmation-dialog/confirmation-dialog';
import { RouterLink } from '@angular/router';

@Component({
  selector: 'app-khatma',
  imports: [
    LucideArrowLeft,
    LucideBookOpen,
    LucideCalendarDays,
    LucideCheck,
    LucideCircleAlert,
    LucideClock,
    LucideInfo,
    LucideShieldCheck,
    ConfirmationDialog,
    RouterLink,
  ],
  templateUrl: './khatma.html',
  styleUrl: './khatma.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Khatma {
  private readonly khatmaService = inject(KhatmaService);
  private readonly viewportScroller = inject(ViewportScroller);
  private readonly injector = inject(Injector);
  private readonly destroyRef = inject(DestroyRef);

  private readonly cancelConfirmationDialog = viewChild.required(ConfirmationDialog);

  readonly presets = KHATMA_PLAN_PRESETS;
  readonly totalPages = KHATMA_TOTAL_PAGES;
  readonly minDuration = KHATMA_MIN_DURATION;
  readonly maxDuration = KHATMA_MAX_DURATION;

  readonly activePlan = this.khatmaService.activePlan;
  readonly completedKhatmaCount = this.khatmaService.completedKhatmaCount;
  readonly storageError = this.khatmaService.storageError;

  readonly today = signal(getLocalDateKey());
  readonly selectedPreset = signal<KhatmaPlanPreset>(KHATMA_DEFAULT_DURATION);
  readonly isCustomPlan = signal(false);
  readonly customDuration = signal<number | null>(45);
  readonly startDate = signal(getLocalDateKey());
  readonly formError = signal('');

  readonly metadata = signal<KhatmaQuranMetadata | null>(null);
  readonly metadataLoading = signal(false);
  readonly metadataError = signal('');

  readonly readingEndInput = signal<string | null>(null);
  readonly readingError = signal('');
  readonly completionMessage = signal('');

  readonly history = this.khatmaService.history;

  readonly managementMode = signal<'idle' | 'reschedule'>('idle');

  readonly managementError = signal('');
  readonly managementMessage = signal('');

  readonly rescheduleDuration = signal<number | null>(30);
  readonly rescheduleStartDate = signal(getLocalDateKey());

  readonly duration = computed(() =>
    this.isCustomPlan() ? this.customDuration() : this.selectedPreset(),
  );

  readonly previewSchedule = computed(() => {
    const duration = this.duration();
    const startDate = this.startDate();

    if (duration === null || startDate < this.today()) {
      return null;
    }

    try {
      return createKhatmaSchedule(startDate, duration);
    } catch {
      return null;
    }
  });

  readonly previewEndDate = computed(() => {
    const schedule = this.previewSchedule();

    return schedule ? getKhatmaEndDate(schedule) : null;
  });

  readonly dailyPageRange = computed(() => {
    const schedule = this.previewSchedule();

    return schedule ? this.getDailyPageRange(schedule.durationDays) : '—';
  });

  readonly canStartPlan = computed(
    () => !!this.previewSchedule() && !this.activePlan() && !this.storageError(),
  );

  readonly progressPercentage = computed(() => {
    const plan = this.activePlan();

    return plan ? (plan.completedThroughPage / this.totalPages) * 100 : 0;
  });

  readonly progress = computed(() => {
    const plan = this.activePlan();
    const metadata = this.metadata();

    if (!plan || !metadata) {
      return null;
    }

    return getKhatmaProgress(metadata, plan.completedThroughPage);
  });

  readonly juzProgress = computed(() => {
    const plan = this.activePlan();
    const metadata = this.metadata();

    if (!plan || !metadata) {
      return [];
    }

    return getKhatmaJuzProgress(metadata, plan.completedThroughPage);
  });

  readonly targetEndDate = computed(() => {
    const plan = this.activePlan();

    return plan ? getKhatmaEndDate(plan.schedule) : null;
  });

  readonly scheduleStatus = computed<KhatmaScheduleStatus | null>(() => {
    const plan = this.activePlan();

    return plan ? getKhatmaScheduleStatus(plan, this.today()) : null;
  });

  readonly scheduleStatusLabel = computed(() => {
    switch (this.scheduleStatus()) {
      case 'not-started':
        return 'لم تبدأ الخطة بعد';

      case 'on-track':
        return 'تسير وفق الخطة';

      case 'ahead':
        return 'متقدم على الخطة';

      case 'behind':
        return 'تحتاج إلى استكمال بعض الصفحات';

      case 'overdue':
        return 'انتهت مدة الخطة';

      case 'completed':
        return 'تمت الختمة';

      default:
        return '';
    }
  });

  readonly todayPortion = computed(() => {
    const plan = this.activePlan();

    return plan ? getKhatmaPortionForDate(plan.schedule, this.today()) : null;
  });

  readonly remainingReading = computed(() => {
    const plan = this.activePlan();

    return plan ? getRemainingDailyReading(plan, this.today()) : null;
  });

  readonly remainingReadingCount = computed(() => {
    const range = this.remainingReading();

    return range ? range.endPage - range.startPage + 1 : 0;
  });

  readonly readingRange = computed(() => {
    const metadata = this.metadata();
    const range = this.remainingReading();

    if (!metadata || !range) {
      return null;
    }

    return getKhatmaReadingRange(metadata, range);
  });

  readonly nextReadingPage = computed(() => {
    const plan = this.activePlan();

    return plan ? plan.completedThroughPage + 1 : null;
  });

  readonly recordEndPage = computed(() => {
    const value = this.readingEndInput();

    if (value === null) {
      return this.nextReadingPage();
    }

    if (!/^[1-9]\d*$/.test(value)) {
      return null;
    }

    const page = Number(value);

    return isValidKhatmaPage(page) ? page : null;
  });

  readonly canRecordReading = computed(() => {
    const startPage = this.nextReadingPage();
    const endPage = this.recordEndPage();

    return (
      startPage !== null &&
      endPage !== null &&
      endPage >= startPage &&
      this.scheduleStatus() !== 'not-started' &&
      !this.storageError()
    );
  });

  readonly recordingPageCount = computed(() => {
    const startPage = this.nextReadingPage();
    const endPage = this.recordEndPage();

    if (startPage === null || endPage === null || endPage < startPage) {
      return 0;
    }

    return endPage - startPage + 1;
  });

  readonly remainingPlanPages = computed(() => {
    const plan = this.activePlan();

    return plan ? this.totalPages - plan.completedThroughPage : 0;
  });

  readonly minimumRescheduleDate = computed(() => {
    const plan = this.activePlan();
    const today = this.today();

    return plan && plan.startedOn > today ? plan.startedOn : today;
  });

  readonly reschedulePreview = computed(() => {
    const plan = this.activePlan();
    const duration = this.rescheduleDuration();
    const startDate = this.rescheduleStartDate();

    if (!plan || duration === null || startDate < this.minimumRescheduleDate()) {
      return null;
    }

    try {
      return createKhatmaSchedule(startDate, duration, plan.completedThroughPage + 1);
    } catch {
      return null;
    }
  });

  readonly rescheduleEndDate = computed(() => {
    const schedule = this.reschedulePreview();

    return schedule ? getKhatmaEndDate(schedule) : null;
  });

  readonly rescheduleDailyPages = computed(() => {
    const schedule = this.reschedulePreview();

    if (!schedule) {
      return '—';
    }

    const remaining = this.remainingPlanPages();
    const minimum = Math.floor(remaining / schedule.durationDays);
    const maximum = Math.ceil(remaining / schedule.durationDays);

    return minimum === maximum ? String(minimum) : `${minimum}–${maximum}`;
  });

  readonly canReschedule = computed(
    () => !!this.activePlan() && !!this.reschedulePreview() && !this.storageError(),
  );

  constructor() {
    if (this.hasActiveKhatma()) {
      this.loadMetadata();
    }

    const timer = setInterval(() => {
      this.today.set(getLocalDateKey());
    }, 60_000);

    this.destroyRef.onDestroy(() => {
      clearInterval(timer);
    });
  }

  private hasActiveKhatma(): boolean {
    return this.activePlan() !== null;
  }

  loadMetadata(): void {
    if (this.metadata() || this.metadataLoading()) {
      return;
    }

    this.metadataLoading.set(true);
    this.metadataError.set('');

    this.khatmaService
      .getQuranMetadata()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (metadata) => {
          this.metadata.set(metadata);
          this.metadataLoading.set(false);
        },
        error: () => {
          this.metadataError.set(
            'تعذر تحميل بيانات صفحات المصحف والأجزاء. يرجى المحاولة مرة أخرى.',
          );

          this.metadataLoading.set(false);
        },
      });
  }

  selectPreset(days: KhatmaPlanPreset): void {
    this.selectedPreset.set(days);
    this.isCustomPlan.set(false);
    this.formError.set('');
  }

  selectCustomPlan(): void {
    this.isCustomPlan.set(true);
    this.formError.set('');
  }

  updateCustomDuration(value: number): void {
    this.customDuration.set(Number.isFinite(value) ? value : null);
    this.formError.set('');
  }

  updateStartDate(value: string): void {
    this.startDate.set(value);
    this.formError.set('');
  }

  updateReadingEndPage(value: string): void {
    this.readingEndInput.set(value);
    this.readingError.set('');
  }

  recordReading(): void {
    this.today.set(getLocalDateKey());
    this.readingError.set('');

    const plan = this.activePlan();
    const startPage = this.nextReadingPage();
    const endPage = this.recordEndPage();

    if (!plan || startPage === null || endPage === null || !this.canRecordReading()) {
      this.readingError.set('يرجى تحديد نطاق قراءة صالح.');
      return;
    }

    try {
      const completedKhatma = this.khatmaService.recordReading(plan.id, startPage, endPage);

      this.readingEndInput.set(null);

      if (completedKhatma) {
        this.completionMessage.set(
          'أتممت ختم القرآن الكريم، تقبّل الله منك وجعل القرآن نورًا لقلبك.',
        );

        this.managementMode.set('idle');
        this.managementMessage.set('');
        this.managementError.set('');

        this.startDate.set(this.today());
        this.viewportScroller.scrollToPosition([0, 0]);
      }
    } catch (error) {
      this.readingError.set(
        error instanceof Error ? error.message : 'تعذر تسجيل تقدم القراءة. يرجى المحاولة مرة أخرى.',
      );
    }
  }

  getDailyPageRange(days: number): string {
    if (!Number.isInteger(days) || days < 1 || days > this.totalPages) {
      return '—';
    }

    const minimum = Math.floor(this.totalPages / days);
    const maximum = Math.ceil(this.totalPages / days);

    return minimum === maximum ? String(minimum) : `${minimum}–${maximum}`;
  }

  formatDate(date: string): string {
    return new Intl.DateTimeFormat('ar-EG', {
      day: 'numeric',
      month: 'long',
      year: 'numeric',
      calendar: 'gregory',
      timeZone: 'UTC',
    }).format(new Date(`${date}T00:00:00.000Z`));
  }

  startPlan(event: Event): void {
    event.preventDefault();

    this.today.set(getLocalDateKey());
    this.formError.set('');

    const schedule = this.previewSchedule();

    if (!schedule || !this.canStartPlan()) {
      this.formError.set('يرجى اختيار مدة وتاريخ بداية صالحين.');
      return;
    }

    try {
      this.khatmaService.startPlan(schedule.durationDays, schedule.startDate);

      this.completionMessage.set('');
      this.readingError.set('');
      this.readingEndInput.set(null);

      this.managementMode.set('idle');
      this.managementMessage.set('');
      this.managementError.set('');
      this.loadMetadata();

      this.viewportScroller.scrollToPosition([0, 0]);
    } catch (error) {
      this.formError.set(
        error instanceof Error ? error.message : 'تعذر إنشاء الختمة. يرجى المحاولة مرة أخرى.',
      );
    }
  }

  openReschedule(): void {
    if (!this.activePlan() || this.storageError()) {
      return;
    }

    this.today.set(getLocalDateKey());

    this.rescheduleDuration.set(Math.min(KHATMA_DEFAULT_DURATION, this.remainingPlanPages()));

    this.rescheduleStartDate.set(this.minimumRescheduleDate());

    this.managementError.set('');
    this.managementMessage.set('');
    this.managementMode.set('reschedule');
  }

  updateRescheduleDuration(value: number): void {
    this.rescheduleDuration.set(Number.isFinite(value) ? value : null);

    this.managementError.set('');
  }

  updateRescheduleStartDate(value: string): void {
    this.rescheduleStartDate.set(value);
    this.managementError.set('');
  }

  confirmReschedule(event: Event): void {
    event.preventDefault();

    this.today.set(getLocalDateKey());
    this.managementError.set('');

    const plan = this.activePlan();
    const schedule = this.reschedulePreview();

    if (!plan || !schedule || !this.canReschedule()) {
      this.managementError.set('يرجى اختيار مدة وتاريخ بداية صالحين.');

      return;
    }

    try {
      this.khatmaService.reschedulePlan(plan.id, schedule.durationDays, schedule.startDate);

      this.readingEndInput.set(null);
      this.readingError.set('');
      this.managementMode.set('idle');

      this.managementMessage.set('تم تحديث خطة القراءة مع الاحتفاظ بتقدم ختمتك.');

      afterNextRender(
        () => {
          this.viewportScroller.scrollToPosition([0, 0]);
        },
        { injector: this.injector },
      );

    } catch (error) {
      this.managementError.set(
        error instanceof Error ? error.message : 'تعذر تحديث خطة القراءة. يرجى المحاولة مرة أخرى.',
      );
    }
  }

  openCancelConfirmation(): void {
    if (!this.activePlan() || this.storageError()) {
      return;
    }

    this.managementError.set('');
    this.managementMessage.set('');

    this.cancelConfirmationDialog().open();
  }

  confirmCancelPlan(): void {
    const plan = this.activePlan();

    if (!plan || this.storageError()) {
      return;
    }

    this.managementError.set('');

    try {
      this.khatmaService.cancelPlan(plan.id);

      this.today.set(getLocalDateKey());
      this.startDate.set(this.today());

      this.selectedPreset.set(KHATMA_DEFAULT_DURATION);
      this.isCustomPlan.set(false);
      this.customDuration.set(45);

      this.readingEndInput.set(null);
      this.readingError.set('');
      this.formError.set('');
      this.completionMessage.set('');

      this.managementMode.set('idle');

      this.managementMessage.set('تم إلغاء الختمة الحالية. يمكنك بدء ختمة جديدة في أي وقت.');

      this.viewportScroller.scrollToPosition([0, 0]);
    } catch (error) {
      this.managementError.set(
        error instanceof Error ? error.message : 'تعذر إلغاء الختمة. يرجى المحاولة مرة أخرى.',
      );
    }
  }

  closeManagement(): void {
    this.managementMode.set('idle');
    this.managementError.set('');
  }

  formatHistoryDate(timestamp: string): string {
    return this.formatDate(getLocalDateKey(new Date(timestamp)));
  }

  @HostListener('window:focus')
  onWindowFocus(): void {
    this.today.set(getLocalDateKey());
  }
}
