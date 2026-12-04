// Pure generator logic, shared by the browser bundle and the Node tests.
// All randomness comes from crypto.getRandomValues (globalThis.crypto === window.crypto in browsers).

export const LOWER = "abcdefghijklmnopqrstuvwxyz";
export const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
export const DIGITS = "0123456789";
export const SYMBOLS = "!@#$%^&*()-_=+[]{}|;:,.<>?/`~";
export const AMBIGUOUS = "Il1O0o|`'\"";
export const MIN_LENGTH = 4;
export const MAX_LENGTH = 128;
export const DEFAULT_PATTERN = "[\\w\\d\\sym?-]";

const TOKENS = { w: LOWER + UPPER + DIGITS + "_", d: DIGITS, l: LOWER, u: UPPER };
const ESCAPABLE = "\\[]-^";

export function cryptoUint32() {
  return globalThis.crypto.getRandomValues(new Uint32Array(1))[0];
}

// Parses a number and clamps it to [min, max]; NaN/empty becomes the fallback.
export function clampInt(value, min, max, fallback) {
  const n = Number.parseInt(String(value).trim(), 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

export function clampLength(value, fallback = 12) {
  return clampInt(value, MIN_LENGTH, MAX_LENGTH, fallback);
}

// Unbiased integer in [0, n): rejects draws at or above the largest multiple of n that fits in 2^32.
export function randomInt(n, rng = cryptoUint32) {
  if (!Number.isInteger(n) || n < 1 || n > 2 ** 32) throw new RangeError("bad range");
  const limit = 2 ** 32 - (2 ** 32 % n);
  let x;
  do x = rng(); while (x >= limit);
  return x % n;
}

// In-place Fisher–Yates shuffle using randomInt.
export function shuffle(arr, rng = cryptoUint32) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = randomInt(i + 1, rng);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

// Splits characters into the four classes used for guarantees (unknown chars count as symbols).
export function classify(chars) {
  const sets = { lower: "", upper: "", digits: "", symbols: "" };
  for (const ch of new Set(chars)) {
    if (LOWER.includes(ch)) sets.lower += ch;
    else if (UPPER.includes(ch)) sets.upper += ch;
    else if (DIGITS.includes(ch)) sets.digits += ch;
    else sets.symbols += ch;
  }
  return sets;
}

// Parses the "Characters" pattern: tokens \w \d \l \u \sym, literals, a-z ranges, \-escapes.
// Bracket groups are optional; when present, only their contents count. Throws on bad input.
export function parsePattern(pattern) {
  const src = String(pattern);
  const groups = [...src.matchAll(/\[((?:\\.|[^\]\\])*)\]/g)].map((m) => m[1]);
  let chars = "";
  for (const body of groups.length ? groups : [src]) chars += parseBody(body);
  return classify(chars);
}

function parseBody(s) {
  const items = [];
  for (let i = 0; i < s.length; ) {
    if (s[i] === "\\") {
      if (s.startsWith("\\sym", i)) { items.push({ set: SYMBOLS }); i += 4; continue; }
      const t = s[i + 1];
      if (t in TOKENS) items.push({ set: TOKENS[t] });
      else if (t && ESCAPABLE.includes(t)) items.push({ ch: t });
      else throw new Error(t ? `Unknown token \\${t}` : "Pattern ends with \\");
      i += 2;
      continue;
    }
    const ch = String.fromCodePoint(s.codePointAt(i));
    items.push({ ch, raw: true });
    i += ch.length;
  }
  let out = "";
  for (let i = 0; i < items.length; i++) {
    const [a, dash, b] = [items[i], items[i + 1], items[i + 2]];
    if (a.ch && dash?.raw && dash.ch === "-" && b?.ch) {
      const from = a.ch.codePointAt(0), to = b.ch.codePointAt(0);
      if (to < from) throw new Error(`Bad range ${a.ch}-${b.ch}`);
      if (to - from > 1000) throw new Error(`Range ${a.ch}-${b.ch} is too large`);
      for (let c = from; c <= to; c++) out += String.fromCodePoint(c);
      i += 2;
    } else out += a.set ?? a.ch;
  }
  return out;
}

// sets: { lower, upper, digits, symbols } strings (any may be empty).
export function generatePassword({ length, sets, excludeAmbiguous = true, guarantee = true }, rng = cryptoUint32) {
  const groups = Object.values(sets)
    .map((s) => [...s].filter((ch) => !(excludeAmbiguous && AMBIGUOUS.includes(ch))))
    .filter((g) => g.length);
  const pool = groups.flat();
  if (!pool.length) throw new Error("No characters left to use");
  const len = clampLength(length);
  const pick = (g) => g[randomInt(g.length, rng)];
  const out = guarantee ? groups.map(pick) : [];
  while (out.length < len) out.push(pick(pool));
  return shuffle(out, rng).join("");
}

export function poolSize(sets, excludeAmbiguous = true) {
  return [...new Set(Object.values(sets).join(""))].filter((ch) => !(excludeAmbiguous && AMBIGUOUS.includes(ch))).length;
}

export function parseWordlist(text) {
  const words = text.split(/\r?\n/).map((l) => l.split("\t").pop().trim()).filter(Boolean);
  if (words.length !== 7776) throw new Error("Wordlist is damaged");
  return words;
}

export function generatePassphrase({ wordlist, words = 5, separator = "-", capitalize = false, appendDigit = false }, rng = cryptoUint32) {
  const n = clampInt(words, 3, 20, 5);
  const list = Array.from({ length: n }, () => {
    const w = wordlist[randomInt(wordlist.length, rng)];
    return capitalize ? w[0].toUpperCase() + w.slice(1) : w;
  });
  return list.join(separator) + (appendDigit ? DIGITS[randomInt(10, rng)] : "");
}

export function entropyBits(count, choices) {
  return choices > 1 ? count * Math.log2(choices) : 0;
}

export function strengthLabel(bits) {
  if (bits < 28) return "Very weak";
  if (bits < 36) return "Weak";
  if (bits < 60) return "Fair";
  if (bits < 128) return "Strong";
  return "Very strong";
}
