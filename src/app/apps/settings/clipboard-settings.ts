import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { localized } from '../../i18n';
import { WebOSCore } from '../../webos-core';

/** Settings › Clipboard: whether the Clipboard App is in the Dock. Applied as it is chosen. */
@Component({
  selector: 'webos-clipboard-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="settings-clipboard">
      <h3 id="settings-clipboard" class="section-heading">{{ t().heading }}</h3>
      <label class="toggle">
        <input type="checkbox" class="checkbox" [checked]="clipboardShown()" (change)="setShown($event)" />
        {{ t().show }}
      </label>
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
    .toggle {
      display: flex;
      align-items: center;
      gap: 0.6rem;
      font-size: 0.875rem;
      cursor: pointer;
    }
    .hint {
      margin-top: 0.375rem;
    }
  `,
})
export class ClipboardSettings {
  protected readonly webos = inject(WebOSCore);
  protected readonly clipboardShown = this.webos.read((core) => core.clipboardApp.shown());
  protected readonly t = localized({
    en: { heading: 'Clipboard', show: 'Show the Clipboard in the Dock', hint: 'Hiding it keeps your Clips, for when you show it again.' },
    de: {
      heading: 'Zwischenablage',
      show: 'Zwischenablage im Dock zeigen',
      hint: 'Beim Ausblenden bleiben deine Einträge erhalten, falls du sie wieder einblendest.',
    },
  });

  protected setShown(event: Event): void {
    const shown = (event.target as HTMLInputElement).checked;
    this.webos.send((core) => core.clipboardApp.setShown(shown));
  }
}
