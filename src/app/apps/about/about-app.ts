import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { extensionVersion } from '../../../edges/extension-info';
import { localized } from '../../i18n';
import { WebOSCore } from '../../webos-core';
import { saveBackup } from '../settings/save-backup';

/**
 * About webOS, opened from the webOS mark in the Menu Bar: the version, the
 * data webOS keeps and the storage it takes, and when it was last backed up,
 * with a nudge to export once that is 30 days ago or more, or never.
 */
@Component({
  selector: 'webos-about-app',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="identity">
      <!-- The webOS mark, as in the Menu Bar. -->
      <svg viewBox="0 0 16 16" width="64" height="64" aria-hidden="true">
        <circle cx="8" cy="8" r="6.25" fill="none" stroke="currentColor" stroke-width="1.1" />
        <path d="M8 1.75a6.25 6.25 0 0 1 0 12.5a2 6.25 0 0 0 0-12.5z" fill="currentColor" />
      </svg>
      <h3 class="name">webOS</h3>
      <p class="version">{{ version ? t().version(version) : t().development }}</p>
    </div>

    @if (about(); as about) {
      <dl class="facts">
        <div>
          <dt>{{ t().data }}</dt>
          <dd>{{ contents() }}</dd>
        </div>
        <div>
          <dt>{{ t().storage }}</dt>
          <dd>{{ about.storage }}</dd>
        </div>
        @if (developerTools()) {
          <div>
            <dt>{{ t().format }}</dt>
            <dd>{{ t().schema(about.schemaVersion) }}</dd>
          </div>
        }
        <div>
          <dt>{{ t().lastBackup }}</dt>
          <dd [class.due]="about.backupDue">{{ about.lastBackup }}</dd>
        </div>
      </dl>

      @if (about.backupDue) {
        <div class="nudge" role="status">
          <p>
            {{ about.backedUp ? t().lastWas(about.lastBackup) : t().never }}
            {{ t().why }}
          </p>
          <button type="button" class="button" (click)="exportBackup()">{{ t().export }}</button>
        </div>
      }
    }
  `,
  styles: `
    :host {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 2rem;
      padding: 3rem 1.75rem 2rem;
    }
    .identity {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.25rem;
    }
    .name {
      margin: 0.75rem 0 0;
      font-size: 1.75rem;
      font-weight: 700;
      letter-spacing: var(--tracking-title);
    }
    .version {
      margin: 0;
      color: var(--text-secondary);
      font-size: 0.875rem;
      font-variant-numeric: tabular-nums;
    }
    .facts {
      display: grid;
      gap: 0.5rem;
      width: min(26rem, 100%);
      margin: 0;
      font-size: 0.875rem;
    }
    .facts > div {
      display: flex;
      justify-content: space-between;
      gap: 1rem;
    }
    dt {
      color: var(--text-secondary);
    }
    dd {
      margin: 0;
      text-align: right;
      font-variant-numeric: tabular-nums;
    }
    .due {
      color: var(--danger);
    }
    .nudge {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.75rem;
      width: min(26rem, 100%);
      padding: 0.875rem 1rem;
      border: 1px solid var(--material-border);
      border-radius: var(--radius-inset);
      background: var(--control-fill);
      font-size: 0.875rem;
    }
    .nudge p {
      margin: 0;
    }
  `,
})
export class AboutApp {
  protected readonly webos = inject(WebOSCore);
  protected readonly developerTools = this.webos.read((core) => core.developerTools.shown());
  protected readonly openTodos = this.webos.read((core) => core.todos.open());
  protected readonly completedTodos = this.webos.read((core) => core.todos.completed());
  protected readonly notes = this.webos.read((core) => core.notes.list());
  protected readonly clips = this.webos.read((core) => core.clips.list());
  protected readonly about = this.webos.read((core) => core.about.view());
  protected readonly countdowns = this.webos.read((core) => core.countdowns.list());
  protected readonly version = extensionVersion();
  protected readonly t = localized({
    en: {
      version: (version: string) => `Version ${version}`,
      development: 'Development build',
      data: 'Your data',
      storage: 'Storage used',
      format: 'Data format',
      schema: (version: number) => `Schema ${version}`,
      lastBackup: 'Last backup',
      never: 'You haven’t backed up webOS yet.',
      lastWas: (when: string) => `Your last backup was ${when}.`,
      why: 'Everything lives only in this browser, so export a copy now and then.',
      export: 'Export a backup',
      /** Each thing kept, as one and as many. */
      kinds: { notes: ['Note', 'Notes'], todos: ['Todo', 'Todos'], clips: ['Clip', 'Clips'], countdowns: ['Countdown', 'Countdowns'] } as Record<
        'notes' | 'todos' | 'clips' | 'countdowns',
        [string, string]
      >,
    },
    de: {
      version: (version) => `Version ${version}`,
      development: 'Entwicklungsversion',
      data: 'Deine Daten',
      storage: 'Belegter Speicher',
      format: 'Datenformat',
      schema: (version) => `Schema ${version}`,
      lastBackup: 'Letzte Sicherung',
      never: 'Du hast webOS noch nie gesichert.',
      lastWas: (when) => `Deine letzte Sicherung war ${when}.`,
      why: 'Alles liegt nur in diesem Browser, also exportiere hin und wieder eine Kopie.',
      export: 'Sicherung exportieren',
      kinds: { notes: ['Notiz', 'Notizen'], todos: ['To-do', 'To-dos'], clips: ['Eintrag', 'Einträge'], countdowns: ['Countdown', 'Countdowns'] },
    },
  });

  /** What webOS keeps, counted: "4 Notes · 7 Todos · 12 Clips · 2 Countdowns". */
  protected readonly contents = computed(() => {
    const kinds = this.t().kinds;
    const count = (n: number, [one, many]: [string, string]) => `${n} ${n === 1 ? one : many}`;
    const todos = (this.openTodos()?.length ?? 0) + (this.completedTodos()?.length ?? 0);
    return [
      count(this.notes()?.length ?? 0, kinds.notes),
      count(todos, kinds.todos),
      count(this.clips()?.length ?? 0, kinds.clips),
      count(this.countdowns()?.length ?? 0, kinds.countdowns),
    ].join(' · ');
  });

  protected exportBackup(): void {
    saveBackup(this.webos);
  }
}
