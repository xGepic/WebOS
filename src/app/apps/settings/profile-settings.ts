import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { localized } from '../../i18n';
import { WebOSCore } from '../../webos-core';

/** Settings › Profile: the name the Clock Widget greets the user with. Saved as you type. */
@Component({
  selector: 'webos-profile-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="settings-profile">
      <h3 id="settings-profile" class="section-heading">{{ t().heading }}</h3>
      <label for="settings-name">{{ t().name }}</label>
      <input
        id="settings-name"
        class="text-field"
        type="text"
        autocomplete="given-name"
        maxlength="40"
        spellcheck="false"
        [placeholder]="t().placeholder"
        [value]="name()"
        (input)="setName($event)"
      />
      <p class="hint">{{ t().hint }}</p>
    </section>
  `,
  styles: `
    section {
      max-width: 26rem;
    }
    label {
      display: block;
      margin-bottom: 0.375rem;
      color: var(--text-secondary);
      font-size: 0.8125rem;
      font-weight: 600;
    }
    .hint {
      margin-top: 0.5rem;
    }
    .section-heading {
      margin-bottom: 1rem;
    }
  `,
})
export class ProfileSettings {
  protected readonly webos = inject(WebOSCore);
  protected readonly name = this.webos.read((core) => core.profile.name());
  protected readonly t = localized({
    en: { heading: 'Profile', name: 'Your name', placeholder: 'Add your name', hint: 'The Clock Widget greets you with it. Saved as you type.' },
    de: { heading: 'Profil', name: 'Dein Name', placeholder: 'Deinen Namen eingeben', hint: 'Das Uhr-Widget begrüßt dich damit. Wird beim Tippen gespeichert.' },
  });

  protected setName(event: Event): void {
    const name = (event.target as HTMLInputElement).value;
    this.webos.send((core) => core.profile.setName(name));
  }
}
