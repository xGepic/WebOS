import { NO_APPLE_CALENDAR } from '../time/apple-calendar';
import type { Language } from '../language';
import { StateDocumentError, assertValidContents, toCurrentDocument, type StateDocument, type StateDocumentProblem } from './state';

/** What every StateDocumentError about a backup file calls it. */
const BACKUP_FILE = 'This file';

/** A backup of all webOS data: the suggested file name, and the file's JSON text. */
export interface BackupFile {
  fileName: string;
  text: string;
}

/**
 * A backup file of `document`, named after the local date `now`: `webos-backup-2026-11-12.json`.
 * The cached weather and commit counts are left out: they are stale by the time the file is used.
 * So are Apple Calendar, which holds the account's password, and the GitHub token:
 * no secret sits in plain text in a backup.
 */
export function exportFile(document: StateDocument, now: Date): BackupFile {
  const pad = (n: number) => String(n).padStart(2, '0');
  return {
    fileName: `webos-backup-${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}.json`,
    text: JSON.stringify(
      {
        ...document,
        weather: { ...document.weather, report: null },
        appleCalendar: NO_APPLE_CALENDAR,
        github: { token: '', commits: null },
      },
      null,
      2,
    ),
  };
}

const germanReasons = {
  'not-a-document': () => 'Diese Datei ist keine webOS-Sicherung.',
  'not-a-backup': () => 'Diese Datei ist keine webOS-Sicherung.',
  'not-json': () => 'Diese Datei ist kein gültiges JSON und damit keine webOS-Sicherung.',
  'missing-part': () => 'Diese Datei ist beschädigt: Ein Teil davon fehlt.',
  'unexpected-data': () => 'Diese Datei ist beschädigt: Einige Daten sind nicht so, wie webOS sie erwartet.',
  'invalid-version': (problem) => `Diese Datei hat eine ungültige Schemaversion: ${problem.version}.`,
  newer: (problem) =>
    `Diese Datei stammt von einem neueren webOS (Schemaversion ${problem.version}, diese Version kennt ${problem.known}).`,
} satisfies { [Kind in StateDocumentProblem['kind']]: (problem: Extract<StateDocumentProblem, { kind: Kind }>) => string };

/** Why a backup file can't be used, in `language`: the error's own message in English. */
export function describeBackupProblem(error: StateDocumentError, language: Language): string {
  if (language === 'en') return error.message;
  const describe = germanReasons[error.problem.kind] as (problem: StateDocumentProblem) => string;
  return describe(error.problem);
}

/**
 * The state document in a backup file's text, brought forward to the current
 * schema. Throws a `StateDocumentError` saying what is wrong if it isn't a
 * backup this build can use.
 */
export function importDocument(text: string): StateDocument {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new StateDocumentError(`${BACKUP_FILE} isn't valid JSON, so it isn't a webOS backup.`, { kind: 'not-json' });
  }
  // Stored state from before schema versions counts as version 0, which migrates to empty
  // data. A file without a version, or with version 0, is just some JSON: importing it that
  // way would wipe everything.
  const version = typeof parsed === 'object' && parsed !== null ? (parsed as { schemaVersion?: unknown }).schemaVersion : undefined;
  if (Array.isArray(parsed) || version === undefined || version === 0) {
    throw new StateDocumentError(`${BACKUP_FILE} isn't a webOS backup.`, { kind: 'not-a-backup' });
  }
  const document = toCurrentDocument(parsed, BACKUP_FILE);
  assertValidContents(document, BACKUP_FILE);
  return {
    ...document,
    // Any weather in the file is stale; the next refresh fetches it fresh.
    weather: { ...document.weather, report: null },
  };
}
