import type { Lang } from './books';
import { dailyVerseKey } from './dailyVerse';
import type { VerseKey } from './verseKey';

/**
 * Today's meditation: one verse, a few quiet minutes. The shape follows the arc shared by Lectio Divina,
 * SOAP and similar practices (read slowly, notice, reflect, pray, carry it into the day), kept
 * non-denominational. No streaks or scores: breaking a streak tends to discourage people.
 * A written reflection is saved only as a note on that verse, on this device.
 */
export interface MeditationStep {
  id: 'read' | 'notice' | 'reflect' | 'pray' | 'carry';
  title: Record<Lang, string>;
  body: Record<Lang, string>;
}

export const MEDITATION_STEPS: MeditationStep[] = [
  {
    id: 'read',
    title: { en: 'Read slowly', ta: 'மெதுவாக வாசியுங்கள்' },
    body: { en: 'Read the verse slowly, twice. If you can, read it aloud.', ta: 'வசனத்தை இரண்டு முறை மெதுவாக வாசியுங்கள். முடிந்தால் சத்தமாக வாசியுங்கள்.' },
  },
  {
    id: 'notice',
    title: { en: 'Notice', ta: 'கவனியுங்கள்' },
    body: { en: 'Which word or phrase stands out to you today? Stay with it for a moment.', ta: 'இன்று எந்தச் சொல் அல்லது சொற்றொடர் உங்கள் மனதைத் தொடுகிறது? சற்று அதிலேயே நிலைத்திருங்கள்.' },
  },
  {
    id: 'reflect',
    title: { en: 'Reflect', ta: 'சிந்தியுங்கள்' },
    body: { en: '', ta: '' }, // filled from the daily prompt
  },
  {
    id: 'pray',
    title: { en: 'Pray', ta: 'ஜெபியுங்கள்' },
    body: { en: 'Turn the verse into a short prayer, in your own words.', ta: 'இந்த வசனத்தை உங்கள் சொந்த வார்த்தைகளில் ஒரு சிறு ஜெபமாக்குங்கள்.' },
  },
  {
    id: 'carry',
    title: { en: 'Carry it with you', ta: 'இன்று உங்களோடு' },
    body: { en: 'Choose one word or phrase to remember through the day.', ta: 'இன்று முழுவதும் நினைவில் வைக்க ஒரு சொல்லையோ சொற்றொடரையோ தேர்ந்தெடுங்கள்.' },
  },
];

/** Reflection prompts that rotate daily, drawn from questions common to several traditions. */
export const REFLECTION_PROMPTS: Record<Lang, string>[] = [
  { en: 'What does this verse show you about God?', ta: 'இந்த வசனம் தேவனைப் பற்றி உங்களுக்கு என்ன காட்டுகிறது?' },
  { en: 'What does it show you about people, or about yourself?', ta: 'மனிதர்களைப் பற்றி, அல்லது உங்களைப் பற்றி இது என்ன காட்டுகிறது?' },
  { en: 'Is there a promise to hold on to, or a step to take?', ta: 'பற்றிக்கொள்ள ஒரு வாக்குத்தத்தம் அல்லது எடுக்க வேண்டிய ஒரு அடி இதில் உள்ளதா?' },
  { en: 'What might you do differently today because of it?', ta: 'இதனால் இன்று நீங்கள் எதை வேறுவிதமாகச் செய்யலாம்?' },
  { en: 'What are you thankful for as you read it?', ta: 'இதை வாசிக்கும்போது நீங்கள் எதற்காக நன்றியுள்ளவராக இருக்கிறீர்கள்?' },
  { en: 'Who could you share this verse with today?', ta: 'இன்று இந்த வசனத்தை யாரோடு பகிரலாம்?' },
];

export interface Meditation {
  key: VerseKey;
  prompt: Record<Lang, string>;
  steps: MeditationStep[];
}

/** The meditation for a date: the verse of the day, with that day's reflection prompt. */
export function meditationFor(date: Date): Meditation {
  const key = dailyVerseKey(date);
  const day = Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86_400_000);
  const prompt = REFLECTION_PROMPTS[((day % REFLECTION_PROMPTS.length) + REFLECTION_PROMPTS.length) % REFLECTION_PROMPTS.length]!;
  return { key, prompt, steps: MEDITATION_STEPS.map((s) => (s.id === 'reflect' ? { ...s, body: prompt } : s)) };
}
