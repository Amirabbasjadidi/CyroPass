import * as gen from "./generator.js";

const $ = (id) => document.getElementById(id);
const SETTINGS_KEY = "cyropass_settings";
// Only settings are persisted; generated passwords never leave the DOM.
const FIELDS = ["length", "count", "upper", "lower", "digits", "symbols", "advanced", "regex",
  "excludeAmbiguous", "guarantee", "words", "separator", "capitalize", "appendDigit"];
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const clickSound = new Audio("assets/sound/click.mp3");
let soundOn = false;
let wordlist = null;

/* ---------- settings ---------- */

function getType() {
  return document.querySelector('input[name="type"]:checked').value;
}

function saveSettings() {
  const s = { v: 2, type: getType(), sound: soundOn };
  for (const id of FIELDS) {
    const el = $(id);
    s[id] = el.type === "checkbox" ? el.checked : el.value;
  }
  try { localStorage.setItem(SETTINGS_KEY, JSON.stringify(s)); } catch {}
}

function restoreSettings() {
  let s;
  try { s = JSON.parse(localStorage.getItem(SETTINGS_KEY)); } catch {}
  if (!s || typeof s !== "object") return;
  if (!s.v) {
    // v1: "ambiguous" checked meant *include* look-alikes; custom patterns stay in advanced mode.
    if (typeof s.ambiguous === "boolean") s.excludeAmbiguous = !s.ambiguous;
    s.advanced = !!s.regex && s.regex !== gen.DEFAULT_PATTERN;
  }
  for (const id of FIELDS) {
    const el = $(id), val = s[id];
    if (el.type === "checkbox") { if (typeof val === "boolean") el.checked = val; }
    else if (typeof val === "string" && (el.tagName !== "SELECT" || [...el.options].some((o) => o.value === val))) el.value = val;
  }
  const radio = document.querySelector(`input[name="type"][value="${s.type === "passphrase" ? "passphrase" : "password"}"]`);
  radio.checked = true;
  soundOn = s.sound === true;
}

/* ---------- generation ---------- */

function setStatus(msg) {
  $("status").textContent = msg;
}

function clampField(id, min, max, fallback) {
  const v = gen.clampInt($(id).value, min, max, fallback);
  $(id).value = v;
  return v;
}

async function loadWordlist() {
  if (wordlist) return wordlist;
  // Loaded with a <script> tag (not fetch) so it also works from file://.
  if (!window.CYROPASS_WORDLIST) {
    await new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "assets/wordlist.js";
      s.onload = resolve;
      s.onerror = () => { s.remove(); reject(new Error("Could not load the wordlist")); };
      document.head.appendChild(s);
    });
  }
  return (wordlist = gen.parseWordlist(window.CYROPASS_WORDLIST));
}

function currentSets() {
  if ($("advanced").checked) return gen.parsePattern($("regex").value);
  const sets = {
    upper: $("upper").checked ? gen.UPPER : "",
    lower: $("lower").checked ? gen.LOWER : "",
    digits: $("digits").checked ? gen.DIGITS : "",
    symbols: $("symbols").checked ? gen.SYMBOLS : "",
  };
  if (!Object.values(sets).join("")) throw new Error("Select at least one character type");
  return sets;
}

let generation = 0;
async function generate() {
  const run = ++generation;
  const count = clampField("count", 1, 10, 1);
  let values, bits;
  try {
    if (getType() === "passphrase") {
      const words = clampField("words", 3, 20, 5);
      const list = await loadWordlist();
      if (run !== generation) return;
      const opts = { wordlist: list, words, separator: $("separator").value,
        capitalize: $("capitalize").checked, appendDigit: $("appendDigit").checked };
      values = Array.from({ length: count }, () => gen.generatePassphrase(opts));
      bits = gen.entropyBits(words, list.length) + (opts.appendDigit ? Math.log2(10) : 0);
    } else {
      const length = clampField("length", gen.MIN_LENGTH, gen.MAX_LENGTH, 12);
      const sets = currentSets();
      const excludeAmbiguous = $("excludeAmbiguous").checked;
      const opts = { length, sets, excludeAmbiguous, guarantee: $("guarantee").checked };
      values = Array.from({ length: count }, () => gen.generatePassword(opts));
      bits = gen.entropyBits(length, gen.poolSize(sets, excludeAmbiguous));
    }
  } catch (e) {
    if (run !== generation) return;
    renderResults([]);
    renderStrength(null);
    setStatus(e.message);
    saveSettings();
    return;
  }
  saveSettings(); // stores the clamped values, never the passwords
  setStatus("");
  renderResults(values);
  renderStrength(bits);
}

function renderResults(values) {
  const box = $("results");
  const n = Math.max(values.length, 1);
  $("results-label").textContent = n > 1 ? "Passwords" : "Password";
  box.replaceChildren();
  for (let i = 0; i < n; i++) {
    const row = document.createElement("div");
    row.className = "result-row";
    const input = document.createElement("input");
    input.type = "text";
    input.readOnly = true;
    input.className = "result";
    input.spellcheck = false;
    input.autocomplete = "off";
    input.value = values[i] ?? "";
    input.setAttribute("aria-label", n > 1 ? `Password ${i + 1}` : "Password");
    if (i === 0) input.id = "password";
    const btn = document.createElement("button");
    btn.type = "button";
    btn.textContent = "Copy";
    btn.disabled = !values[i];
    btn.setAttribute("aria-label", n > 1 ? `Copy password ${i + 1}` : "Copy password");
    input.addEventListener("click", () => copy(input));
    btn.addEventListener("click", () => copy(input));
    row.append(input, btn);
    box.append(row);
  }
}

function renderStrength(bits) {
  const bar = $("strength-bar");
  if (bits == null) {
    bar.value = 0;
    $("strength-text").textContent = "–";
    return;
  }
  bar.value = Math.min(bits, 128);
  $("strength-text").textContent = `${gen.strengthLabel(bits)} · ${Math.floor(bits)} bits`;
}

/* ---------- clipboard + toast ---------- */

async function copy(input) {
  if (!input.value) return;
  try {
    await navigator.clipboard.writeText(input.value);
  } catch {
    // Fallback for browsers/contexts without the async clipboard API.
    input.select();
    if (!document.execCommand("copy")) { setStatus("Copy failed – select the text and copy it manually"); return; }
  }
  showToast("Copied!");
}

let toastTimer;
function showToast(text) {
  const t = $("toast");
  t.textContent = "";
  t.classList.remove("show");
  clearTimeout(toastTimer);
  requestAnimationFrame(() => {
    t.textContent = text; // re-set so screen readers announce repeated copies
    t.classList.add("show");
    toastTimer = setTimeout(() => t.classList.remove("show"), 2000);
  });
}

/* ---------- sound ---------- */

function renderSound() {
  $("sound-toggle").setAttribute("aria-pressed", String(soundOn));
  $("sound-toggle").title = soundOn ? "Sound on" : "Sound off";
}

function playClick() {
  if (!soundOn) return;
  clickSound.currentTime = 0;
  clickSound.play().catch(() => {});
}

/* ---------- theme ---------- */

const root = document.documentElement;
const darkQuery = matchMedia("(prefers-color-scheme: dark)");

function updateIcon() {
  const dark = root.classList.contains("dark-mode");
  $("theme-icon").src = dark ? "assets/images/Night.webp" : "assets/images/Day.webp";
  $("theme-toggle").setAttribute("aria-label", dark ? "Switch to light mode" : "Switch to dark mode");
}

function setTheme(dark, persist) {
  root.classList.toggle("dark-mode", dark);
  if (persist) try { localStorage.setItem("theme", dark ? "dark" : "light"); } catch {}
  updateIcon();
}

darkQuery.addEventListener("change", (e) => {
  let saved = null;
  try { saved = localStorage.getItem("theme"); } catch {}
  if (!saved) setTheme(e.matches, false);
});

function animatedThemeChange() {
  const toDark = !root.classList.contains("dark-mode");
  if (reducedMotion.matches) return setTheme(toDark, true);

  document.body.classList.add("busy");
  const overlay = document.createElement("div");
  overlay.className = `theme-overlay ${toDark ? "to-dark" : "to-light"}`;
  document.body.appendChild(overlay);
  requestAnimationFrame(() => requestAnimationFrame(() => overlay.classList.add("grow")));

  overlay.addEventListener("transitionend", () => {
    setTheme(toDark, true);
    overlay.classList.add("shrink");
    overlay.addEventListener("transitionend", () => {
      overlay.remove();
      document.body.classList.remove("busy");
    }, { once: true });
  }, { once: true });
}

/* ---------- help tooltip ---------- */

const helpWrap = document.querySelector(".tooltip");
function setHelp(open) {
  helpWrap.classList.toggle("open", open);
  $("help-btn").setAttribute("aria-expanded", String(open));
}

/* ---------- wiring ---------- */

function syncPanels() {
  const phrase = getType() === "passphrase";
  $("password-options").hidden = phrase;
  $("passphrase-options").hidden = !phrase;
  $("simple-options").hidden = $("advanced").checked;
  $("advanced-options").hidden = !$("advanced").checked;
}

restoreSettings();
renderSound();
updateIcon();
syncPanels();

document.querySelector(".window-body").addEventListener("change", () => {
  syncPanels();
  saveSettings();
});
$("regex").addEventListener("input", saveSettings);

$("generate").addEventListener("click", () => {
  playClick();
  generate();
});

document.querySelector(".window-body").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.target.matches("input:not(.result), select")) {
    e.preventDefault();
    playClick();
    generate();
  }
});

$("reset-regex").addEventListener("click", () => {
  $("regex").value = gen.DEFAULT_PATTERN;
  saveSettings();
  $("regex").focus();
});

$("sound-toggle").addEventListener("click", () => {
  soundOn = !soundOn;
  renderSound();
  saveSettings();
});

$("theme-toggle").addEventListener("click", animatedThemeChange);

$("help-btn").addEventListener("click", () => setHelp(true));
$("help-btn").addEventListener("focus", () => setHelp(true));
$("help-btn").addEventListener("blur", () => setHelp(false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setHelp(false); });
document.addEventListener("pointerdown", (e) => { if (!helpWrap.contains(e.target)) setHelp(false); });

generate();

if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
  navigator.serviceWorker.register("sw.js").catch(() => {});
}
