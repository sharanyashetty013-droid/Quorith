# Contributing to Quorith

Thanks for helping. Quorith is small, so contributing is simple.

## Easy ways to help

- **Add sites to scan.** The best first contribution. Put your list in `scanner/lists/` as a text file, one domain per line (for example `scanner/lists/your-country-banks.txt`). Use real domains that load in a browser.
- **Report a wrong result.** If the extension or scanner says "old lock" or "safe" for a site and you think it is wrong, open an issue with the site name and what you saw.
- **Improve the wording.** If something in the popup or README is confusing, suggest a clearer line.
- **Test on other setups.** Tell us if the extension works on your Firefox version or operating system.

## Run it yourself

Scanner (Go 1.24 or newer):

```
cd scanner
go run . sites.txt results.csv
```

Extension (Firefox 140 or newer): open `about:debugging#/runtime/this-firefox`, click **Load Temporary Add-on**, and pick `extension/manifest.json`.

## Sending a change

1. Fork the repo and make a branch.
2. Make one small change.
3. Run the scanner or load the extension to check it still works.
4. Open a pull request and say what you changed and why.

## Rules we keep

- Quorith collects nothing. Please do not add tracking, analytics or network calls to the extension.
- A site we could not check is never counted as unsafe. Only "old lock" means old lock.
- Results are a snapshot from one scan. Mention the date when you share numbers.

Not sure where to start? Open an issue and ask.