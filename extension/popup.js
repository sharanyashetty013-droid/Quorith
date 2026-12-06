const TEXT = {
  safe: ["Quantum-safe lock", "This site uses the new quantum-safe lock."],
  old: ["Old lock", "This site still uses the old lock. It is not hacked, just not upgraded yet. A future quantum computer could read traffic that was saved today."],
  insecure: ["Not encrypted", "This page has no working lock. Anyone on the network could read it."],
  unknown: ["No result", "Reload the page and click here again. Browser pages like about: cannot be checked."]
};

async function init() {
  const tabs = await browser.tabs.query({ active: true, currentWindow: true });
  const r = await browser.runtime.sendMessage({ type: "getStatus", tabId: tabs[0].id });
  const status = TEXT[r.status] ? r.status : "unknown";

  document.getElementById("card").className = status;
  document.getElementById("title").textContent = TEXT[status][0];
  document.getElementById("text").textContent = TEXT[status][1];
  if (r.host) document.getElementById("host").textContent = "Site: " + r.host;
  if (r.group) document.getElementById("lock").textContent = "Lock used: " + r.group + " (" + r.protocol + ")";

  const box = document.getElementById("strict");
  const s = await browser.storage.local.get("strict");
  box.checked = !!s.strict;
  box.addEventListener("change", () => browser.storage.local.set({ strict: box.checked }));
}

init();