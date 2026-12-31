/**
 * Local-timezone date helpers (never uses UTC ISO slicing for date keys,
 * avoiding off-by-one day bugs in UTC+8 mornings).
 */

export function formatLocalDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayDateString(now: Date = new Date()): string {
  return formatLocalDate(now);
}

export function parseLocalDate(dateStr: string): Date {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0, 0);
}

export function addDays(dateStr: string, offsetDays: number): string {
  const d = parseLocalDate(dateStr);
  d.setDate(d.getDate() + offsetDays);
  return formatLocalDate(d);
}

export function diffDays(earlierDateStr: string, laterDateStr: string): number {
  const a = parseLocalDate(earlierDateStr);
  const b = parseLocalDate(laterDateStr);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

/**
 * Returns 0 for Monday ... 6 for Sunday.
 */
export function getWeekdayIndexMon0(dateStr: string): number {
  const jsDay = parseLocalDate(dateStr).getDay(); // 0 = Sun, 1 = Mon ... 6 = Sat
  return (jsDay + 6) % 7;
}

export function formatFriendlyDate(dateStr: string): string {
  const d = parseLocalDate(dateStr);
  const weekdays = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return `${d.getMonth() + 1}月${d.getDate()}日 ${weekdays[d.getDay()]}`;
}

export interface CalendarCell {
  dateStr: string | null;
  dayNumber: number | null;
}

/**
 * Generates a 7-column Monday-first calendar grid for a given year & month (1-12).
 */
export function getMonthCalendarGrid(year: number, month1To12: number): CalendarCell[] {
  const firstDayStr = `${year}-${String(month1To12).padStart(2, '0')}-01`;
  const leadingBlanks = getWeekdayIndexMon0(firstDayStr);
  const daysInMonth = new Date(year, month1To12, 0).getDate();

  const cells: CalendarCell[] = [];
  for (let i = 0; i < leadingBlanks; i++) {
    cells.push({ dateStr: null, dayNumber: null });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({
      dateStr: `${year}-${String(month1To12).padStart(2, '0')}-${String(day).padStart(2, '0')}`,
      dayNumber: day,
    });
  }
  while (cells.length % 7 !== 0) {
    cells.push({ dateStr: null, dayNumber: null });
  }
  return cells;
}

export function formatDurationLabel(seconds: number): string {
  const safe = Math.max(0, Math.round(seconds));
  if (safe < 60) {
    return `${safe}秒`;
  }
  const mins = Math.floor(safe / 60);
  const rem = safe % 60;
  if (rem === 0) {
    return `${mins}分钟`;
  }
  return `${mins}分${rem}秒`;
}
