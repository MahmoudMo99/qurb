import { KhatmaPlanPreset } from '../models/khatma.model';

export const KHATMA_TOTAL_PAGES = 604;
export const KHATMA_TOTAL_JUZ = 30;

export const KHATMA_MIN_DURATION = 1;
export const KHATMA_MAX_DURATION = KHATMA_TOTAL_PAGES;

export const KHATMA_STORAGE_KEY = 'qurb_quran_khatma';

export const KHATMA_PLAN_PRESETS: ReadonlyArray<{
  days: KhatmaPlanPreset;
  label: string;
  description: string;
}> = [
  {
    days: 7,
    label: 'أسبوع',
    description: 'خطة قراءة مكثفة',
  },
  {
    days: 15,
    label: '15 يومًا',
    description: 'خطة قراءة متوسطة',
  },
  {
    days: 30,
    label: '30 يومًا',
    description: 'خطة قراءة متوازنة',
  },
  {
    days: 60,
    label: '60 يومًا',
    description: 'خطة قراءة ميسّرة',
  },
];

export const KHATMA_DEFAULT_DURATION: KhatmaPlanPreset = 30;
