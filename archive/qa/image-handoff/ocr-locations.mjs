// Only attach OCR geometry to text that survived the Nano parser.
export function matchOcrLocations(visibleText, detections) {
  const normalize = text => text.trim().replace(/\s+/g, ' ').toLowerCase();
  return visibleText.flatMap(text => {
    const line = normalize(text);
    if (!line) return [];
    const matches = detections.filter(detection => {
      if (!(detection?.confidence >= 0.8) ||
          typeof detection.text !== 'string' || !Array.isArray(detection.box)) return false;
      const recognized = normalize(detection.text);
      return recognized === line || (/[.!?]$/.test(line) && recognized.startsWith(line + ' '));
    });
    if (matches.length !== 1) return [];
    const [left, top, width, height] = matches[0].box;
    if (![left, top, width, height].every(Number.isFinite) || left < 0 || top < 0 ||
        width <= 0 || height <= 0 || left + width > 1.001 || top + height > 1.001) return [];
    const pct = value => Math.round(100 * Math.min(1, value));
    return [{text, ocrDetectionBoundsPercent: {
      left: pct(left), top: pct(top), right: pct(left + width), bottom: pct(top + height)
    }}];
  });
}
