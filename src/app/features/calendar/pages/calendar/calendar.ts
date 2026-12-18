import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  LucideArrowLeft,
  LucideBookOpen,
  LucideCalendarDays,
  LucideChevronLeft,
  LucideChevronRight,
  LucideInfo,
} from '@lucide/angular';
import { CalendarDay } from '../../../../core/models/calendar.model';
import { CalendarService } from '../../../../core/services/calendar.service';

@Component({
  selector: 'app-calendar',
  imports: [
    LucideCalendarDays,
    LucideChevronLeft,
    LucideChevronRight,
    LucideInfo,
    LucideBookOpen,
    RouterLink,
    LucideArrowLeft,
  ],
  templateUrl: './calendar.html',
  styleUrl: './calendar.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Calendar {
  private readonly calendarService = inject(CalendarService);

  private readonly monthFormatter = new Intl.DateTimeFormat('ar-EG', {
    month: 'long',
    year: 'numeric',
  });

  private readonly hijriMonthFormatter = new Intl.DateTimeFormat('ar-EG', {
    calendar: 'islamic-civil',
    month: 'long',
    year: 'numeric',
  });

  private readonly fullDateFormatter = new Intl.DateTimeFormat('ar-EG', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  private readonly fullHijriDateFormatter = new Intl.DateTimeFormat('ar-EG', {
    calendar: 'islamic-civil',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  readonly weekDays = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];

  readonly currentMonth = signal(this.getMonthStart(new Date()));

  readonly selectedDate = signal(new Date());

  readonly calendarDays = computed(() => {
    const month = this.currentMonth();

    return this.calendarService.getCalendarDays(month.getFullYear(), month.getMonth());
  });

  readonly monthTitle = computed(() => this.monthFormatter.format(this.currentMonth()));

  readonly selectedHijriDateTitle = computed(() =>
    this.fullHijriDateFormatter.format(this.selectedDate()),
  );

  readonly hijriMonthTitle = computed(() => {
    const month = this.currentMonth();

    const firstDay = new Date(month.getFullYear(), month.getMonth(), 1);
    const lastDay = new Date(month.getFullYear(), month.getMonth() + 1, 0);

    const firstHijriMonth = this.hijriMonthFormatter.format(firstDay);
    const lastHijriMonth = this.hijriMonthFormatter.format(lastDay);

    return firstHijriMonth === lastHijriMonth
      ? firstHijriMonth
      : `${firstHijriMonth} – ${lastHijriMonth}`;
  });

  readonly selectedDay = computed(
    () => this.calendarDays().find((day) => this.isSelectedDay(day)) ?? null,
  );

  readonly selectedDateTitle = computed(() => this.fullDateFormatter.format(this.selectedDate()));

  constructor() {
    this.goToToday();
  }

  previousMonth(): void {
    this.changeMonth(-1);
  }

  nextMonth(): void {
    this.changeMonth(1);
  }

  goToToday(): void {
    this.calendarService.refreshToday();

    const today = this.calendarService.today();

    this.currentMonth.set(this.getMonthStart(today));
    this.selectedDate.set(today);
  }

  selectDay(day: CalendarDay): void {
    if (!day.isCurrentMonth) {
      this.currentMonth.set(this.getMonthStart(day.date));
    }

    this.selectedDate.set(day.date);
  }

  isSelectedDay(day: CalendarDay): boolean {
    const selected = this.selectedDate();

    return (
      day.date.getFullYear() === selected.getFullYear() &&
      day.date.getMonth() === selected.getMonth() &&
      day.date.getDate() === selected.getDate()
    );
  }

  private changeMonth(offset: number): void {
    const current = this.currentMonth();

    const next = new Date(current.getFullYear(), current.getMonth() + offset, 1);

    this.currentMonth.set(next);
    this.selectedDate.set(next);
  }

  private getMonthStart(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), 1);
  }
}
