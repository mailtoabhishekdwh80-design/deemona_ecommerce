// lib/useT.js — React hook for site-wide UI translation.
// Shares the same saved language as the AI chat widget and the compare page
// (see languages.js) and updates instantly, everywhere, the moment the
// language is changed in any one of them.
import { useEffect, useState } from 'react';
import { getSavedLang, LANG_CHANGE_EVENT } from './languages.js';
import { t as translate } from './i18n.js';

export function useLang() {
  const [lang, setLang] = useState(getSavedLang);
  useEffect(() => {
    const onChange = () => setLang(getSavedLang());
    window.addEventListener(LANG_CHANGE_EVENT, onChange);
    window.addEventListener('storage', onChange); // other tabs
    return () => {
      window.removeEventListener(LANG_CHANGE_EVENT, onChange);
      window.removeEventListener('storage', onChange);
    };
  }, []);
  return lang;
}

// const t = useT(); ... t('add_to_cart') / t('only_left', { n: 3 })
export function useT() {
  const lang = useLang();
  return (key, vars) => translate(lang, key, vars);
}
