import type { Store } from '../store';
import { ambientAfterOf, ambientChoices, type AmbientAfter } from './ambient';
import { languageOf, languages, type Language } from '../language';
import { apps } from './apps';
import * as desktop from './desktop';
import { wallpaperOf, wallpapers, type Wallpaper } from './wallpaper';

export interface DesktopApi {
  /** Every App; those `docked` have a Dock icon, in this order. */
  readonly apps: typeof apps;
  /**
   * The Apps with a Dock icon, in Dock order: those `docked`, but no `developer` App while developer
   * tools are off, and no Clipboard while it is hidden.
   */
  dockedApps(): readonly (typeof apps)[number][];
  /**
   * Developer tools: Dev Utilities, the GitHub Widget and what goes with them.
   * On until turned off in Settings, for someone who isn't a developer.
   */
  readonly developerTools: {
    shown(): boolean;
    /** Turning them off also hides the developer Widgets; turning them on again doesn't show them, Edit Mode can. */
    setShown(shown: boolean): Promise<void>;
  };
  /** Whether the Clipboard App is in the Dock. In it until hidden in Settings; hiding it keeps the Clips. */
  readonly clipboardApp: {
    shown(): boolean;
    setShown(shown: boolean): Promise<void>;
  };
  readonly desktop: {
    /** The snap grid, in cells. */
    readonly grid: typeof desktop.grid;
    /** The Widget catalog: every Widget and the cells each size spans. */
    readonly widgets: typeof desktop.widgets;
    /** The visible Widgets and stacks and where they sit, in reading order. */
    layout(): readonly desktop.PlacedWidget[];
    /**
     * The hidden Widgets, in catalog order; Edit Mode offers to show them. Stacked Widgets aren't
     * hidden. Developer Widgets aren't offered while developer tools are off.
     */
    hidden(): readonly desktop.WidgetId[];
    /**
     * Moves a Widget so its top-left cell is `column`, `row`, kept on the grid.
     * Widgets it lands on move to the next free position, so Widgets never
     * overlap. Resolves to whether it moved: a move that would leave a pushed
     * Widget no room anywhere is refused, and nothing changes.
     */
    move(widget: desktop.WidgetId, column: number, row: number): Promise<boolean>;
    /**
     * Where a Widget of `size` with its top-left at `cell` would sit: the
     * nearest cell that keeps all of it on the grid, as `move` would place it.
     */
    fitOnGrid(widget: desktop.WidgetId, size: desktop.WidgetSize, cell: desktop.Cell): desktop.Cell;
    /** Resizes a Widget, pushing aside the Widgets it grows over as `move` does. Resolves to whether it was resized. */
    resize(widget: desktop.WidgetId, size: desktop.WidgetSize): Promise<boolean>;
    hide(widget: desktop.WidgetId): Promise<void>;
    /**
     * Shows a hidden Widget at size S, where it was or at the next free position.
     * Resolves to whether it is shown: with no room for it, or for a developer Widget while
     * developer tools are off, it stays hidden.
     */
    show(widget: desktop.WidgetId): Promise<boolean>;
    /**
     * Stacks a Widget, with any stacked with it, onto another's place, showing
     * it there; the place it left is free. Only Widgets that cover the same
     * cells at the stack's size can share it. Resolves to whether it was stacked.
     */
    stack(widget: desktop.WidgetId, onto: desktop.WidgetId): Promise<boolean>;
    /** Whether `stack(widget, onto)` would be accepted, for Edit Mode to offer only places that take it. */
    canStack(widget: desktop.WidgetId, onto: desktop.WidgetId): boolean;
    /**
     * Takes a Widget out of its stack, to the next free position from the
     * stack, at the stack's size. Resolves to whether it was taken out: not
     * if it isn't in a stack, or there is no room for it.
     */
    unstack(widget: desktop.WidgetId): Promise<boolean>;
    /** Shows a Widget in its stack. A new tab opens the stack on it. */
    showInStack(widget: desktop.WidgetId): Promise<void>;
  };
  readonly wallpaper: {
    /** Every Wallpaper, in the order Settings offers them. */
    readonly choices: typeof wallpapers;
    /** The chosen Wallpaper; Midnight until one is chosen, or for one this build doesn't know. */
    current(): Wallpaper;
    choose(wallpaper: Wallpaper): Promise<void>;
    /** Whether the Wallpaper shows the weather (see `weather.onWallpaper`). On until turned off. */
    showsWeather(): boolean;
    setShowsWeather(shown: boolean): Promise<void>;
  };
  /** The language webOS shows itself in. English until German is chosen; the developer tools stay English. */
  readonly language: {
    /** Every language, in the order Settings offers them. */
    readonly choices: typeof languages;
    current(): Language;
    choose(language: Language): Promise<void>;
  };
  /** Ambient mode: a large clock over the Wallpaper once the Desktop has been left alone. */
  readonly ambient: {
    /** The minutes Settings offers. */
    readonly choices: typeof ambientChoices;
    /** After how many minutes alone it starts, or null for never. Five until changed. */
    after(): AmbientAfter | null;
    setAfter(minutes: AmbientAfter | null): Promise<void>;
  };
}

/** The Apps, the Desktop's Widget layout that Edit Mode changes, the Wallpaper and Ambient mode. */
export function createDesktop(store: Store): DesktopApi {
  /** Applies a change to the layout, unless it was refused (undefined). Resolves to whether it was applied. */
  const commitLayout = async (change: (entries: readonly desktop.LayoutEntry[]) => desktop.LayoutEntry[] | undefined) => {
    const layout = change(store.state().layout);
    if (!layout) return false;
    await store.commit({ ...store.state(), layout });
    return true;
  };

  const developerToolsShown = () => store.state().developerTools;
  /** Whether an App or Widget is offered: any but a developer one while developer tools are off. */
  const offered = (item: object) => !('developer' in item) || developerToolsShown();

  return {
    apps,
    dockedApps: () => apps.filter((app) => app.docked && offered(app) && (app.id !== 'clipboard' || store.state().clipboardShown)),
    clipboardApp: {
      shown: () => store.state().clipboardShown,
      async setShown(shown) {
        if (store.state().clipboardShown === shown) return;
        await store.commit({ ...store.state(), clipboardShown: shown });
      },
    },
    developerTools: {
      shown: developerToolsShown,
      async setShown(shown) {
        if (developerToolsShown() === shown) return;
        const developerWidgets = (Object.keys(desktop.widgets) as desktop.WidgetId[]).filter((widget) => 'developer' in desktop.widgets[widget]);
        const layout = shown ? store.state().layout : developerWidgets.reduce((entries, widget) => desktop.hideWidget(entries, widget), store.state().layout);
        await store.commit({ ...store.state(), developerTools: shown, layout: [...layout] });
      },
    },
    desktop: {
      grid: desktop.grid,
      widgets: desktop.widgets,
      layout: () => desktop.placedWidgets(store.state().layout),
      hidden: () => desktop.hiddenWidgets(store.state().layout).filter((widget) => offered(desktop.widgets[widget])),
      fitOnGrid: desktop.fitOnGrid,
      move: (widget, column, row) => commitLayout((entries) => desktop.moveWidget(entries, widget, column, row)),
      resize: (widget, size) => commitLayout((entries) => desktop.resizeWidget(entries, widget, size)),
      hide: async (widget) => {
        await commitLayout((entries) => desktop.hideWidget(entries, widget));
      },
      show: (widget) => commitLayout((entries) => (offered(desktop.widgets[widget]) ? desktop.showWidget(entries, widget) : undefined)),
      stack: (widget, onto) => commitLayout((entries) => desktop.stackWidget(entries, widget, onto)),
      canStack: (widget, onto) => desktop.stackWidget(store.state().layout, widget, onto) !== undefined,
      unstack: (widget) => commitLayout((entries) => desktop.unstackWidget(entries, widget)),
      showInStack: async (widget) => {
        const head = store.state().layout.find((entry) => entry.stacked?.includes(widget) || entry.widget === widget);
        if ((head?.shown ?? head?.widget) === widget) return;
        await commitLayout((entries) => desktop.showInStack(entries, widget));
      },
    },
    wallpaper: {
      choices: wallpapers,
      current: () => wallpaperOf(store.state().wallpaper),
      async choose(wallpaper) {
        if (wallpaperOf(store.state().wallpaper) === wallpaper) return;
        await store.commit({ ...store.state(), wallpaper });
      },
      showsWeather: () => store.state().wallpaperWeather,
      async setShowsWeather(shown) {
        if (store.state().wallpaperWeather === shown) return;
        await store.commit({ ...store.state(), wallpaperWeather: shown });
      },
    },
    language: {
      choices: languages,
      current: () => languageOf(store.state().language),
      async choose(language) {
        if (languageOf(store.state().language) === language) return;
        await store.commit({ ...store.state(), language });
      },
    },
    ambient: {
      choices: ambientChoices,
      after: () => ambientAfterOf(store.state().ambientAfter),
      async setAfter(minutes) {
        if (ambientAfterOf(store.state().ambientAfter) === minutes) return;
        await store.commit({ ...store.state(), ambientAfter: minutes });
      },
    },
  };
}
