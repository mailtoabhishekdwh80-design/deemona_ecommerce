// lib/i18n.js — lightweight site-wide UI translation.
//
// This is separate from the AI chat assistant, which already replies in any
// language on its own (see aiAssistant.js) — this file covers the static
// storefront chrome: buttons, labels, section headers.
//
// Scope: English + the 9 Indian regional languages. Deemona is an India-first
// store, so that's where translation effort is spent first; the 5 international
// languages (Spanish, French, Arabic, Chinese, Portuguese) stay available for the
// AI chat assistant but fall back to English here until someone requests full
// international UI coverage.
//
// Add a new key: add it to every language block below (English is the fallback
// if a language or key is missing, so a partial add never breaks the site).
'use strict';

const DICT = {
  English: {
    add_to_cart: 'Add to Cart',
    adding: 'Adding...',
    unavailable: 'Unavailable',
    currently_unavailable: 'Currently unavailable',
    only_left: 'Only {n} left in stock',
    save_label: 'Save',
    added_to_cart: 'Added to cart',
    could_not_add_to_cart: 'Could not add to cart',
    saved_to_wishlist: 'Saved to Wishlist',
  },
  Hindi: {
    add_to_cart: 'कार्ट में डालें',
    adding: 'जोड़ा जा रहा है...',
    unavailable: 'उपलब्ध नहीं',
    currently_unavailable: 'फ़िलहाल उपलब्ध नहीं है',
    only_left: 'केवल {n} बचे हैं',
    save_label: 'बचत',
    added_to_cart: 'कार्ट में जोड़ा गया',
    could_not_add_to_cart: 'कार्ट में नहीं जोड़ पाए',
    saved_to_wishlist: 'विशलिस्ट में सहेजा गया',
  },
  Tamil: {
    add_to_cart: 'கார்ட்டில் சேர்',
    adding: 'சேர்க்கப்படுகிறது...',
    unavailable: 'கிடைக்கவில்லை',
    currently_unavailable: 'தற்போது கிடைக்கவில்லை',
    only_left: '{n} மட்டுமே உள்ளது',
    save_label: 'சேமிப்பு',
    added_to_cart: 'கார்ட்டில் சேர்க்கப்பட்டது',
    could_not_add_to_cart: 'கார்ட்டில் சேர்க்க முடியவில்லை',
    saved_to_wishlist: 'விருப்பப் பட்டியலில் சேர்க்கப்பட்டது',
  },
  Telugu: {
    add_to_cart: 'కార్ట్‌కు జోడించండి',
    adding: 'జోడిస్తోంది...',
    unavailable: 'అందుబాటులో లేదు',
    currently_unavailable: 'ప్రస్తుతం అందుబాటులో లేదు',
    only_left: 'కేవలం {n} మాత్రమే ఉన్నాయి',
    save_label: 'పొదుపు',
    added_to_cart: 'కార్ట్‌కు జోడించబడింది',
    could_not_add_to_cart: 'కార్ట్‌కు జోడించలేకపోయాము',
    saved_to_wishlist: 'విష్‌లిస్ట్‌కు సేవ్ చేయబడింది',
  },
  Kannada: {
    add_to_cart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಿ',
    adding: 'ಸೇರಿಸಲಾಗುತ್ತಿದೆ...',
    unavailable: 'ಲಭ್ಯವಿಲ್ಲ',
    currently_unavailable: 'ಪ್ರಸ್ತುತ ಲಭ್ಯವಿಲ್ಲ',
    only_left: 'ಕೇವಲ {n} ಮಾತ್ರ ಉಳಿದಿದೆ',
    save_label: 'ಉಳಿತಾಯ',
    added_to_cart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲಾಗಿದೆ',
    could_not_add_to_cart: 'ಕಾರ್ಟ್‌ಗೆ ಸೇರಿಸಲು ಸಾಧ್ಯವಾಗಲಿಲ್ಲ',
    saved_to_wishlist: 'ವಿಶ್‌ಲಿಸ್ಟ್‌ಗೆ ಉಳಿಸಲಾಗಿದೆ',
  },
  Malayalam: {
    add_to_cart: 'കാർട്ടിൽ ചേർക്കുക',
    adding: 'ചേർക്കുന്നു...',
    unavailable: 'ലഭ്യമല്ല',
    currently_unavailable: 'നിലവിൽ ലഭ്യമല്ല',
    only_left: '{n} എണ്ണം മാത്രം ബാക്കി',
    save_label: 'ലാഭം',
    added_to_cart: 'കാർട്ടിൽ ചേർത്തു',
    could_not_add_to_cart: 'കാർട്ടിൽ ചേർക്കാനായില്ല',
    saved_to_wishlist: 'വിഷ്‌ലിസ്റ്റിൽ സേവ് ചെയ്തു',
  },
  Bengali: {
    add_to_cart: 'কার্টে যোগ করুন',
    adding: 'যোগ করা হচ্ছে...',
    unavailable: 'অনুপলব্ধ',
    currently_unavailable: 'বর্তমানে অনুপলব্ধ',
    only_left: 'মাত্র {n}টি বাকি আছে',
    save_label: 'সাশ্রয়',
    added_to_cart: 'কার্টে যোগ করা হয়েছে',
    could_not_add_to_cart: 'কার্টে যোগ করা যায়নি',
    saved_to_wishlist: 'উইশলিস্টে সংরক্ষিত হয়েছে',
  },
  Marathi: {
    add_to_cart: 'कार्टमध्ये टाका',
    adding: 'जोडत आहे...',
    unavailable: 'अनुपलब्ध',
    currently_unavailable: 'सध्या उपलब्ध नाही',
    only_left: 'फक्त {n} शिल्लक',
    save_label: 'बचत',
    added_to_cart: 'कार्टमध्ये टाकले',
    could_not_add_to_cart: 'कार्टमध्ये टाकता आले नाही',
    saved_to_wishlist: 'विशलिस्टमध्ये जतन केले',
  },
  Gujarati: {
    add_to_cart: 'કાર્ટમાં ઉમેરો',
    adding: 'ઉમેરી રહ્યાં છીએ...',
    unavailable: 'ઉપલબ્ધ નથી',
    currently_unavailable: 'હાલમાં ઉપલબ્ધ નથી',
    only_left: 'ફક્ત {n} બાકી છે',
    save_label: 'બચત',
    added_to_cart: 'કાર્ટમાં ઉમેર્યું',
    could_not_add_to_cart: 'કાર્ટમાં ઉમેરી શક્યા નથી',
    saved_to_wishlist: 'વિશલિસ્ટમાં સાચવ્યું',
  },
  Punjabi: {
    add_to_cart: 'ਕਾਰਟ ਵਿੱਚ ਸ਼ਾਮਲ ਕਰੋ',
    adding: 'ਸ਼ਾਮਲ ਕੀਤਾ ਜਾ ਰਿਹਾ ਹੈ...',
    unavailable: 'ਉਪਲਬਧ ਨਹੀਂ',
    currently_unavailable: 'ਇਸ ਵੇਲੇ ਉਪਲਬਧ ਨਹੀਂ',
    only_left: 'ਸਿਰਫ਼ {n} ਬਾਕੀ ਹੈ',
    save_label: 'ਬਚਤ',
    added_to_cart: 'ਕਾਰਟ ਵਿੱਚ ਸ਼ਾਮਲ ਕੀਤਾ ਗਿਆ',
    could_not_add_to_cart: 'ਕਾਰਟ ਵਿੱਚ ਸ਼ਾਮਲ ਨਹੀਂ ਕੀਤਾ ਜਾ ਸਕਿਆ',
    saved_to_wishlist: 'ਵਿਸ਼ਲਿਸਟ ਵਿੱਚ ਸੰਭਾਲਿਆ ਗਿਆ',
  },
};

// t('Hindi', 'only_left', { n: 3 }) → 'केवल 3 बचे हैं'
// Falls back to English for an unsupported language or a key that isn't translated yet.
function t(lang, key, vars) {
  const row = DICT[lang] || DICT.English;
  let str = (row && row[key]) ?? DICT.English[key] ?? key;
  if (vars) Object.keys(vars).forEach(k => { str = String(str).replace(`{${k}}`, vars[k]); });
  return str;
}

export { t, DICT };
