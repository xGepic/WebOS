import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { localized } from '../i18n';
import { WebOSCore } from '../webos-core';
import { WindowState } from '../window/window-state';

/** The arc the sun travels, in the SVG's own units: from the left horizon to the right. */
const ARC = { left: 12, right: 188, horizon: 66, height: 54 };

/**
 * The Sun Widget: today's sunrise and sunset in the Weather city, the length
 * of the day and how it compares with yesterday, and the sun on its arc.
 * Computed locally, so it works offline.
 */
@Component({
  selector: 'webos-sun-widget',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'material' },
  template: `
    <h2 class="title-bar">{{ webos.widgetName('sun') }}</h2>
    @if (sun(); as sun) {
      @if (sun.status === 'no-city') {
        <div class="widget-empty">
          <p>{{ t().noCity }}</p>
          <button type="button" class="button" (click)="window.open('settings')">{{ t().chooseCity }}</button>
        </div>
      } @else if (sun.kind === 'day') {
        <div class="body">
          <svg class="arc" viewBox="0 0 200 74" aria-hidden="true">
            <line class="horizon" [attr.x1]="0" [attr.x2]="200" [attr.y1]="arc.horizon" [attr.y2]="arc.horizon" />
            <path class="path" [attr.d]="arcPath(1)" />
            @if (position(); as at) {
              <path class="travelled" [attr.d]="arcPath(at.progress)" />
              <circle class="sun" [attr.cx]="at.x" [attr.cy]="at.y" r="6" />
            }
          </svg>
          <div class="times">
            <p><span class="label">{{ t().sunrise }}</span> {{ sun.sunrise }}</p>
            <p class="end"><span class="label">{{ t().sunset }}</span> {{ sun.sunset }}</p>
          </div>
          <p class="length">{{ t().daylight(sun.dayLength, sun.city) }}</p>
          <p class="detail">{{ sun.change }}</p>
          @if (sun.next) {
            <p class="detail">{{ sun.next }}</p>
          }
        </div>
      } @else {
        <div class="widget-empty">
          <p class="polar">{{ t()[sun.kind](sun.city) }}</p>
          <p>{{ sun.kind === 'polar-day' ? t().noSunset : t().noSunrise }}</p>
        </div>
      }
    }
  `,
  styleUrl: './sun-widget.css',
})
export class SunWidget {
  protected readonly webos = inject(WebOSCore);
  protected readonly sun = this.webos.read((core) => core.sun.view());
  protected readonly window = inject(WindowState);
  protected readonly arc = ARC;
  protected readonly t = localized({
    en: {
      noCity: 'See sunrise and sunset for your city here.',
      chooseCity: 'Choose a city',
      sunrise: 'Sunrise',
      sunset: 'Sunset',
      daylight: (length: string, city: string) => `${length} of daylight in ${city}`,
      'polar-day': (city: string) => `Polar day in ${city}`,
      'polar-night': (city: string) => `Polar night in ${city}`,
      noSunset: "The sun doesn't set today.",
      noSunrise: "The sun doesn't rise today.",
    },
    de: {
      noCity: 'Hier siehst du Sonnenauf- und -untergang für deine Stadt.',
      chooseCity: 'Stadt wählen',
      sunrise: 'Aufgang',
      sunset: 'Untergang',
      daylight: (length, city) => `${length} Tageslicht in ${city}`,
      'polar-day': (city) => `Polartag in ${city}`,
      'polar-night': (city) => `Polarnacht in ${city}`,
      noSunset: 'Die Sonne geht heute nicht unter.',
      noSunrise: 'Die Sonne geht heute nicht auf.',
    },
  });

  /** Where the sun is on its arc, while it is up. */
  protected readonly position = computed(() => {
    const sun = this.sun();
    if (sun?.status !== 'ready' || sun.kind !== 'day' || sun.progress < 0 || sun.progress > 1) return undefined;
    return { progress: sun.progress, ...this.pointAt(sun.progress) };
  });

  /** The arc from sunrise to `progress` of the way to sunset. */
  protected arcPath(progress: number): string {
    const end = this.pointAt(progress);
    const radius = (ARC.right - ARC.left) / 2;
    return `M ${ARC.left} ${ARC.horizon} A ${radius} ${ARC.height} 0 0 1 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`;
  }

  private pointAt(progress: number) {
    const radius = (ARC.right - ARC.left) / 2;
    const angle = Math.PI * (1 - progress);
    return { x: ARC.left + radius + radius * Math.cos(angle), y: ARC.horizon - ARC.height * Math.sin(angle) };
  }
}
