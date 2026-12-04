// Turns the EFF wordlist into a plain script so passphrases work even when
// index.html is opened directly from disk (file://), where fetch() is blocked.
import { readFileSync, writeFileSync } from "node:fs";
const text = readFileSync(new URL("../assets/eff_large_wordlist.txt", import.meta.url), "utf8");
const words = text.split(/\r?\n/).map((l) => l.split("\t").pop().trim()).filter(Boolean);
if (words.length !== 7776) throw new Error("Wordlist is damaged");
writeFileSync(new URL("../assets/wordlist.js", import.meta.url),
  "/* EFF Large Wordlist, CC BY 3.0, https://www.eff.org/dice */\nwindow.CYROPASS_WORDLIST=" + JSON.stringify(words.join("\n")) + ";\n");
