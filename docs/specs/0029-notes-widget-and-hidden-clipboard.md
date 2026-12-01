# Spec 0029: The Notes Widget, and Hiding the Clipboard

Status: built (2026-12-01)
Related: [Spec 0004: The Clipboard App](0004-clipboard.md), [Spec 0009: Notes in the Dock](0009-notes-in-the-dock.md), [Spec 0028: Turning Developer Tools Off](0028-developer-tools-setting.md), [GLOSSARY](../../GLOSSARY.md)

## Problem Statement

With developer tools off ([Spec 0028](0028-developer-tools-setting.md)), someone who isn't a developer still has the Clipboard App in the Dock, which they may never use. And they use only some of the Widgets, so once they hide the rest their Desktop looks empty. What they do use is Notes, but a Note can only be seen by opening the Notes App.

[Spec 0009](0009-notes-in-the-dock.md) removed the Notes Widget and the Pinned Note because, for a developer, a Widget showing one Note took space better used by others. For someone who lives in their Notes, that Widget is the point.

## Solution

- **Settings › Clipboard** has one checkbox, Show the Clipboard in the Dock, on until turned off. It is separate from the developer tools: either can be hidden on its own. Hiding it keeps the Clips.
- The **Notes Widget** is back. It shows one Note, rendered from its Markdown: the **Pinned Note**, or with none pinned the most recently edited one. Clicking it opens that Note in the Notes App. Without Notes it offers to write one.
- The **Notes App** pins a Note with **Pin to Widget** in its toolbar, beside Delete, and unpins it again with Unpin. The pinned Note has a pin before its title in the sidebar. Notes are still written in the Notes App, from the Dock.

## User Stories

1. As someone who doesn't use the Clipboard, I want it out of the Dock, so that the Dock holds only what I open.
2. As someone who hides the Clipboard, I want my Clips kept, so that showing it again loses nothing.
3. As someone who lives in their Notes, I want a Note on my Desktop, so that I see it on every new tab without opening anything.
4. As someone with several Notes, I want to choose which Note the Widget shows, so that the one I need stays in view while I write others.
5. As someone who hasn't pinned a Note, I want the Widget to show the Note I edited last, so that it is never empty while I have Notes.
6. As someone looking at the Widget, I want a click to open that Note, so that I can change it at once.
7. As a developer, I want my Desktop and Dock as they were, so that nothing changes until I choose it.

## Implementation Decisions

- **Schema 31** adds `clipboardShown: true` and `pinnedNoteId: null`. It also drops any layout entry left from the old Notes Widget (versions 8 to 21), so the Widget starts hidden everywhere, for Edit Mode to show. Backups keep both: they are preferences and a reference to a Note, not secrets.
- The core's `clipboardApp.shown()` and `setShown(shown)` read and change the setting, and `dockedApps()` leaves the Clipboard out while it is hidden.
- The Notes API gains `forWidget()`, `pin(id)` and `unpin()`, and a listed Note gains `pinned`. Pinning a Note unpins any other; pinning one that doesn't exist does nothing. Deleting the Pinned Note unpins it.
- The Widget `notes` is S 3 × 3, M 3 × 5 and L 6 × 5, Recent's sizes, so the two can share a stack. It isn't in the Stage layout: it needs a Note first.
- The Widget renders the Note with the Notes App's sanitised Markdown preview, a little smaller, scrolling, and fading at the bottom. A link in it opens the link, not the Note. The Window opens from the Dock's Notes icon, not the Widget, as the Dock already registers itself as the opening point for Notes.

## Testing Decisions

- Core tests through the public API: no Note for the Widget without Notes; the most recently edited Note while none is pinned; the Pinned Note, marked in the list; one pinned at a time; unpinning, and deleting the Pinned Note, falling back; pinning a Note that doesn't exist; the Pinned Note kept for every new tab; the migration from schema 30, dropping an old layout entry; the Clipboard out of the Dock and back, keeping the Clips; the Clipboard and developer tools hidden together.
- The layout tests have Notes hidden on a fresh Desktop and on existing ones.
- The Widget at every size, its links, and the Notes App's Pin button are checked by hand.

## Out of Scope

- Writing in the Widget: Notes are written in the Notes App.
- More than one Pinned Note, or a Widget per Note.
- Hiding other Apps from the Dock.
