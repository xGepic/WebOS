import { MINUTE_MS, formatHour, formatTime, isTimeZone, wallClock } from '../format';
import { texts, type Language } from '../language';
import { isFiniteNumber, isRecord } from '../guards';

/**
 * Weather for the Weather Widget, from Open-Meteo (free, no key). It is not a
 * Data Source: it isn't personal data and doesn't come from the user's server.
 * Only the chosen city's coordinates are sent.
 */

/** A city the user chose in Settings, with the coordinates the forecast is fetched for. */
export interface WeatherCity {
  name: string;
  /** State, province or similar; empty when the geocoder gives none. */
  region: string;
  /** Empty when the geocoder gives none. */
  country: string;
  latitude: number;
  longitude: number;
  /**
   * The city's IANA time zone, e.g. "Europe/Vienna", when the geocoder gives
   * one the browser knows. Cities chosen before webOS kept it have none.
   */
  timeZone?: string;
}

export type WeatherCondition =
  | 'clear'
  | 'partly-cloudy'
  | 'cloudy'
  | 'fog'
  | 'drizzle'
  | 'rain'
  | 'snow'
  | 'showers'
  | 'thunderstorm';

/** The last forecast fetched, as stored. Temperatures are °C, as the API gives them. */
export interface WeatherReport {
  /** When it was fetched (epoch milliseconds). */
  fetchedAt: number;
  temperature: number;
  /** Today's high and low, in the city's own time zone. */
  high: number;
  low: number;
  condition: WeatherCondition;
  /** Whether the sun is up in the city, so a clear night shows a moon. */
  isDay: boolean;
  /**
   * The Forecast: today and the six days after it, in the city's own time zone.
   * Reports stored by builds before the Forecast have none, and are fetched again.
   */
  days?: ForecastDay[];
  /**
   * The next 24 hours from the hour it was fetched in, for Rain Ahead. Reports
   * stored by builds before Rain Ahead have none, and are fetched again.
   */
  hours?: ForecastHour[];
}

/** One hour of the forecast, as stored. */
export interface ForecastHour {
  /** When the hour starts (epoch milliseconds). */
  time: number;
  condition: WeatherCondition;
}

/** One day of the Forecast, as stored. */
export interface ForecastDay {
  /** The day in the city, as `2026-11-14`. */
  date: string;
  high: number;
  low: number;
  condition: WeatherCondition;
  /** The highest chance of rain or snow in the day, in percent, when the forecast gives one. */
  rainChance?: number;
}

/** One day of the Forecast, as the Weather Widget shows it. */
export interface ForecastDayView {
  /** As `2026-11-14`. */
  date: string;
  /** "Today", or the weekday, e.g. "Mon". */
  day: string;
  /** "Today", or the weekday in full, e.g. "Monday", for screen readers. */
  dayName: string;
  /** Whole degrees Celsius. */
  high: number;
  low: number;
  condition: WeatherCondition;
  /** The condition in words, e.g. "Rain". */
  label: string;
  /** The chance of rain or snow to the nearest 10%, when that is 20% or more; otherwise undefined. */
  rainChance?: number;
}

/** What the Weather Widget shows. */
export type WeatherView =
  | { status: 'no-city' }
  | { status: 'loading' | 'unavailable'; city: string }
  | {
      status: 'ready';
      city: string;
      /** Whole degrees Celsius. */
      temperature: number;
      high: number;
      low: number;
      condition: WeatherCondition;
      /** The condition in words, e.g. "Partly cloudy". */
      label: string;
      isDay: boolean;
      /** When the shown weather was fetched, e.g. "6:10 PM", if that was over an hour ago; otherwise undefined. */
      updatedAt?: string;
      /** The Forecast from today on, at most seven days. Empty until a report with one is fetched. */
      days: ForecastDayView[];
      /**
       * Rain Ahead: when rain or snow starts or stops in the next 12 hours, e.g.
       * "Rain from 3 PM", "Snow until 9 PM" or "Dry for the next 12 hours".
       * Undefined when the stored hours don't reach far enough to say.
       */
      ahead?: string;
    };

/** A new tab fetches the weather again once the last report is this old. */
const REFRESH_AFTER_MS = 30 * MINUTE_MS;
/** Older than this, the Widget says when the weather it shows is from. */
const SAY_WHEN_AFTER_MS = 60 * MINUTE_MS;
/** The most matches a city search offers. */
const MAX_CITIES = 5;
/** Days in the Forecast, today included. */
const FORECAST_DAYS = 7;
/** A smaller chance of rain or snow isn't worth showing. */
const SHOW_RAIN_FROM = 20;
const HOUR_MS = 60 * MINUTE_MS;
/** Hours of the forecast stored, from the hour it is fetched in. */
const FORECAST_HOURS = 24;
/** How far ahead Rain Ahead looks. */
const AHEAD_HOURS = 12;

const weatherText = texts({
  en: {
    conditions: {
      clear: 'Clear',
      'partly-cloudy': 'Partly cloudy',
      cloudy: 'Cloudy',
      fog: 'Fog',
      drizzle: 'Drizzle',
      rain: 'Rain',
      snow: 'Snow',
      showers: 'Showers',
      thunderstorm: 'Thunderstorm',
    } as Record<WeatherCondition, string>,
    /** Sunday first, as `Date.getDay` counts. */
    weekdays: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'] as readonly string[],
    /** A short weekday: "Mon". */
    shortDay: (weekday: string) => weekday.slice(0, 3),
    today: 'Today',
    rain: 'Rain',
    snow: 'Snow',
    tomorrow: (time: string) => `${time} tomorrow`,
    until: (fall: string, time: string) => `${fall} until ${time}`,
    throughout: (fall: string, hours: number) => `${fall} for the next ${hours} hours`,
    from: (fall: string, time: string) => `${fall} from ${time}`,
    dry: (hours: number) => `Dry for the next ${hours} hours`,
  },
  de: {
    conditions: {
      clear: 'Klar',
      'partly-cloudy': 'Teilweise bewölkt',
      cloudy: 'Bewölkt',
      fog: 'Nebel',
      drizzle: 'Nieselregen',
      rain: 'Regen',
      snow: 'Schnee',
      showers: 'Regenschauer',
      thunderstorm: 'Gewitter',
    },
    weekdays: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
    shortDay: (weekday) => weekday.slice(0, 2),
    today: 'Heute',
    rain: 'Regen',
    snow: 'Schnee',
    tomorrow: (time) => `morgen ${time}`,
    until: (fall, time) => `${fall} bis ${time}`,
    throughout: (fall, hours) => `${fall} in den nächsten ${hours} Stunden`,
    from: (fall, time) => `${fall} ab ${time}`,
    dry: (hours) => `Trocken in den nächsten ${hours} Stunden`,
  },
});

/** The condition for a WMO weather interpretation code, as Open-Meteo reports them. */
function conditionFor(code: number): WeatherCondition {
  if (code <= 1) return 'clear';
  if (code === 2) return 'partly-cloudy';
  if (code === 3) return 'cloudy';
  if (code === 45 || code === 48) return 'fog';
  if (code >= 51 && code <= 57) return 'drizzle';
  if (code >= 61 && code <= 67) return 'rain';
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) return 'snow';
  if (code >= 80 && code <= 82) return 'showers';
  if (code >= 95 && code <= 99) return 'thunderstorm';
  return 'cloudy';
}

/** The forecast request for a city: current conditions, the next 24 hours, and the next seven days from today, in the city's time zone. */
export function forecastUrl(city: WeatherCity): string {
  const params = new URLSearchParams({
    latitude: city.latitude.toFixed(4),
    longitude: city.longitude.toFixed(4),
    current: 'temperature_2m,weather_code,is_day',
    daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
    hourly: 'weather_code',
    timezone: 'auto',
    forecast_days: String(FORECAST_DAYS),
    forecast_hours: String(FORECAST_HOURS),
  });
  return `https://api.open-meteo.com/v1/forecast?${params}`;
}

/** The geocoding request that finds cities matching what the user typed. */
export function citySearchUrl(query: string, language: Language): string {
  const params = new URLSearchParams({ name: query.trim(), count: String(MAX_CITIES), language, format: 'json' });
  return `https://geocoding-api.open-meteo.com/v1/search?${params}`;
}

const text = (value: unknown) => (typeof value === 'string' ? value : '');

/** The report in a forecast response. Throws if the response isn't what webOS asked for. */
export function parseForecast(response: unknown, fetchedAt: number): WeatherReport {
  const current = isRecord(response) ? response['current'] : undefined;
  const daily = isRecord(response) ? response['daily'] : undefined;
  if (!isRecord(current) || !isRecord(daily)) throw new Error('The weather response is missing its forecast.');
  const temperature = current['temperature_2m'];
  const code = current['weather_code'];
  const days = parseDays(daily);
  if (!isFiniteNumber(temperature) || !isFiniteNumber(code) || days.length === 0) {
    throw new Error('The weather response has an unexpected shape.');
  }
  const [{ high, low }] = days;
  const hours = parseHours(response as Record<string, unknown>);
  return { fetchedAt, temperature, high, low, condition: conditionFor(code), isDay: current['is_day'] !== 0, days, hours };
}

/**
 * The hours in a forecast response's `hourly` part, up to the first one it
 * gives without a time or code. Its times are the city's wall clock, so they
 * are placed with the response's UTC offset; there are none without one.
 */
function parseHours(response: Record<string, unknown>): ForecastHour[] {
  const hourly = response['hourly'];
  const offset = response['utc_offset_seconds'];
  if (!isRecord(hourly) || !isFiniteNumber(offset)) return [];
  const times = Array.isArray(hourly['time']) ? (hourly['time'] as unknown[]) : [];
  const codes = Array.isArray(hourly['weather_code']) ? (hourly['weather_code'] as unknown[]) : [];
  const hours: ForecastHour[] = [];
  for (const [i, time] of times.entries()) {
    const parts = typeof time === 'string' ? /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(time) : null;
    const code = codes[i];
    if (!parts || !isFiniteNumber(code)) break;
    const [year, month, day, hour, minute] = parts.slice(1).map(Number);
    hours.push({ time: Date.UTC(year, month - 1, day, hour, minute) - offset * 1000, condition: conditionFor(code) });
  }
  return hours;
}

/** The days in a forecast response's `daily` part, up to the first one it gives without a date, code, high or low. */
function parseDays(daily: Record<string, unknown>): ForecastDay[] {
  const column = (name: string) => (Array.isArray(daily[name]) ? (daily[name] as unknown[]) : []);
  const dates = column('time');
  const codes = column('weather_code');
  const highs = column('temperature_2m_max');
  const lows = column('temperature_2m_min');
  const rain = column('precipitation_probability_max');
  const days: ForecastDay[] = [];
  for (const [i, date] of dates.entries()) {
    const [code, high, low] = [codes[i], highs[i], lows[i]];
    if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date) || !isFiniteNumber(code) || !isFiniteNumber(high) || !isFiniteNumber(low)) break;
    days.push({ date, high, low, condition: conditionFor(code), ...(isFiniteNumber(rain[i]) ? { rainChance: rain[i] } : {}) });
  }
  return days;
}


/** The city's time zone if the browser knows it; otherwise undefined, for local time. */
function zoneOf(city: WeatherCity): string | undefined {
  return isTimeZone(city.timeZone) ? city.timeZone : undefined;
}

/** The date in the city at `time`, as `2026-11-14`: in its own time zone if it has one the browser knows, else locally. */
function dateIn(city: WeatherCity, time: Date): string {
  const clock = wallClock(time, zoneOf(city));
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${clock.year}-${pad(clock.month + 1)}-${pad(clock.day)}`;
}

/** What falls in an hour of the condition, if anything: snow, or rain for drizzle, showers and storms too. */
function fallOf(condition: WeatherCondition): 'rain' | 'snow' | undefined {
  if (condition === 'snow') return 'snow';
  return condition === 'drizzle' || condition === 'rain' || condition === 'showers' || condition === 'thunderstorm' ? 'rain' : undefined;
}

/**
 * Rain Ahead from the stored hours. Raining or snowing in the hour now: when it
 * stops. Otherwise: when it starts. Neither in the next 12 hours: dry, but only
 * when the hours reach that far. A time on a later day in the city says so.
 */
function rainAhead(city: WeatherCity, hours: readonly ForecastHour[], now: Date, language: Language): string | undefined {
  const words = weatherText(language);
  const end = now.getTime() + AHEAD_HOURS * HOUR_MS;
  const ahead = hours.filter((hour) => hour.time + HOUR_MS > now.getTime() && hour.time < end);
  const reachesEnd = ahead.length > 0 && ahead[ahead.length - 1].time + HOUR_MS >= end;
  const today = dateIn(city, now);
  const at = (time: number) => {
    // "9 PM" or "21 Uhr": an hour on the hour needs no minutes. A city half an hour off keeps them, "9:30 PM".
    const shown = formatHour(new Date(time), language, zoneOf(city));
    return dateIn(city, new Date(time)) === today ? shown : words.tomorrow(shown);
  };
  const fall = ahead[0] && ahead[0].time <= now.getTime() ? fallOf(ahead[0].condition) : undefined;
  if (fall) {
    const stops = ahead.find((hour) => !fallOf(hour.condition));
    if (stops) return words.until(words[fall], at(stops.time));
    return reachesEnd ? words.throughout(words[fall], AHEAD_HOURS) : undefined;
  }
  const starts = ahead.find((hour) => fallOf(hour.condition));
  if (starts) return words.from(words[fallOf(starts.condition)!], at(starts.time));
  return reachesEnd ? words.dry(AHEAD_HOURS) : undefined;
}

/** The stored Forecast from the city's today on, as the Widget shows it. Days already past, in an old report, are left out. */
function forecastView(city: WeatherCity, days: readonly ForecastDay[], now: Date, language: Language): ForecastDayView[] {
  const today = dateIn(city, now);
  const words = weatherText(language);
  return days
    .filter((day) => day.date >= today)
    .map((day) => {
      const [year, month, date] = day.date.split('-').map(Number);
      const weekday = words.weekdays[new Date(Date.UTC(year, month - 1, date)).getUTCDay()];
      const rainChance = day.rainChance === undefined ? 0 : Math.round(day.rainChance / 10) * 10;
      return {
        date: day.date,
        day: day.date === today ? words.today : words.shortDay(weekday),
        dayName: day.date === today ? words.today : weekday,
        high: Math.round(day.high),
        low: Math.round(day.low),
        condition: day.condition,
        label: words.conditions[day.condition],
        rainChance: rainChance >= SHOW_RAIN_FROM ? rainChance : undefined,
      };
    });
}

/** The cities in a geocoding response, at most five, best match first. No results is an empty list. */
export function parseCities(response: unknown): WeatherCity[] {
  const results = isRecord(response) && Array.isArray(response['results']) ? response['results'] : [];
  return results
    .filter(isRecord)
    .filter((result) => text(result['name']) && isFiniteNumber(result['latitude']) && isFiniteNumber(result['longitude']))
    .slice(0, MAX_CITIES)
    .map((result) => ({
      name: text(result['name']),
      region: text(result['admin1']),
      country: text(result['country']),
      latitude: result['latitude'] as number,
      longitude: result['longitude'] as number,
      ...(isTimeZone(result['timezone']) ? { timeZone: result['timezone'] } : {}),
    }));
}

/** A city as Settings lists it, e.g. "Vienna, Austria" or "Vienna, Virginia, United States". */
export function describeCity(city: WeatherCity): string {
  return [city.name, city.region !== city.name ? city.region : '', city.country].filter(Boolean).join(', ');
}

export const sameCity = (a: WeatherCity | null, b: WeatherCity | null) =>
  a === b || (!!a && !!b && a.latitude === b.latitude && a.longitude === b.longitude && a.name === b.name);

/**
 * What the Wallpaper shows of the weather now: rain as drizzle, rain or a
 * storm's heavier rain (without lightning), snow, or fog.
 */
export type WallpaperWeather = 'drizzle' | 'rain' | 'storm' | 'snow' | 'fog';

/** A report this old is no longer the weather now, so the Wallpaper shows none. */
const ON_WALLPAPER_FOR_MS = 120 * MINUTE_MS;

const onWallpaperFor: Partial<Record<WeatherCondition, WallpaperWeather>> = {
  drizzle: 'drizzle',
  rain: 'rain',
  showers: 'rain',
  thunderstorm: 'storm',
  snow: 'snow',
  fog: 'fog',
};

/** The Wallpaper Weather for the last report: none for a clear or cloudy sky, without a report, or from one 2 hours old. */
export function wallpaperWeather(report: WeatherReport | null, now: number): WallpaperWeather | null {
  if (!report || now - report.fetchedAt >= ON_WALLPAPER_FOR_MS) return null;
  return onWallpaperFor[report.condition] ?? null;
}

/** Whether a new tab should fetch the weather again: it is 30 minutes old, or from a build before the Forecast or Rain Ahead. */
export const isDue = (report: WeatherReport | null, now: number) =>
  !report || !report.days || !report.hours || now - report.fetchedAt >= REFRESH_AFTER_MS;

/** What the Widget shows for the stored city and report, and how this tab's last fetch went. */
export function weatherView(
  city: WeatherCity | null,
  report: WeatherReport | null,
  { failed, now, language }: { failed: boolean; now: Date; language: Language },
): WeatherView {
  if (!city) return { status: 'no-city' };
  if (!report) return { status: failed ? 'unavailable' : 'loading', city: city.name };
  return {
    status: 'ready',
    city: city.name,
    temperature: Math.round(report.temperature),
    high: Math.round(report.high),
    low: Math.round(report.low),
    condition: report.condition,
    label: weatherText(language).conditions[report.condition],
    isDay: report.isDay,
    updatedAt: now.getTime() - report.fetchedAt > SAY_WHEN_AFTER_MS ? formatTime(new Date(report.fetchedAt), language) : undefined,
    days: forecastView(city, report.days ?? [], now, language),
    ahead: rainAhead(city, report.hours ?? [], now, language),
  };
}
