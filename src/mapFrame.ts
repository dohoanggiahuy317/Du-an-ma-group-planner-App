// Same equirectangular coordinates as scripts/art.mjs. One screen unit is
// 1/360 of the available width, independent of device pixel density.
export const width = 360,
  height = 153;
export function mapFrame<T extends { lat: number; lon: number }>(
  points: T[],
  world = false,
) {
  const pins = points
    .map((p) => ({ ...p, x: p.lon + 180, y: 86 - p.lat }))
    .sort((a, b) => a.x - b.x);
  let zoom = 1,
    left = 0,
    top = 0;
  if (!world && pins.length) {
    // Cut the globe inside the largest empty arc, not necessarily at Fiji.
    let gap = -1,
      start = 0;
    pins.forEach(({ x }, i) => {
      const next = pins[i + 1]?.x ?? pins[0].x + 360;
      if (next - x > gap) {
        gap = next - x;
        start = (pins[i + 1] ?? pins[0]).x;
      }
    });
    for (const p of pins) if (p.x < start - 1e-7) p.x += 360;
    const minY = Math.min(...pins.map((p) => p.y)),
      maxY = Math.max(...pins.map((p) => p.y));
    const span = 360 - gap;
    // Extra headroom above the anchors for the ghosts. Avoid a featureless
    // close-up when only one location is shared or everyone is in one city.
    zoom = Math.max(
      1,
      Math.min(7, 260 / Math.max(1, span), 88 / Math.max(1, maxY - minY)),
    );
    left = (start + span / 2) * zoom - 180;
    top = ((minY + maxY) / 2) * zoom - 90;
    if (maxY - minY > 115) {
      const margin = Math.min(12, (height - (maxY - minY)) / 2);
      top = Math.max(maxY - height + margin, Math.min(top, minY - margin));
    }
  }
  const period = width * zoom;
  const origin = -(((left % period) + period) % period);
  const projected = pins
    .map((p) => ({ ...p, x: p.x * zoom - left, y: p.y * zoom - top }))
    .sort((a, b) => a.x - b.x);
  const placed: { x: number; y: number }[] = [];
  const size = pins.length > 2 ? 40 : 46;
  const layout = projected.map((p) => {
    // Keep anchors accurate and place touching avatars on separate slots.
    const nearby = projected.filter(
      (o) => Math.abs(o.x - p.x) < size && Math.abs(o.y - p.y) < size,
    );
    const preferred =
      p.x + (nearby.indexOf(p) - (nearby.length - 1) / 2) * size;
    const clamp = (x: number) =>
      Math.max(size / 2, Math.min(width - size / 2, x));
    let bx = clamp(preferred),
      by = p.y;
    const overlaps = (x: number, y: number) =>
      placed.some(
        (a) =>
          Math.abs(a.x - x) < size - 0.01 && Math.abs(a.y - y) < size - 0.01,
      );
    if (overlaps(bx, by)) {
      outer: for (const row of [0, -1, 1, -2, 2]) {
        const y = by + row * size;
        if (y < 10 || y > height - 5) continue;
        for (let j = 0; j < 9; j++)
          for (const dir of [1, -1]) {
            const x = clamp(bx + dir * j * size);
            if (!overlaps(x, y)) {
              bx = x;
              by = y;
              break outer;
            }
          }
      }
    }
    placed.push({ x: bx, y: by });
    return { ...p, bx, by };
  });
  return { pins: layout, zoom, origin, period, top };
}
