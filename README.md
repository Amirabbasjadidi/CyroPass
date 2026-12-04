<div align="center">

<img src="assets/images/lock-icon.png" alt="" width="72">

# CyroPass

**A free, private password and passphrase generator with a retro Windows 98 look.**

No ads, no tracking, no backend. Everything runs in your browser.

[**Try it at cyropass.xyz**](https://cyropass.xyz)

<img src="assets/images/screenshot-light.png" alt="CyroPass in light mode" width="360">
&nbsp;
<img src="assets/images/screenshot-dark.png" alt="CyroPass in dark mode" width="360">

</div>

## Features

- **Cryptographically secure:** all randomness comes from `crypto.getRandomValues`, with rejection sampling (no modulo bias) and a Fisher–Yates shuffle.
- **Passwords:** 4–128 characters. Pick character types with checkboxes, or write your own pattern in advanced mode.
- **Passphrases:** 3–20 words from the EFF large wordlist, with a choice of separator, capitalization and an optional digit.
- **Strength meter:** shows the entropy in bits and a rating from *Very weak* to *Very strong*.
- **Sensible options:** guarantee at least one character of each selected type, and exclude look-alikes (``I l 1 O 0 o | ` ' "``).
- **Batch mode:** generate up to 10 at once, each with its own copy button.
- **Light and dark themes:** follows your OS by default.
- **Works offline:** installable as a PWA. A service worker caches the app after your first visit.
- **Private by design:** strict CSP, no external requests, no cookies. Only your settings are saved, and generated passwords never are.
- **Accessible:** works with the keyboard and screen readers, and respects reduced-motion settings.

## Usage

1. Choose **Password** or **Passphrase**.
2. Set the length (or word count) and the options you want.
3. Press **Generate** or <kbd>Enter</kbd>. A password is also generated when the page opens.
4. Click the password or **Copy** to copy it.

### Advanced pattern syntax

Tick **Advanced (pattern)** to define the allowed characters yourself, e.g. `[\w\d\sym?-]`:

| Token | Meaning |
| --- | --- |
| `\w` | Letters, digits and `_` |
| `\d` | Digits |
| `\l` / `\u` | Lowercase / uppercase letters |
| `\sym` | Symbols (`!@#$%^&*` …) |
| `a-z`, `0-5` | Character ranges |
| anything else | That literal character |

A `-` at the start or end of a group is literal. Escape special characters with `\-`, `\[`, `\]` or `\\`.

## Development

You'll need Node.js 18 or newer.

```bash
npm install
npm run build   # bundles script.js → script.min.js and style.css → style.min.css
npm test        # runs the generator tests (node --test)
```

- `generator.js` holds all the generation logic. Both the browser bundle and the tests use it.
- `script.min.js` and `style.min.css` are build output, so don't edit them by hand.
- Serve the folder locally (e.g. `npx serve .`). The service worker needs `localhost` or HTTPS.
- When you release, bump `VERSION` in `sw.js` so old caches are cleared.

## Contributing

Bug reports, ideas and pull requests are welcome. You can [open an issue](https://github.com/Amirabbasjadidi/CyroPass/issues), or fork the repo and send a PR.
If you find CyroPass useful, a ⭐ helps others discover it.

## Credits & License

- Code is released under the [MIT License](LICENSE).
- Passphrases use the [EFF Large Wordlist](https://www.eff.org/dice) by the Electronic Frontier Foundation, licensed under [CC BY 3.0 US](https://creativecommons.org/licenses/by/3.0/us/) and bundled unmodified.

Made by [**Amirabbas Jadidi**](https://amirabbasjadidi.ir).
