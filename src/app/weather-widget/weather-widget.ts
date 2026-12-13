import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import type { ForecastDayView } from '../../core';
import { WindowState } from '../window/window-state';
import { localized } from '../i18n';
import { WebOSCore } from '../webos-core';
import { WeatherIcon } from './weather-icon';

/**
 * The Weather Widget: the current temperature in the city chosen in Settings,
 * the condition in words with an icon, today's high and low, in °C, and Rain
 * Ahead: when rain or snow starts or stops in the next 12 hours. Like the Clock
 * it has no surface: its type sits straight on the wallpaper.
 *
 * Clicking it turns it to the Forecast: today and the six days after, each
 * with its condition, any chance of rain or snow, and its low and high on a
 * bar spanning the week's range. Clicking again turns it back. Per tab: every
 * new tab starts on the current weather.
 */
@Component({
  selector: 'webos-weather-widget',
  imports: [WeatherIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (weather(); as weather) {
      @if (weather.status === 'ready') {
        <!-- One button for the whole Widget, named for screen readers by what it shows and does. -->
        <button type="button" class="face" [attr.aria-label]="faceLabel()" (click)="showForecast.set(!showForecast())">
          @if (!showForecast()) {
            <span class="current" aria-hidden="true">
              <span class="place">{{ weather.city }}</span>
              <span class="now" [style.--digits]="digits(weather.temperature)">
                <webos-weather-icon class="icon" [condition]="weather.condition" [isDay]="weather.isDay" />
                <span class="temperature">{{ weather.temperature }}°</span>
              </span>
              <span class="details">
                {{ weather.label }}
                <span class="range">{{ t().high }} {{ weather.high }}° · {{ t().low }} {{ weather.low }}°</span>
              </span>
              @if (weather.ahead) {
                <span class="ahead">{{ weather.ahead }}</span>
              }
              @if (weather.updatedAt) {
                <span class="updated">{{ t().updated(weather.updatedAt) }}</span>
              }
            </span>
          } @else if (weather.days.length) {
            <span class="forecast" aria-hidden="true">
              <span class="place forecast-place">{{ weather.city }}</span>
              @for (day of weather.days; track day.date) {
                <span class="day" [class.today]="$first" [title]="day.label">
                  <span class="day-name">{{ day.day }}</span>
                  <webos-weather-icon class="day-icon" [condition]="day.condition" [isDay]="true" />
                  <span class="rain">{{ day.rainChance ? day.rainChance + '%' : '' }}</span>
                  <span class="low">{{ day.low }}°</span>
                  <span class="bar"><span class="fill" [style.left.%]="barStart(day)" [style.right.%]="barEnd(day)"></span></span>
                  <span class="high">{{ day.high }}°</span>
                </span>
              }
            </span>
          } @else {
            <span class="current" aria-hidden="true">
              <span class="place">{{ weather.city }}</span>
              <span class="message">{{ t().loadingForecast }}</span>
            </span>
          }
        </button>
      } @else if (weather.status === 'no-city') {
        <p class="message">{{ t().noCity }}</p>
        <button type="button" class="button" (click)="window.open('settings')">{{ t().chooseCity }}</button>
      } @else if (weather.status === 'loading' || weather.status === 'unavailable') {
        <p class="place">{{ weather.city }}</p>
        <p class="message">{{ weather.status === 'loading' ? t().loading : t().unavailable }}</p>
      }
    }
  `,
  styleUrl: './weather-widget.css',
})
export class WeatherWidget {
  protected readonly webos = inject(WebOSCore);
  protected readonly weather = this.webos.read((core) => core.weather.view());
  protected readonly window = inject(WindowState);
  protected readonly t = localized({
    en: {
      high: 'H',
      low: 'L',
      updated: (at: string) => `Updated ${at}`,
      loadingForecast: 'Loading the forecast…',
      noCity: 'See the weather for your city here.',
      chooseCity: 'Choose a city',
      loading: 'Loading the weather…',
      unavailable: 'The weather is unavailable right now.',
      current: (city: string, temperature: number, label: string, high: number, low: number) =>
        `${city}, ${temperature}°, ${label}. High ${high}°, low ${low}°.`,
      showForecast: 'Show the forecast',
      chance: (percent: number, snow: boolean) => `, ${percent}% chance of ${snow ? 'snow' : 'rain'}`,
      day: (name: string, label: string, high: number, low: number, rain: string) => `${name}: ${label}, high ${high}°, low ${low}°${rain}.`,
      forecast: (city: string, days: string) => `Forecast for ${city}. ${days} Show the current weather`,
    },
    de: {
      high: 'H',
      low: 'T',
      updated: (at) => `Aktualisiert ${at}`,
      loadingForecast: 'Vorhersage wird geladen …',
      noCity: 'Hier siehst du das Wetter für deine Stadt.',
      chooseCity: 'Stadt wählen',
      loading: 'Wetter wird geladen …',
      unavailable: 'Das Wetter ist gerade nicht verfügbar.',
      current: (city, temperature, label, high, low) => `${city}, ${temperature}°, ${label}. Höchstwert ${high}°, Tiefstwert ${low}°.`,
      showForecast: 'Vorhersage zeigen',
      chance: (percent, snow) => `, ${percent}% Wahrscheinlichkeit für ${snow ? 'Schnee' : 'Regen'}`,
      day: (name, label, high, low, rain) => `${name}: ${label}, Höchstwert ${high}°, Tiefstwert ${low}°${rain}.`,
      forecast: (city, days) => `Vorhersage für ${city}. ${days} Aktuelles Wetter zeigen`,
    },
  });

  /** Whether the Forecast shows instead of the current weather. */
  protected readonly showForecast = signal(false);

  private readonly days = computed(() => {
    const weather = this.weather();
    return weather?.status === 'ready' ? weather.days : [];
  });
  /** The week's lowest low and highest high, which the bars span. */
  private readonly span = computed(() => {
    const days = this.days();
    const low = Math.min(...days.map((day) => day.low));
    const high = Math.max(...days.map((day) => day.high));
    return { low, size: Math.max(1, high - low) };
  });

  /** What the face says to a screen reader: everything it shows, then what clicking does. */
  protected readonly faceLabel = computed(() => {
    const weather = this.weather();
    if (weather?.status !== 'ready') return null;
    const t = this.t();
    if (!this.showForecast()) {
      const ahead = weather.ahead ? ` ${weather.ahead}.` : '';
      const updated = weather.updatedAt ? ` ${t.updated(weather.updatedAt)}.` : '';
      return `${t.current(weather.city, weather.temperature, weather.label, weather.high, weather.low)}${ahead}${updated} ${t.showForecast}`;
    }
    const days = weather.days.map((day) => {
      const rain = day.rainChance ? t.chance(day.rainChance, day.condition === 'snow') : '';
      return t.day(day.dayName, day.label, day.high, day.low, rain);
    });
    return t.forecast(weather.city, days.join(' '));
  });

  /** Characters in the temperature, at least two, so 3° and 23° are one size and only -12° shrinks to fit. */
  protected digits(temperature: number): number {
    return Math.max(2, String(temperature).length);
  }

  /** How far into the week's range the day's low is, in percent. */
  protected barStart(day: ForecastDayView): number {
    const { low, size } = this.span();
    return ((day.low - low) / size) * 100;
  }

  /** How far short of the week's highest the day's high is, in percent. */
  protected barEnd(day: ForecastDayView): number {
    const { low, size } = this.span();
    return 100 - ((day.high - low) / size) * 100;
  }
}
