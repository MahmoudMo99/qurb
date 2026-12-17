import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';

import { DAILY_WIRD_TASKS } from '../constants/wird-tasks';
import { WirdProgress, WirdTask, WirdTaskView } from '../models/wird.model';
@Injectable({ providedIn: 'root' })
export class DailyWirdService {
  private readonly progressStoragePrefix = 'qurb_daily_wird_progress_';

  private readonly defaultTasks: WirdTask[] = DAILY_WIRD_TASKS;

  private readonly destroyRef = inject(DestroyRef);

  private readonly todayKey = signal(this.getTodayKey());

  readonly currentDayKey = this.todayKey.asReadonly();

  private readonly progress = signal<WirdProgress[]>(this.loadTodayProgress());

  readonly tasks = signal<WirdTask[]>(this.defaultTasks);

  readonly taskViews = computed<WirdTaskView[]>(() => {
    return this.tasks()
      .slice()
      .sort((a, b) => a.order - b.order)
      .map((task) => {
        const value = this.getTaskValue(task.id);
        const safeTarget = Math.max(task.target, 1);
        const progressPercentage = Math.min(Math.round((value / safeTarget) * 100), 100);

        return {
          ...task,
          value,
          extraValue: Math.max(value - task.target, 0),
          progressPercentage,
          isCompleted: value >= task.target,
        };
      });
  });

  readonly prayerTasks = computed(() =>
    this.taskViews().filter((task) => task.category === 'prayer'),
  );

  readonly rawatibTasks = computed(() =>
    this.taskViews().filter((task) => task.category === 'rawatib'),
  );

  readonly wirdTasks = computed(() => this.taskViews().filter((task) => task.category === 'wird'));

  readonly completedPrayersCount = computed(
    () => this.prayerTasks().filter((task) => task.isCompleted).length,
  );

  readonly totalPrayersCount = computed(() => this.prayerTasks().length);

  readonly prayersProgressPercentage = computed(() =>
    this.calculatePercentage(this.completedPrayersCount(), this.totalPrayersCount()),
  );

  readonly completedRawatibRakats = computed(() =>
    this.rawatibTasks().reduce((sum, task) => sum + Math.min(task.value, task.target), 0),
  );

  readonly totalRawatibRakats = computed(() =>
    this.rawatibTasks().reduce((sum, task) => sum + task.target, 0),
  );

  readonly rawatibProgressPercentage = computed(() =>
    this.calculatePercentage(this.completedRawatibRakats(), this.totalRawatibRakats()),
  );

  readonly completedWirdTasksCount = computed(
    () => this.wirdTasks().filter((task) => task.isCompleted).length,
  );

  readonly totalWirdTasksCount = computed(() => this.wirdTasks().length);

  readonly wirdProgressPercentage = computed(() => {
    const tasks = this.wirdTasks();

    if (!tasks.length) {
      return 0;
    }

    const totalProgress = tasks.reduce((sum, task) => sum + task.progressPercentage, 0);

    return Math.round(totalProgress / tasks.length);
  });

  readonly completedTasksCount = computed(() => {
    return this.taskViews().filter((task) => task.isCompleted).length;
  });

  readonly totalTasksCount = computed(() => {
    return this.tasks().length;
  });

  readonly overallProgressPercentage = computed(() => {
    const totalTasks = this.totalTasksCount();

    if (!totalTasks) {
      return 0;
    }

    const totalProgress = this.taskViews().reduce((sum, task) => {
      return sum + task.progressPercentage;
    }, 0);

    return Math.round(totalProgress / totalTasks);
  });

  readonly hasProgress = computed(() => {
    return this.progress().some((item) => item.value > 0);
  });

  constructor() {
    const intervalId = setInterval(() => {
      this.syncCurrentDay();
    }, 30_000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        this.syncCurrentDay();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    this.destroyRef.onDestroy(() => {
      clearInterval(intervalId);

      document.removeEventListener('visibilitychange', handleVisibilityChange);
    });
  }

  increment(taskId: string, amount = 1): void {
    this.syncCurrentDay();
    const task = this.getTaskById(taskId);

    if (!task) {
      return;
    }

    if (task.type === 'check') {
      this.setTaskValue(taskId, task.target);
      return;
    }

    const currentValue = this.getTaskValue(taskId);

    if (task.category === 'rawatib') {
      this.setTaskValue(taskId, Math.min(currentValue + 2, task.target));
      return;
    }

    this.setTaskValue(taskId, currentValue + amount);
  }

  decrement(taskId: string, amount = 1): void {
    this.syncCurrentDay();
    const task = this.getTaskById(taskId);

    if (!task || task.type === 'check') {
      return;
    }

    const currentValue = this.getTaskValue(taskId);
    const decrementAmount = task.category === 'rawatib' ? 2 : amount;

    this.setTaskValue(taskId, Math.max(currentValue - decrementAmount, 0));
  }

  toggleCheck(taskId: string): void {
    this.syncCurrentDay();
    const task = this.getTaskById(taskId);

    if (!task || task.type !== 'check') {
      return;
    }

    const currentValue = this.getTaskValue(taskId);
    this.setTaskValue(taskId, currentValue >= task.target ? 0 : task.target);
  }

  resetTask(taskId: string): void {
    this.syncCurrentDay();
    this.setTaskValue(taskId, 0);
  }

  resetToday(expectedDayKey?: string): boolean {
    this.syncCurrentDay();

    if (expectedDayKey && expectedDayKey !== this.todayKey()) {
      return false;
    }

    this.progress.set([]);
    this.saveTodayProgress();

    return true;
  }

  private setTaskValue(taskId: string, value: number): void {
    const safeValue = Math.max(value, 0);
    const currentProgress = this.progress();
    const existingItem = currentProgress.find((item) => item.taskId === taskId);

    let nextProgress: WirdProgress[];

    if (existingItem) {
      nextProgress = currentProgress.map((item) => {
        if (item.taskId !== taskId) {
          return item;
        }

        return {
          ...item,
          value: safeValue,
          updatedAt: new Date().toISOString(),
        };
      });
    } else {
      nextProgress = [
        ...currentProgress,
        {
          taskId,
          value: safeValue,
          updatedAt: new Date().toISOString(),
        },
      ];
    }

    this.progress.set(nextProgress);
    this.saveTodayProgress();
  }

  private getTaskValue(taskId: string): number {
    return this.progress().find((item) => item.taskId === taskId)?.value ?? 0;
  }

  private getTaskById(taskId: string): WirdTask | undefined {
    return this.tasks().find((task) => task.id === taskId);
  }

  private loadTodayProgress(): WirdProgress[] {
    try {
      const storedProgress = localStorage.getItem(
        `${this.progressStoragePrefix}${this.todayKey()}`,
      );

      if (!storedProgress) {
        return [];
      }

      const parsedProgress = JSON.parse(storedProgress) as WirdProgress[];

      if (!Array.isArray(parsedProgress)) {
        return [];
      }

      return parsedProgress;
    } catch {
      return [];
    }
  }

  private saveTodayProgress(): void {
    try {
      localStorage.setItem(
        `${this.progressStoragePrefix}${this.todayKey()}`,
        JSON.stringify(this.progress()),
      );
    } catch {
      return;
    }
  }

  private syncCurrentDay(): void {
    const currentDayKey = this.getTodayKey();

    if (currentDayKey === this.todayKey()) {
      return;
    }

    this.todayKey.set(currentDayKey);
    this.progress.set(this.loadTodayProgress());
  }

  private getTodayKey(): string {
    const now = new Date();
    const year = now.getFullYear();
    const month = `${now.getMonth() + 1}`.padStart(2, '0');
    const day = `${now.getDate()}`.padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  private calculatePercentage(value: number, target: number): number {
    if (target <= 0) {
      return 0;
    }

    return Math.min(Math.round((value / target) * 100), 100);
  }
}
