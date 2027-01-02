import { Injectable, computed, inject, signal } from '@angular/core';

import { map, shareReplay } from 'rxjs';

import { KHATMA_STORAGE_KEY, KHATMA_TOTAL_PAGES } from '../constants/khatma';

import type { KhatmaHistoryItem, KhatmaPlan, KhatmaState } from '../models/khatma.model';

import { getLocalDateKey, isValidKhatmaDate } from '../utils/khatma-date';

import {
  createKhatmaSchedule,
  getKhatmaEndDate,
  isValidKhatmaPage,
  rescheduleKhatma,
} from '../utils/khatma-engine';

import { buildKhatmaQuranMetadata } from '../utils/khatma-metadata';

import { createEmptyKhatmaState, isValidKhatmaState } from '../utils/khatma-storage';

import { QuranService } from './quran';

@Injectable({
  providedIn: 'root',
})
export class KhatmaService {
  private readonly quranService = inject(QuranService);

  private storedSnapshot: string | null = null;

  private readonly storageErrorState = signal('');

  readonly storageError = this.storageErrorState.asReadonly();

  private readonly state = signal<KhatmaState>(this.loadState());

  readonly activePlan = computed(() => this.state().activePlan);

  readonly history = computed(() => this.state().history);

  readonly hasActivePlan = computed(() => this.activePlan() !== null);

  readonly completedKhatmaCount = computed(() => this.history().length);

  private readonly metadata$ = this.quranService.getOfficialQuranData().pipe(
    map(buildKhatmaQuranMetadata),
    shareReplay({
      bufferSize: 1,
      refCount: false,
    }),
  );

  getQuranMetadata() {
    return this.metadata$;
  }

  startPlan(durationDays: number, startDate = getLocalDateKey()): KhatmaPlan {
    if (this.hasActivePlan()) {
      throw new Error('لديك ختمة نشطة بالفعل.');
    }

    this.validateStartDate(startDate);

    const now = new Date().toISOString();

    const plan: KhatmaPlan = {
      id: crypto.randomUUID(),
      startedOn: startDate,
      schedule: createKhatmaSchedule(startDate, durationDays),
      completedThroughPage: 0,
      createdAt: now,
      updatedAt: now,
    };

    this.persistState({
      ...this.state(),
      activePlan: plan,
    });

    return plan;
  }

  recordReading(planId: string, startPage: number, endPage: number): KhatmaHistoryItem | null {
    const plan = this.requireActivePlan(planId);

    if (getLocalDateKey() < plan.schedule.startDate) {
      throw new Error('لم يحن موعد بداية خطة القراءة بعد.');
    }

    if (!isValidKhatmaPage(startPage) || !isValidKhatmaPage(endPage) || startPage > endPage) {
      throw new Error('نطاق صفحات القراءة غير صالح.');
    }

    if (startPage !== plan.completedThroughPage + 1) {
      throw new Error('يرجى تسجيل القراءة بدايةً من أول صفحة غير مكتملة.');
    }

    const now = new Date().toISOString();

    if (endPage === KHATMA_TOTAL_PAGES) {
      const completedKhatma: KhatmaHistoryItem = {
        id: plan.id,
        startedOn: plan.startedOn,
        targetEndDate: getKhatmaEndDate(plan.schedule),
        completedAt: now,
      };

      this.persistState({
        ...this.state(),
        activePlan: null,
        history: [completedKhatma, ...this.history()],
      });

      return completedKhatma;
    }

    this.persistState({
      ...this.state(),
      activePlan: {
        ...plan,
        completedThroughPage: endPage,
        updatedAt: now,
      },
    });

    return null;
  }

  reschedulePlan(planId: string, durationDays: number, startDate = getLocalDateKey()): KhatmaPlan {
    const plan = this.requireActivePlan(planId);

    this.validateStartDate(startDate);

    if (startDate < plan.startedOn) {
      throw new Error('لا يمكن أن يسبق الجدول الجديد تاريخ بداية الختمة.');
    }

    const updatedPlan: KhatmaPlan = {
      ...plan,
      schedule: rescheduleKhatma(plan, startDate, durationDays),
      updatedAt: new Date().toISOString(),
    };

    this.persistState({
      ...this.state(),
      activePlan: updatedPlan,
    });

    return updatedPlan;
  }

  cancelPlan(planId: string): void {
    this.requireActivePlan(planId);

    this.persistState({
      ...this.state(),
      activePlan: null,
    });
  }

  private requireActivePlan(planId: string): KhatmaPlan {
    const plan = this.activePlan();

    if (!plan || plan.id !== planId) {
      throw new Error('الختمة المطلوبة لم تعد متاحة.');
    }

    return plan;
  }

  private validateStartDate(startDate: string): void {
    if (!isValidKhatmaDate(startDate)) {
      throw new Error('تاريخ بداية الختمة غير صالح.');
    }

    if (startDate < getLocalDateKey()) {
      throw new Error('يرجى اختيار تاريخ اليوم أو تاريخ لاحق.');
    }
  }

  private loadState(): KhatmaState {
    try {
      const stored = localStorage.getItem(KHATMA_STORAGE_KEY);

      this.storedSnapshot = stored;

      if (stored === null) {
        return createEmptyKhatmaState();
      }

      const parsed: unknown = JSON.parse(stored);

      if (!isValidKhatmaState(parsed)) {
        throw new Error('Invalid Khatma state.');
      }

      return parsed;
    } catch {
      this.storageErrorState.set(
        'تعذر استعادة بيانات الختمة المحفوظة. أعد فتح التطبيق قبل المتابعة.',
      );

      return createEmptyKhatmaState();
    }
  }

  private persistState(nextState: KhatmaState): void {
    if (this.storageError()) {
      throw new Error(this.storageError());
    }

    if (!isValidKhatmaState(nextState)) {
      throw new Error('تعذر تحديث بيانات الختمة.');
    }

    const serialized = JSON.stringify(nextState);

    try {
      const currentStored = localStorage.getItem(KHATMA_STORAGE_KEY);

      if (currentStored !== this.storedSnapshot) {
        this.storageErrorState.set(
          'تغيرت بيانات الختمة في نافذة أخرى. أعد فتح الصفحة لاستعادة أحدث تقدم.',
        );

        throw new Error(this.storageError());
      }

      localStorage.setItem(KHATMA_STORAGE_KEY, serialized);
    } catch {
      throw new Error(
        this.storageError() || 'تعذر حفظ تقدم الختمة على جهازك. يرجى المحاولة مرة أخرى.',
      );
    }

    this.storedSnapshot = serialized;

    this.state.set(nextState);
  }
}
