import { localeOf, texts, type Language } from './language';

/** A minute, in milliseconds. */
export const MINUTE_MS = 60_000;
/** A day of 24 hours, in milliseconds. A calendar day across a daylight-saving change is an hour shorter or longer. */
export const DAY_MS = 86_400_000;

/** 12-hour clock time, optionally with seconds. Built by hand so the space before AM/PM is always a plain one. */
function clockTime(time: Date, { seconds = false } = {}): string {
  const second = seconds ? ':' + String(time.getSeconds()).padStart(2, '0') : '';
  return formatWallTime({ hours: time.getHours(), minutes: time.getMinutes() }, 'en', second);
}

/** "9:05 AM" in English; in German the 24-hour clock, "9:05" and "21:05". Built by hand so the space before AM/PM is always a plain one. */
function formatWallTime({ hours, minutes }: Pick<WallClock, 'hours' | 'minutes'>, language: Language, seconds = ''): string {
  const minute = String(minutes).padStart(2, '0');
  if (language === 'de') return `${hours}:${minute}${seconds}`;
  return `${hours % 12 || 12}:${minute}${seconds} ${hours < 12 ? 'AM' : 'PM'}`;
}

/**
 * Clock time, e.g. "9:05 AM", or "21:05" in German: local time, or the
 * wall-clock time in `timeZone` (an IANA name) when given.
 */
export function formatTime(time: Date, language: Language, timeZone?: string): string {
  return formatWallTime(timeZone ? wallClock(time, timeZone) : { hours: time.getHours(), minutes: time.getMinutes() }, language);
}

/** A whole hour as Rain Ahead says it: "3 PM", or "15 Uhr" in German. Other times as `formatTime`. */
export function formatHour(time: Date, language: Language, timeZone?: string): string {
  const { hours, minutes } = timeZone ? wallClock(time, timeZone) : { hours: time.getHours(), minutes: time.getMinutes() };
  if (minutes) return formatTime(time, language, timeZone);
  return language === 'de' ? `${hours} Uhr` : `${hours % 12 || 12} ${hours < 12 ? 'AM' : 'PM'}`;
}

/** What a wall clock in some time zone shows at a moment. `month` is 0-based, like `Date`'s. */
interface WallClock {
  year: number;
  month: number;
  day: number;
  hours: number;
  minutes: number;
}

const zonedFormats = new Map<string, Intl.DateTimeFormat>();

/**
 * The date and time a wall clock in `timeZone` (an IANA name such as
 * "Asia/Tokyo") shows at `time`; local time without one. Throws a RangeError
 * for a time zone the browser doesn't know.
 */
export function wallClock(time: Date, timeZone?: string): WallClock {
  if (!timeZone) {
    return { year: time.getFullYear(), month: time.getMonth(), day: time.getDate(), hours: time.getHours(), minutes: time.getMinutes() };
  }
  let format = zonedFormats.get(timeZone);
  if (!format) {
    format = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: 'numeric',
      day: 'numeric',
      hour: 'numeric',
      minute: 'numeric',
      hourCycle: 'h23',
    });
    zonedFormats.set(timeZone, format);
  }
  const parts = format.formatToParts(time);
  const part = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find((p) => p.type === type)?.value);
  return { year: part('year'), month: part('month') - 1, day: part('day'), hours: part('hour') % 24, minutes: part('minute') };
}

/** Whether the browser knows `timeZone`, an IANA name such as "Asia/Tokyo". */
export function isTimeZone(timeZone: unknown): timeZone is string {
  if (typeof timeZone !== 'string' || !timeZone) return false;
  try {
    new Intl.DateTimeFormat('en-US', { timeZone });
    return true;
  } catch {
    return false;
  }
}

/**
 * How far ahead of UTC a wall clock in `timeZone` is at `time`, in minutes
 * (negative behind it); the local offset without one.
 */
export function utcOffsetMinutes(time: Date, timeZone?: string): number {
  if (!timeZone) return -time.getTimezoneOffset();
  const wall = wallClock(time, timeZone);
  const asUtc = Date.UTC(wall.year, wall.month, wall.day, wall.hours, wall.minutes);
  return Math.round((asUtc - Math.floor(time.getTime() / MINUTE_MS) * MINUTE_MS) / MINUTE_MS);
}

/** A length of time in whole minutes, e.g. "9 h 41 min", "5 h", "12 min", the same in German. */
export function formatDuration(totalMinutes: number): string {
  const minutes = Math.round(Math.abs(totalMinutes));
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  if (!hours) return `${rest} min`;
  return rest ? `${hours} h ${rest} min` : `${hours} h`;
}

const dateFormats = new Map<string, Intl.DateTimeFormat>();

/** Formats `date` in the language's locale with `options`, reusing the formatter. */
export function formatInLocale(date: Date, language: Language, options: Intl.DateTimeFormatOptions): string {
  const key = language + JSON.stringify(options);
  let format = dateFormats.get(key);
  if (!format) {
    format = new Intl.DateTimeFormat(localeOf(language), options);
    dateFormats.set(key, format);
  }
  return format.format(date);
}

/** Today's date, e.g. "Thursday, November 12", or "Donnerstag, 12. November". */
export function formatDate(date: Date, language: Language): string {
  return formatInLocale(date, language, { weekday: 'long', month: 'long', day: 'numeric' });
}

/** A day as lists and headings name it, e.g. "Thu, Nov 12", or "Do., 12. Nov.". */
export function formatShortDate(date: Date, language: Language): string {
  return formatInLocale(date, language, { weekday: 'short', month: 'short', day: 'numeric' });
}

/** A day with its year, e.g. "May 31, 2027", or "31. Mai 2027". */
export function formatLongDate(date: Date, language: Language): string {
  return formatInLocale(date, language, { month: 'long', day: 'numeric', year: 'numeric' });
}

/** Whole calendar days from `earlier` to `later`, in local time. */
function calendarDaysBetween(earlier: Date, later: Date): number {
  const midnight = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
  // Rounded, because a day across a daylight-saving change is 23 or 25 hours long.
  return Math.round((midnight(later) - midnight(earlier)) / DAY_MS);
}

const yesterday = texts({ en: 'Yesterday', de: 'Gestern' });

/**
 * When something happened, as a list shows it: "9:05 AM" today, then
 * "Yesterday", "Nov 10", "Nov 10, 2025"; in German "9:05", "Gestern", "10. Nov.", "10. Nov. 2025".
 */
export function formatWhen(at: Date, now: Date, language: Language): string {
  const days = calendarDaysBetween(at, now);
  if (days <= 0) return formatTime(at, language);
  if (days === 1) return yesterday(language);
  return formatInLocale(at, language, { month: 'short', day: 'numeric', ...(at.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }) });
}

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** A moment in local time, to the second, e.g. "Thu, Nov 12, 2026, 9:05:30 AM". English only: Dev Utilities stays English. */
export function formatDateTime(date: Date): string {
  const day = `${WEEKDAYS[date.getDay()]}, ${MONTHS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`;
  return `${day}, ${clockTime(date, { seconds: true })}`;
}
