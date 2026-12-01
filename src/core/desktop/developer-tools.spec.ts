import { createWebOS } from '../index';
import { createMemoryStorage, createTestClock } from '../testing';

async function setUp(storage = createMemoryStorage()) {
  const webos = await createWebOS({ storage, clock: createTestClock(new Date(2026, 11, 1, 12, 0)) });
  return { webos, storage };
}

const docked = (webos: Awaited<ReturnType<typeof setUp>>['webos']) => webos.dockedApps().map((app) => app.id);

describe('developer tools', () => {
  it('are shown on a fresh Desktop, with Dev Utilities in the Dock', async () => {
    const { webos } = await setUp();

    expect(webos.developerTools.shown()).toBe(true);
    expect(docked(webos)).toEqual(['notes', 'clipboard', 'dev-utilities', 'settings']);
    expect(webos.desktop.hidden()).toContain('github');
  });

  it('turned off, leave Dev Utilities out of the Dock and GitHub out of the Widgets Edit Mode offers', async () => {
    const { webos } = await setUp();

    await webos.developerTools.setShown(false);

    expect(docked(webos)).toEqual(['notes', 'clipboard', 'settings']);
    expect(webos.desktop.hidden()).not.toContain('github');
    expect(await webos.desktop.show('github')).toBe(false);
    expect(webos.desktop.layout().map((placed) => placed.widget)).not.toContain('github');
  });

  it('turned off, hide the GitHub Widget, and leave the rest of a stack it was in', async () => {
    const { webos } = await setUp();
    await webos.desktop.hide('countdown');
    await webos.desktop.hide('moon');
    expect(await webos.desktop.show('github')).toBe(true);
    await webos.desktop.show('countdown');
    await webos.desktop.stack('countdown', 'github');

    await webos.developerTools.setShown(false);

    const widgets = webos.desktop.layout().flatMap((placed) => placed.stack ?? [placed.widget]);
    expect(widgets).not.toContain('github');
    expect(widgets).toContain('countdown');
  });

  it("turned on again, offer the GitHub Widget in Edit Mode but don't show it", async () => {
    const { webos } = await setUp();
    await webos.desktop.hide('moon');
    expect(await webos.desktop.show('github')).toBe(true);
    await webos.developerTools.setShown(false);

    await webos.developerTools.setShown(true);

    expect(docked(webos)).toContain('dev-utilities');
    expect(webos.desktop.hidden()).toContain('github');
    expect(await webos.desktop.show('github')).toBe(true);
  });

  it('stay as chosen for every new tab, and follow a choice made in another tab', async () => {
    const storage = createMemoryStorage();
    const { webos } = await setUp(storage);
    const other = await setUp(storage.openTab());

    await other.webos.developerTools.setShown(false);

    expect(webos.developerTools.shown()).toBe(false);
    expect((await setUp(storage)).webos.developerTools.shown()).toBe(false);
  });

  it('are shown on a Desktop from before the setting', async () => {
    const { storage } = await setUp();
    const { developerTools: _, ...v29 } = (await storage.read()) as Record<string, unknown>;

    const migrated = await setUp(createMemoryStorage({ ...v29, schemaVersion: 29 }));

    expect(migrated.webos.developerTools.shown()).toBe(true);
    expect(await migrated.storage.read()).toMatchObject({ schemaVersion: 32, developerTools: true });
  });
});

describe('the Clipboard App', () => {
  it('is in the Dock until hidden, and hiding it keeps the Clips', async () => {
    const { webos } = await setUp();
    await webos.clips.save('Gate code 4711');
    expect(webos.clipboardApp.shown()).toBe(true);

    await webos.clipboardApp.setShown(false);

    expect(docked(webos)).toEqual(['notes', 'dev-utilities', 'settings']);
    expect(webos.clips.list().map((clip) => clip.text)).toEqual(['Gate code 4711']);

    await webos.clipboardApp.setShown(true);
    expect(docked(webos)).toEqual(['notes', 'clipboard', 'dev-utilities', 'settings']);
  });

  it('is hidden apart from the developer tools: with both off, the Dock holds Notes and Settings', async () => {
    const { webos, storage } = await setUp();

    await webos.clipboardApp.setShown(false);
    await webos.developerTools.setShown(false);

    expect(docked(webos)).toEqual(['notes', 'settings']);
    expect((await setUp(storage)).webos.clipboardApp.shown()).toBe(false);
  });
});
