// Finds the place you're typing and puts text there.
(() => {
  if (globalThis.VoiceInsert) return;

  const TEXT_INPUTS = ["text", "search", "url", "tel", "email", ""];
  let docsFollowsOn = "";        // the last letter we put in, while the Google Docs cursor sits right after it

  // Google Docs draws its page itself and listens for typing in a small hidden frame.
  function docsTarget() {
    const frame = document.querySelector("iframe.docs-texteventtarget-iframe");
    return frame?.contentDocument?.querySelector("[contenteditable=true]") || null;
  }

  function activeElement() {
    let el = document.activeElement;
    while (el) {
      if (el.shadowRoot?.activeElement) { el = el.shadowRoot.activeElement; continue; }
      if (el.tagName === "IFRAME") {
        let inner = null;
        try { inner = el.contentDocument?.activeElement; } catch { /* another site's frame */ }
        if (inner) { el = inner; continue; }
      }
      return el;
    }
    return null;
  }

  // What the cursor is in: { kind: "docs" | "field" | "rich" | "password" | "none", el }
  function findTarget() {
    const el = activeElement();
    if (el?.tagName === "INPUT" && el.type === "password") return { kind: "password", el };
    const isInput = el?.tagName === "TEXTAREA" || (el?.tagName === "INPUT" && TEXT_INPUTS.includes(el.type));
    const docs = docsTarget();
    if (docs && !isInput) return { kind: "docs", el: docs };
    if (isInput && !el.readOnly && !el.disabled) return { kind: "field", el, start: el.selectionStart, end: el.selectionEnd };
    if (el?.isContentEditable) {
      const selection = el.ownerDocument.getSelection();
      return { kind: "rich", el, range: selection?.rangeCount ? selection.getRangeAt(0).cloneRange() : null };
    }
    return { kind: "none", el: null };
  }

  // The box people most likely want when they haven't clicked in one: the message box of a chat, or the search bar.
  // Never a box for logging in or for personal details.
  const PERSONAL = /name|address|street|postal|country|tel|email|bday|cc-|password|one-time|organization/;
  // Not every website fills in autocomplete, so for one-line boxes the names and hints count too. "Search emails" is fine.
  const OWN = /user.?name|(first|last|full|middle|sur|family|given).?name|^name$|^(user|login)$|e-?mail|phone|password|passcode|zip.?code|post.?code|street|address/i;
  const saysSearch = (el) => hints(el).some((hint) => /\bsearch/i.test(hint));
  const hints = (el) => [el.name, el.id, el.placeholder ?? el.getAttribute("aria-placeholder"), el.ariaLabel].filter(Boolean);
  function mainBox() {
    const boxes = (root) => [...root.querySelectorAll('textarea, input, [contenteditable]:not([contenteditable="false"])')];
    const seen = (el) => {
      const { left, top, width, height } = el.getBoundingClientRect();
      const [x, y] = [left + width / 2, top + Math.min(height, innerHeight - top) / 2];
      if (width < 80 || height < 14 || x < 0 || y < 0 || x > innerWidth || y > innerHeight || !el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return 0;
      const over = el.getRootNode().elementsFromPoint(x, y).find((top) => top.localName !== "voice-draft");      // our own message doesn't count
      if (!over || !(el.contains(over) || over.contains(el) || over.closest("label")?.control === el)) return 0;      // something is in front of it
      return width;
    };
    const score = (el) => {
      const input = el.tagName === "INPUT";
      if (el.readOnly || el.disabled || el.ariaDisabled === "true" || (input && !["text", "search", ""].includes(el.getAttribute("type")?.toLowerCase() ?? ""))) return 0;
      if (!input && el.tagName !== "TEXTAREA" && !el.isContentEditable) return 0;
      if (PERSONAL.test(el.autocomplete || "") || el.form?.querySelector("input[type=password]")) return 0;
      const width = seen(el);
      if (!width) return 0;
      const search = el.type === "search" || /^(searchbox|combobox)$/.test(el.role || "") || /^(q|query|search|search_query)$/i.test(el.name || "");
      if (input && !search && !saysSearch(el) && hints(el).some((hint) => OWN.test(hint))) return 0;
      return Math.min(width, 900) * (input ? 1 : 2) + (search && (input || el.tagName === "TEXTAREA") ? 300 : 0) + (el.closest('[role=dialog], dialog[open]') ? 2000 : 0);
    };
    const best = (list) => list.map((el) => [score(el), el]).filter(([points]) => points).sort((a, b) => b[0] - a[0])[0]?.[1];
    const inside = (root) => [...root.querySelectorAll("*")].flatMap((el) => (el.shadowRoot && el.localName !== "voice-draft" ? [...boxes(el.shadowRoot), ...inside(el.shadowRoot)] : []));
    return best(boxes(document)) || best(inside(document)) || null;
  }

  // True when the cursor is in a search bar but the page has a chat box along the bottom, like Discord.
  // There, what you say is a message, so the chat box wins.
  const isSearch = (el) => el.type === "search" || /^(searchbox|combobox)$/.test(el.role || "") || Boolean(el.closest("[role=search]")) || saysSearch(el);
  function strayed({ kind, el }) {
    if ((kind !== "field" && kind !== "rich") || !isSearch(el)) return false;
    const main = mainBox();
    return Boolean(main) && main !== el && main.tagName !== "INPUT" && !isSearch(main) && main.getBoundingClientRect().bottom > innerHeight - 160;
  }

  // Puts the cursor at the end of that box. False when the page has none.
  function pickMain() {
    const el = mainBox();
    if (!el) return false;
    el.focus();
    if (el.isContentEditable) {
      const selection = el.ownerDocument.getSelection();
      selection.selectAllChildren(el);
      selection.collapseToEnd();
    } else el.setSelectionRange(el.value.length, el.value.length);
    return findTarget().kind !== "none";
  }

  // The text on each side of the cursor: [before, after]. Google Docs doesn't let us read it.
  function around({ kind, el }) {
    if (kind === "docs") return [docsFollowsOn, ""];
    if (kind === "field") {
      const end = el.value.length;
      return [el.value.slice(0, el.selectionStart ?? end), el.value.slice(el.selectionEnd ?? end)];
    }
    const selection = el.ownerDocument.getSelection();
    if (!selection?.rangeCount || !el.contains(selection.anchorNode)) return ["", ""];
    const before = selection.getRangeAt(0).cloneRange();
    const after = before.cloneRange();
    before.setEnd(before.startContainer, before.startOffset);
    before.setStart(el, 0);
    after.selectNodeContents(el);
    after.setStart(selection.getRangeAt(0).endContainer, selection.getRangeAt(0).endOffset);
    return [before.toString().slice(-1), after.toString().slice(0, 1)];
  }

  // A paste the page's own editor handles. True when it took the text.
  function paste(el, text) {
    const data = new DataTransfer();
    data.setData("text/plain", text);
    const event = new ClipboardEvent("paste", { clipboardData: data, bubbles: true, cancelable: true, composed: true });
    return !el.dispatchEvent(event);     // an editor that handles a paste cancels the browser's own
  }

  // Puts the cursor back where it was, if it has left.
  function focus(target) {
    const { el, kind } = target;
    if (!el?.isConnected || (el.getRootNode().activeElement === el && document.activeElement?.localName !== "voice-draft")) return;
    if (el.ownerDocument !== document) el.ownerDocument.defaultView.focus();
    el.focus();
    if (kind === "field" && target.start != null) el.setSelectionRange(target.start, target.end);
    if (kind === "rich" && target.range?.startContainer.isConnected) {
      const selection = el.ownerDocument.getSelection();
      selection.removeAllRanges();
      selection.addRange(target.range);
    }
  }

  function insert(target, text) {
    const { el, kind } = target;
    if (kind === "none" || kind === "password" || !el.isConnected) return false;
    if (kind === "docs") {
      focus(target);
      const took = paste(el, VoiceRules.fitToCursor(text, ...around(target)));
      docsFollowsOn = took && !text.endsWith("\n") ? (/[\u0e00-\u0e7f\u3000-\u9fff\uff00-\uffef]$/.test(text) ? text.at(-1) : "x") : "";
      return took;
    }
    // The cursor may have been lost if the page's focus moved: put it back where talking began.
    focus(target);
    const fitted = VoiceRules.fitToCursor(text, ...around(target));
    if (kind === "field") {
      const flat = el.tagName === "INPUT" ? fitted.replace(/\s*[\n\t]+\s*/g, " ") : fitted;
      const before = el.value;
      // Works like typing, so Ctrl+Z undoes it and the page notices the change.
      return el.ownerDocument.execCommand("insertText", false, flat) && el.value !== before;
    }
    // Rich editors keep their own copy of the text, so offer them a paste first.
    if (paste(el, fitted)) return true;
    // Typing a line break into a plain rich box shows only a space, so make each paragraph like pressing Enter.
    const page = el.ownerDocument;
    return fitted.replace(/\t/g, "\u2003\u2003").split("\n").every((line, i) =>
      (i === 0 || page.execCommand("insertParagraph")) && (!line || page.execCommand("insertText", false, line)));
  }

  // Once you type or click in Google Docs yourself, the cursor may be anywhere.
  function watchDocs() {
    const moved = (event) => { if (event.isTrusted) docsFollowsOn = ""; };
    const isShortcutKey = (event) => ["Alt", "Shift", "Control", "Meta"].includes(event.key) || event.altKey;
    docsTarget()?.ownerDocument.addEventListener("keydown", (event) => { if (!isShortcutKey(event)) moved(event); }, true);
    document.addEventListener("mousedown", (event) => { if (!event.target.closest?.("voice-draft")) moved(event); }, true);
  }
  watchDocs();

  globalThis.VoiceInsert = { findTarget, mainBox, pickMain, strayed, insert, focus, docsTarget };
})();
