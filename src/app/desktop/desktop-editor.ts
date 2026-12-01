import { Injectable, effect, inject, signal } from '@angular/core';
import type { WidgetId } from '../../core';
import { localized } from '../i18n';
import { WebOSCore } from '../webos-core';
import { WindowState } from '../window/window-state';

/**
 * Whether the Desktop is in Edit Mode. UI-only state: it lives in the Angular
 * layer, not the core. The layout itself is saved by the core on every change,
 * so leaving Edit Mode has nothing left to save.
 */
@Injectable({ providedIn: 'root' })
export class DesktopEditor {
  private readonly webos = inject(WebOSCore);
  private readonly active = signal(false);
  private readonly message = signal<string | undefined>(undefined);
  private readonly stackingWidget = signal<WidgetId | undefined>(undefined);
  private readonly t = localized({
    en: {
      chooseStack: (widget: string) => `Choose a Widget to stack ${widget} on. Esc cancels.`,
      noRoom: (widget: string) => `No room for ${widget}. Make some space first.`,
    },
    de: {
      chooseStack: (widget) => `Wähle ein Widget, auf das „${widget}“ gestapelt wird. Esc bricht ab.`,
      noRoom: (widget) => `Kein Platz für „${widget}“. Schaffe zuerst etwas Platz.`,
    },
  });

  /** Whether the Desktop is in Edit Mode. */
  readonly editing = this.active.asReadonly();
  /** Why the last change couldn't be made, or what to do next, for the Menu Bar to say. */
  readonly notice = this.message.asReadonly();
  /** The Widget (or stack) being stacked while the user chooses where to, if any. */
  readonly stacking = this.stackingWidget.asReadonly();

  constructor() {
    // Opening an App leaves Edit Mode: the Window covers the Desktop being edited.
    const window = inject(WindowState);
    effect(() => {
      if (window.app()) this.exit();
    });
  }

  enter(): void {
    this.message.set(undefined);
    this.stackingWidget.set(undefined);
    this.active.set(true);
  }

  exit(): void {
    this.message.set(undefined);
    this.stackingWidget.set(undefined);
    this.active.set(false);
  }

  /** Starts choosing where to stack `widget`, and says how. */
  startStacking(widget: WidgetId): void {
    this.stackingWidget.set(widget);
    this.message.set(this.t().chooseStack(this.webos.widgetName(widget)));
  }

  stopStacking(): void {
    this.stackingWidget.set(undefined);
    this.message.set(undefined);
  }

  /** Says why a change couldn't be made, or clears the last notice. */
  say(notice: string | undefined): void {
    this.message.set(notice);
  }

  /** Shows a hidden Widget, or says why there is no room for it. */
  async show(widget: WidgetId): Promise<void> {
    const shown = await this.webos.send((core) => core.desktop.show(widget));
    this.say(shown === false ? this.t().noRoom(this.webos.widgetName(widget)) : undefined);
  }
}
