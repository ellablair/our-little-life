export function placeControl(rect, bounds, obstacles = []) {
  const gap = 8, left = bounds.left ?? gap, right = Math.max(left, bounds.width - (bounds.right ?? gap) - rect.width);
  const bottom = Math.max(gap, bounds.height - gap - rect.height), top = Math.min(bounds.top ?? gap, bottom);
  const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
  const origin = { x: clamp(rect.x, left, right), y: clamp(rect.y, top, bottom) };
  const overlap = p => obstacles.reduce((sum, o) => sum + Math.max(0, Math.min(p.x + rect.width + gap, o.x + o.width) - Math.max(p.x - gap, o.x)) * Math.max(0, Math.min(p.y + rect.height + gap, o.y + o.height) - Math.max(p.y - gap, o.y)), 0);
  let best = origin, area = overlap(origin), distance = 0;
  if (!area) return best;
  const xs = [origin.x, left, right, ...obstacles.flatMap(o => [o.x - rect.width - gap, o.x + o.width + gap])];
  const ys = [origin.y, top, bottom, ...obstacles.flatMap(o => [o.y - rect.height - gap, o.y + o.height + gap])];
  for (const x of xs) for (const y of ys) {
    const p = { x: clamp(x, left, right), y: clamp(y, top, bottom) }, nextArea = overlap(p), nextDistance = (p.x - origin.x) ** 2 + (p.y - origin.y) ** 2;
    if (nextArea < area || nextArea === area && nextDistance < distance) { best = p; area = nextArea; distance = nextDistance; }
  }
  return best;
}
