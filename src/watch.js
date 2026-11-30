// One-time opt-in: run the Google-ad click watcher on every site. The watcher reads nothing until a Google ad
// is pressed, and the capture stays on this device.
const watchScriptId = 'google-ad-watch';
const allSites = ['<all_urls>'];

export async function watchEnabled() {
  if (!await chrome.permissions.contains({ origins: allSites })) return false;
  const [script] = await chrome.scripting.getRegisteredContentScripts({ ids: [watchScriptId] });
  return Boolean(script);
}

export async function enableWatch() {
  if (!await chrome.permissions.request({ origins: allSites })) return false;
  const script = { id: watchScriptId, matches: ['http://*/*', 'https://*/*'], js: ['ad-watch.js'], runAt: 'document_idle', allFrames: false };
  const [registered] = await chrome.scripting.getRegisteredContentScripts({ ids: [watchScriptId] });
  if (registered) await chrome.scripting.updateContentScripts([script]);
  else await chrome.scripting.registerContentScripts([script]);
  // Start watching in tabs that are already open, so the shopper need not reload them.
  for (const tab of await chrome.tabs.query({ url: ['http://*/*', 'https://*/*'] })) {
    chrome.scripting.executeScript({ target: { tabId: tab.id }, files: ['ad-watch.js'] }).catch(() => {});
  }
  return true;
}
