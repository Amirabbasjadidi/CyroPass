# CyroPass – Free Password Generator (No Ads)

![CyroPass Screenshot](https://github.com/Amirabbasjadidi/CyroPass/blob/main/assets/images/CyroPass.png)

**CyroPass** is a free and open-source password generator focused on privacy, simplicity, and performance.  
⚡ Instant, secure, and fully client-side — with **no ads**, **no tracking**, and **no data collection**.

> 🔐 **Generate strong, customizable passwords directly in your browser.**

---

## 🔥 Why CyroPass?

- ✅ **No Ads / No Analytics** – 100% privacy-first
- 🔒 **Secure & Random** – Uses `window.crypto` for cryptographic randomness
- 🌙 **Dark Mode Support** – Easy on the eyes, perfect for night use
- 🚀 **Ultra-Fast Performance** – Scores Grade A on GTmetrix
- 🎲 **Unbiased** – Rejection sampling (no modulo bias) and a crypto-based Fisher–Yates shuffle
- ☑️ **Simple or Advanced** – Tick A-Z / a-z / 0-9 / Symbols, or write a character pattern
- 🗝️ **Passphrases** – 3–20 words from the bundled EFF large wordlist, with separator, capitalization and digit options
- 📊 **Strength Meter** – Entropy in bits with a Very weak → Very strong rating
- ✅ **At Least One of Each Type** – Guarantees every selected character class appears
- 🧠 **Exclude Ambiguous Characters** – Drops look-alikes: ``I l 1 O 0 o | ` ' "``
- 📋 **Copy Button & Batch Mode** – Generate 1–10 at once, each with its own copy button
- 🖥️ **Retro UI** – Windows 98 look in light and dark mode (follows your OS by default)
- ♿ **Accessible** – Keyboard-friendly, screen-reader labels, reduced-motion support
- 🌍 **Works Offline** – Installable PWA; a service worker caches everything after the first visit
- 🛡️ **Strict CSP** – No inline scripts or styles, no external requests
- 🚫 No backend, no cookies, no telemetry

---

## 🌐 Try it Now

👉 **[cyropass.xyz](https://cyropass.xyz)** – Fast, free, and privacy-respecting password generation.

---

## ✏️ How to Use

1. **Pick Password or Passphrase**
2. **Password:** choose a length (4–128) and tick the character types.
   Tick **Advanced (pattern)** to write your own pattern instead, e.g. `[\w\d\sym?-]`:
   - `\w` → letters + digits + underscore
   - `\d` → digits, `\l` → lowercase, `\u` → uppercase
   - `\sym` → symbols (`!@#$%^&*` etc.)
   - `a-z`, `0-5` → ranges; anything else is a literal character
   - `-` at the start or end of a group is literal; escape with `\-`, `\[`, `\]`, `\\`
3. **Passphrase:** choose the number of words, separator, capitalization and an optional digit.
4. **Press Generate or Enter** – a password is also generated when the page opens.
5. **Click the password or Copy** to copy it.

All processing happens **locally in your browser** — nothing is sent anywhere.
Only your settings are saved (in `localStorage`); generated passwords are never stored.

---

## 🛠️ Development

`index.html` loads `script.min.js` and `style.min.css`. They are build output, so never edit them by hand:

```bash
npm install && npm run build
```

`generator.js` holds all generation logic and is shared by the browser bundle and the tests (`npm test`, or `node --test`).
Serve the folder locally (e.g. `npx serve .`); the service worker needs `http://localhost` or HTTPS.
When releasing, bump `VERSION` in `sw.js` so old caches are cleared.

---

## 📚 Credits

Passphrases use the [EFF Large Wordlist](https://www.eff.org/dice) by the Electronic Frontier Foundation,
licensed under [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/) and bundled unmodified as `assets/eff_large_wordlist.txt`.

---

## 💖 Support the Project

If you find **CyroPass** useful or care about **open-source, ad-free web tools**, please consider:

🌟 **[Starring the project on GitHub](https://github.com/Amirabbasjadidi/CyroPass)** – it helps others discover it and supports development!

---

## 🤝 Contributing

Found a bug? Have a feature idea?

You're welcome to contribute!

- 🛠️ **Fork** the repository
- 📥 Create your branch and make changes
- 📤 **Submit a Pull Request** with your improvement

Don't know how to code?  
No problem — just **open an issue** describing the problem or suggestion. Every bit helps!

> Contributions are encouraged and appreciated 💚

---

## 📄 License

Licensed under the [MIT License](LICENSE) (the bundled EFF wordlist is CC BY 3.0 US, see LICENSE).  
Free to use, modify, and share — just keep the license notice.

---

## 👤 Author

Created with care by [**Amirabbas Jadidi**](https://amirabbasjadidi.ir)

---
