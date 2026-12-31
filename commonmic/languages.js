// The languages people can speak. The codes are the ones Chrome's speech recognition uses.
// English is cleaned up. Everything with "from" is translated into plain English.
// They show in this order: the first four, then the rest by English name. SPOKEN in words.js and TINY in listening/files.js are filled from here.
// "pack" and "engine" are for listening on this computer. "chrome: false" means only this computer can listen. "rtl" reads right to left.
const LANGUAGES = {
  "cmn-Hans-CN": { name: "中文 (Mandarin)", from: "zh", beta: true, own: "中文", english: "Mandarin", pack: "zh", engine: "zh-Hans" },
  "hi-IN": { name: "हिन्दी (Hindi)", from: "hi", beta: true, own: "हिन्दी", english: "Hindi", pack: "hi-mr-ur", engine: "hi" },
  "es-US": { name: "Español (Spanish)", from: "es", own: "Español", english: "Spanish", pack: "en-es-it-pt", engine: "es" },
  "en-US": { name: "English (US)", own: "English", english: "Clean-up", pack: "en-es-it-pt", engine: "en" },
  "en-GB": { name: "English (UK)", own: "English", english: "Clean-up", pack: "en-es-it-pt", engine: "en" },
  "en-IN": { name: "English (India)", own: "English", english: "Clean-up", pack: "en-es-it-pt", engine: "en" },
  "en-AU": { name: "English (Australia)", own: "English", english: "Clean-up", pack: "en-es-it-pt", engine: "en" },
  "af-ZA": { name: "Afrikaans", from: "af", beta: true, own: "Afrikaans", english: "Afrikaans", pack: "nl-sv-no-da-is-af", engine: "af" },
  "sq-AL": { name: "Shqip (Albanian)", from: "sq", beta: true, own: "Shqip", english: "Albanian", pack: "ro-sq", engine: "sq", chrome: false },
  "am-ET": { name: "አማርኛ (Amharic)", from: "am", beta: true, own: "አማርኛ", english: "Amharic", pack: "am", engine: "am" },
  "ar-EG": { name: "العربية (Arabic)", from: "ar", beta: true, own: "العربية", english: "Arabic", pack: "ar", engine: "ar", rtl: true },
  "hy-AM": { name: "Հայերեն (Armenian)", from: "hy", beta: true, own: "Հայերեն", english: "Armenian", pack: "ka-hy", engine: "hy" },
  "as-IN": { name: "অসমীয়া (Assamese)", from: "as", beta: true, own: "অসমীয়া", english: "Assamese", pack: "gu-bn-pa-si-or-as", engine: "as", chrome: false },
  "az-AZ": { name: "Azərbaycanca (Azerbaijani)", from: "az", beta: true, own: "Azərbaycanca", english: "Azerbaijani", pack: "tr-az", engine: "az" },
  "ba-RU": { name: "Башҡортса (Bashkir)", from: "ba", beta: true, own: "Башҡортса", english: "Bashkir", pack: "tt-ba", engine: "ba", chrome: false },
  "be-BY": { name: "Беларуская (Belarusian)", from: "be", beta: true, own: "Беларуская", english: "Belarusian", pack: "be", engine: "be", chrome: false },
  "bn-BD": { name: "বাংলা (Bengali)", from: "bn", beta: true, own: "বাংলা", english: "Bengali", pack: "bn", engine: "bn" },
  "bs-BA": { name: "Bosanski (Bosnian)", from: "bs", beta: true, own: "Bosanski", english: "Bosnian", pack: "bg-sr-hr-bs-sl-mk", engine: "bs", chrome: false },
  "bg-BG": { name: "Български (Bulgarian)", from: "bg", beta: true, own: "Български", english: "Bulgarian", pack: "bg-sr-hr-bs-sl-mk", engine: "bg" },
  "my-MM": { name: "မြန်မာ (Burmese)", from: "my", beta: true, own: "မြန်မာ", english: "Burmese", pack: "my", engine: "my", chrome: false },
  "yue-Hant-HK": { name: "廣東話 (Cantonese)", from: "yue", beta: true, own: "廣東話", english: "Cantonese", pack: "yue", engine: "yue" },
  "hr-HR": { name: "Hrvatski (Croatian)", from: "hr", beta: true, own: "Hrvatski", english: "Croatian", pack: "bg-sr-hr-bs-sl-mk", engine: "hr" },
  "cs-CZ": { name: "Čeština (Czech)", from: "cs", beta: true, own: "Čeština", english: "Czech", pack: "pl-cs-sk", engine: "cs" },
  "da-DK": { name: "Dansk (Danish)", from: "da", beta: true, own: "Dansk", english: "Danish", pack: "nl-sv-no-da-is-af", engine: "da" },
  "nl-NL": { name: "Nederlands (Dutch)", from: "nl", beta: true, own: "Nederlands", english: "Dutch", pack: "nl-sv-no-da-is-af", engine: "nl" },
  "et-EE": { name: "Eesti (Estonian)", from: "et", beta: true, own: "Eesti", english: "Estonian", pack: "hu-fi-et", engine: "et", chrome: false },
  "fi-FI": { name: "Suomi (Finnish)", from: "fi", beta: true, own: "Suomi", english: "Finnish", pack: "hu-fi-et", engine: "fi" },
  "fr-FR": { name: "Français (French)", from: "fr", beta: true, own: "Français", english: "French", pack: "fr-de", engine: "fr" },
  "ka-GE": { name: "ქართული (Georgian)", from: "ka", beta: true, own: "ქართული", english: "Georgian", pack: "ka-hy", engine: "ka" },
  "de-DE": { name: "Deutsch (German)", from: "de", beta: true, own: "Deutsch", english: "German", pack: "fr-de", engine: "de" },
  "el-GR": { name: "Ελληνικά (Greek)", from: "el", beta: true, own: "Ελληνικά", english: "Greek", pack: "el", engine: "el" },
  "gu-IN": { name: "ગુજરાતી (Gujarati)", from: "gu", beta: true, own: "ગુજરાતી", english: "Gujarati", pack: "gu-bn-pa-si-or-as", engine: "gu" },
  "he-IL": { name: "עברית (Hebrew)", from: "he", beta: true, own: "עברית", english: "Hebrew", pack: "he", engine: "he", rtl: true },
  "hu-HU": { name: "Magyar (Hungarian)", from: "hu", beta: true, own: "Magyar", english: "Hungarian", pack: "hu-fi-et", engine: "hu" },
  "is-IS": { name: "Íslenska (Icelandic)", from: "is", beta: true, own: "Íslenska", english: "Icelandic", pack: "nl-sv-no-da-is-af", engine: "is" },
  "id-ID": { name: "Bahasa Indonesia (Indonesian)", from: "id", beta: true, own: "Bahasa Indonesia", english: "Indonesian", pack: "id-ms", engine: "id" },
  "it-IT": { name: "Italiano (Italian)", from: "it", beta: true, own: "Italiano", english: "Italian", pack: "en-es-it-pt", engine: "it" },
  "ja-JP": { name: "日本語 (Japanese)", from: "ja", beta: true, own: "日本語", english: "Japanese", pack: "ja", engine: "ja" },
  "kn-IN": { name: "ಕನ್ನಡ (Kannada)", from: "kn", beta: true, own: "ಕನ್ನಡ", english: "Kannada", pack: "ta-te-kn-ml", engine: "kn" },
  "kk-KZ": { name: "Қазақша (Kazakh)", from: "kk", beta: true, own: "Қазақша", english: "Kazakh", pack: "kk-ky", engine: "kk", chrome: false },
  "km-KH": { name: "ខ្មែរ (Khmer)", from: "km", beta: true, own: "ខ្មែរ", english: "Khmer", pack: "en-km", engine: "km" },
  "ko-KR": { name: "한국어 (Korean)", from: "ko", beta: true, own: "한국어", english: "Korean", pack: "ko", engine: "ko" },
  "ky-KG": { name: "Кыргызча (Kyrgyz)", from: "ky", beta: true, own: "Кыргызча", english: "Kyrgyz", pack: "kk-ky", engine: "ky", chrome: false },
  "lo-LA": { name: "ລາວ (Lao)", from: "lo", beta: true, own: "ລາວ", english: "Lao", pack: "th-lo", engine: "lo" },
  "lv-LV": { name: "Latviešu (Latvian)", from: "lv", beta: true, own: "Latviešu", english: "Latvian", pack: "lt-lv", engine: "lv" },
  "lt-LT": { name: "Lietuvių (Lithuanian)", from: "lt", beta: true, own: "Lietuvių", english: "Lithuanian", pack: "lt-lv", engine: "lt" },
  "mk-MK": { name: "Македонски (Macedonian)", from: "mk", beta: true, own: "Македонски", english: "Macedonian", pack: "bg-sr-hr-bs-sl-mk", engine: "mk", chrome: false },
  "ms-MY": { name: "Bahasa Melayu (Malay)", from: "ms", beta: true, own: "Bahasa Melayu", english: "Malay", pack: "id-ms", engine: "ms" },
  "ml-IN": { name: "മലയാളം (Malayalam)", from: "ml", beta: true, own: "മലയാളം", english: "Malayalam", pack: "ta-te-kn-ml", engine: "ml" },
  "mr-IN": { name: "मराठी (Marathi)", from: "mr", beta: true, own: "मराठी", english: "Marathi", pack: "hi-mr-ur", engine: "mr" },
  "mn-MN": { name: "Монгол (Mongolian)", from: "mn", beta: true, own: "Монгол", english: "Mongolian", pack: "mn", engine: "mn", chrome: false },
  "nb-NO": { name: "Norsk (Norwegian)", from: "nb", beta: true, own: "Norsk", english: "Norwegian", pack: "nl-sv-no-da-is-af", engine: "no-Bokmål" },
  "or-IN": { name: "ଓଡ଼ିଆ (Odia)", from: "or", beta: true, own: "ଓଡ଼ିଆ", english: "Odia", pack: "gu-bn-pa-si-or-as", engine: "or", chrome: false },
  "fa-IR": { name: "فارسی (Persian)", from: "fa", beta: true, own: "فارسی", english: "Persian", pack: "fa", engine: "fa", rtl: true },
  "pl-PL": { name: "Polski (Polish)", from: "pl", beta: true, own: "Polski", english: "Polish", pack: "pl-cs-sk", engine: "pl" },
  "pt-BR": { name: "Português (Portuguese)", from: "pt", beta: true, own: "Português", english: "Portuguese", pack: "en-es-it-pt", engine: "pt" },
  "pa-Guru-IN": { name: "ਪੰਜਾਬੀ (Punjabi)", from: "pa", beta: true, own: "ਪੰਜਾਬੀ", english: "Punjabi", pack: "gu-bn-pa-si-or-as", engine: "pa", chrome: false },
  "ro-RO": { name: "Română (Romanian)", from: "ro", beta: true, own: "Română", english: "Romanian", pack: "ro-sq", engine: "ro" },
  "ru-RU": { name: "Русский (Russian)", from: "ru", beta: true, own: "Русский", english: "Russian", pack: "en-ru-uk", engine: "ru" },
  "sr-RS": { name: "Српски (Serbian)", from: "sr", beta: true, own: "Српски", english: "Serbian", pack: "bg-sr-hr-bs-sl-mk", engine: "sr" },
  "sk-SK": { name: "Slovenčina (Slovak)", from: "sk", beta: true, own: "Slovenčina", english: "Slovak", pack: "pl-cs-sk", engine: "sk" },
  "sl-SI": { name: "Slovenščina (Slovenian)", from: "sl", beta: true, own: "Slovenščina", english: "Slovenian", pack: "bg-sr-hr-bs-sl-mk", engine: "sl" },
  "sv-SE": { name: "Svenska (Swedish)", from: "sv", beta: true, own: "Svenska", english: "Swedish", pack: "nl-sv-no-da-is-af", engine: "sv" },
  "tg-TJ": { name: "Тоҷикӣ (Tajik)", from: "tg", beta: true, own: "Тоҷикӣ", english: "Tajik", pack: "tg", engine: "tg", chrome: false },
  "tt-RU": { name: "Татарча (Tatar)", from: "tt", beta: true, own: "Татарча", english: "Tatar", pack: "tt-ba", engine: "tt", chrome: false },
  "te-IN": { name: "తెలుగు (Telugu)", from: "te", beta: true, own: "తెలుగు", english: "Telugu", pack: "ta-te-kn-ml", engine: "te" },
  "th-TH": { name: "ไทย (Thai)", from: "th", beta: true, own: "ไทย", english: "Thai", pack: "th-lo", engine: "th" },
  "tr-TR": { name: "Türkçe (Turkish)", from: "tr", beta: true, own: "Türkçe", english: "Turkish", pack: "tr-az", engine: "tr" },
  "tk-TM": { name: "Türkmençe (Turkmen)", from: "tk", beta: true, own: "Türkmençe", english: "Turkmen", pack: "tk", engine: "tk", chrome: false },
  "uk-UA": { name: "Українська (Ukrainian)", from: "uk", beta: true, own: "Українська", english: "Ukrainian", pack: "en-ru-uk", engine: "uk" },
  "ur-PK": { name: "اردو (Urdu)", from: "ur", beta: true, own: "اردو", english: "Urdu", pack: "hi-mr-ur", engine: "ur", rtl: true },
  "uz-UZ": { name: "Oʻzbekcha (Uzbek)", from: "uz", beta: true, own: "Oʻzbekcha", english: "Uzbek", pack: "uz", engine: "uz-Latn", chrome: false },
  "vi-VN": { name: "Tiếng Việt (Vietnamese)", from: "vi", beta: true, own: "Tiếng Việt", english: "Vietnamese", pack: "vi", engine: "vi" },
};

// "zh" for Mandarin, "en" for any English.
const spokenOf = (lang) => LANGUAGES[lang]?.from ?? "en";
// Every language people can speak.
const CAN_SPEAK = [...new Set(Object.keys(LANGUAGES).map(spokenOf))];
// The languages of the menus.
const READY = ["zh", "hi", "es", "en"];
// Only this computer can listen in it.
const noChrome = (lang) => LANGUAGES[lang]?.chrome === false;

// What to start with, until the person picks something.
function withDefaults({ lang, ui, english } = {}) {
  const own = navigator.language.split("-")[0];
  // Only an English code can be the English to fall back on. "hi-IN" and "es-US" can't.
  english ??= LANGUAGES[navigator.language] && spokenOf(navigator.language) === "en" ? navigator.language : "en-US";
  ui = READY.includes(ui) ? ui : READY.includes(own) ? own : "en";
  lang = LANGUAGES[lang] ? lang : codeFor(CAN_SPEAK.includes(own) ? own : "en", english);
  return { lang, ui, english };
}
// People pick "English" in the popup. Which English (US, India...) is chosen in settings.
const codeFor = (spoken, english) => spoken === "en" ? english : Object.keys(LANGUAGES).find((code) => LANGUAGES[code].from === spoken);
// "beta: true" above puts a small "Beta" label on that language.
const isBeta = (code) => LANGUAGES[code]?.beta === true;
const withBeta = (name, code) => isBeta(code) ? `${name} · Beta` : name;

// "Write in": what English speakers can get their words in. prompt.js has the same 20 as WRITE_IN.
const CAN_WRITE = ["en", "es", "zh", "hi", "fr", "de", "pt", "it", "ja", "ko", "ar", "ru", "uk", "vi", "id", "tr", "pl", "nl", "th", "bn", "ur"];
const WRITE_BETA = ["th", "bn", "ur", "uk", "hi", "ar"];
const writeChoice = (writeIn) => CAN_WRITE.includes(writeIn) ? writeIn : "en";
// The language to write in, or undefined when it isn't needed.
const writeInOf = (lang, writeIn) => spokenOf(lang) === "en" && writeChoice(writeIn) !== "en" ? writeIn : undefined;
