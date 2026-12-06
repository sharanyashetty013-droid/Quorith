<div align="center">

# Quorith

**See which websites are ready for the quantum age, and stay careful on the ones that aren't.**

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Go](https://img.shields.io/badge/Go-1.24%2B-00ADD8?logo=go&logoColor=white)](https://go.dev)
[![Firefox](https://img.shields.io/badge/Firefox-132%2B-FF7139?logo=firefoxbrowser&logoColor=white)](#install)
[![Status](https://img.shields.io/badge/status-beta-orange)](#roadmap)
[![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen.svg)](#contributing)

[**View the India report**](https://sharanyashetty013-droid.github.io/Quorith/) ·
[Install](#install) ·
[How it works](#how-it-works) ·
[Contribute](#contributing)

</div>

---

## Contents

- [The problem](#the-problem)
- [What Quorith does](#what-quorith-does)
- [India report: 100 sites checked](#india-report-100-sites-checked)
- [Install](#install)
- [Run the scanner](#run-the-scanner)
- [How it works](#how-it-works)
- [Limits](#limits)
- [Privacy and security](#privacy-and-security)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

## The problem

Every HTTPS connection starts with a key exchange: the two sides agree on a secret key. Today that exchange relies on RSA or elliptic-curve cryptography (ECC). A large enough quantum computer running Shor's algorithm could break both.

That computer does not exist yet, but the risk starts today. An attacker can record encrypted traffic now and decrypt it later, once the hardware exists. This is called **harvest now, decrypt later**. A password you type today could be readable years from now.

A fix exists. NIST standardised the post-quantum key-encapsulation method ML-KEM (FIPS 203). Browsers already offer a hybrid of it with X25519, called `X25519MLKEM768`. But the site also has to support it, and most sites haven't switched it on yet. Ordinary users have no way to see which ones have.

Quorith makes that visible.

## What Quorith does

Quorith has two parts that share one idea: ask a site whether it accepts the quantum-safe key exchange.

| Part | What it does |
|---|---|
| **Firefox extension** | Checks every site you open. Shows a green or yellow badge, explains the result in plain words, and warns you before you type a password on a site with the old lock. |
| **Go scanner** | Checks a list of sites from the command line and writes a CSV. Used to produce the India report. |

### Extension features

- **Badge:** green for the quantum-safe lock, yellow for the old lock.
- **Popup:** shows the site, the key exchange it used, and what that means.
- **Password warning:** a banner appears on pages with a password field when the site uses the old lock, or has no encryption at all.
- **Strict mode (off by default):** password fields on old-lock sites are locked until you press **Allow once**. Because most sites are still yellow, this stays opt-in.

> **Old lock does not mean hacked.** It means the site has not yet switched to the quantum-safe key exchange. Quorith never labels a site "unsafe" or "breached".

<!--
Add screenshots here once you have them, for example:

<p align="center">
  <img src="docs/img/popup-green.png" width="280" alt="Green badge on a quantum-safe site">
  <img src="docs/img/popup-yellow.png" width="280" alt="Yellow badge on an old-lock site">
  <img src="docs/img/strict-mode.png" width="280" alt="Strict mode locking a password field">
</p>
-->

## India report: 100 sites checked

We scanned 100 Indian sites across banks, payments, government, colleges, hospitals and consumer apps on **6 December 2026**.

**41 of 100 use the quantum-safe lock, 52 use the old lock, and 7 could not be checked.** Of the 93 that could be judged, 44% are ready.

| Group | Sites | Quantum-safe | Old lock | Could not check | Ready* |
|---|---:|---:|---:|---:|---:|
| Payments and markets | 12 | 10 | 2 | 0 | 83% |
| Banks | 32 | 16 | 11 | 5 | 59% |
| Hospitals | 6 | 3 | 3 | 0 | 50% |
| Government | 26 | 7 | 17 | 2 | 29% |
| Colleges | 18 | 4 | 14 | 0 | 22% |
| Telecom, insurance, apps | 6 | 1 | 5 | 0 | 17% |
| **All** | **100** | **41** | **52** | **7** | **44%** |

\*Ready = quantum-safe ÷ (quantum-safe + old lock). Sites that could not be checked are excluded.

**[Explore every result in the interactive report →](https://sharanyashetty013-droid.github.io/Quorith/)**

The raw data is in [`scanner/results.csv`](scanner/results.csv). The site list is in [`scanner/sites.txt`](scanner/sites.txt).

> This is a hand-picked sample, not a survey of all Indian sites. It is a snapshot from one day, and sites change.

## Install

Quorith is not on the Firefox Add-ons store yet. To try it now:

1. Download or clone this repository.
2. In Firefox, open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on...** and choose `extension/manifest.json`.
4. Pin the Quorith icon to your toolbar (puzzle-piece button, then the pin icon).

**Requires Firefox 132 or newer.** Older versions do not offer the quantum-safe key exchange at all, so every site would show as old lock.

Temporary add-ons are removed when Firefox closes. A store release is on the [roadmap](#roadmap).

## Run the scanner

Requires Go 1.24 or newer.

```bash
cd scanner
go run . sites.txt results.csv
```

`sites.txt` takes one site per line. Blank lines and lines starting with `#` are ignored, and `https://` prefixes are stripped.

Each site gets one of three results:

| Result | Meaning |
|---|---|
| `safe` | The site accepted a handshake that allows only `X25519MLKEM768`. |
| `old-lock` | The site completed a normal handshake but refused the quantum-safe one. |
| `error` | The site could not be judged: down, blocked the scan, timed out, or has a certificate problem. **Never counted as unsafe.** |

Example output:

```
done: 100 sites | safe 41 | old-lock 52 | error 7
saved to results.csv
```

**Scan responsibly.** Only scan sites you are allowed to scan. The scanner makes two ordinary TLS handshakes per site, runs 10 at a time, and uses a 10 second timeout. Get permission before scanning systems you do not own or operate.

## How it works

### Scanner

```mermaid
flowchart TD
    A[Read sites.txt] --> B[Normal TLS handshake]
    B -- fails --> W{Retry with www.?}
    W -- still fails --> E[error]
    W -- works --> C
    B -- works --> C[TLS 1.3 handshake allowing ONLY X25519MLKEM768]
    C -- accepted --> S[safe]
    C -- timeout --> E
    C -- refused --> O[old-lock]
```

1. A normal handshake first. If this fails, Quorith cannot judge the site and records `error`. It retries once with a `www.` prefix.
2. A second handshake that offers **only** `X25519MLKEM768`. If the server accepts, it supports the quantum-safe exchange. If it refuses, the site is `old-lock`.
3. Up to 10 sites run in parallel, and results are written to CSV.

### Extension

```mermaid
flowchart LR
    P[Page request] --> BG[background.js reads the key exchange]
    BG --> M{Name contains mlkem?}
    M -- yes --> G[Green badge]
    M -- no --> Y[Yellow badge]
    Y --> CS[content.js finds password fields]
    CS --> WARN[Warning banner]
    CS --> STRICT[Strict mode: lock field, Allow once]
```

- `background.js` listens to the main page request and reads the negotiated key-exchange group through Firefox's `webRequest.getSecurityInfo`. If it contains `mlkem`, the site is green.
- `content.js` finds password fields and shows the warning, or in Strict mode locks the field behind an **Allow once** button.
- Only the main page request is judged, because Firefox can pick a different exchange for later requests to the same site.

### Repository layout

```
Quorith/
├── extension/     Firefox extension (manifest, background, content, popup)
├── scanner/       Go scanner, site list, and latest results.csv
├── docs/          Interactive India report (GitHub Pages)
├── LICENSE
└── README.md
```

## Limits

Being clear about what Quorith does not do:

- **Key exchange only.** Quorith checks the key exchange, which is what harvest-now-decrypt-later attacks target. It does not check certificate signatures (ML-DSA), which can migrate later.
- **A refused handshake means "not offered", not "broken".** `old-lock` can also mean the server does not support TLS 1.3 at all. Splitting those two cases is on the roadmap.
- **One vantage point.** A site behind a CDN may answer differently by region or time. Results are a snapshot.
- **Sample, not survey.** The India list was chosen by hand.
- **Firefox only, for now.** Chrome does not let extensions read the negotiated key exchange. A Chrome version needs a server-side check and is planned.
- **Firefox on Android** can run extensions. Chrome on Android cannot.

## Privacy and security

- The extension is designed to collect nothing: no accounts, no analytics, no tracking, and no remote code. It reads the key exchange of the page you are on and keeps the result in your browser.
- The code is open so you can verify that. Please read it, and open an issue if you find otherwise.
- Quorith is a visibility tool. It does not encrypt, block attacks, or guarantee that a site is secure. Provided as is, with no guarantees.

To report a security problem, please open a private security advisory on GitHub (Security tab) instead of a public issue.

## Roadmap

- [x] Go scanner with CSV output
- [x] Firefox extension: badge, popup, password warning, Strict mode
- [x] India report: 100 sites, interactive results page
- [ ] Firefox Add-ons store release
- [ ] Separate "no TLS 1.3" from "refused the quantum-safe exchange" in scanner results
- [ ] Community site lists (banks, government, colleges, hospitals) in a `lists/` folder
- [ ] Chrome extension, backed by a small hosted check
- [ ] Wallet checks: warn when a Bitcoin or Ethereum address has already exposed its public key (plugin system)
- [ ] Repeat the India scan on a schedule to show progress over time

## Contributing

Contributions are welcome, and you do not need to be a quantum expert.

**Good first issues**

- Add a list of sites (a state's government portals, hospitals, universities, co-operative banks).
- Fix a wrong or redirecting domain in [`scanner/sites.txt`](scanner/sites.txt).
- Test the extension on a site and report anything odd.
- Improve the wording of the popup and warnings.

**Workflow**

1. Fork the repository and create a branch.
2. Make your change and test it (`go run . sites.txt results.csv`, or load the extension from `about:debugging`).
3. Open a pull request that says what changed and why.

Please keep results honest: unreachable sites are `error`, never "unsafe".

## License

[MIT](LICENSE). Provided as is, without warranty of any kind.

---

<div align="center">

Built by [Sharanya Shetty](https://github.com/sharanyashetty013-droid)

</div>