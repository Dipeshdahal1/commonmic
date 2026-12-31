// A button with the chosen language. It opens a search box and a list. Used in the popup, welcome and settings.
// Rows are { value, own, english, lang, beta }.

// Lower case, without accents: "Français" is found by "francais".
const plainName = (text) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "")
  .replace(/[ʻ'’]/g, "").replace(/ı/g, "i").replace(/ł/g, "l").replace(/ø/g, "o").replace(/đ/g, "d").trim();
const findsName = (row, asked) => [row.own, row.english, row.more ?? ""].some((name) => plainName(name).includes(plainName(asked)));

// "Chinese" finds Mandarin too.
const alsoCalled = (id) => id === "zh" ? "Chinese" : "";
const speakRows = () => CAN_SPEAK.map((id) => ({ value: id, own: VoiceWords.SPOKEN[id].own, english: VoiceWords.SPOKEN[id].english, more: alsoCalled(id), lang: id, beta: isBeta(codeFor(id, "en-US")) }));
const writeRows = () => CAN_WRITE.map((id) => ({ value: id, own: VoiceWords.SPOKEN[id].own, english: id === "en" ? "English" : VoiceWords.SPOKEN[id].english, more: alsoCalled(id), lang: id, beta: WRITE_BETA.includes(id) }));

const part = (tag, props = {}, ...inside) => { const made = Object.assign(document.createElement(tag), props); made.append(...inside); return made; };
const betaTag = () => part("span", { className: "beta", textContent: "Beta", lang: "en" });
function nameParts({ own, english, lang, beta }) {
  const names = part("span", { className: "names" }, part("b", { textContent: own, lang, dir: "auto" }));
  if (english !== own) names.append(part("span", { textContent: english, lang: "en" }));
  return beta ? [names, betaTag()] : [names];
}

let pickerCount = 0;
// "label" is the id of the text naming it. "draw" fills the button another way.
function makePicker(host, { rows, value, ui = "en", label = "", pick, draw }) {
  const id = `picker-${++pickerCount}`;
  const button = part("button", { type: "button", className: "pick", id: `${id}-button` });
  const search = part("input", { type: "search", autocomplete: "off", spellcheck: false });
  const list = part("ul", { id: `${id}-list` });
  const panel = part("div", { className: "pick-panel", hidden: true }, search, list);
  let shown = [], at = 0;

  const aria = (el, all) => { for (const [key, text] of Object.entries(all)) el.setAttribute(key, text); };
  aria(button, { "aria-haspopup": "listbox", "aria-expanded": "false" });
  aria(search, { role: "combobox", "aria-autocomplete": "list", "aria-controls": list.id, "aria-expanded": "true" });
  aria(list, { role: "listbox" });
  if (label) { aria(button, { "aria-labelledby": `${label} ${button.id}` }); aria(list, { "aria-labelledby": label }); }
  host.classList.add("picker");
  host.replaceChildren(button, panel);

  function fill() {
    const row = rows.find((row) => row.value === value);
    if (draw) return draw(button, row);
    button.replaceChildren(...(row ? nameParts(row) : []));
  }
  function words(now) {
    ui = now;
    search.placeholder = VoiceWords.say("searchLanguages", ui);
    search.setAttribute("aria-label", search.placeholder);
    if (!label) list.setAttribute("aria-label", search.placeholder);
  }
  function mark(i) {
    at = Math.max(0, Math.min(i, shown.length - 1));
    [...list.children].forEach((li, n) => li.classList.toggle("at", n === at));
    const li = list.children[at];
    if (!li) return search.removeAttribute("aria-activedescendant");
    search.setAttribute("aria-activedescendant", li.id);
    // Scroll only the list, never the page.
    if (li.offsetTop < list.scrollTop) list.scrollTop = li.offsetTop;
    else if (li.offsetTop + li.offsetHeight > list.scrollTop + list.clientHeight) list.scrollTop = li.offsetTop + li.offsetHeight - list.clientHeight;
  }
  function show() {
    shown = rows.filter((row) => findsName(row, search.value));
    list.replaceChildren(...shown.map((row, i) => {
      const li = part("li", { id: `${id}-${i}` }, ...nameParts(row));
      aria(li, { role: "option", "aria-selected": String(row.value === value) });
      li.onclick = () => choose(row);
      return li;
    }));
    list.scrollTop = 0;
    mark(search.value.trim() ? 0 : shown.findIndex((row) => row.value === value));
  }
  function open() {
    if (button.disabled) return;
    panel.hidden = false;
    button.setAttribute("aria-expanded", "true");
    search.value = "";
    show();
    search.focus();
  }
  function close(back = true) {
    if (panel.hidden) return;
    panel.hidden = true;
    button.setAttribute("aria-expanded", "false");
    if (back) button.focus();
  }
  function choose(row) {
    close();
    if (row.value === value) return;
    value = row.value;
    fill();
    pick(value);
  }

  button.onclick = () => panel.hidden ? open() : close();
  button.onkeydown = (event) => { if (event.key === "ArrowDown" || event.key === "ArrowUp") { event.preventDefault(); open(); } };
  search.oninput = show;
  // Keeps the cursor in the search box while a row is clicked.
  list.onmousedown = (event) => event.preventDefault();
  panel.onkeydown = (event) => {
    if (event.isComposing || event.keyCode === 229) return;
    const move = { ArrowDown: at + 1, ArrowUp: at - 1 }[event.key];
    if (move !== undefined) mark(move);
    else if (event.key === "Enter") { if (shown[at]) choose(shown[at]); }
    else if (event.key === "Escape") close();
    else if (event.key === "Tab") return close();
    else return;
    event.preventDefault();
    event.stopPropagation();
  };
  document.addEventListener("pointerdown", (event) => { if (!host.contains(event.target)) close(false); });

  words(ui);
  fill();
  return {
    button,
    set(now, lang = ui) { value = now; words(lang); fill(); },
    disable(off) { if (off) close(false); button.disabled = off; },
  };
}
