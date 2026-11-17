// lib/languages.js — shared language list for the AI assistant, voice input/output
// and the comparison page. Add more here and every feature using this list picks
// them up automatically.
export const LANGS = [
  { name: 'English',    locale: 'en-IN' },
  { name: 'Hindi',       locale: 'hi-IN' },
  { name: 'Tamil',       locale: 'ta-IN' },
  { name: 'Telugu',      locale: 'te-IN' },
  { name: 'Kannada',     locale: 'kn-IN' },
  { name: 'Malayalam',   locale: 'ml-IN' },
  { name: 'Bengali',     locale: 'bn-IN' },
  { name: 'Marathi',     locale: 'mr-IN' },
  { name: 'Gujarati',    locale: 'gu-IN' },
  { name: 'Punjabi',     locale: 'pa-IN' },
  { name: 'Spanish',     locale: 'es-ES' },
  { name: 'French',      locale: 'fr-FR' },
  { name: 'Arabic',      locale: 'ar-SA' },
  { name: 'Chinese',     locale: 'zh-CN' },
  { name: 'Portuguese',  locale: 'pt-PT' },
];

// BCP-47 locale for a language name (for SpeechRecognition.lang / SpeechSynthesisUtterance.lang).
export const localeFor = name => (LANGS.find(l => l.name === name) || LANGS[0]).locale;

export const LANG_STORAGE_KEY = 'deemona_lang';

export const getSavedLang = () => {
  try { const v = localStorage.getItem(LANG_STORAGE_KEY); return LANGS.some(l => l.name === v) ? v : 'English'; }
  catch { return 'English'; }
};

export const LANG_CHANGE_EVENT = 'deemona-lang-change';

export const saveLang = name => {
  try { localStorage.setItem(LANG_STORAGE_KEY, name); } catch { /* storage unavailable */ }
  try { window.dispatchEvent(new Event(LANG_CHANGE_EVENT)); } catch { /* no window */ }
};
