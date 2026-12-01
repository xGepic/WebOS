/**
 * The language webOS shows itself in: English until German is chosen in
 * Settings. German is Austrian German, with the 24-hour clock. The developer
 * tools stay English in both.
 */
export type Language = 'en' | 'de';

export const DEFAULT_LANGUAGE: Language = 'en';

/** Every language, in the order Settings offers them, each named in itself. */
export const languages = [
  { id: 'en', name: 'English' },
  { id: 'de', name: 'Deutsch' },
] as const satisfies readonly { id: Language; name: string }[];

/** The stored language, or English for one this build doesn't know. */
export const languageOf = (stored: unknown): Language => (stored === 'de' ? 'de' : DEFAULT_LANGUAGE);

/** The locale dates are formatted in: US English, or Austrian German ("Jänner"). */
export const localeOf = (language: Language): string => (language === 'de' ? 'de-AT' : 'en-US');

/**
 * A module's text in each language, the German shaped like the English, so
 * the compiler catches a missing or mistyped translation. Call it with a
 * language for that language's text.
 */
export function texts<T>(byLanguage: { en: T; de: NoInfer<T> }): (language: Language) => T {
  return (language) => byLanguage[language];
}
