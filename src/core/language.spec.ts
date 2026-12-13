import { createWebOS, StateDocumentError } from './index';
import { SCHEMA_VERSION, createMemoryStorage, createTestClock } from './testing';

/** Thursday 14 January 2027, 9:05 PM: a month with an Austrian name, and an hour that shows the 24-hour clock. */
const JAN_14_EVENING = new Date(2027, 0, 14, 21, 5);

async function setUp({ storage = createMemoryStorage(), now = JAN_14_EVENING } = {}) {
  const webos = await createWebOS({ storage, clock: createTestClock(now) });
  return { webos, storage };
}

async function inGerman(options?: Parameters<typeof setUp>[0]) {
  const setup = await setUp(options);
  await setup.webos.language.choose('de');
  return setup;
}

describe('the language', () => {
  it('is English until German is chosen, offering both, each named in itself', async () => {
    const { webos } = await setUp();

    expect(webos.language.current()).toBe('en');
    expect(webos.language.choices.map((choice) => choice.name)).toEqual(['English', 'Deutsch']);
    expect(webos.clock.time()).toBe('9:05 PM');
    expect(webos.clock.date()).toBe('Thursday, January 14');
  });

  it('stays German for every new tab once chosen, and follows a choice made in another tab', async () => {
    const storage = createMemoryStorage();
    const { webos } = await setUp({ storage });
    const other = await setUp({ storage: storage.openTab() });

    await other.webos.language.choose('de');

    expect(webos.language.current()).toBe('de');
    expect((await setUp({ storage })).webos.language.current()).toBe('de');
  });

  it("shows English for a language this build doesn't know", async () => {
    const { storage } = await setUp();
    const document = (await storage.read()) as Record<string, unknown>;

    const { webos } = await setUp({ storage: createMemoryStorage({ ...document, language: 'fr' }) });

    expect(webos.language.current()).toBe('en');
  });

  it('is English on a Desktop from before it', async () => {
    const { storage } = await setUp();
    const { language: _, ...v31 } = (await storage.read()) as Record<string, unknown>;

    const migrated = await setUp({ storage: createMemoryStorage({ ...v31, schemaVersion: 31 }) });

    expect(migrated.webos.language.current()).toBe('en');
    expect(await migrated.storage.read()).toMatchObject({ language: 'en' });
  });
});

describe('webOS in German', () => {
  it('tells the time on the 24-hour clock, and the date in Austrian German', async () => {
    const { webos } = await inGerman();

    expect(webos.clock.time()).toBe('21:05');
    expect(webos.clock.date()).toBe('Donnerstag, 14. Jänner');
  });

  it('greets in German, with the name', async () => {
    const { webos } = await inGerman({ now: new Date(2027, 0, 14, 8, 0) });
    await webos.profile.setName('Anna');

    expect(webos.profile.greeting()).toBe('Guten Morgen, Anna');
  });

  it('names the Calendar month, its weekdays and Austrian holidays in German', async () => {
    const { webos } = await inGerman();

    const month = webos.calendar.month();
    expect(month.month).toBe('Jänner');
    expect(month.weekdays).toEqual(['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So']);
    expect(month.weeks.flatMap((week) => week.days).find((day) => day.date === '2027-01-06')?.holiday).toBe('Heilige Drei Könige');
    expect(webos.calendar.day('2027-12-26')?.holiday).toBe('Stefanitag');
  });

  it('says how far a day is in German', async () => {
    const { webos } = await inGerman();

    expect(webos.calendar.describe('2027-01-14')?.relative).toBe('heute');
    expect(webos.calendar.describe('2027-01-20')?.relative).toBe('in 6 Tagen');
    expect(webos.calendar.describe('2027-01-11')?.relative).toBe('vor 3 Tagen');
    expect(webos.calendar.day('2027-01-15')).toMatchObject({ weekday: 'Freitag', relative: 'Morgen', label: '15. Jänner 2027' });
  });

  it('names a Note without a title, and when it was edited, in German', async () => {
    const { webos } = await inGerman();

    await webos.notes.create('');

    expect(webos.notes.list()[0]).toMatchObject({ title: 'Ohne Titel', edited: '21:05' });
  });

  it('says in About webOS that there has been no backup yet', async () => {
    const { webos } = await inGerman();

    expect(webos.about.view().lastBackup).toBe('Nie');
  });

  it("says in German why a backup file can't be used", async () => {
    const { webos } = await inGerman();

    const result = webos.backup.import('not json');

    await expect(result).rejects.toThrow(StateDocumentError);
    await expect(result).rejects.toThrow('Diese Datei ist kein gültiges JSON und damit keine webOS-Sicherung.');
  });

  it('says in German that a backup comes from a newer webOS', async () => {
    const { webos } = await inGerman();

    await expect(webos.backup.import(JSON.stringify({ schemaVersion: 99 }))).rejects.toThrow(
      `Diese Datei stammt von einem neueren webOS (Schemaversion 99, diese Version kennt ${SCHEMA_VERSION}).`,
    );
  });
});
