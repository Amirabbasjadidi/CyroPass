import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as g from "../generator.js";

const all = (sets) => Object.values(sets).join("");

test("[\\d] gives only digits", () => {
  assert.equal(all(g.parsePattern("[\\d]")), g.DIGITS);
});

test("[\\sym] gives no letters", () => {
  const sets = g.parsePattern("[\\sym]");
  assert.equal(sets.lower + sets.upper + sets.digits, "");
  assert.equal(sets.symbols, g.SYMBOLS);
});

test("\\l and \\u tokens", () => {
  assert.deepEqual(g.parsePattern("[\\l\\u]"), { lower: g.LOWER, upper: g.UPPER, digits: "", symbols: "" });
});

test("ranges expand", () => {
  assert.equal(all(g.parsePattern("[a-f]")), "abcdef");
  assert.deepEqual(g.parsePattern("[0-3x]"), { lower: "x", upper: "", digits: "0123", symbols: "" });
});

test("literal ? and - (start, end, escaped)", () => {
  assert.equal(g.parsePattern("[?-]").symbols, "?-");
  assert.equal(g.parsePattern("[-a]").symbols, "-");
  assert.equal(g.parsePattern("[a\\-c]").lower, "ac");
  assert.equal(g.parsePattern("[a\\-c]").symbols, "-");
});

test("default pattern covers all classes", () => {
  const s = g.parsePattern(g.DEFAULT_PATTERN);
  assert.equal(s.lower, g.LOWER);
  assert.ok(s.symbols.includes("?") && s.symbols.includes("-"));
});

test("bad patterns throw", () => {
  assert.throws(() => g.parsePattern("[\\s]"));
  assert.throws(() => g.parsePattern("[z-a]"));
  assert.throws(() => g.parsePattern("ab\\"));
});

test("length clamping", () => {
  assert.equal(g.clampLength("abc"), 12);
  assert.equal(g.clampLength(""), 12);
  assert.equal(g.clampLength(0), 4);
  assert.equal(g.clampLength(-5), 4);
  assert.equal(g.clampLength(1e9), 128);
  assert.equal(g.clampLength("20"), 20);
  const sets = g.parsePattern("[\\d]");
  assert.equal(g.generatePassword({ length: 999, sets }).length, 128);
  assert.equal(g.generatePassword({ length: NaN, sets }).length, 12);
});

test("guaranteed classes appear in every password", () => {
  const sets = { lower: g.LOWER, upper: g.UPPER, digits: g.DIGITS, symbols: g.SYMBOLS };
  for (let i = 0; i < 500; i++) {
    const p = g.generatePassword({ length: 4, sets, guarantee: true });
    for (const s of Object.values(sets)) assert.ok([...p].some((c) => s.includes(c)), p);
  }
});

test("guaranteed characters are not stuck in fixed positions", () => {
  const seen = new Set();
  for (let i = 0; i < 300; i++) {
    const p = g.generatePassword({ length: 8, sets: { upper: "A", lower: "bcdefghjk" }, guarantee: true });
    seen.add(p.indexOf("A"));
  }
  assert.ok(seen.size >= 6, `A landed only at ${[...seen]}`);
});

test("ambiguous exclusion", () => {
  const sets = g.parsePattern("[\\w\\sym|`'\"]");
  for (let i = 0; i < 200; i++) {
    const p = g.generatePassword({ length: 64, sets, excludeAmbiguous: true });
    for (const c of g.AMBIGUOUS) assert.ok(!p.includes(c), `${c} in ${p}`);
  }
  assert.throws(() => g.generatePassword({ length: 8, sets: { digits: "01" }, excludeAmbiguous: true }));
  assert.equal(g.generatePassword({ length: 8, sets: { digits: "1" }, excludeAmbiguous: false }), "11111111");
});

test("rejection sampling discards the biased tail", () => {
  // n = 3: 2^32 % 3 = 1, so 2^32 - 1 must be rejected and the next draw used.
  const draws = [2 ** 32 - 1, 2 ** 32 - 1, 5];
  assert.equal(g.randomInt(3, () => draws.shift()), 2);
  assert.equal(draws.length, 0);
  // n = 2^31 + 1: about half the 32-bit space is rejected; modulo would map 2^31+1 to 0.
  const d2 = [2 ** 31 + 1, 7];
  assert.equal(g.randomInt(2 ** 31 + 1, () => d2.shift()), 7);
});

test("rough uniformity", () => {
  const n = 7, N = 70000, counts = new Array(n).fill(0);
  for (let i = 0; i < N; i++) counts[g.randomInt(n)]++;
  const chi = counts.reduce((s, c) => s + (c - N / n) ** 2 / (N / n), 0);
  assert.ok(chi < 22.5, `chi-square ${chi} (df=6, p≈0.001 cutoff)`); // flaky about once in 1000 runs
});

test("passphrase from the EFF list", () => {
  const list = g.parseWordlist(readFileSync(new URL("../assets/eff_large_wordlist.txt", import.meta.url), "utf8"));
  const p = g.generatePassphrase({ wordlist: list, words: 5, separator: ".", capitalize: true, appendDigit: true });
  assert.match(p, /^([A-Z][a-z-]*\.){4}[A-Z][a-z-]*\d$/);
  assert.equal(Math.round(g.entropyBits(5, 7776)), 65);
});
