const MS_PER_DAY = 86_400_000;

export function getLocalDateKey(date: Date = new Date()): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  return `${year}-${month}-${day}`;
}

export function isValidKhatmaDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }

  const timestamp = Date.parse(`${value}T00:00:00.000Z`);

  if (!Number.isFinite(timestamp)) {
    return false;
  }

  return new Date(timestamp).toISOString().slice(0, 10) === value;
}

function getDateTimestamp(date: string): number {
  if (!isValidKhatmaDate(date)) {
    throw new RangeError('Invalid Khatma date.');
  }

  return Date.parse(`${date}T00:00:00.000Z`);
}

export function addKhatmaDays(date: string, days: number): string {
  if (!Number.isSafeInteger(days)) {
    throw new RangeError('Invalid number of days.');
  }

  const timestamp = getDateTimestamp(date);

  const result = new Date(timestamp + days * MS_PER_DAY);

  const dateKey = result.toISOString().slice(0, 10);

  if (!isValidKhatmaDate(dateKey)) {
    throw new RangeError('Invalid resulting Khatma date.');
  }

  return dateKey;
}

export function getKhatmaDayDifference(startDate: string, endDate: string): number {
  return (getDateTimestamp(endDate) - getDateTimestamp(startDate)) / MS_PER_DAY;
}
