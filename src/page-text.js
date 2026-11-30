// The advertiser page's own words, for Gemini: Gemini's URL context tool could not open the pages in the QA (its
// answers said it cannot browse), so Ad'I reads the page itself and sends a short text version with the approved
// message. The title, description, headings, prices and the main text are kept; menus, footers, scripts and the
// like are dropped. extractPageText runs inside the page (chrome.scripting, the live page the shopper sees) or on a
// parsed copy (DOMParser, the QA).
// Read generously (8,000 characters), then keep only the parts about the ad (focusPageText) for Gemini.
export const PAGE_TEXT_LIMIT = 8000;

export function extractPageText(doc, limit = 3000) {
  // chrome.scripting passes arguments as JSON, so an omitted document arrives as null.
  doc = doc || document;
  const clean = text => String(text || '').replace(/\s+/g, ' ').trim();
  const meta = name => clean(doc.querySelector(`meta[name="${name}"], meta[property="${name}"]`)?.content);
  const body = doc.body?.cloneNode(true);
  if (!body) return '';
  body.querySelectorAll('script, style, noscript, svg, iframe, nav, footer, header nav, form, [aria-hidden="true"], [hidden], [role="navigation"], [role="banner"] nav, [class*="cookie" i], [id*="cookie" i]')
    .forEach(element => element.remove());
  const main = body.querySelector('main, [role="main"], article') || body;
  // innerText needs a rendered page; on a parsed copy textContent is used, with block breaks added.
  main.querySelectorAll('p, li, h1, h2, h3, h4, div, section, br, tr').forEach(element => element.append(doc.createTextNode('\n')));
  const text = (main.innerText ?? main.textContent ?? '').split('\n').map(clean).filter(line => line.length > 1);
  const seen = new Set();
  const lines = [
    clean(doc.title) && 'Title: ' + clean(doc.title),
    (meta('description') || meta('og:description')) && 'Description: ' + (meta('description') || meta('og:description')),
    ...text.filter(line => !seen.has(line) && seen.add(line))
  ].filter(Boolean);
  let out = '';
  for (const line of lines) {
    if (out.length + line.length + 1 > limit) break;
    out += line + '\n';
  }
  return out.trim();
}
