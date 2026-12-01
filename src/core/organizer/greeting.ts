import { texts, type Language } from '../language';

/**
 * Morning 05:00–11:59, afternoon 12:00–16:59, evening 17:00–21:59, night otherwise.
 * Includes the user's name when one is set.
 */
export function greetingFor(time: Date, name: string, language: Language): string {
  const greeting = timeOfDayGreeting(time.getHours(), language);
  const trimmed = name.trim();
  return trimmed ? `${greeting}, ${trimmed}` : greeting;
}

const greetings = texts({
  en: { morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening', night: 'Good night' },
  de: { morning: 'Guten Morgen', afternoon: 'Guten Tag', evening: 'Guten Abend', night: 'Gute Nacht' },
});

function timeOfDayGreeting(hour: number, language: Language): string {
  const words = greetings(language);
  if (hour >= 5 && hour < 12) return words.morning;
  if (hour >= 12 && hour < 17) return words.afternoon;
  if (hour >= 17 && hour < 22) return words.evening;
  return words.night;
}
