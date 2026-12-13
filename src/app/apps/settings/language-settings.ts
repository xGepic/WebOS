import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import type { Language } from '../../../core';
import { localized } from '../../i18n';
import { WebOSCore } from '../../webos-core';

/**
 * Settings › Language: English or German, applied at once and kept for every
 * new tab. Its heading names it in both, so someone who reads only one finds it.
 */
@Component({
  selector: 'webos-language-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="settings-language">
      <h3 id="settings-language" class="section-heading" lang="en">Language · <span lang="de">Sprache</span></h3>
      <div class="segmented" role="group" [attr.aria-label]="t().label">
        @for (language of languages(); track language.id) {
          <button
            type="button"
            class="button"
            [attr.lang]="language.id"
            [attr.aria-pressed]="webos.language() === language.id"
            (click)="choose(language.id)"
          >
            {{ language.name }}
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
export class LanguageSettings {
  protected readonly webos = inject(WebOSCore);
  protected readonly languages = this.webos.read((core) => core.language.choices);
  protected readonly t = localized({
    en: { label: 'Language', hint: 'Deutsch shows webOS in Austrian German, with the 24-hour clock. The developer tools stay in English.' },
    de: {
      label: 'Sprache',
      hint: 'Datum und Uhrzeit auf österreichisch, mit 24-Stunden-Uhr. Die Entwicklerwerkzeuge bleiben auf Englisch.',
    },
  });

  protected choose(language: Language): void {
    this.webos.send((core) => core.language.choose(language));
  }
}
