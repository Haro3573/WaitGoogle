// Rank overlapping regions on a small thumbnail so the work is bounded per click.
export function rankRegions({data, width, height}) {
  const luminance = (x, y) => {
    const i = (y * width + x) * 4;
    return (2 * data[i] + 5 * data[i + 1] + data[i + 2]) / 8;
  };
  const regions = [];
  const boxWidth = Math.max(1, Math.floor(width * 0.4));
  const boxHeight = Math.max(1, Math.floor(height * 0.4));
  for (const top of [0, 0.5, 1]) {
    for (const left of [0, 0.5, 1]) {
      const x = Math.round((width - boxWidth) * left);
      const y = Math.round((height - boxHeight) * top);
      let edges = 0;
      let samples = 0;
      for (let j = y; j + 1 < y + boxHeight; j++) {
        for (let i = x; i + 1 < x + boxWidth; i++) {
          const light = luminance(i, j);
          edges += Number(Math.max(Math.abs(light - luminance(i + 1, j)),
            Math.abs(light - luminance(i, j + 1))) > 25);
          samples++;
        }
      }
      const score = samples ? edges / samples : 0;
      if (score > 0) regions.push({x: x / width, y: y / height,
        width: boxWidth / width, height: boxHeight / height, score});
    }
  }
  return regions.sort((a, b) => b.score - a.score);
}
