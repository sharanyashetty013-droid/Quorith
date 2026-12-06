let siteStatus = "unknown";
let strict = false;
let banner = null;
let bannerText = null;
let dismissed = false;

const SELECTOR =
  'input[type="password"], input[autocomplete="cc-number"], input[autocomplete="cc-csc"], input[autocomplete="cc-exp"]';

function isBad() {
  return siteStatus === "old" || siteStatus === "insecure";
}

function defaultMessage() {
  return siteStatus === "insecure"
    ? "Quorith: this page is not encrypted. Do not type passwords or card details here."
    : "Quorith: this site uses the old lock (not quantum-safe yet). Be careful with passwords and card details.";
}

function showBanner(message, force) {
  if (!isBad()) return;
  if (dismissed && !force) return;
  if (!banner) {
    banner = document.createElement("div");
    banner.style.cssText =
      "position:fixed;top:0;left:0;right:0;z-index:2147483647;padding:10px 14px;" +
      "background:#f9a825;color:#000;font:14px sans-serif;text-align:center;";
    bannerText = document.createElement("span");
    const close = document.createElement("button");
    close.textContent = "Dismiss";
    close.style.cssText = "margin-left:10px;cursor:pointer;";
    close.addEventListener("click", () => {
      dismissed = true;
      banner.remove();
      banner = null;
    });
    banner.appendChild(bannerText);
    banner.appendChild(close);
    document.documentElement.appendChild(banner);
  }
  bannerText.textContent = message || defaultMessage();
}

function lock(field) {
  field.readOnly = true;
  const btn = document.createElement("button");
  btn.type = "button";
  btn.textContent = "Allow once";
  btn.style.cssText = "margin-left:6px;cursor:pointer;";
  btn.addEventListener("click", () => {
    field.readOnly = false;
    field.dataset.quorithAllowed = "1";
    btn.remove();
    field._quorithBtn = null;
    field.focus();
  });
  field.insertAdjacentElement("afterend", btn);
  field._quorithBtn = btn;
}

function unlock(field) {
  field.readOnly = false;
  if (field._quorithBtn) {
    field._quorithBtn.remove();
    field._quorithBtn = null;
  }
}

function refresh() {
  document.querySelectorAll(SELECTOR).forEach((field) => {
    if (!field.dataset.quorithSeen) {
      field.dataset.quorithSeen = "1";
      field.addEventListener("focus", () => showBanner());
    }
    const shouldLock = strict && isBad() && field.dataset.quorithAllowed !== "1";
    if (shouldLock && !field._quorithBtn) lock(field);
    if (!shouldLock && field._quorithBtn) unlock(field);
  });
}

// In Strict mode, stop a form that carries a password or card number
document.addEventListener(
  "submit",
  (e) => {
    if (!(strict && isBad())) return;
    const blocked = Array.from(e.target.querySelectorAll(SELECTOR)).some(
      (f) => f.value && f.dataset.quorithAllowed !== "1"
    );
    if (blocked) {
      e.preventDefault();
      showBanner("Quorith blocked this form. Press Allow once next to the box to continue.", true);
    }
  },
  true
);

browser.storage.local.get("strict").then((s) => {
  strict = !!s.strict;
  refresh();
});

browser.storage.onChanged.addListener((changes) => {
  if (changes.strict) {
    strict = !!changes.strict.newValue;
    refresh();
  }
});

browser.runtime.sendMessage({ type: "getStatus" }).then((r) => {
  siteStatus = (r && r.status) || "unknown";
  refresh();
});

// Some pages add the password box later
let timer = null;
new MutationObserver(() => {
  clearTimeout(timer);
  timer = setTimeout(refresh, 300);
}).observe(document.documentElement, { childList: true, subtree: true });