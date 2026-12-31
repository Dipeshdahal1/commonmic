// The free cleanup: plain rules, no AI, nothing leaves the computer.
// Ported from Dictum (normalize.py, maxclean.py), MIT License. See licenses/Dictum-LICENSE.txt.
(() => {
  // "um" and friends. Not "er" (the ER) or "mm" (millimetres): people mean those.
  const FILLER = /(^|[\s,])(?:um+|uh+|uhm|erm|hmm)(?![\w-])[,.]?(?=\s|$)/gi;
  // Only words nobody repeats on purpose: "the the" is a stutter, "no no" is not.
  const STUTTER = /\b(the|a|an|to|of|and|i)(?: \1\b)+/gi;
  // "new paragraph", "new line", or either with "indent" after it. "A new line of products" is just words.
  const INDENT = "indent(?: it)?(?![\\w'-])";
  const NOT_ABOUT_INDENTING = "(?! (?:the|this|that|a|my|your|every|each|all) (?:(?:first|next|last|whole|entire) )?(?:code|lines?|paragraphs?|text|block|rest)\\b)";
  const BREAK = new RegExp("(?<!\\b(?:a|an|the|this|that|my|our|your|each|every|another)[ \\t]+)\\bnew (line|paragraph)\\b"
    + `(?:[.,]?(?: and)?(?: then)? (${INDENT})|(?! (?:of|is|was)\\b))[ \\t]*[.,;:]?|^(${INDENT})${NOT_ABOUT_INDENTING}[.,;:]?`, "gi");

  // Chrome hears "new paragraph indent" as "new paragraph and done". Mid-text, that is never a real sentence.
  const MISHEARD_INDENT = /\b(new (?:line|paragraph)),? (?:and done|and dent|in dent)\b[.,]?(?=\s+\S)/gi;

  // Cuts the text at each spoken break: pieces of words, and the break after each piece but the last.
  function splitBreaks(text) {
    const pieces = [];
    const breaks = [];
    text = text.replace(MISHEARD_INDENT, "$1 indent");
    let from = 0;
    for (const match of text.matchAll(BREAK)) {
      const [whole, kind, indent, indentFirst] = match;
      pieces.push(text.slice(from, match.index).trim());
      // Essays indent instead of leaving an empty line, so an indented paragraph gets one break, not two.
      breaks.push(indentFirst ? "\t" : indent ? "\n\t" : kind.toLowerCase() === "line" ? "\n" : "\n\n");
      from = match.index + whole.length;
    }
    pieces.push(text.slice(from).trim());
    return { pieces, breaks };
  }

  const joinBreaks = (pieces, breaks) => pieces.map((piece, i) => piece + (breaks[i] ?? "")).join("");

  function capitalize(text) {
    return text.replace(/(^\s*|[.!?]\s+|\n\s*)([a-z])/g, (m, before, letter) => before + letter.toUpperCase());
  }

  function escapeForRegex(s) {
    return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  // One word per line, or "right spelling = what it gets heard as, another way".
  function parseDictionary(text) {
    return (text || "").split("\n").map((line) => {
      const [term, heard = ""] = line.split("=");
      return { term: term.trim(), heard: heard.split(",").map((h) => h.trim()).filter(Boolean) };
    }).filter((entry) => entry.term);
  }

  function applyDictionary(text, entries) {
    for (const { term, heard } of entries) {
      for (const phrase of [...heard].sort((a, b) => b.length - a.length)) {
        const pattern = new RegExp(`(?<![\\p{L}\\p{N}_])${escapeForRegex(phrase)}(?![\\p{L}\\p{N}_])`, "giu");
        text = text.replace(pattern, () => term);
      }
    }
    return text;
  }

  // "So let's meet" -> "let's meet". Only at the very start, and only before words that can begin a
  // sentence alone, so "so far", "so that", "so tired" and "so I can finish early" are left as said.
  const STARTS_ALONE = "(?:let'?s|that's|hopefully|maybe|(?:i|we|you|he|she|it|they|there)(?:'(?:s|m|re|ve|d|ll))?(?! (?:can|can't|could|couldn't|don't|doesn't|won't|wouldn't|know)\\b)"
    + "|(?:the|my|our|your|this|these)(?! (?:[\\w']+ ){0,3}(?:can|can't|could|couldn't|don't|doesn't|won't|wouldn't)\\b)"
    + "|(?:what|how|why|when|where|who)(?:'s| (?:is|are|do|does|did|should|would|can|could|if|about)))(?![\\w'])";
  const OPENER = new RegExp(`^(?:(?:(?:okay|ok|alright|all right|well|and),? )?so,? (?:(?:like|anyway|basically),? )?|well,? )(?=${STARTS_ALONE})`, "i");

  // "a lot of students I mean most students" -> "most students". Only when the same noun is said twice,
  // each time with an amount, because "I mean" is nearly always padding.
  const AMOUNT = "(?:(?:a lot|lots|a couple|a bunch|plenty|most|some|all|many|none|half|a few|few|one|two|three|four|five|six|seven|eight|nine|ten|\\d+)(?: of)?(?: (?:the|my|our|your|their|these|those))?|almost all|nearly all|every|each|the whole|the entire)";
  const REDONE_AMOUNT = new RegExp(`\\b${AMOUNT} ((?:[\\w'-]+ )?[\\w'-]+),? (?:or )?(?:no )?(?:sorry )?I mean,? (?=${AMOUNT} \\1\\b)`, "gi");

  // "300 no wait sorry 500" -> "500". The AI sometimes kept the wrong one, and a wrong number or day
  // is the worst mistake it can make, so plain code settles these.
  const REDONE_VALUE = [
    "\\$?\\d[\\d,]*(?:\\.\\d+)?(?::\\d\\d)?%?",
    "(?:mon|tues|wednes|thurs|fri|satur|sun)day",
  ].map((kind) => new RegExp(`(?<![\\w$,.:])${kind},? (?:or )?(?:no,? wait|wait,? no|no,? sorry)(?:,? (?:no|sorry|I mean))*,? (?=${kind}(?![\\w-]))`, "gi"));

  // Safe before the AI sees the text: it can only remove noise, never invent a word.
  function tidy(text, entries = []) {
    let out = text.replace(FILLER, "$1").replace(STUTTER, "$1").replace(/[ \t]{2,}/g, " ").replace(REDONE_AMOUNT, "");
    out = REDONE_VALUE.reduce((text, pattern) => text.replace(pattern, ""), out);
    out = out.replace(/[ \t]+([,.!?;:])/g, "$1").replace(/[ \t]{2,}/g, " ").trim().replace(OPENER, "");
    return applyDictionary(out, entries);
  }

  // The whole result when there is no AI: tidied, with line breaks and capitals.
  function finishWithoutAI(tidied) {
    const { pieces, breaks } = splitBreaks(tidied);
    const finish = (piece) => capitalize(piece).replace(/\bi\b(?=$|[\s,.!?']|'[a-z])/g, "I");
    return joinBreaks(pieces.map(finish), breaks);
  }

  // Speech engines often hear "no wait" as "no way". Between two days, two months or two numbers
  // it is almost surely a correction, so put "no wait" back before the AI reads it.
  const SWAPPABLE = [
    "(?:mon|tues|wednes|thurs|fri|satur|sun)day|today|tonight|tomorrow|yesterday",
    "january|february|march|april|may|june|july|august|september|october|november|december",
    "\\d+(?::\\d\\d)?(?: ?[ap]\\.?m\\.?)?|one|two|three|four|five|six|seven|eight|nine|ten|eleven|twelve|fifteen|twenty|thirty|forty|fifty|hundred",
  ].map((kind) => new RegExp(`\\b(${kind})([,.]? )(?:no way|no weight|know wait|know way)(,? )(?=(?:${kind})(?![\\w-]))`, "gi"));

  function restoreNoWait(text) {
    return SWAPPABLE.reduce((out, pattern) => out.replace(pattern, "$1$2no wait$3"), text);
  }

  // Any full sentence that opens a paragraph with "So", unless the "so" means "so far", "so much" or "so that".
  const PARAGRAPH_SO = /^so,? (?!(?:far|that|much|many|long|few|little|often|as|be|called|to|tired|good|bad|happy|sorry|excited)\b)(?=(?:[^\s.!?]+ ){5,}[^\s.!?]+)(?![^.!?]*\b(?:can|could|will|would|won't|can't|don't|doesn't)\b)/i;

  // The AI adds the punctuation, which shows where sentences start. Drop the empty openers it left there.
  function dropOpeners(text) {
    return text.replace(OPENER, "").replace(PARAGRAPH_SO, "")
      .replace(/(^|[.!?]\s+)(?:okay|ok|alright|all right),? so,? (?!far\b|that\b|be it\b)/gi, "$1")
      .replace(/(^|[.!?]\s+)well, (?!well\b)/gi, "$1")
      .replace(/,? (and|but),? well, /gi, ", $1 ")
      .replace(/(^\s*|[.!?]\s+)([a-z])/g, (m, before, letter) => before + letter.toUpperCase());
  }

  function words(text) {
    return text.toLowerCase().split(/\s+/).map((w) => w.replace(/[^\p{L}\p{N}']+/gu, "")).filter(Boolean);
  }

  // Did a whole stretch of what was said vanish? Lines up both texts word by word, then looks for
  // 8 words in a row with almost none left. Corrections may drop that much, but only when one was spoken.
  const PADDING = new Set("um uh like so well okay ok yeah you know i mean just really kind sort of basically literally actually and".split(" "));
  const TAKEN_BACK = /\b(?:scratch that|never ?mind|start over|forget that|delete that|no wait|wait no|or no|no sorry|actually no|no actually|sorry|i mean|make that)\b/;

  function lostWords(original, reply) {
    const said = words(original);
    const kept = words(reply);
    const best = Array.from({ length: said.length + 1 }, () => new Uint16Array(kept.length + 1));
    for (let i = said.length - 1; i >= 0; i--) {
      for (let j = kept.length - 1; j >= 0; j--) {
        best[i][j] = said[i] === kept[j] ? best[i + 1][j + 1] + 1 : Math.max(best[i + 1][j], best[i][j + 1]);
      }
    }
    // A longer word that is still somewhere in the reply was only said twice, not lost.
    const inReply = new Set(kept);
    const survived = said.map((word) => word.length > 3 && inReply.has(word));
    for (let i = 0, j = 0; i < said.length && j < kept.length;) {
      if (said[i] === kept[j]) { survived[i] = true; i++; j++; }
      else if (best[i + 1][j] >= best[i][j + 1]) i++;
      else j++;
    }
    const real = said.map((word, i) => i).filter((i) => !PADDING.has(said[i]));
    const size = Math.min(8, real.length);
    if (size < 5) return false;
    for (let n = 0; n + size <= real.length; n++) {
      const stretch = real.slice(n, n + size);
      if (stretch.filter((i) => survived[i]).length > 1) continue;
      if (!TAKEN_BACK.test(said.slice(stretch[0], stretch[size - 1] + 6).join(" "))) return true;
    }
    return false;
  }

  // Did the AI fix the text, or answer it / go off on its own? Returns null when it can't be trusted.
  function acceptReply(original, reply) {
    let out = reply.replace(/<\/?dictation>/g, "").trim();
    if (out.length > 1 && out.startsWith('"') && out.endsWith('"') && !original.startsWith('"')) out = out.slice(1, -1).trim();
    if (!out) return null;
    if (original.length < 20) return out.length <= original.length * 2 + 10 ? out : null;
    if (lostWords(original, out)) return null;
    const ratio = out.length / original.length;
    if (ratio >= 0.5 && ratio <= 1.5) return out;
    // Much shorter is fine when it is still the speaker's own words ("scratch that" can drop a lot).
    const said = new Set(words(original));
    const kept = words(out);
    const own = kept.filter((w) => said.has(w)).length / Math.max(kept.length, 1);
    return ratio >= 0.1 && ratio < 0.5 && own >= 0.8 ? out : null;
  }

  // Chinese, Japanese and Thai are written without spaces between words.
  const JOINED = "[\\p{Script=Han}\\p{Script=Hiragana}\\p{Script=Katakana}\\p{Script=Thai}ー\\u3000-\\u303f\\uff00-\\uffef]";
  const joinedEnd = new RegExp(`${JOINED}$`, "u"), joinedStart = new RegExp(`^${JOINED}`, "u");

  // Add a space on either side when the new text would run into what is already there.
  function fitToCursor(text, before, after = "") {
    if (!text) return text;
    const runsOnFrom = before && !/[\s([{“‘/@#«]$/.test(before) && !/^[\n\t,.!?;:،؛؟۔।]/.test(text) && !(joinedEnd.test(before) && joinedStart.test(text));
    const runsInto = /^[\p{L}\p{N}]/u.test(after) && !/\s$/.test(text) && !(joinedEnd.test(text) && joinedStart.test(after));
    return (runsOnFrom ? " " : "") + text + (runsInto ? " " : "");
  }

  globalThis.VoiceRules = { parseDictionary, tidy, finishWithoutAI, acceptReply, fitToCursor, restoreNoWait, dropOpeners, splitBreaks, joinBreaks, lostWords };
})();
