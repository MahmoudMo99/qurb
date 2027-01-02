import { KHATMA_TOTAL_JUZ, KHATMA_TOTAL_PAGES } from '../constants/khatma';

import type {
  KhatmaJuzRange,
  KhatmaPageMetadata,
  KhatmaPageRange,
  KhatmaQuranMetadata,
  KhatmaReadingPosition,
  KhatmaReadingRange,
} from '../models/khatma.model';

import type { OfficialQuranAyah } from '../models/quran.model';

import { isValidKhatmaPage } from './khatma-engine';

function mapReadingPosition(ayah: OfficialQuranAyah): KhatmaReadingPosition {
  return {
    page: ayah.page,
    juz: ayah.jozz,
    surahNumber: ayah.sura_no,
    surahName: ayah.sura_name_ar,
    ayahNumber: ayah.aya_no,
  };
}

export function buildKhatmaQuranMetadata(ayahs: readonly OfficialQuranAyah[]): KhatmaQuranMetadata {
  if (ayahs.length !== 6236) {
    throw new Error('Invalid Quran dataset length.');
  }

  const pages = new Map<number, KhatmaPageMetadata>();
  const juzRanges = new Map<number, KhatmaJuzRange>();

  let previousPage = 0;
  let previousJuz = 0;

  for (let index = 0; index < ayahs.length; index++) {
    const ayah = ayahs[index];

    if (
      ayah.id !== index + 1 ||
      !isValidKhatmaPage(ayah.page) ||
      !Number.isInteger(ayah.jozz) ||
      ayah.jozz < 1 ||
      ayah.jozz > KHATMA_TOTAL_JUZ ||
      ayah.page < previousPage ||
      ayah.jozz < previousJuz
    ) {
      throw new Error('Invalid Quran reading metadata.');
    }

    const position = mapReadingPosition(ayah);
    const existingPage = pages.get(ayah.page);

    if (existingPage) {
      existingPage.end = position;
    } else {
      pages.set(ayah.page, {
        page: ayah.page,
        start: position,
        end: position,
      });
    }

    const existingJuz = juzRanges.get(ayah.jozz);

    if (existingJuz) {
      existingJuz.endPage = ayah.page;
    } else {
      juzRanges.set(ayah.jozz, {
        juz: ayah.jozz,
        startPage: ayah.page,
        endPage: ayah.page,
      });
    }

    previousPage = ayah.page;
    previousJuz = ayah.jozz;
  }

  if (pages.size !== KHATMA_TOTAL_PAGES || juzRanges.size !== KHATMA_TOTAL_JUZ) {
    throw new Error('Incomplete Quran reading metadata.');
  }

  return {
    pages: [...pages.values()].sort((a, b) => a.page - b.page),
    juzRanges: [...juzRanges.values()].sort((a, b) => a.juz - b.juz),
  };
}

export function getKhatmaPageMetadata(
  metadata: KhatmaQuranMetadata,
  page: number,
): KhatmaPageMetadata | null {
  if (!isValidKhatmaPage(page)) {
    return null;
  }

  const result = metadata.pages[page - 1];

  return result?.page === page ? result : null;
}

export function getKhatmaReadingRange(
  metadata: KhatmaQuranMetadata,
  range: KhatmaPageRange,
): KhatmaReadingRange | null {
  if (range.startPage > range.endPage) {
    return null;
  }

  const startPage = getKhatmaPageMetadata(metadata, range.startPage);

  const endPage = getKhatmaPageMetadata(metadata, range.endPage);

  if (!startPage || !endPage) {
    return null;
  }

  return {
    startPage: range.startPage,
    endPage: range.endPage,
    start: startPage.start,
    end: endPage.end,
  };
}
