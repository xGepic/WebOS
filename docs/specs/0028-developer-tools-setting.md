# Spec 0028: Turning Developer Tools Off

Status: built (2026-12-01)
Related: [Spec 0001: webOS v1](0001-webos-v1.md), [Spec 0004: The Clipboard App](0004-clipboard.md), [Spec 0019: About webOS](0019-about-webos.md), [Spec 0027: The GitHub Widget, Smaller](0027-github-commits.md), [GLOSSARY](../../GLOSSARY.md)

## Problem Statement

webOS is a developer's new tab, but not everyone who uses it is a developer. Someone who isn't sees Dev Utilities in the Dock, a GitHub Widget waiting in Edit Mode, a GitHub section in Settings asking for a personal access token, buttons on their Clips offering to open them as JSON or Base64, and a schema version in About webOS. None of it is for them, and all of it makes webOS look harder than it is.

## Solution

**Settings › Developer tools** has one checkbox, Show developer tools, on until turned off. Turned off, the developer tools are out of sight: Dev Utilities leaves the Dock, the GitHub Widget leaves the Desktop and Edit Mode's Widgets to add, Settings › GitHub goes, the Clipboard App's Open in … buttons go, and About webOS leaves out the data format. Everything else stays as it is.

## User Stories

1. As someone who isn't a developer, I want to turn the developer tools off in one place, so that webOS only shows what I use.
2. As someone who isn't a developer, I want no Dev Utilities in the Dock, so that the Dock holds only Apps I open.
3. As someone who isn't a developer, I want no GitHub Widget, nor the offer of one in Edit Mode, nor a GitHub token in Settings, so that I'm never asked for something I don't have.
4. As someone who isn't a developer, I want my Clips without Open in JSON, Timestamp or Base64, so that the Clipboard App is just for copying.
5. As someone who isn't a developer, I want About webOS without a schema version, so that it tells me only what means something to me.
6. As a developer, I want the developer tools on as they always were, so that nothing changes for me.
7. As a developer, I want to turn them on again and find my GitHub token and Dev Utilities as I left them, so that turning them off loses nothing.

## Implementation Decisions

- The catalogs mark what is a developer's: Dev Utilities is `developer: true` among the Apps, and the GitHub Widget among the Widgets. What the setting hides follows these marks, so a later developer App or Widget is marked, not special-cased.
- The core's `developerTools.shown()` and `setShown(shown)` read and change the setting. `dockedApps()` gives the Dock its Apps: the docked ones, without a developer App while the tools are off. `desktop.hidden()` doesn't offer a developer Widget, and `desktop.show` refuses one, while they are off.
- Turning them off hides every developer Widget in the layout, taking it out of any stack and leaving the rest of the stack as it was. Turning them on again shows none: Edit Mode offers them again, to show where the user wants them.
- Turning them off keeps the GitHub token, the commit counts and Dev Utilities' active tab, so turning them on again finds them.
- Settings › GitHub, the Clipboard App's Open in … buttons and About webOS's Data format row show only while the tools are on.
- **Schema 30** adds `developerTools: true`: every Desktop keeps them, as before. Backups keep the setting, like the Wallpaper: it is a preference, not a secret.

## Testing Decisions

- Core tests through the public API: shown on a fresh Desktop with Dev Utilities in the Dock; turned off, Dev Utilities out of the Dock, GitHub neither offered nor showable, and out of the layout; turned off with GitHub in a stack, the rest of the stack stays; turned on again, GitHub offered but not shown; kept for every new tab and followed from another tab; the migration from schema 29; the setting kept through a backup.
- The Settings section, the Clipboard's buttons and About webOS are checked by hand.

## Out of Scope

- Choosing which developer tools to hide one by one.
- The System Widget: its processor, memory and network are about the machine, not development, and Edit Mode can hide it like any Widget.
- Separate profiles or users on one machine: the setting belongs to the browser profile webOS runs in, like everything else.
