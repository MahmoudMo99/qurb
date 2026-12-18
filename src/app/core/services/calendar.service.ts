import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { ISLAMIC_EVENTS } from '../constants/islamic-events';
import { CalendarDay, HijriDate, IslamicCalendarEvent } from '../models/calendar.model';

@Injectable({
  providedIn: 'root',
})
export class CalendarService {
  private readonly destroyRef = inject(DestroyRef);

  private readonly todayState = signal(new Date());

  readonly today = this.todayState.asReadonly();

  private readonly hijriFormatter = new Intl.DateTimeFormat('en-US', {
    calendar: 'islamic-civil',
    numberingSystem: 'latn',
    day: 'numeric',
    month: 'numeric',
    year: 'numeric',
  });

  constructor() {
    const timer = setInterval(() => {
      this.refreshToday();
    }, 60_000);

    this.destroyRef.onDestroy(() => {
      clearInterval(timer);
    });
  }

  refreshToday(): void {
    const now = new Date();

    if (!this.isSameDay(now, this.todayState())) {
      this.todayState.set(now);
    }
  }

  getHijriDate(date: Date): HijriDate {
    const parts = this.hijriFormatter.formatToParts(date);

    return {
      day: Number(parts.find((part) => part.type === 'day')?.value),
      month: Number(parts.find((part) => part.type === 'month')?.value),
      year: Number(parts.find((part) => part.type === 'year')?.value),
    };
  }

  getCalendarDays(year: number, month: number): CalendarDay[] {
    const firstDay = new Date(year, month, 1);
    const today = this.today();

    const startOffset = (firstDay.getDay() + 1) % 7;

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const totalDays = Math.ceil((startOffset + daysInMonth) / 7) * 7;

    return Array.from({ length: totalDays }, (_, index) => {
      const date = new Date(year, month, index - startOffset + 1);
      const hijriDate = this.getHijriDate(date);

      return {
        date,
        hijriDate,
        isToday: this.isSameDay(date, today),
        isCurrentMonth: date.getMonth() === month,
        isFriday: date.getDay() === 5,
        events: this.getEvents(hijriDate),
      };
    });
  }

  getEvents(hijriDate: HijriDate): IslamicCalendarEvent[] {
    return ISLAMIC_EVENTS.filter(
      (event) => event.hijriMonth === hijriDate.month && event.hijriDay === hijriDate.day,
    );
  }

  private isSameDay(first: Date, second: Date): boolean {
    return (
      first.getFullYear() === second.getFullYear() &&
      first.getMonth() === second.getMonth() &&
      first.getDate() === second.getDate()
    );
  }
}
