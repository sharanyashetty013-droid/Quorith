<div align="center">

# Quorith

**Is this website ready for quantum computers?**
A Firefox extension that tells you, and a scanner that checked 100 Indian sites.

[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![Firefox](https://img.shields.io/badge/Firefox-132%2B-FF7139?logo=firefoxbrowser&logoColor=white)](#try-it)

[**See the India results**](https://sharanyashetty013-droid.github.io/Quorith/)

<img src="docs/img/popup-green.png" width="260" alt="Green: quantum-safe lock">
<img src="docs/img/popup-yellow.png" width="260" alt="Yellow: old lock">
<img src="docs/img/strict-mode.png" width="360" alt="Strict mode locking a password box">

</div>

## What it does

- **Green badge:** the site uses the new quantum-safe lock.
- **Yellow badge:** the site still uses the old lock. Not hacked, just not upgraded yet.
- **Password warning:** a banner before you type a password on a yellow site.
- **Strict mode (optional):** locks the password box until you press **Allow once**.

## Why

Attackers can save encrypted traffic today and open it once quantum computers exist. A quantum-safe lock already exists, but most sites haven't switched it on. Quorith shows you which ones have.

## India results

**52 of 100** Indian sites (banks, government, colleges, hospitals, apps) use the quantum-safe lock. 39 still use the old lock, and 9 could not be checked. [Full report](https://sharanyashetty013-droid.github.io/Quorith/)

## Try it

**Extension** (Firefox 132 or newer): open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, pick `extension/manifest.json`.

**Scanner** (Go 1.24 or newer):

```
cd scanner
go run . sites.txt results.csv
```

## Good to know

- Collects nothing. No server, no tracking.
- The 100 sites are a hand-picked sample, from one scan on 6 Dec 2026.
- Old lock does not mean hacked. A site we could not check is never counted as unsafe.
- Checks the key exchange only, not certificate signatures.
- Firefox only for now. Chrome is planned.

MIT license. Provided as is, no guarantees.