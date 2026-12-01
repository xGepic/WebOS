import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { WebOSCore } from '../../webos-core';

/** Settings › Developer tools: whether Dev Utilities, the GitHub Widget and the rest of the developer tools are shown. Applied as it is chosen. */
@Component({
  selector: 'webos-developer-tools-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="settings-developer-tools">
      <h3 id="settings-developer-tools" class="section-heading">Developer tools</h3>
      <label class="toggle">
        <input type="checkbox" class="checkbox" [checked]="webos.developerTools()" (change)="setShown($event)" />
        Show developer tools
      </label>
      <p class="hint">
        Dev Utilities in the Dock, the GitHub Widget, opening Clips in Dev Utilities, and the data format in About
        webOS. Turn them off if you aren't a developer.
      </p>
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
export class DeveloperToolsSettings {
  protected readonly webos = inject(WebOSCore);

  protected setShown(event: Event): void {
    const shown = (event.target as HTMLInputElement).checked;
    this.webos.send((core) => core.developerTools.setShown(shown));
  }
}
