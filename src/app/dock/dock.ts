import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  viewChild,
  viewChildren,
} from '@angular/core';
import { prefersReducedMotion, springTo } from '../../motion/springs';
import { DesktopEditor } from '../desktop/desktop-editor';
import { localized } from '../i18n';
import { WebOSCore } from '../webos-core';
import { WindowState } from '../window/window-state';
import { AppIcon } from './app-icon';

/** Largest extra scale, for the icon right under the pointer. Kept subtle; --dock-clearance leaves room for it. */
const MAX_MAGNIFICATION = 0.25;
/** Icons further than this from the pointer (in px, centre to centre) don't grow. */
const MAGNIFICATION_RANGE = 150;

/**
 * The Dock along the bottom: an icon for each docked App (Notes, Clipboard,
 * Dev Utilities and Settings; Dev Utilities only while developer tools are shown). Countdowns and World Clock have none here,
 * because their Widgets open them.
 *
 * Icons magnify on a spring as the pointer moves along the Dock; under
 * reduced motion they don't. Clicking an App icon opens the App in the
 * Window, and clicking it again closes the Window. The open App's icon has a
 * dot under it.
 *
 * In Edit Mode the Dock holds a large "Done" instead of its icons, where the
 * pointer can find it fast. The icons aren't missed: opening an App leaves
 * Edit Mode anyway.
 */
@Component({
  selector: 'webos-dock',
  imports: [AppIcon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'material',
    role: 'group',
    'aria-label': 'Dock',
    '(pointermove)': 'magnify($event)',
    '(pointerleave)': 'restore()',
  },
  template: `
    @if (editor.editing()) {
      <button #done type="button" class="done" (click)="editor.exit()">{{ t().done }}</button>
    } @else {
      @for (app of dockedApps(); track app.id) {
        <span class="slot">
          <button
            #appIcon
            type="button"
            class="icon"
            [attr.aria-label]="webos.appName(app.id)"
            [attr.aria-current]="window.app() === app.id ? 'true' : null"
            [title]="webos.appName(app.id)"
            (click)="window.toggle(app.id)"
          >
            <webos-app-icon [app]="app.id" />
          </button>
          <span class="open-indicator" [class.visible]="window.app() === app.id"></span>
        </span>
      }
    }
  `,
  styles: `
    :host {
      position: fixed;
      bottom: 0.875rem;
      inset-inline: 0;
      z-index: 10;
      width: fit-content;
      margin-inline: auto;
      display: flex;
      align-items: flex-end;
      gap: 0.75rem;
      padding: 0.625rem 0.75rem;
      border-radius: calc(var(--dock-icon-size) * 0.42);
    }
    .slot {
      position: relative;
      display: flex;
    }
    .open-indicator {
      position: absolute;
      bottom: -0.45rem;
      left: 50%;
      width: 4px;
      height: 4px;
      margin-left: -2px;
      border-radius: 50%;
      background: var(--text-primary);
      opacity: 0;
    }
    .open-indicator.visible {
      opacity: 0.85;
    }
    .icon {
      width: var(--dock-icon-size);
      height: var(--dock-icon-size);
      padding: 0;
      border: 0;
      border-radius: calc(var(--dock-icon-size) * 0.23);
      background: none;
      cursor: pointer;
      transform-origin: 50% 100%;
    }
    /* Motion owns transform, so pressing darkens the icon instead, instantly. */
    .icon:active {
      filter: brightness(0.75);
    }
    .icon:focus-visible {
      outline: 2px solid var(--text-primary);
      outline-offset: 3px;
    }
    /* As tall as an App icon and several times as wide: an easy target. */
    .done {
      height: var(--dock-icon-size);
      min-width: calc(var(--dock-icon-size) * 3.5);
      padding: 0 2rem;
      border: 0;
      border-radius: calc(var(--dock-icon-size) * 0.23);
      background: var(--accent);
      color: var(--on-accent);
      font: inherit;
      font-size: 1rem;
      font-weight: 600;
      letter-spacing: var(--tracking-title);
      cursor: pointer;
    }
    .done:hover {
      filter: brightness(1.1);
    }
    .done:active {
      filter: brightness(0.85);
    }
    .done:focus-visible {
      outline: 2px solid var(--text-primary);
      outline-offset: 3px;
    }
  `,
})
export class Dock {
  protected readonly webos = inject(WebOSCore);
  protected readonly window = inject(WindowState);
  protected readonly editor = inject(DesktopEditor);
  protected readonly t = localized({ en: { done: 'Done' }, de: { done: 'Fertig' } });
  /** The App icons, in Dock order. */
  private readonly icons = viewChildren<ElementRef<HTMLButtonElement>>('appIcon');
  protected readonly dockedApps = computed(() => this.webos.get((core) => core.dockedApps()) ?? []);
  private readonly done = viewChild<ElementRef<HTMLButtonElement>>('done');

  constructor() {
    // "Done" fades and grows in as Edit Mode starts (only fades under reduced motion).
    effect(() => {
      const done = this.done()?.nativeElement;
      if (done) springTo(done, { opacity: [0, 1], scale: [0.92, 1] });
    });
    // Let the Window find each App's icon to open out of and close into.
    effect(() => {
      const apps = this.dockedApps();
      this.icons().forEach((icon, index) => {
        const app = apps[index];
        if (app) this.window.registerOrigin(app.id, icon.nativeElement);
      });
    });
  }

  protected magnify(event: PointerEvent): void {
    if (prefersReducedMotion()) return this.restore();

    for (const { nativeElement: icon } of this.icons()) {
      // Icons scale from their bottom centre, so the centre's x doesn't move as they grow.
      const rect = icon.getBoundingClientRect();
      const centre = rect.left + rect.width / 2;
      const distance = Math.abs(event.clientX - centre);
      const closeness = Math.max(0, 1 - distance / MAGNIFICATION_RANGE);
      springTo(icon, { scale: 1 + MAX_MAGNIFICATION * closeness }, 'snappy');
    }
  }

  protected restore(): void {
    for (const { nativeElement: icon } of this.icons()) springTo(icon, { scale: 1 }, 'smooth');
  }
}
