import { KHATMA_MAX_DURATION, KHATMA_MIN_DURATION, KHATMA_TOTAL_PAGES } from '../constants/khatma';

import type {
  KhatmaDailyPortion,
  KhatmaPageRange,
  KhatmaPlan,
  KhatmaSchedule,
  KhatmaScheduleStatus,
} from '../models/khatma.model';

import { addKhatmaDays, getKhatmaDayDifference, isValidKhatmaDate } from './khatma-date';

export function isValidKhatmaPage(page: unknown): page is number {
  return (
    typeof page === 'number' && Number.isInteger(page) && page >= 1 && page <= KHATMA_TOTAL_PAGES
  );
}

export function isValidCompletedPage(page: unknown): page is number {
  return (
    typeof page === 'number' && Number.isInteger(page) && page >= 0 && page <= KHATMA_TOTAL_PAGES
  );
}

export function isValidKhatmaDuration(
  durationDays: unknown,
  remainingPages: number = KHATMA_TOTAL_PAGES,
): durationDays is number {
  return (
    typeof durationDays === 'number' &&
    Number.isInteger(durationDays) &&
    durationDays >= KHATMA_MIN_DURATION &&
    durationDays <= KHATMA_MAX_DURATION &&
    durationDays <= remainingPages
  );
}

export function isValidKhatmaSchedule(value: unknown): value is KhatmaSchedule {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const schedule = value as Partial<KhatmaSchedule>;

  if (!isValidKhatmaDate(schedule.startDate) || !isValidKhatmaPage(schedule.startPage)) {
    return false;
  }

  const remainingPages = KHATMA_TOTAL_PAGES - schedule.startPage + 1;

  if (!isValidKhatmaDuration(schedule.durationDays, remainingPages)) {
    return false;
  }

  try {
    addKhatmaDays(schedule.startDate, schedule.durationDays - 1);

    return true;
  } catch {
    return false;
  }
}

export function createKhatmaSchedule(
  startDate: string,
  durationDays: number,
  startPage = 1,
): KhatmaSchedule {
  const schedule: KhatmaSchedule = {
    startDate,
    durationDays,
    startPage,
  };

  if (!isValidKhatmaSchedule(schedule)) {
    throw new RangeError('Invalid Khatma schedule.');
  }

  return schedule;
}

export function getKhatmaEndDate(schedule: KhatmaSchedule): string {
  return addKhatmaDays(schedule.startDate, schedule.durationDays - 1);
}

export function getKhatmaDayNumber(schedule: KhatmaSchedule, date: string): number {
  return getKhatmaDayDifference(schedule.startDate, date) + 1;
}

export function getKhatmaDailyPortion(
  schedule: KhatmaSchedule,
  dayNumber: number,
): KhatmaDailyPortion | null {
  if (!Number.isInteger(dayNumber) || dayNumber < 1 || dayNumber > schedule.durationDays) {
    return null;
  }

  const remainingPages = KHATMA_TOTAL_PAGES - schedule.startPage + 1;

  const startPage =
    schedule.startPage + Math.floor(((dayNumber - 1) * remainingPages) / schedule.durationDays);

  const endPage =
    schedule.startPage + Math.floor((dayNumber * remainingPages) / schedule.durationDays) - 1;

  return {
    dayNumber,
    date: addKhatmaDays(schedule.startDate, dayNumber - 1),
    startPage,
    endPage,
    pageCount: endPage - startPage + 1,
  };
}

export function getKhatmaPortionForDate(
  schedule: KhatmaSchedule,
  date: string,
): KhatmaDailyPortion | null {
  const dayNumber = getKhatmaDayNumber(schedule, date);

  return getKhatmaDailyPortion(schedule, dayNumber);
}

export function generateKhatmaDailyPortions(schedule: KhatmaSchedule): KhatmaDailyPortion[] {
  if (!isValidKhatmaSchedule(schedule)) {
    throw new RangeError('Invalid Khatma schedule.');
  }

  const portions: KhatmaDailyPortion[] = [];

  for (let day = 1; day <= schedule.durationDays; day++) {
    const portion = getKhatmaDailyPortion(schedule, day);

    if (portion) {
      portions.push(portion);
    }
  }

  return portions;
}

export function getExpectedCompletedPage(schedule: KhatmaSchedule, date: string): number {
  const dayNumber = getKhatmaDayNumber(schedule, date);

  if (dayNumber < 1) {
    return schedule.startPage - 1;
  }

  if (dayNumber >= schedule.durationDays) {
    return KHATMA_TOTAL_PAGES;
  }

  return getKhatmaDailyPortion(schedule, dayNumber)?.endPage ?? schedule.startPage - 1;
}

export function getKhatmaScheduleStatus(plan: KhatmaPlan, date: string): KhatmaScheduleStatus {
  if (plan.completedThroughPage === KHATMA_TOTAL_PAGES) {
    return 'completed';
  }

  const dayNumber = getKhatmaDayNumber(plan.schedule, date);

  if (dayNumber < 1) {
    return 'not-started';
  }

  if (dayNumber > plan.schedule.durationDays) {
    return 'overdue';
  }

  const expectedToday = getExpectedCompletedPage(plan.schedule, date);

  const expectedYesterday = getExpectedCompletedPage(plan.schedule, addKhatmaDays(date, -1));

  if (plan.completedThroughPage > expectedToday) {
    return 'ahead';
  }

  if (plan.completedThroughPage < expectedYesterday) {
    return 'behind';
  }

  return 'on-track';
}

export function getRemainingDailyReading(plan: KhatmaPlan, date: string): KhatmaPageRange | null {
  if (plan.completedThroughPage >= KHATMA_TOTAL_PAGES) {
    return null;
  }

  const dayNumber = getKhatmaDayNumber(plan.schedule, date);

  if (dayNumber < 1) {
    return null;
  }

  const startPage = plan.completedThroughPage + 1;

  const endPage = getExpectedCompletedPage(plan.schedule, date);

  if (startPage > endPage) {
    return null;
  }

  return {
    startPage,
    endPage,
  };
}

export function rescheduleKhatma(
  plan: KhatmaPlan,
  startDate: string,
  durationDays: number,
): KhatmaSchedule {
  if (
    !isValidCompletedPage(plan.completedThroughPage) ||
    plan.completedThroughPage === KHATMA_TOTAL_PAGES
  ) {
    throw new RangeError('Khatma cannot be rescheduled.');
  }

  return createKhatmaSchedule(startDate, durationDays, plan.completedThroughPage + 1);
}
