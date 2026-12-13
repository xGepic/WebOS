# webOS

A personal Brave extension that replaces the new tab with a Desktop that looks and feels like an operating system. What it does and why is in the specs in [docs/specs](docs/specs), read in order, each changing the ones before it:

| Spec | What it adds or changes |
|---|---|
| [0001](docs/specs/0001-webos-v1.md) | webOS v1: the Desktop, Menu Bar, Dock, Window and Edit Mode, the first Widgets, and the Notes, Dev Utilities and Settings Apps |
| [0002](docs/specs/0002-more-widgets.md) | Seven more Widgets (World Clock, Countdown, Moon, Sun, Recent, System, GitHub) on a full-width grid of 21 columns |
| [0003](docs/specs/0003-leaner-desktop.md) | A leaner Desktop: the Search Widget replaces the Launcher, Links and GitHub go, Countdowns and World Clock become Apps |
| [0004](docs/specs/0004-clipboard.md) | The Clipboard App |
| [0005](docs/specs/0005-calendar-marks.md) | Weekends, Austrian public holidays and Countdowns marked in the Calendar |
| [0006](docs/specs/0006-apple-calendar.md) | Apple Calendar, read-only from iCloud, and the Day View |
| [0007](docs/specs/0007-today-widget.md) | The Today Widget, linked to the Calendar |
| [0008](docs/specs/0008-system-details.md) | The processor and network on the System Widget, and choosing its parts |
| [0009](docs/specs/0009-notes-in-the-dock.md) | Notes back in the Dock; the Notes Widget goes |
| [0010](docs/specs/0010-weather-forecast.md) | The Forecast on the Weather Widget |
| [0011](docs/specs/0011-wallpapers.md) | Five Wallpapers to choose from |
| [0012](docs/specs/0012-top-sites.md) | The Top Sites Widget |
| [0013](docs/specs/0013-countdowns-count-up.md) | Countdowns added with a past day count up |
| [0014](docs/specs/0014-new-tabs.md) | The New Tabs Widget: how many new tabs were opened today and on each of the six days before |
| [0015](docs/specs/0015-wallpaper-weather.md) | Wallpaper Weather: faint rain, snow or fog on the Wallpaper while the Weather city has it |
| [0016](docs/specs/0016-done-in-the-dock.md) | A large Done in the Dock in Edit Mode, in place of the Menu Bar's |
| [0017](docs/specs/0017-next-event.md) | The Next Event in the Menu Bar: the next Apple Calendar Event today, and when it starts |
| [0018](docs/specs/0018-bridge-days.md) | Bridge days marked in the Calendar, with the days off each makes |
| [0019](docs/specs/0019-about-webos.md) | About webOS, from the webOS mark: the version, the data and its storage, and the last backup |
| [0020](docs/specs/0020-accent-follows-wallpaper.md) | The accent colour follows the Wallpaper |
| [0021](docs/specs/0021-widget-stacks.md) | Widget stacks: Widgets of the same size sharing one place, one shown at a time |
| [0022](docs/specs/0022-coming-up.md) | Coming Up in the Today Widget: the next Event after today and how many days away it is, in place of Copy date and sunrise and sunset |
| [0023](docs/specs/0023-ambient-mode.md) | Ambient mode: a Desktop left alone fades to a large clock over the Wallpaper |
| [0024](docs/specs/0024-rose-wallpaper.md) | The Rose Wallpaper in place of Graphite |
| [0025](docs/specs/0025-rain-ahead.md) | Rain Ahead on the Weather Widget: when rain or snow starts or stops in the next 12 hours |
| [0026](docs/specs/0026-analog-clock.md) | The analog Clock: clicking the Clock Widget's time turns it into a dial, and back |
| [0027](docs/specs/0027-github-commits.md) | The GitHub Widget, smaller: commits this month and last month over all repositories |
| [0028](docs/specs/0028-developer-tools-setting.md) | Developer tools can be turned off in Settings, for someone who isn't a developer |
| [0029](docs/specs/0029-notes-widget-and-hidden-clipboard.md) | The Notes Widget is back, showing the Pinned Note; the Clipboard can be hidden from the Dock |
| [0030](docs/specs/0030-german.md) | webOS in German: Settings › Language, Austrian German with the 24-hour clock; the developer tools stay English |

See also the [GLOSSARY](GLOSSARY.md) and [ADR-0001](docs/adr/0001-angular-over-react.md).

## Commands

| Command | What it does |
|---|---|
| `npm run build` | Production build of the extension into `dist/webos/browser` |
| `npm start` | Dev server in a normal tab (state goes to `localStorage` instead of extension storage) |
| `npm test` | Runs the webOS core tests with Vitest |
| `npm run typecheck` | Typechecks the app and the core tests |

## Load in Brave

1. `npm run build`
2. Open `brave://extensions`, turn on Developer mode, choose **Load unpacked** and pick `dist/webos/browser`.
3. Open a new tab. After rebuilding, press the reload button on the extension card.

## Layout

- `src/core/`: the framework-free webOS core. No Angular imports. It is created with injected edges (`Storage`, `Clock`, `BrowserLookup` for Recent's history and the Top Sites, `Fetch` for the weather and GitHub, `SystemMonitor` for the processor and memory, `NetworkMonitor` for the network, and `CalendarServer` for Apple Calendar), and its tests run against in-memory, controllable and stubbed versions of them from `src/core/testing.ts`. `index.ts` is its only entry point (`createWebOS` and the `WebOS` interface); the rest is grouped by area, each module next to its tests:
  - `state/`: the versioned state document, its migrations, backups, and what About webOS shows of it
  - `desktop/`: the snap grid, the Widget catalog, Edit Mode's moves and Widget stacks, the Apps, the Wallpapers, and Ambient mode's setting
  - `search/`: the Search Widget's web search
  - `dev-utilities/`: JSON, Base64, text diff, UUID and timestamp tools
  - `organizer/`: Todos, Notes and the greeting
  - `clipboard/`: the Clipboard App's Clips, and which Dev Utilities tab a Clip opens in
  - `time/`: the Clock's time, date and face, Calendar with holidays and bridge days, Countdowns, the World Clock, Apple Calendar with the Next Event and Coming Up, and the Day View that brings a day's parts together
  - `sky/`: Weather with its Forecast, Rain Ahead and Wallpaper Weather, Sun and Moon
  - `activity/`: Recent pages, Top Sites, New Tabs, GitHub commits, and the System Widget's readings and network
  - `edges.ts`, `format.ts` and `testing.ts` stay at the top, shared by all of them.
- `src/edges/`: the browser-facing edges. Extension storage, the system clock, the history and Top Sites lookup, the network (`network.ts`, for the weather and GitHub), the processor and memory (`system-monitor.ts`), the network status (`network-status.ts`) and iCloud's CalDAV server (`icloud-calendar.ts`) are injected into the core; the favicon lookup, opening URLs in this tab or a background tab (`tabs.ts`) and the extension's version (`extension-info.ts`) are used by views directly.
- `src/styles/`: design tokens (`tokens.css`), the shared translucent `.material` class, and the Wallpapers (`wallpaper.css`), each with its own accent, chosen as `data-wallpaper` on `<html>`. `public/wallpaper.js` sets it before Angular starts, from a copy the App keeps in `localStorage`, so a new tab never flashes the default. Surfaces get their translucent look only from `.material`. `controls.css` holds the shared fields, buttons, segmented controls, checkboxes, section headings, hints and screen-reader-only text used inside Apps and Widgets, and `.widget-open`, the control with which a Widget opens its App.
- `src/motion/`: spring presets on Motion's `animate()`, with a short opacity fade under reduced motion, plus the framework-agnostic helpers built on them: the FLIP Window transition (`flip.ts`) and the grid helpers Edit Mode settles Widgets with (`grid.ts`). Everything that moves uses them; the exceptions are Angular CDK drag-sorting (Todos), whose row shifts use a short CSS transition that is off under reduced motion, and Wallpaper Weather (`app/wallpaper-weather/`), whose endless linear loops are CSS animations of `transform` that the compositor runs, with rain and snow off and the mist still under reduced motion.
- `src/app/`: the Angular layer. Ambient mode, which watches for the user and shows the Ambient screen, is in `app/ambient/`. `WebOSCore` holds the core: components read it with `webos.read((core) => …)` (a signal) or `webos.get(…)` (a read now), both following every change, and change it with `webos.send(…)`. Components are thin views over it. Each App lives in `src/app/apps/`. Note previews are rendered with `marked` and sanitised with DOMPurify (`apps/notes/markdown.ts`); that is the only HTML webOS injects.
