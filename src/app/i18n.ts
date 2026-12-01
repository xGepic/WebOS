import { computed, inject, type Signal } from '@angular/core';
import type { AppId, Language, Wallpaper, WidgetId } from '../core';
import { WebOSCore } from './webos-core';

/**
 * A component's text in each language, the German shaped like the English, so
 * the compiler catches a missing or mistyped translation. Read it in a field
 * initializer; the signal follows the language chosen in Settings. The
 * developer tools (Dev Utilities, the GitHub Widget and Settings › GitHub)
 * stay English and don't use it.
 */
export function localized<T>(byLanguage: { en: T; de: NoInfer<T> }): Signal<T> {
  const webos = inject(WebOSCore);
  return computed(() => byLanguage[webos.language() ?? 'en']);
}

/** Each App's name. Dev Utilities keeps its English name, as the developer tools stay English. */
export const APP_NAMES: Record<Language, Record<AppId, string>> = {
  en: {
    notes: 'Notes',
    countdowns: 'Countdowns',
    'world-clock': 'World Clock',
    clipboard: 'Clipboard',
    'dev-utilities': 'Dev Utilities',
    settings: 'Settings',
    about: 'About webOS',
  },
  de: {
    notes: 'Notizen',
    countdowns: 'Countdowns',
    'world-clock': 'Weltuhr',
    clipboard: 'Zwischenablage',
    'dev-utilities': 'Dev Utilities',
    settings: 'Einstellungen',
    about: 'Über webOS',
  },
};

/** Each Widget's name, as its Title Bar and Edit Mode show it. */
export const WIDGET_NAMES: Record<Language, Record<WidgetId, string>> = {
  en: {
    clock: 'Clock',
    todos: 'Todos',
    notes: 'Notes',
    weather: 'Weather',
    calendar: 'Calendar',
    'world-clock': 'World Clock',
    countdown: 'Countdown',
    moon: 'Moon',
    sun: 'Sun',
    recent: 'Recent',
    system: 'System',
    today: 'Today',
    'top-sites': 'Top Sites',
    'new-tabs': 'New Tabs',
    github: 'GitHub',
    search: 'Search',
  },
  de: {
    clock: 'Uhr',
    todos: 'To-dos',
    notes: 'Notizen',
    weather: 'Wetter',
    calendar: 'Kalender',
    'world-clock': 'Weltuhr',
    countdown: 'Countdown',
    moon: 'Mond',
    sun: 'Sonne',
    recent: 'Zuletzt besucht',
    system: 'System',
    today: 'Heute',
    'top-sites': 'Meistbesucht',
    'new-tabs': 'Neue Tabs',
    github: 'GitHub',
    search: 'Suche',
  },
};

/** Each Wallpaper's name, as Settings offers them. */
export const WALLPAPER_NAMES: Record<Language, Record<Wallpaper, string>> = {
  en: { midnight: 'Midnight', aurora: 'Aurora', ember: 'Ember', violet: 'Violet', rose: 'Rose' },
  de: { midnight: 'Mitternacht', aurora: 'Polarlicht', ember: 'Glut', violet: 'Violett', rose: 'Rosé' },
};
