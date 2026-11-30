// QA: merge two role-tagged Nano briefs of the same image by union or by agreement.
const norm = text => text.toLowerCase().replace(/[^\p{L}\p{N}%]+/gu, ' ').trim();

export function mergeBriefs(a, b, mode) {
  const textsB = new Set(b.visibleText.map(entry => norm(entry.text)));
  const seen = new Set();
  const visibleText = [...a.visibleText, ...(mode === 'union' ? b.visibleText : [])].filter(entry => {
    const key = norm(entry.text);
    if (!key || seen.has(key) || (mode === 'agree' && !textsB.has(key))) return false;
    seen.add(key);
    return true;
  });
  const details = new Set();
  const visualDetails = [...a.visualDetails, ...b.visualDetails].filter(line => {
    const key = norm(line);
    return key && !details.has(key) && details.add(key);
  });
  return { visualDetails, visibleText, uncertainties: [...new Set([...a.uncertainties, ...b.uncertainties])] };
}
