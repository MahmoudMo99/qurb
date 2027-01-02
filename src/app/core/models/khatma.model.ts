export type KhatmaPlanPreset = 7 | 15 | 30 | 60;

export interface KhatmaReadingPosition {
  page: number;
  juz: number;
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
}

export interface KhatmaPageRange {
  startPage: number;
  endPage: number;
}

export interface KhatmaJuzRange extends KhatmaPageRange {
  juz: number;
}

export interface KhatmaSchedule {
  startDate: string;
  durationDays: number;
  startPage: number;
}

export interface KhatmaDailyPortion extends KhatmaPageRange {
  dayNumber: number;
  date: string;
  pageCount: number;
}

export interface KhatmaPlan {
  id: string;
  startedOn: string;
  schedule: KhatmaSchedule;
  completedThroughPage: number;
  createdAt: string;
  updatedAt: string;
}

export interface KhatmaHistoryItem {
  id: string;
  startedOn: string;
  targetEndDate: string;
  completedAt: string;
}

export interface KhatmaState {
  version: 1;
  activePlan: KhatmaPlan | null;
  history: KhatmaHistoryItem[];
}

export interface KhatmaProgress {
  completedPages: number;
  remainingPages: number;
  percentage: number;
  completedJuz: number;
  remainingJuz: number;
  nextPage: number | null;
}

export type KhatmaScheduleStatus =
  'not-started' | 'on-track' | 'ahead' | 'behind' | 'overdue' | 'completed';

export interface KhatmaPageMetadata {
  page: number;
  start: KhatmaReadingPosition;
  end: KhatmaReadingPosition;
}

export interface KhatmaQuranMetadata {
  pages: KhatmaPageMetadata[];
  juzRanges: KhatmaJuzRange[];
}

export interface KhatmaReadingRange extends KhatmaPageRange {
  start: KhatmaReadingPosition;
  end: KhatmaReadingPosition;
}

export interface KhatmaJuzProgress extends KhatmaJuzRange {
  totalPages: number;
  completedPages: number;
  percentage: number;
  status: 'completed' | 'in-progress' | 'pending';
}
