import { texts, type Language } from '../language';
import { daysFrom } from '../time/calendar';
import type { StateDocument } from './state';

/** What About webOS shows of the stored data. */
export interface AboutView {
  /** The version of the state document's schema. */
  schemaVersion: number;
  /** How much storage the data takes, e.g. "48 KB" or "2.1 MB". */
  storage: string;
  /** When a backup was last exported here: "Never", "Today", "Yesterday" or "12 days ago". */
  lastBackup: string;
  /** Whether a backup has ever been exported on this machine. */
  backedUp: boolean;
  /** Whether a backup is due: there has been none, or the last is 30 days old or more. */
  backupDue: boolean;
}

/** A backup is due once the last one is this many days old. */
const BACKUP_DUE_AFTER_DAYS = 30;

const text = texts({
  en: {
    bytes: 'bytes',
    decimal: '.',
    never: 'Never',
    today: 'Today',
    yesterday: 'Yesterday',
    daysAgo: (days: number) => `${days} days ago`,
  },
  de: {
    bytes: 'Bytes',
    decimal: ',',
    never: 'Nie',
    today: 'Heute',
    yesterday: 'Gestern',
    daysAgo: (days) => `vor ${days} Tagen`,
  },
});

/** A size in bytes in words: "512 bytes", "48 KB", "2.1 MB"; "2,1 MB" in German. */
export function formatSize(bytes: number, language: Language): string {
  const words = text(language);
  if (bytes < 1024) return `${bytes} ${words.bytes}`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(1).replace('.', words.decimal)} MB`;
}

/** About webOS for `document` at `now`. Its storage is measured as the JSON it is stored as. */
export function aboutView(document: StateDocument, now: Date, language: Language): AboutView {
  const words = text(language);
  const bytes = new TextEncoder().encode(JSON.stringify(document)).length;
  const days = document.lastBackupAt === null ? undefined : daysFrom(new Date(document.lastBackupAt), now);
  return {
    schemaVersion: document.schemaVersion,
    storage: formatSize(bytes, language),
    lastBackup: days === undefined ? words.never : days <= 0 ? words.today : days === 1 ? words.yesterday : words.daysAgo(days),
    backedUp: days !== undefined,
    backupDue: days === undefined || days >= BACKUP_DUE_AFTER_DAYS,
  };
}
