# webOS

A personal Brave extension that replaces the new tab with a Desktop that looks and feels like an operating system: a menu bar, a dock, widgets and small apps for what I need every day.

## What it does

- **A Desktop in every new tab**: wallpapers, a menu bar with the next calendar event, a dock, and an ambient clock when it is left alone.
- **Widgets** on a snap grid: clock, search, top sites, weather with forecast, calendar, today, system, GitHub commits and more. Edit Mode moves and stacks them.
- **Apps** in windows: notes, clipboard, dev utilities, countdowns, world clock and settings.
- **Apple Calendar**, read-only from iCloud over CalDAV.
- **English and Austrian German**, with all data kept in the browser's extension storage.

## Built with

TypeScript, Angular 22, Motion for the animations, Vitest, and CalDAV for the calendar.

## Run it

Needs Node.js and, for the extension itself, Brave.

```sh
npm ci
npm start        # dev server in a normal tab
npm run build    # the extension, into dist/webos/browser
```

To load it, open `brave://extensions`, turn on Developer mode, choose **Load unpacked** and pick `dist/webos/browser`.

## Tests

```sh
npm test
```

Runs the tests of the framework-free core with Vitest, against in-memory storage, a controllable clock and stubbed network.

## Project layout

| Folder | Contents |
|---|---|
| [src/core/](src/core/) | The webOS core without Angular: state, desktop, widgets and apps, each next to its tests |
| [src/edges/](src/edges/) | What touches the browser: extension storage, history, network, iCloud |
| [src/app/](src/app/) | The Angular layer: thin views over the core |
| [src/styles/](src/styles/), [src/motion/](src/motion/) | Design tokens and wallpapers; spring presets and transitions |
| [website/](website/) | The product page: static, with a 3D desktop. `npm start` in the folder shows it |
| [docs/](docs/) | Specs and decisions |

## More

- [Details](docs/details.md): what each of the thirty specs added, all commands, and the layout at length
- [Specs](docs/specs/), [decisions](docs/adr/) and [glossary](GLOSSARY.md)
