import { KHATMA_TOTAL_JUZ, KHATMA_TOTAL_PAGES } from '../constants/khatma';

import type {
  KhatmaJuzProgress,
  KhatmaProgress,
  KhatmaQuranMetadata,
} from '../models/khatma.model';

import { isValidCompletedPage } from './khatma-engine';

export function getKhatmaJuzProgress(
  metadata: KhatmaQuranMetadata,
  completedThroughPage: number,
): KhatmaJuzProgress[] {
  if (!isValidCompletedPage(completedThroughPage)) {
    throw new RangeError('Invalid Khatma progress.');
  }

  return metadata.juzRanges.map((range) => {
    const totalPages = range.endPage - range.startPage + 1;

    const completedPages = Math.max(
      0,
      Math.min(totalPages, completedThroughPage - range.startPage + 1),
    );

    const percentage = (completedPages / totalPages) * 100;

    return {
      ...range,
      totalPages,
      completedPages,
      percentage,
      status:
        completedPages === totalPages
          ? 'completed'
          : completedPages > 0
            ? 'in-progress'
            : 'pending',
    };
  });
}

export function getKhatmaProgress(
  metadata: KhatmaQuranMetadata,
  completedThroughPage: number,
): KhatmaProgress {
  if (!isValidCompletedPage(completedThroughPage)) {
    throw new RangeError('Invalid Khatma progress.');
  }

  const completedPages = completedThroughPage;

  const remainingPages = KHATMA_TOTAL_PAGES - completedPages;

  const completedJuz = metadata.juzRanges.filter(
    (range) => completedThroughPage >= range.endPage,
  ).length;

  return {
    completedPages,
    remainingPages,
    percentage: (completedPages / KHATMA_TOTAL_PAGES) * 100,
    completedJuz,
    remainingJuz: KHATMA_TOTAL_JUZ - completedJuz,
    nextPage: remainingPages > 0 ? completedPages + 1 : null,
  };
}
