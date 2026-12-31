// The AI cleanup: sends the words (never the audio) to Claude and gets clean writing back.
// With your own key it asks Claude directly. Without one it asks the free server, which has limits.
const TIMEOUT_MS = 15000;

// Always resolves with usable text: { text, why }. "why" is empty when the AI did its part. Otherwise it's one of:
// Agree, Off, NoKey, Refused, Credit, Busy, Offline, Problem, TooLong, daily, network, monthly. words.js has the wording.
// Except when a translation fails: { text: "", failed: why }. The rules can tidy English, but they can't translate.
async function cleanUp(raw) {
  const { dictionary, lang, writeIn, useAI = true } = await chrome.storage.local.get(["dictionary", "lang", "writeIn", "useAI"]);
  if (!await hasAgreed()) return { text: "", failed: "Agree" };
  const apiKey = await KeyBox.get().catch(() => null);
  const { from } = LANGUAGES[lang] ?? {};
  // Never send someone's words through our server just because their own key couldn't be read.
  if (apiKey === null && (from || writeInOf(lang, writeIn))) return { text: "", failed: "Problem" };
  if (from) return translate(raw.trim(), from, { apiKey, dictionary, useAI });
  const to = writeInOf(lang, writeIn);
  if (to) return translate(raw.trim(), undefined, { apiKey, dictionary, useAI, to });
  const entries = VoiceRules.parseDictionary(dictionary);
  const tidied = VoiceRules.tidy(raw, entries);
  const basic = (why) => ({ text: VoiceRules.finishWithoutAI(tidied), why });
  if (!tidied) return { text: "" };
  if (!useAI) return basic("Off");
  if (apiKey === null) return basic("Problem");
  if (!apiKey && !FREE_SERVER) return basic("NoKey");

  // Each paragraph is cleaned on its own, so the AI can never lose or move a break you asked for.
  // The key is the user's own and stays in this browser, so calling from here is intended.
  const ask = await chooseAI(apiKey);
  const { pieces, breaks } = VoiceRules.splitBreaks(tidied);
  const clean = (piece) => piece ? cleanPiece(ask, piece, entries) : { text: "" };
  // The first paragraph goes ahead, so the AI remembers its instructions and the rest cost much less.
  const first = pieces.findIndex(Boolean);
  const ahead = await clean(pieces[first]);
  const cleaned = await Promise.all(pieces.map((piece, i) => i === first ? ahead : clean(piece)));
  await addToSpending(cleaned.map(({ usage }) => usage).filter(Boolean));
  const { why, limit } = cleaned.find((piece) => piece.why) ?? {};
  const partly = Boolean(why) && cleaned.some((piece) => piece.text && !piece.why);
  return { text: VoiceRules.joinBreaks(cleaned.map(({ text }) => text), breaks), why, limit, partly };
}

const chooseAI = async (apiKey, from, to, typed) => apiKey
  ? askClaude(new Anthropic({ apiKey, dangerouslyAllowBrowser: true, timeout: TIMEOUT_MS, maxRetries: 1 }), from, to, typed)
  : askFreeServer(await installNumber(), from, to, typed);

// Sent in one go, because a sentence often only makes sense with the ones around it.
// None of the English rules run on it. With "to", English is written in that language.
async function translate(raw, from, { apiKey, dictionary, useAI, to }) {
  const fail = (failed, limit) => ({ text: "", failed, limit });
  if (!useAI) return fail("Off");
  if (!apiKey && !FREE_SERVER) return fail("NoKey");
  try {
    const { text = "", usage, problem, limit } = await (await chooseAI(apiKey, from, to))(raw, VoiceRules.parseDictionary(dictionary));
    if (usage) await addToSpending([usage]);
    if (problem) return fail(problem, limit);
    if (to) {
      const written = text.trim();
      return isNotWrittenIn(written, raw, to) ? fail("unclear") : { text: written, translated: true, to };
    }
    const english = text.trim();
    if (isNotATranslation(english, raw)) return fail("unclear");
    return { text: english, translated: true };
  } catch (error) {
    return fail(reasonFor(error));
  }
}

// On garbled speech the AI may say it can't do it, leave a mark like "[unclear]", or hand the words back untranslated.
// None of that may be offered as text to send.
function isNotATranslation(reply, raw) {
  if (!reply || reply.length > raw.length * 12 + 200) return true;
  if (/<\/?dictation>/.test(reply) || (/\[[^\]]*\]/.test(reply) && !raw.includes("["))) return true;
  if (OTHER_SCRIPT.test(reply.normalize())) return true;
  const said = wordsIn(reply);
  if (said.length >= 4 && said.join(" ") === wordsIn(raw).join(" ")) return true;
  if (said.length >= 8 && !said.some((word) => EVERYDAY.has(word.split("'")[0]))) return true;
  // The AI talking about its job. People do say "I can't translate this", so it only counts if they didn't mention translating.
  if (ABOUT_THE_JOB.test(reply.replace(/’/g, "'")) && !/翻译|转换|听写|अनुवाद|ट्रांसलेट|traduc|convert|transcri|translat|dicta/i.test(raw)) return true;
  // Spanish handed back as Spanish: more everyday Spanish words than English ones.
  const count = (pattern) => (reply.match(pattern) ?? []).length;
  return count(/(?<!\p{L})(el|la|los|las|de|del|que|y|en|un|una|es|por|para|con|se|su|mi|pero|como|está|muy|yo)(?!\p{L})/giu)
    > count(/\b(the|a|an|of|to|and|in|is|was|it|for|with|that|I|you|we|my|but|on|this|have|are|be)\b/gi);
}

// Four letters in a row from a script that isn't Latin. Vowel signs count, as in Hindi and Thai.
const OTHER_SCRIPT = /(?![\p{Script=Latin}\p{Script=Common}])\p{L}(?:(?!\p{Script=Latin})[\p{L}\p{M}]){3}/u;
const ABOUT_THE_JOB = /\b(I'm not able|I am not able|I'm unable|I am unable|I can't|I cannot|I couldn't|could you|please|not enough|too (garbled|unclear))\b[^.!?]*\b(translat\w*|convert\w*|dictation|transcri\w*|garbled|speech engine)\b|\b(dictation|transcript|transcription|speech-to-text)\b[^.!?]*\b(garbled|unclear|incomplete|doesn't make sense|unintelligible)\b/i;
const EVERYDAY = new Set(("the a an of to and in is was it for with that i you we my but on this have are be "
  + "he she they me him her us them his our your their its at by from or as if so not no do does did can could will would should "
  + "has had were am been what when where who why how which there here these those all any some about into out up just now then "
  + "please thanks thank get got go going let need want know think see make take send call come one two more very also after before today tomorrow").split(" "));
const wordsIn = (text) => text.toLowerCase().replace(/’/g, "'").match(/[\p{L}\p{M}\p{N}']+/gu) ?? [];

// The letters these languages must have. The others use Latin letters.
const SCRIPTS = {
  zh: /\p{Script=Han}/u, ja: /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u, ko: /\p{Script=Hangul}/u,
  ar: /\p{Script=Arabic}/u, ur: /\p{Script=Arabic}/u, ru: /\p{Script=Cyrillic}/u, uk: /\p{Script=Cyrillic}/u,
  hi: /\p{Script=Devanagari}/u, th: /\p{Script=Thai}/u, bn: /\p{Script=Bengali}/u,
};
const NOTES = /(^|\n)\s*\(?(notes?|nota|notiz|anmerkung|hinweis|opmerking|uwaga|catatan|not|translation|traducci[oó]n|traduction|tradu[cç][aã]o|traduzione|[uü]bersetzung|vertaling|t[lł]umaczenie|terjemahan|[cç]eviri|b[aả]n d[iị]ch|ghi ch[uú]|l[uư]u [yý]|注|备注|翻译|訳|翻訳|참고|번역|ملاحظة|ترجمة|примечание|перевод|примітка|переклад|नोट|अनुवाद|หมายเหตุ|คำแปล|নোট|অনুবাদ|نوٹ|ترجمہ)\s*[:：]/iu;

// The same kind of check for English written in another language.
function isNotWrittenIn(reply, raw, to) {
  if (!reply || reply.length > raw.length * 3 + 100) return true;
  if (/<\/?[a-z][^>]*>|```/i.test(reply) || (/\[[^\]]*\]/.test(reply) && !raw.includes("["))) return true;
  if (NOTES.test(reply) && !/\b(notes?|translat\w*)\b/i.test(raw)) return true;
  if (ABOUT_THE_JOB.test(reply.replace(/’/g, "'")) && !/convert|transcri|translat|dicta/i.test(raw)) return true;
  if (SCRIPTS[to]) return !SCRIPTS[to].test(reply);
  return wordsIn(reply).join(" ") === wordsIn(raw).join(" ");
}

// Pasted text: keep it if it could be the translation. Same text back is fine when it was already in that language.
function isNotTextTranslation(reply, raw, to) {
  if (!reply || reply.length > raw.length * 12 + 200) return true;
  if ((/<\/?text>/i.test(reply) && !/<\/?text>/i.test(raw)) || (/```/.test(reply) && !raw.includes("```"))) return true;
  if (reply === "[unclear]") return true;
  if (to === "en") {
    const said = raw.normalize();
    const got = reply.normalize();
    if ((got.match(new RegExp(OTHER_SCRIPT.source, "gu")) ?? []).some((piece) => !said.includes(piece))) return true;
    // The same other-script text handed back is not English. A kept name from the original is fine.
    return got === said.trim() && OTHER_SCRIPT.test(got) && !/\p{Script=Latin}/u.test(got);
  }
  return Boolean(SCRIPTS[to] && !SCRIPTS[to].test(reply));
}

// Paste in any language, get it in "en" or one of WRITE_IN. Same failed reasons as translate().
async function translateText(text, to) {
  const fail = (failed, limit) => ({ text: "", failed, limit });
  if (!await hasAgreed()) return fail("Agree");
  const { dictionary, useAI = true } = await chrome.storage.local.get(["dictionary", "useAI"]);
  if (!useAI) return fail("Off");
  const apiKey = await KeyBox.get().catch(() => null);
  // Never send someone's words through our server just because their own key couldn't be read.
  if (apiKey === null) return fail("Problem");
  if (!apiKey && !FREE_SERVER) return fail("NoKey");
  if (typeof text !== "string" || (to !== "en" && !VoicePrompt.WRITE_IN.includes(to))) return fail("Problem");
  if (text.length > 1500) return fail("TooLong");
  if (!text.trim()) return fail("Problem");
  try {
    const { text: reply = "", usage, problem, limit } = await (await chooseAI(apiKey, undefined, to, true))(text, VoiceRules.parseDictionary(dictionary));
    if (usage) await addToSpending([usage]);
    if (problem) return fail(problem, limit);
    const written = reply.trim();
    return isNotTextTranslation(written, text, to) ? fail("unclear") : { text: written };
  } catch (error) {
    return fail(reasonFor(error));
  }
}

async function cleanPiece(ask, piece, entries) {
  const basic = (why, usage, limit) => ({ text: VoiceRules.finishWithoutAI(piece), why, usage, limit });
  try {
    const { text, usage, problem, limit } = await ask(VoiceRules.restoreNoWait(piece), entries);
    if (problem) return basic(problem, usage, limit);
    const accepted = VoiceRules.acceptReply(piece, text);
    if (!accepted) return basic("Problem", usage);
    return { text: VoiceRules.dropOpeners(accepted), usage };
  } catch (error) {
    return basic(reasonFor(error));
  }
}

const askClaude = (client, from, to, typed) => async (words, entries) => {
  const reply = await client.messages.create(typed ? VoicePrompt.buildTextTranslation(words, entries, to) : to ? VoicePrompt.buildWriteIn(words, entries, to) : from ? VoicePrompt.buildTranslation(words, entries, from) : VoicePrompt.buildRequest(words, entries));
  if (reply.stop_reason !== "end_turn") return { problem: "Problem", usage: reply.usage };
  return { text: reply.content.filter((block) => block.type === "text").map((block) => block.text).join(""), usage: reply.usage };
};

const askFreeServer = (install, from, to, typed) => async (words, entries) => {
  if (words.length > (from || to || typed ? 1500 : 4000)) return { problem: "TooLong" };
  let response;
  let answer;
  try {
    response = await fetch(`${FREE_SERVER}/clean`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(typed ? { install, text: words, entries, to, typed: true } : { install, text: words, entries, from, to }),
      signal: AbortSignal.timeout(TIMEOUT_MS + 3000),
    });
    answer = await response.json();
  } catch {
    return { problem: "Offline" };
  }
  if (response.ok) return { text: answer.text };
  if (["daily", "network", "monthly"].includes(answer.error)) return { problem: answer.error, limit: answer.limit };
  return { problem: "Problem" };
};

// A random number made on this computer, so the server can count to 5. It isn't linked to your name or account.
async function installNumber() {
  const { installNumber: saved } = await chrome.storage.local.get("installNumber");
  if (saved) return saved;
  const made = crypto.randomUUID();
  await chrome.storage.local.set({ installNumber: made });
  return made;
}

function reasonFor(error) {
  if (error instanceof Anthropic.AuthenticationError) return "Refused";
  if (error instanceof Anthropic.RateLimitError) return "Busy";
  if (error instanceof Anthropic.BadRequestError && /credit/i.test(error.message)) return "Credit";
  if (error instanceof Anthropic.APIConnectionError) return "Offline";
  return "Problem";
}

async function addToSpending(usages) {
  if (!usages.length) return;
  const { spending = { cleanups: 0, dollars: 0 } } = await chrome.storage.local.get("spending");
  spending.cleanups += 1;
  for (const usage of usages) spending.dollars += VoicePrompt.costOf(VoicePrompt.MODEL, usage);
  await chrome.storage.local.set({ spending });
}
