import { MAX_TEXT_LENGTH, MIN_TEXT_LENGTH } from '../config';

const URDU_SCRIPT = /[؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/g;
const ANY_LETTER = /[A-Za-z؀-ۿݐ-ݿﭐ-﷿ﹰ-﻿]/g;

// Frequent Roman Urdu function words, used only to guess the language for the UI.
const ROMAN_URDU_MARKERS = new Set(
  ('hai hain ho hoon hun mein main mai nahi nahin nhi kya kyun kyon mera meri mere mujhe mujh tum tumhara aap ' +
    'ko ka ki ke se bhi aur yeh ye woh wo kar karna karta karti raha rahi rahe tha thi thay dil zindagi bohat ' +
    'bahut boht acha accha sab kuch koi ab jab phir lekin magar ghar yaar dost kal aaj sirf hum humein apna apni')
    .split(' '),
);

/** Best-effort language guess: 'ur' | 'roman_ur' | 'en' | null (no letters). */
export function detectLanguage(text) {
  const letters = (text.match(ANY_LETTER) || []).length;
  if (!letters) return null;
  const urdu = (text.match(URDU_SCRIPT) || []).length;
  if (urdu / letters > 0.3) return 'ur';
  const words = text.toLowerCase().match(/[a-z']+/g) || [];
  const hits = words.filter((w) => ROMAN_URDU_MARKERS.has(w)).length;
  if (words.length && hits / words.length >= 0.15) return 'roman_ur';
  return 'en';
}

/** FR-1.3: returns an error message, or null when the text is valid. */
export function validateText(text) {
  const trimmed = (text || '').trim();
  if (!trimmed) return 'Please enter some text to analyze.';
  if (trimmed.length > MAX_TEXT_LENGTH) return `Text is too long. Please keep it under ${MAX_TEXT_LENGTH} characters.`;
  if (!(trimmed.match(ANY_LETTER) || []).length)
    return 'The text must contain words in English, Urdu or Roman Urdu (not only numbers or symbols).';
  if (trimmed.replace(/\s/g, '').length < MIN_TEXT_LENGTH) return 'Text is too short to analyze. Please write a little more.';
  return null;
}

export function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
}

export const pct = (v, digits = 1) => (v == null || Number.isNaN(v) ? '—' : `${(v * 100).toFixed(digits)}%`);

export function truncate(s, n = 90) {
  if (!s) return '';
  return s.length > n ? `${s.slice(0, n).trimEnd()}…` : s;
}
