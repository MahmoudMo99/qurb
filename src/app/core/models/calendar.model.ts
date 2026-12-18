export interface HijriDate {
  day: number;
  month: number;
  year: number;
}

export interface CalendarDay {
  date: Date;
  hijriDate: HijriDate;
  isToday: boolean;
  isCurrentMonth: boolean;
  isFriday: boolean;
  events: IslamicCalendarEvent[];
}

export interface IslamicCalendarEvent {
  id: string;
  title: string;
  description?: string;
  hijriMonth: number;
  hijriDay: number;
}
