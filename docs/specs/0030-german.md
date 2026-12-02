# Spec 0030: webOS in German

Status: built (2026-12-01)
Related: [Spec 0028: Turning Developer Tools Off](0028-developer-tools-setting.md), [Spec 0029: The Notes Widget, and Hiding the Clipboard](0029-notes-widget-and-hidden-clipboard.md), [GLOSSARY](../../GLOSSARY.md)

## Problem Statement

Someone who uses webOS every day, but would rather read German than English, sees every Widget, App, button and date in English: "Thursday, January 14", "2:30 PM", "Rain from 9 PM". webOS should speak their language, and keep speaking it on every new tab.

## Solution

**Settings › Language · Sprache**, at the top of Settings, offers English and Deutsch. English is the default. Choosing Deutsch turns everything webOS shows into Austrian German at once, and every new tab stays German until English is chosen again:

- Every Widget, App, button, hint, notice and toast, and what screen readers are told.
- Dates in Austrian German, "Donnerstag, 14. Jänner", and times on the 24-hour clock, "21:05", everywhere: the Clock, the Menu Bar, the Next Event, Rain Ahead ("Regen ab 21 Uhr"), the World Clock and the Sun.
- The greeting ("Guten Morgen, Anna"), the weather conditions, the Moon's phases, and the reasons a backup can't be imported.
- City names found in Settings, which Open-Meteo gives in German ("Wien").

The developer tools stay English: Dev Utilities, the GitHub Widget, Settings › GitHub and the Clipboard's Open in … buttons. They are for a developer, and their words (JSON, Base64, UUID, commits) are English anyway.

Austria's holidays keep their Austrian names in both languages: Christtag, Stefanitag, Staatsfeiertag, Mariä Empfängnis. So does a bridge day, "Fenstertag". They are what the days are called here, so English shows them too.

What the user writes (Notes, Todos, Clips, Countdowns, city names already chosen) stays as written.

## User Stories

1. As someone who reads German, I want to switch webOS to German in one place, so that everything on my Desktop is in my language.
2. As someone who reads German, I want the choice kept for every new tab, so that I set it once.
3. As someone in Austria, I want "Jänner", the 24-hour clock and the holidays by their Austrian names (in English as well), so that webOS reads like everything else around me.
4. As someone who reads only one of the two languages, I want the setting to name itself in both, so that I can find it either way.
5. As a developer, I want webOS in English as before, so that nothing changes for me until I choose otherwise.

## Implementation Decisions

- **Schema 32** adds `language: 'en'`. A language this build doesn't know shows as English. Backups keep it, as a preference.
- The core's `language.current()`, `choose(language)` and `choices` read and change it. Everything the core puts into words takes the language: dates and times through `format.ts` (`Intl` with `de-AT`, and the 24-hour clock built by hand like the 12-hour one), and each module's own words in a `texts({ en, de })` table, the German typed after the English, so a missing translation doesn't compile.
- The Angular layer does the same with `localized({ en, de })`, a signal per component that follows the language, beside the component's template. App, Widget and Wallpaper names are translated by id in `i18n.ts`, so the core's catalogs keep their English names.
- Where the UI used to compare the core's words, it now reads a fact instead: the World Clock's `daysAway`, About webOS's `backedUp`, and whether an Apple Calendar event covers the whole day. Words differ by language; facts don't.
- A `StateDocumentError` carries its `problem` as well as its English message, so importing a backup can say what is wrong in German. A document that can't be loaded at all is still reported in English: its language can't be read from it.
- The page's `lang` follows the language (`de-AT`), for screen readers and hyphenation.

## Testing Decisions

- Core tests through the public API: English until German is chosen; kept for every new tab and followed from another tab; English for an unknown language and on a Desktop from before it. In German: the time and the date with "Jänner", the greeting, the Calendar's month, weekdays and holidays, relative days, an untitled Note, About webOS, backup errors, and the Weather with Rain Ahead and the Forecast.
- Every Widget and App in German, and German words fitting where English ones did, are checked by hand.

## Out of Scope

- More languages, or German from Germany.
- Translating the developer tools.
- Translating what the user wrote, or Apple Calendar event titles, or "Untitled event" saved with an event synced before.
