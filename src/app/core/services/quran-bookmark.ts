import { Injectable, signal } from '@angular/core';
import { QuranBookmark } from '../models/quran-bookmark.model';

@Injectable({
  providedIn: 'root',
})
export class QuranBookmarkService {
  private readonly storageKey = 'qurb_quran_bookmark';

  private readonly bookmarkState = signal<QuranBookmark | null>(this.loadBookmark());

  readonly bookmark = this.bookmarkState.asReadonly();

  setBookmark(surahNumber: number, ayahNumber: number, page: number): void {
    const bookmark: QuranBookmark = {
      surahNumber,
      ayahNumber,
      page,
      updatedAt: new Date().toISOString(),
    };

    localStorage.setItem(this.storageKey, JSON.stringify(bookmark));

    this.bookmarkState.set(bookmark);
  }

  removeBookmark(): void {
    localStorage.removeItem(this.storageKey);
    this.bookmarkState.set(null);
  }

  isBookmarked(surahNumber: number, ayahNumber: number): boolean {
    const bookmark = this.bookmark();

    return bookmark?.surahNumber === surahNumber && bookmark?.ayahNumber === ayahNumber;
  }

  private loadBookmark(): QuranBookmark | null {
    try {
      const stored = localStorage.getItem(this.storageKey);

      if (!stored) return null;

      const bookmark: unknown = JSON.parse(stored);

      return this.isValidBookmark(bookmark) ? bookmark : null;
    } catch {
      return null;
    }
  }
  private isValidBookmark(value: unknown): value is QuranBookmark {
    if (!value || typeof value !== 'object') {
      return false;
    }

    const bookmark = value as Partial<QuranBookmark>;

    return (
      typeof bookmark.surahNumber === 'number' &&
      Number.isInteger(bookmark.surahNumber) &&
      bookmark.surahNumber >= 1 &&
      bookmark.surahNumber <= 114 &&
      typeof bookmark.ayahNumber === 'number' &&
      Number.isInteger(bookmark.ayahNumber) &&
      bookmark.ayahNumber >= 1 &&
      bookmark.ayahNumber <= 286 &&
      typeof bookmark.page === 'number' &&
      Number.isInteger(bookmark.page) &&
      bookmark.page >= 1 &&
      bookmark.page <= 604 &&
      typeof bookmark.updatedAt === 'string' &&
      Number.isFinite(Date.parse(bookmark.updatedAt))
    );
  }
}
