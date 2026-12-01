import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { WebOSCore } from '../../webos-core';

/** Settings › Clipboard: whether the Clipboard App is in the Dock. Applied as it is chosen. */
@Component({
  selector: 'webos-clipboard-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="settings-clipboard">
      <h3 id="settings-clipboard" class="section-heading">Clipboard</h3>
      <label class="toggle">
        <input type="checkbox" class="checkbox" [checked]="webos.clipboardShown()" (change)="setShown($event)" />
        Show the Clipboard in the Dock
      </label>
      <p class="hint">Hiding it keeps your Clips, for when you show it again.</p>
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

  protected setShown(event: Event): void {
    const shown = (event.target as HTMLInputElement).checked;
    this.webos.send((core) => core.clipboardApp.setShown(shown));
  }
}
