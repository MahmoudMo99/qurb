import { IslamicCalendarEvent } from '../models/calendar.model';

export const ISLAMIC_EVENTS: readonly IslamicCalendarEvent[] = [
  {
    id: 'hijri-new-year',
    title: 'بداية العام الهجري',
    hijriMonth: 1,
    hijriDay: 1,
  },
  {
    id: 'ashura',
    title: 'يوم عاشوراء',
    hijriMonth: 1,
    hijriDay: 10,
  },
  {
    id: 'ramadan-start',
    title: 'بداية شهر رمضان',
    hijriMonth: 9,
    hijriDay: 1,
  },
  {
    id: 'eid-al-fitr',
    title: 'عيد الفطر',
    hijriMonth: 10,
    hijriDay: 1,
  },
  {
    id: 'dhul-hijjah-start',
    title: 'بداية شهر ذي الحجة',
    hijriMonth: 12,
    hijriDay: 1,
  },
  {
    id: 'arafah',
    title: 'يوم عرفة',
    hijriMonth: 12,
    hijriDay: 9,
  },
  {
    id: 'eid-al-adha',
    title: 'عيد الأضحى',
    hijriMonth: 12,
    hijriDay: 10,
  },
  {
    id: 'tashreeq-first',
    title: 'أول أيام التشريق',
    hijriMonth: 12,
    hijriDay: 11,
  },
  {
    id: 'tashreeq-second',
    title: 'ثاني أيام التشريق',
    hijriMonth: 12,
    hijriDay: 12,
  },
  {
    id: 'tashreeq-third',
    title: 'ثالث أيام التشريق',
    hijriMonth: 12,
    hijriDay: 13,
  },
];
