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

  globalThis.VoiceInsert = { findTarget, insert, focus, docsTarget };
})();
