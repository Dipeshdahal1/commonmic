// The languages people can speak. The codes are the ones Chrome's speech recognition uses.
// English is cleaned up. Everything with "from" is translated into plain English.
// They show in this order, English last. Adding a language here is what makes it appear in the welcome steps, the popup and settings.
const LANGUAGES = {
  "cmn-Hans-CN": { name: "中文 (Mandarin)", from: "zh", beta: true },
  "hi-IN": { name: "हिन्दी (Hindi)", from: "hi", beta: true },
  "es-US": { name: "Español (Spanish)", from: "es" },
  "en-US": { name: "English (US)" },
  "en-GB": { name: "English (UK)" },
  "en-IN": { name: "English (India)" },
  "en-AU": { name: "English (Australia)" },
};

// "zh" for Mandarin, "en" for any English.
const spokenOf = (lang) => LANGUAGES[lang]?.from ?? "en";
// The ones that work today, also used for the language of the menus.
const READY = [...new Set(Object.keys(LANGUAGES).map(spokenOf))].sort((a, b) => (a === "en") - (b === "en"));

// What to start with, until the person picks something.
function withDefaults({ lang, ui, english } = {}) {
  const own = navigator.language.split("-")[0];
  // Only an English code can be the English to fall back on. "hi-IN" and "es-US" can't.
  english ??= LANGUAGES[navigator.language] && spokenOf(navigator.language) === "en" ? navigator.language : "en-US";
  ui = READY.includes(ui) ? ui : READY.includes(own) ? own : "en";
  lang = LANGUAGES[lang] ? lang : codeFor(READY.includes(own) ? own : "en", english);
  return { lang, ui, english };
}
// People pick "English" in the popup. Which English (US, India...) is chosen in settings.
const codeFor = (spoken, english) => spoken === "en" ? english : Object.keys(LANGUAGES).find((code) => LANGUAGES[code].from === spoken);
// "beta: true" above puts a small "Beta" label on that language.
const isBeta = (code) => LANGUAGES[code]?.beta === true;
const withBeta = (name, code) => isBeta(code) ? `${name} · Beta` : name;
