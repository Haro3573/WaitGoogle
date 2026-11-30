// Direct text-extraction metric against the hand-transcribed printed lines of each frozen ad.
// Recall: a reference line counts as read when an approximate substring of the extracted text matches it
// with character error rate <= maxCer ("anywhere"), and as read whole when a single extracted line does.
// Precision: extracted lines that approximately occur in the reference text; Transparency Center UI labels are ignored.
export const extraReference = { 'atc-sephora': ['touchland'] };
const uiLabel = /^(collapsed ad on (mobile|desktop)|expanded ad)$/i;
import { normalize, substringDistance } from '../../src/ad-text.mjs';
export { normalize, substringDistance };

export function scoreText(reference, extracted, { maxCer = 0.1 } = {}) {
  const lines = extracted.map(normalize).filter(line => line && !uiLabel.test(line));
  // Reading order with a plain space, so a title wrapped over several lines still counts as read.
  const hay = lines.join(' ');
  const refs = reference.map(normalize).filter(Boolean);
  let anywhere = 0, whole = 0;
  const missed = [];
  for (const ref of refs) {
    const limit = Math.max(1, Math.floor(ref.length * maxCer));
    if (substringDistance(ref, hay) <= limit) anywhere++; else missed.push(ref);
    if (lines.some(line => substringDistance(ref, line) <= limit && line.length <= ref.length * 1.6 + 4)) whole++;
  }
  const refText = refs.join(' | ');
  const junk = lines.filter(line => substringDistance(line, refText) > Math.max(1, Math.floor(line.length * 0.25)));
  return { refs: refs.length, anywhere, whole, missed, lines: lines.length, junk };
}
