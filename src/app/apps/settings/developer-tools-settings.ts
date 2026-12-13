import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { localized } from '../../i18n';
import { WebOSCore } from '../../webos-core';

/** Settings › Developer tools: whether Dev Utilities, the GitHub Widget and the rest of the developer tools are shown. Applied as it is chosen. */
@Component({
  selector: 'webos-developer-tools-settings',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section aria-labelledby="settings-developer-tools">
      <h3 id="settings-developer-tools" class="section-heading">{{ t().heading }}</h3>
      <label class="toggle">
        <input type="checkbox" class="checkbox" [checked]="developerTools()" (change)="setShown($event)" />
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
export class DeveloperToolsSettings {
  protected readonly webos = inject(WebOSCore);
  protected readonly developerTools = this.webos.read((core) => core.developerTools.shown());
  protected readonly t = localized({
    en: {
      heading: 'Developer tools',
      show: 'Show developer tools',
      hint:
        "Dev Utilities in the Dock, the GitHub Widget, opening Clips in Dev Utilities, and the data format in About webOS. Turn them off if you aren't a developer.",
    },
    de: {
      heading: 'Entwicklerwerkzeuge',
      show: 'Entwicklerwerkzeuge zeigen',
      hint:
        'Dev Utilities im Dock, das GitHub-Widget, das Öffnen von Einträgen in Dev Utilities und das Datenformat in „Über webOS“. Sie bleiben auf Englisch. Schalte sie aus, wenn du nicht programmierst.',
    },
  });

  protected setShown(event: Event): void {
    const shown = (event.target as HTMLInputElement).checked;
    this.webos.send((core) => core.developerTools.setShown(shown));
  }
}
