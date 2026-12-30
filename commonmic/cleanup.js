// The AI cleanup: sends the words (never the audio) to Claude and gets clean writing back.
// With your own key it asks Claude directly. Without one it asks the free server, which has limits.
const TIMEOUT_MS = 15000;

// Always resolves with usable text: { text, why }. "why" is empty when the AI did its part. Otherwise it's one of:
// Agree, Off, NoKey, Refused, Credit, Busy, Offline, Problem, TooLong, daily, network, monthly. words.js has the wording.
// Except when a translation fails: { text: "", failed: why }. The rules can tidy English, but they can't translate.
async function cleanUp(raw) {
  const { apiKey, dictionary, lang, useAI = true } = await chrome.storage.local.get(["apiKey", "dictionary", "lang", "useAI"]);
  if (!await hasAgreed()) return { text: "", failed: "Agree" };
  const { from } = LANGUAGES[lang] ?? {};
  if (from) return translate(raw.trim(), from, { apiKey, dictionary, useAI });
  const entries = VoiceRules.parseDictionary(dictionary);
  const tidied = VoiceRules.tidy(raw, entries);
  const basic = (why) => ({ text: VoiceRules.finishWithoutAI(tidied), why });
  if (!tidied) return { text: "" };
  if (!useAI) return basic("Off");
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

const chooseAI = async (apiKey, from) => apiKey
  ? askClaude(new Anthropic({ apiKey, dangerouslyAllowBrowser: true, timeout: TIMEOUT_MS, maxRetries: 1 }), from)
  : askFreeServer(await installNumber(), from);

// Sent in one go, because a sentence often only makes sense with the ones around it.
// None of the English rules run on it.
async function translate(raw, from, { apiKey, dictionary, useAI }) {
  const fail = (failed, limit) => ({ text: "", failed, limit });
  if (!useAI) return fail("Off");
  if (!apiKey && !FREE_SERVER) return fail("NoKey");
  try {
    const { text = "", usage, problem, limit } = await (await chooseAI(apiKey, from))(raw, VoiceRules.parseDictionary(dictionary));
    if (usage) await addToSpending([usage]);
    if (problem) return fail(problem, limit);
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
  if (/[\u0900-\u097f\u3400-\u9fff]{4}/.test(reply)) return true;
  // The AI talking about its job. People do say "I can't translate this", so it only counts if they didn't mention translating.
  const aboutTheJob = /\b(I'm not able|I am not able|I'm unable|I am unable|I can't|I cannot|I couldn't|could you|please|not enough|too (garbled|unclear))\b[^.!?]*\b(translat\w*|convert\w*|dictation|transcri\w*|garbled|speech engine)\b|\b(dictation|transcript|transcription|speech-to-text)\b[^.!?]*\b(garbled|unclear|incomplete|doesn't make sense|unintelligible)\b/i;
  if (aboutTheJob.test(reply.replace(/’/g, "'")) && !/翻译|转换|听写|अनुवाद|ट्रांसलेट|traduc|convert|transcri|translat|dicta/i.test(raw)) return true;
  // Spanish handed back as Spanish: more everyday Spanish words than English ones.
  const count = (pattern) => (reply.match(pattern) ?? []).length;
  return count(/(?<!\p{L})(el|la|los|las|de|del|que|y|en|un|una|es|por|para|con|se|su|mi|pero|como|está|muy|yo)(?!\p{L})/giu)
    > count(/\b(the|a|an|of|to|and|in|is|was|it|for|with|that|I|you|we|my|but|on|this|have|are|be)\b/gi);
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

const askClaude = (client, from) => async (words, entries) => {
  const reply = await client.messages.create(from ? VoicePrompt.buildTranslation(words, entries) : VoicePrompt.buildRequest(words, entries));
  if (reply.stop_reason !== "end_turn") return { problem: "Problem", usage: reply.usage };
  return { text: reply.content.filter((block) => block.type === "text").map((block) => block.text).join(""), usage: reply.usage };
};

const askFreeServer = (install, from) => async (words, entries) => {
  if (words.length > (from ? 1500 : 4000)) return { problem: "TooLong" };
  let response;
  let answer;
  try {
    response = await fetch(`${FREE_SERVER}/clean`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ install, text: words, entries, from }),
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
