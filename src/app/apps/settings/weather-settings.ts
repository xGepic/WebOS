import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { describeCity, type WeatherCity } from '../../../core';
import { localized } from '../../i18n';
import { WebOSCore } from '../../webos-core';
import { CitySearch } from './city-search';

/**
 * Settings › Weather: the city the Weather Widget shows. The user searches,
 * then picks one of up to five matches, since many names are ambiguous.
 */
@Component({
  selector: 'webos-weather-settings',
  imports: [CitySearch],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="settings-weather">
      <h3 id="settings-weather" class="section-heading">{{ t().heading }}</h3>
      @if (weatherCity(); as city) {
        <div class="current">
          <span>{{ describe(city) }}</span>
          <button type="button" class="button" (click)="choose(null)">{{ t().remove }}</button>
        </div>
      }
      <webos-city-search
        inputId="settings-city"
        [placeholder]="t().example"
        [label]="weatherCity() ? t().change : t().city"
        (chosen)="choose($event)"
      />
      <p class="hint">{{ t().hint }}</p>
    </section>
  `,
  styles: `
    section {
      max-width: 26rem;
    }
    .current {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      margin-bottom: 1rem;
      padding: 0.5rem 0.5rem 0.5rem 0.75rem;
      border-radius: var(--radius-inset);
      background: var(--control-fill);
      font-size: 0.875rem;
    }
    .hint {
      margin-top: 0.5rem;
    }
    .section-heading {
      margin-bottom: 1rem;
    }
  `,
})
export class WeatherSettings {
  protected readonly webos = inject(WebOSCore);
  protected readonly weatherCity = this.webos.read((core) => core.weather.city());
  protected readonly t = localized({
    en: {
      heading: 'Weather',
      remove: 'Remove',
      example: 'e.g. Vienna',
      change: 'Change city',
      city: 'Your city',
      hint:
        "The Weather Widget shows it in °C, from Open-Meteo. Only the city's coordinates are sent. " +
        'The Sun and Moon Widgets use this city too; they are worked out on this machine.',
    },
    de: {
      heading: 'Wetter',
      remove: 'Entfernen',
      example: 'z. B. Wien',
      change: 'Stadt ändern',
      city: 'Deine Stadt',
      hint:
        'Das Wetter-Widget zeigt es in °C, von Open-Meteo. Gesendet werden nur die Koordinaten der Stadt. ' +
        'Die Widgets „Sonne“ und „Mond“ verwenden dieselbe Stadt; sie werden auf diesem Gerät berechnet.',
    },
  });
  protected readonly describe = describeCity;

  protected choose(city: WeatherCity | null): void {
    this.webos.send((core) => core.weather.setCity(city));
  }
}
