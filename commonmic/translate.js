// The Translate tab of the small window: paste text in any language, get it in another one.
// The same free uses and the same agreement as talking. Nothing is sent until you press Translate.
(() => {
  const MOST = 1500;            // letters in one go, the same as the server's limit
  const tabs = [el("tab-speak"), el("tab-translate")];
  const paste = el("paste");
  let to = "en", ui = "en", busy = false, picker;   // no translating until the language list is there

  function open(tab) {
    for (const each of tabs) {
      const on = each === tab;
      each.setAttribute("aria-selected", String(on));
      each.tabIndex = on ? 0 : -1;
      el(each.getAttribute("aria-controls")).hidden = !on;
    }
    if (tab === tabs[1]) paste.focus();
  }
  tabs.forEach((tab, i) => {
    tab.onclick = () => open(tab);
    tab.onkeydown = (event) => {
      if (event.key !== "ArrowLeft" && event.key !== "ArrowRight") return;
      event.preventDefault();
      open(tabs[1 - i]);
      tabs[1 - i].focus();
    };
  });

  function count() {
    const { length } = paste.value;
    el("letters").textContent = `${length.toLocaleString(ui)} / ${MOST.toLocaleString(ui)}`;
    el("letters").classList.toggle("over", length > MOST);
    el("translate").disabled = busy || !picker || !paste.value.trim() || length > MOST;
  }
  function note(text = "") {
    el("translate-note").textContent = text;
    el("translate-note").hidden = !text;
  }
  // "done" is the finished translation. Without it, the empty place for one.
  function result(done = "") {
    el("translated").textContent = done || say("resultHere", ui);
    el("translated").lang = done ? to : ui;
    el("result").classList.toggle("done", Boolean(done));
    el("copy-result").disabled = !done;
    el("copy-result").textContent = say("copy", ui);
  }
  function why({ failed, limit }) {
    if (failed === "Agree") return say("whyAgree", ui);
    if (failed === "unclear") return say("unclearText2", ui);
    if (failed === "TooLong") return say("whyTooLong", ui);
    const title = { daily: "limit", network: "limitNetwork", monthly: "limitMonth" }[failed];
    if (title) return `${say(title, ui, { n: limit }).replace(/([^.。।])$/, "$1.")} ${say("limitPasted", ui, { time: failed === "monthly" ? say("nextMonth", ui) : VoiceWords.resetTime(ui) })}`;
    return say(`why${failed}`, ui);
  }

  async function translate() {
    if (el("translate").disabled) return;
    busy = true;
    const text = paste.value;
    paste.readOnly = true;
    picker.disable(true);
    note();
    result();
    el("translated").textContent = "";
    el("result").classList.add("busy");
    el("translate").textContent = say("translating", ui);
    count();
    const reply = await chrome.runtime.sendMessage({ type: "translate-text", text, to }).catch(() => null) ?? { failed: "Problem" };
    busy = false;
    paste.readOnly = false;
    picker.disable(false);
    el("result").classList.remove("busy");
    el("translate").textContent = say("tabTranslate", ui);
    count();
    result(reply.text);
    if (!reply.text) note(why(reply));
  }

  paste.oninput = () => { note(); count(); };
  paste.onkeydown = (event) => { if (event.key === "Enter" && (event.ctrlKey || event.metaKey) && !event.isComposing) { event.preventDefault(); translate(); } };
  el("translate").onclick = translate;
  el("copy-result").onclick = async () => {
    const copied = await navigator.clipboard.writeText(el("translated").textContent).then(() => true, () => false);
    el("copy-result").textContent = say(copied ? "copied" : "copyFailed", ui);
  };

  chrome.storage.local.get(["lang", "ui", "english", "translateTo"]).then((saved) => {
    ({ ui } = withDefaults(saved));
    to = writeChoice(saved.translateTo);
    paste.placeholder = say("pasteHere", ui);
    picker = makePicker(el("translate-to"), { rows: writeRows(), value: to, ui, label: "to-label", pick: (id) => { to = id; result(); chrome.storage.local.set({ translateTo: id }); } });
    result();
    count();
  });
})();
