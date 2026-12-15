export function wordIntersectsRedaction(word, redactions = []) {
  const a = word?.rect;
  if (!a || !['x0', 'y0', 'x1', 'y1'].every(k => Number.isFinite(a[k]))) return true;
  return redactions.some(item => {
    const b = item?.rect;
    if (!b || !['x0', 'y0', 'x1', 'y1'].every(k => Number.isFinite(b[k]))) return true;
    return a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0;
  });
}

export function wordToPdfPlacement(word, pageWidth, pageHeight) {
  const r = word?.rect;
  if (!r || !['x0', 'y0', 'x1', 'y1'].every(k => Number.isFinite(r[k]))) return null;
  if (r.x0 < 0 || r.y0 < 0 || r.x1 > 1000000 || r.y1 > 1000000 || r.x1 <= r.x0 || r.y1 <= r.y0) return null;
  return {
    x: r.x0 / 1000000 * pageWidth,
    y: pageHeight - r.y1 / 1000000 * pageHeight,
    size: Math.max(1, (r.y1 - r.y0) / 1000000 * pageHeight * 1.15)
  };
}
