// Fictional sample pages. Extension pages cannot be scripted by the extension itself, so the sample ad page runs the
// Google-ad click watcher directly.
if (document.querySelector('[data-waitgoogle-ad]')) {
  const watcher = document.createElement('script');
  watcher.src = chrome.runtime.getURL('ad-watch.js');
  document.head.append(watcher);
} else if (new URLSearchParams(location.search).get('offer') === 'unclear') {
  for (const standard of document.querySelectorAll('[data-standard-offer]')) standard.hidden = true;
  document.querySelector('[data-unclear-offer]').hidden = false;
}
