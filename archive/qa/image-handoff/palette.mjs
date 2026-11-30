// QA-only: measured colors per 3x3 region of the captured JPEG. No model call.
export const regionNames = ['top left', 'top center', 'top right', 'middle left', 'middle center',
  'middle right', 'bottom left', 'bottom center', 'bottom right'];

export function colorName(r, g, b) {
  const max = Math.max(r, g, b) / 255, min = Math.min(r, g, b) / 255, l = (max + min) / 2;
  const d = max - min, s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  if (l < 0.13) return 'black';
  if (l > 0.9 && s < 0.5) return 'white';
  if (s < 0.18) return l < 0.4 ? 'dark gray' : l < 0.75 ? 'gray' : 'light gray';
  let h;
  const R = r / 255, G = g / 255, B = b / 255;
  if (max === R) h = ((G - B) / d) % 6; else if (max === G) h = (B - R) / d + 2; else h = (R - G) / d + 4;
  h = (h * 60 + 360) % 360;
  if (h < 15 || h >= 345) return l > 0.72 ? 'pink' : 'red';
  if (h < 40) return l < 0.45 ? 'brown' : l > 0.75 ? 'beige' : 'orange';
  if (h < 65) return l < 0.5 ? 'gold' : s < 0.45 ? 'beige' : 'yellow';
  if (h < 160) return 'green';
  if (h < 195) return 'teal';
  if (h < 255) return l < 0.3 ? 'navy' : 'blue';
  if (h < 290) return 'purple';
  return 'pink';
}

export function measureRegions({ data, width, height }, { minShare = 0.04, limit = 4 } = {}) {
  const counts = regionNames.map(() => new Map());
  const totals = regionNames.map(() => 0);
  for (let y = 0; y < height; y += 2) {
    for (let x = 0; x < width; x += 2) {
      const i = (y * width + x) * 4;
      const cell = Math.min(2, Math.floor(3 * y / height)) * 3 + Math.min(2, Math.floor(3 * x / width));
      const name = colorName(data[i], data[i + 1], data[i + 2]);
      counts[cell].set(name, (counts[cell].get(name) || 0) + 1);
      totals[cell]++;
    }
  }
  return regionNames.map((region, cell) => ({
    region,
    colors: [...counts[cell]].filter(([, n]) => n / totals[cell] >= minShare)
      .sort((a, b) => b[1] - a[1]).slice(0, limit)
      .map(([name, n]) => name + ' ' + Math.round(100 * n / totals[cell]) + '%')
  }));
}
