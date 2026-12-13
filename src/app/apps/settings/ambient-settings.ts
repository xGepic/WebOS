import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { AmbientAfter } from '../../../core';
import { localized } from '../../i18n';
import { WebOSCore } from '../../webos-core';

/** Settings › Ambient mode: after how many minutes alone the Desktop goes to Ambient mode, or never. Applied as it is chosen. */
@Component({
  selector: 'webos-ambient-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="settings-ambient">
      <h3 id="settings-ambient" class="section-heading">{{ t().heading }}</h3>
      <div class="segmented" role="group" [attr.aria-label]="t().after">
        <button type="button" class="button" [attr.aria-pressed]="ambientAfter() === null" (click)="choose(null)">{{ t().off }}</button>
        @for (minutes of ambientChoices(); track minutes) {
          <button type="button" class="button" [attr.aria-pressed]="ambientAfter() === minutes" (click)="choose(minutes)">
            {{ minutes }} min
          </button>
        }
      </div>
      <p class="hint">{{ t().hint }}</p>
    </section>
  `,
  styles: `
    section {
      max-width: 26rem;
    }
    .section-heading {
      margin-bottom: 1rem;
    }
    .hint {
      margin-top: 0.5rem;
    }
  `,
})
export class AmbientSettings {
  protected readonly webos = inject(WebOSCore);
  protected readonly ambientAfter = this.webos.read((core) => core.ambient.after());
  protected readonly ambientChoices = this.webos.read((core) => core.ambient.choices);
  protected readonly t = localized({
    en: {
      heading: 'Ambient mode',
      after: 'Start Ambient mode after',
      off: 'Off',
      hint:
        'After this long without a key, click or move of the pointer, the Desktop fades to a large clock over the Wallpaper. ' +
        'Anything you do brings it back, and does nothing else.',
    },
    de: {
      heading: 'Ruhemodus',
      after: 'Ruhemodus starten nach',
      off: 'Aus',
      hint:
        'Nach so langer Zeit ohne Taste, Klick oder Mausbewegung blendet der Schreibtisch zu einer großen Uhr über dem Hintergrund über. ' +
        'Jede Eingabe holt ihn zurück und tut sonst nichts.',
    },
  });

  protected choose(minutes: AmbientAfter | null): void {
    this.webos.send((core) => core.ambient.setAfter(minutes));
  }
}
