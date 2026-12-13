import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MarkdownPreview } from '../apps/notes/markdown-preview';
import { localized } from '../i18n';
import { WebOSCore } from '../webos-core';
import { WindowState } from '../window/window-state';

/**
 * The Notes Widget: the Pinned Note, or with none pinned the most recently
 * edited Note, rendered from its Markdown. Clicking it opens that Note in the
 * Notes App; a link in it opens the link instead. Without Notes it offers to
 * write one.
 */
@Component({
  selector: 'webos-notes-widget',
  imports: [MarkdownPreview],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'material' },
  template: `
    <h2 class="title-bar">{{ webos.widgetName('notes') }}</h2>
    @if (widgetNote(); as note) {
      <!-- A click anywhere opens the Note; the Note stays scrollable above the control. -->
      <button type="button" class="widget-open" [attr.aria-label]="t().open(note.title)" (click)="open(note.id)"></button>
      <webos-markdown-preview class="note widget-open-above" [markdown]="note.body" (click)="openUnlessLink(note.id, $event)" />
    } @else {
      <div class="widget-empty">
        <p>{{ t().empty }}</p>
        <button type="button" class="button" (click)="create()">{{ t().new }}</button>
      </div>
    }
  `,
  styles: `
    :host {
      position: relative;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      padding: 1rem 0.75rem;
      border-radius: var(--radius-widget);
    }
    .note {
      flex: 1;
      min-height: 0;
      padding: 0.25rem 0.5rem 0;
      overflow: auto;
      font-size: 0.875rem;
      cursor: pointer;
      scrollbar-width: thin;
      /* Fades out at the bottom, so a long Note reads as continuing. */
      mask-image: linear-gradient(to bottom, black calc(100% - 1.5rem), transparent);
    }
  `,
})
export class NotesWidget {
  protected readonly webos = inject(WebOSCore);
  protected readonly widgetNote = this.webos.read((core) => core.notes.forWidget());
  private readonly window = inject(WindowState);
  protected readonly t = localized({
    en: { open: (title: string) => `Open ${title} in Notes`, empty: 'Write a Note, and it shows here.', new: 'New Note' },
    de: { open: (title) => `${title} in Notizen öffnen`, empty: 'Schreib eine Notiz, dann erscheint sie hier.', new: 'Neue Notiz' },
  });

  protected async open(id: string): Promise<void> {
    await this.webos.send((core) => core.notes.select(id));
    this.window.open('notes');
  }

  /** Opens the Note, unless the click was on a link in it, which opens by itself. */
  protected openUnlessLink(id: string, event: MouseEvent): void {
    if ((event.target as Element).closest('a')) return;
    void this.open(id);
  }

  protected async create(): Promise<void> {
    await this.webos.send((core) => core.notes.create());
    this.window.open('notes');
  }
}
