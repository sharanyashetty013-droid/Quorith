const results = {}; // tabId -> what we found for that tab

const BADGE = {
  safe: { text: "OK", color: "#2e7d32", textColor: "#ffffff" },
  old: { text: "OLD", color: "#f9a825", textColor: "#000000" },
  insecure: { text: "!", color: "#c62828", textColor: "#ffffff" }
};

function classify(info) {
  if (!info || info.state === "insecure" || info.state === "broken") return "insecure";
  return /mlkem/i.test(info.keaGroupName || "") ? "safe" : "old";
}

function applyBadge(tabId) {
  const r = results[tabId];
  if (!r || !BADGE[r.status]) {
    browser.browserAction.setBadgeText({ tabId, text: "" });
    return;
  }
  const b = BADGE[r.status];
  browser.browserAction.setBadgeText({ tabId, text: b.text });
  browser.browserAction.setBadgeBackgroundColor({ tabId, color: b.color });
  if (browser.browserAction.setBadgeTextColor) {
    browser.browserAction.setBadgeTextColor({ tabId, color: b.textColor });
  }
}

// Runs when the main page of a tab gets its response
browser.webRequest.onHeadersReceived.addListener(
  async (details) => {
    if (details.tabId < 0) return {};
    try {
      const info = await browser.webRequest.getSecurityInfo(details.requestId, {});
      results[details.tabId] = {
        status: classify(info),
        group: info.keaGroupName || "",
        protocol: info.protocolVersion || "",
        host: new URL(details.url).hostname
      };
    } catch (e) {
      delete results[details.tabId];
    }
    applyBadge(details.tabId);
    return {};
  },
  { urls: ["<all_urls>"], types: ["main_frame"] },
  ["blocking"]
);

// Firefox clears the badge when a page loads, so set it again
browser.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (changeInfo.status || changeInfo.url) applyBadge(tabId);
});

browser.tabs.onRemoved.addListener((tabId) => {
  delete results[tabId];
});

// The popup and content.js ask us for the result
browser.runtime.onMessage.addListener((msg, sender) => {
  const tabId = msg.tabId !== undefined ? msg.tabId : sender.tab && sender.tab.id;
  return Promise.resolve(results[tabId] || { status: "unknown" });
});