import { KHATMA_TOTAL_PAGES } from '../constants/khatma';

import type { KhatmaHistoryItem, KhatmaPlan, KhatmaState } from '../models/khatma.model';

import { isValidKhatmaDate } from './khatma-date';

import { isValidCompletedPage, isValidKhatmaSchedule } from './khatma-engine';

export function createEmptyKhatmaState(): KhatmaState {
  return {
    version: 1,
    activePlan: null,
    history: [],
  };
}

function isValidId(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isValidTimestamp(value: unknown): value is string {
  return typeof value === 'string' && Number.isFinite(Date.parse(value));
}

export function isValidKhatmaPlan(value: unknown): value is KhatmaPlan {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const plan = value as Partial<KhatmaPlan>;

  if (
    !isValidId(plan.id) ||
    !isValidKhatmaDate(plan.startedOn) ||
    !isValidKhatmaSchedule(plan.schedule) ||
    !isValidCompletedPage(plan.completedThroughPage) ||
    !isValidTimestamp(plan.createdAt) ||
    !isValidTimestamp(plan.updatedAt)
  ) {
    return false;
  }

  return (
    plan.startedOn <= plan.schedule.startDate &&
    plan.completedThroughPage >= plan.schedule.startPage - 1 &&
    plan.completedThroughPage < KHATMA_TOTAL_PAGES
  );
}

export function isValidKhatmaHistoryItem(value: unknown): value is KhatmaHistoryItem {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const item = value as Partial<KhatmaHistoryItem>;

  return (
    isValidId(item.id) &&
    isValidKhatmaDate(item.startedOn) &&
    isValidKhatmaDate(item.targetEndDate) &&
    isValidTimestamp(item.completedAt) &&
    item.targetEndDate >= item.startedOn
  );
}

export function isValidKhatmaState(value: unknown): value is KhatmaState {
  if (!value || typeof value !== 'object') {
    return false;
  }

  const state = value as Partial<KhatmaState>;

  if (
    state.version !== 1 ||
    !Array.isArray(state.history) ||
    !state.history.every(isValidKhatmaHistoryItem)
  ) {
    return false;
  }

  if (state.activePlan !== null && !isValidKhatmaPlan(state.activePlan)) {
    return false;
  }

  const ids = state.history.map((item) => item.id);

  if (state.activePlan) {
    ids.push(state.activePlan.id);
  }

  return new Set(ids).size === ids.length;
}
