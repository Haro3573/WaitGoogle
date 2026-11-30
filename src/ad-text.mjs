// The clicked ad's text record, shared by the extension and its tests: the exact text read from inside Google's ad
// frame, with roles taken from the ad's layout. Pure functions; no browser APIs.

export const normalize = text => text.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
  .replace(/[’‘`´]/g, "'").replace(/[…]/g, '...').replace(/[·•]/g, ' ').replace(/[^a-z0-9%'.:/&-]+/g, ' ').replace(/\s+/g, ' ').trim();

export function locationOf(box) {
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  return (cy < 1 / 3 ? 'top' : cy < 2 / 3 ? 'middle' : 'bottom') + ' ' + (cx < 1 / 3 ? 'left' : cx < 2 / 3 ? 'center' : 'right');
}

const plain = word => normalize(word).replace(/[^a-z0-9%]/g, '');


// Roles from the ad's own structure. Google's responsive and native ads are assembled from text assets with fixed
// jobs (business name, headline, description, call to action), rendered as HTML, so the rendered layout tells
// them apart: buttons are calls to action, the largest text is the headline, very small text is fine print, and a
// line matching the advertiser's landing domain is the brand. frameLines: [{text, size, weight, button, box}].
export function frameRoles(frameLines = [], landing = '') {
  const sizes = frameLines.map(line => line.size || 0).filter(Boolean).sort((a, b) => a - b);
  const largest = sizes.at(-1) || 0;
  const median = sizes[Math.floor(sizes.length / 2)] || 0;
  const domain = plain(landing.split('.').slice(-2, -1)[0] || '');
  let headline = false;
  return frameLines.map(line => {
    const letters = plain(line.text);
    let role = 'body copy';
    if (line.button && line.text.length <= 25) role = 'call to action';
    else if (domain.length >= 3 && letters.length >= 3 && line.text.length <= 30 &&
      (domain.includes(letters) || letters.includes(domain))) role = 'brand or logo lettering';
    else if (!headline && largest && line.size >= largest * 0.9 && sizes.length > 1) { role = 'headline'; headline = true; }
    else if (median && line.size && line.size <= median * 0.7) role = 'offer or terms';
    return { ...line, role };
  });
}


// The ad's text lines for the panel and the prompt: [{text, role, location}].
export function adTextRecord(lines = []) {
  return lines.filter(line => line?.text?.trim())
    .map(line => ({ text: line.text.trim(), role: line.role || 'other', location: line.box ? locationOf(line.box) : '' }));
}
