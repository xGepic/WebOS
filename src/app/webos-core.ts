import { DestroyRef, Injectable, computed, inject, signal, type Signal } from '@angular/core';
import {
  createWebOS,
  type AppId,
  type WebOS,
  type WidgetId,
} from '../core';
import { createBrowserLookup } from '../edges/browser-lookup';
import { createExtensionStorage } from '../edges/extension-storage';
import { createICloudCalendar, releaseICloudAccess, requestICloudAccess } from '../edges/icloud-calendar';
import { createNetworkFetch } from '../edges/network';
import { createNetworkMonitor } from '../edges/network-status';
import { createSystemClock } from '../edges/system-clock';
import { createSystemMonitor } from '../edges/system-monitor';
import { APP_NAMES, WIDGET_NAMES } from './i18n';

/**
 * Holds the webOS core for the Angular layer. Components read the core through
 * `read` (a signal) or `get` (a read now), both following every change, and
 * change it through `send`.
 */
@Injectable({ providedIn: 'root' })
export class WebOSCore {
  private readonly destroyRef = inject(DestroyRef);
  private readonly core = signal<WebOS | undefined>(undefined);
  /** Bumped whenever the core reports a change, so the computeds below re-read it. */
  private readonly changes = signal(0);

  /** Why the core couldn't start, if it couldn't. */
  readonly startupError = signal<string | undefined>(undefined);
  /** The language chosen in Settings; English until German is chosen. */
  readonly language = this.read((core) => core.language.current());

  /** Creates the core. Called once by the app initializer before the first render. */
  async start(): Promise<void> {
    try {
      const core = await createWebOS({
        storage: createExtensionStorage(),
        clock: createSystemClock(),
        browser: createBrowserLookup(),
        fetch: createNetworkFetch(),
        system: createSystemMonitor(),
        calendars: createICloudCalendar(),
        network: createNetworkMonitor(),
      });
      const unsubscribe = core.subscribe(() => this.changes.update((n) => n + 1));
      this.destroyRef.onDestroy(() => {
        unsubscribe();
        core.dispose();
      });
      this.core.set(core);
      if (openedAsNewTab()) this.send((core) => core.newTabs.count());
    } catch (error) {
      console.error(error);
      this.startupError.set(error instanceof Error ? error.message : String(error));
    }
  }

  /** The display name of an App in the chosen language, e.g. "Notes" or "Notizen". Called in a computed or template, it follows the language. */
  appName(app: AppId): string {
    return APP_NAMES[this.language() ?? 'en'][app];
  }

  /**
   * Sends a command to the core. The change shows at once; if saving it fails,
   * the failure is logged. Resolves to the command's result, or undefined if it failed.
   */
  send<T>(command: (core: WebOS) => Promise<T>): Promise<T | undefined> {
    const core = this.core();
    if (!core) return Promise.resolve(undefined);
    return command(core).catch((error) => {
      console.error('webOS could not save a change', error);
      return undefined;
    });
  }


  /**
   * Asks the browser to let webOS reach iCloud, for Settings › Apple Calendar.
   * Call it straight from the Connect click. Resolves to whether access was given.
   */
  allowICloud(): Promise<boolean> {
    return requestICloudAccess().catch((error) => {
      console.error('webOS could not ask for access to iCloud', error);
      return false;
    });
  }

  /** Gives up access to iCloud, after disconnecting Apple Calendar. */
  releaseICloud(): void {
    releaseICloudAccess().catch((error) => console.error('webOS could not give up access to iCloud', error));
  }



  /**
   * Replaces all webOS data with a backup file's. Unlike `send`, it rejects
   * when the import fails, so the caller can say why: with a
   * `StateDocumentError` when the file can't be used, and nothing has changed.
   */
  async importBackup(text: string): Promise<void> {
    const core = this.core();
    if (!core) throw new Error('webOS has not started.');
    await core.backup.import(text);
  }




  /** The display name of a Widget in the chosen language, e.g. "Weather" or "Wetter". Called in a computed or template, it follows the language. */
  widgetName(widget: WidgetId): string {
    return WIDGET_NAMES[this.language() ?? 'en'][widget];
  }

  /**
   * A signal of something read from the core, such as
   * `read((core) => core.weather.view())`. It follows every change to the core,
   * and is undefined until the core has started.
   */
  read<T>(selector: (core: WebOS) => T): Signal<T | undefined> {
    return computed(() => this.get(selector));
  }

  /**
   * Reads from the core now, for a value that depends on an argument, such as
   * `get((core) => core.calendar.month(offset))`. Called inside a computed,
   * effect or template, it follows every change to the core like `read`.
   * Undefined until the core has started.
   */
  get<T>(selector: (core: WebOS) => T): T | undefined {
    this.changes();
    const core = this.core();
    return core ? selector(core) : undefined;
  }
}

/**
 * Whether this page was opened as a new tab, so the New Tabs Widget counts it:
 * not when it was reloaded, or came back through the browser's history.
 */
function openedAsNewTab(): boolean {
  const [navigation] = performance.getEntriesByType('navigation') as PerformanceNavigationTiming[];
  return navigation?.type !== 'reload' && navigation?.type !== 'back_forward';
}
