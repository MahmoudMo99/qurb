import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideBookOpen,
  LucideCheck,
  LucideChevronLeft,
  LucideClock,
  LucideMinus,
  LucidePlus,
  LucideRotateCcw,
  LucideSparkles,
} from '@lucide/angular';
import { HotToastService } from '@ngxpert/hot-toast';

import { DailyWirdService } from '../../../../core/services/daily-wird';
import { ConfirmationDialog } from '../../../../shared/components/confirmation-dialog/confirmation-dialog';

@Component({
  selector: 'app-daily-wird',
  imports: [
    RouterLink,
    LucideArrowLeft,
    LucideBookOpen,
    LucideCheck,
    LucideChevronLeft,
    LucideMinus,
    LucidePlus,
    LucideRotateCcw,
    LucideSparkles,
    LucideClock,
    ConfirmationDialog,
  ],
  templateUrl: './daily-wird.html',
  styleUrl: './daily-wird.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DailyWird {
  private readonly dailyWirdService = inject(DailyWirdService);
  private readonly toastService = inject(HotToastService);

  private readonly confirmationDialog = viewChild.required(ConfirmationDialog);

  private resetConfirmationDayKey: string | null = null;

  readonly prayerTasks = this.dailyWirdService.prayerTasks;
  readonly rawatibTasks = this.dailyWirdService.rawatibTasks;
  readonly wirdTasks = this.dailyWirdService.wirdTasks;

  readonly completedPrayersCount = this.dailyWirdService.completedPrayersCount;
  readonly totalPrayersCount = this.dailyWirdService.totalPrayersCount;
  readonly prayersProgressPercentage = this.dailyWirdService.prayersProgressPercentage;

  readonly completedRawatibRakats = this.dailyWirdService.completedRawatibRakats;
  readonly totalRawatibRakats = this.dailyWirdService.totalRawatibRakats;
  readonly rawatibProgressPercentage = this.dailyWirdService.rawatibProgressPercentage;

  readonly completedWirdTasksCount = this.dailyWirdService.completedWirdTasksCount;
  readonly totalWirdTasksCount = this.dailyWirdService.totalWirdTasksCount;
  readonly wirdProgressPercentage = this.dailyWirdService.wirdProgressPercentage;

  readonly completedTasksCount = this.dailyWirdService.completedTasksCount;
  readonly totalTasksCount = this.dailyWirdService.totalTasksCount;
  readonly overallProgressPercentage = this.dailyWirdService.overallProgressPercentage;
  readonly hasProgress = this.dailyWirdService.hasProgress;

  readonly todayLabel = computed(() => {
    const dayKey = this.dailyWirdService.currentDayKey();
    const [year, month, day] = dayKey.split('-').map(Number);

    const date = new Date(year, month - 1, day);

    return new Intl.DateTimeFormat('ar-EG', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(date);
  });

  increment(taskId: string, amount = 1): void {
    this.updateProgress(() => {
      this.dailyWirdService.increment(taskId, amount);
    });
  }

  decrement(taskId: string): void {
    this.updateProgress(() => {
      this.dailyWirdService.decrement(taskId);
    });
  }

  toggleCheck(taskId: string): void {
    this.updateProgress(() => {
      this.dailyWirdService.toggleCheck(taskId);
    });
  }

  resetTask(taskId: string): void {
    this.updateProgress(() => {
      this.dailyWirdService.resetTask(taskId);
    });
  }

  openResetConfirmation(): void {
    if (!this.hasProgress()) return;

    this.resetConfirmationDayKey = this.dailyWirdService.currentDayKey();

    this.confirmationDialog().open();
  }

  resetToday(): void {
    const expectedDayKey = this.resetConfirmationDayKey;

    this.resetConfirmationDayKey = null;

    if (!expectedDayKey) return;

    try {
      const wasReset = this.dailyWirdService.resetToday(expectedDayKey);

      if (!wasReset) {
        this.toastService.info('بدأ يوم جديد، لم يتم تصفير التقدم');
        return;
      }

      this.toastService.info('تم تصفير ورد اليوم');
    } catch {
      this.toastService.error('تعذر تصفير ورد اليوم، يرجى المحاولة مرة أخرى');
    }
  }

  private updateProgress(action: () => void): void {
    try {
      action();
    } catch {
      this.toastService.error('تعذر حفظ تقدم الورد، يرجى المحاولة مرة أخرى');
    }
  }
}
