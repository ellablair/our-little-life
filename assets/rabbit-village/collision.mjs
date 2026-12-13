// Ground-plane footprint, with less depth than width in the village camera.
export const RABBIT_BODY = Object.freeze({ x: .43, y: .27 });
const DISTANCE_EPSILON = 1e-7;
const SWEEP_STEP = .08;

export const oval = (x, y, rx, ry) => ({ x, y, rx, ry });
export const box = (x, y, w, h) => ({ x, y, w, h });

export function overlapsBody(shape, x, y) {
  if (shape.w != null) {
    const dx = Math.max(shape.x - x, x - shape.x - shape.w, 0) / RABBIT_BODY.x;
    const dy = Math.max(shape.y - y, y - shape.y - shape.h, 0) / RABBIT_BODY.y;
    return dx * dx + dy * dy < 1 - DISTANCE_EPSILON;
  }
  const dx = (x - shape.x) / (shape.rx + RABBIT_BODY.x);
  const dy = (y - shape.y) / (shape.ry + RABBIT_BODY.y);
  return dx * dx + dy * dy < 1 - DISTANCE_EPSILON;
}

export function collisionBounds(bounds, shapes) {
  const blocked = (x, y) => !Number.isFinite(x) || !Number.isFinite(y)
    || x < bounds.left || x > bounds.right || y < bounds.top || y > bounds.bottom
    || shapes.some(shape => overlapsBody(shape, x, y));
  return { bounds, blocked };
}

export function clearMovement(collision, from, to) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / SWEEP_STEP));
  for (let i = 1; i <= steps; i++) {
    if (collision.blocked(from.x + dx * i / steps, from.y + dy * i / steps)) return false;
  }
  return true;
}

export function slideMovement(collision, from, to) {
  if (clearMovement(collision, from, to)) return to;
  // Slide along a wall, keeping the full sweep when trying either axis.
  const horizontal = { x: to.x, y: from.y }, vertical = { x: from.x, y: to.y };
  if (horizontal.x !== from.x && clearMovement(collision, from, horizontal)) return horizontal;
  if (vertical.y !== from.y && clearMovement(collision, from, vertical)) return vertical;
  return from;
}

export function openPosition(collision, point) {
  if (!collision.blocked(point.x, point.y)) return point;
  const { left, right, top, bottom } = collision.bounds;
  const origin = {
    x: Number.isFinite(point.x) ? Math.min(right, Math.max(left, point.x)) : (left + right) / 2,
    y: Number.isFinite(point.y) ? Math.min(bottom, Math.max(top, point.y)) : (top + bottom) / 2,
  };
  if (!collision.blocked(origin.x, origin.y)) return origin;
  // Keep entry/exit and old saves as close as possible to their original spot.
  const step = .25, max = Math.hypot(right - left, bottom - top);
  for (let radius = step; radius <= max + step; radius += step) {
    const sides = Math.max(8, Math.ceil(2 * Math.PI * radius / step));
    for (let i = 0; i < sides; i++) {
      const angle = 2 * Math.PI * i / sides;
      const x = origin.x + radius * Math.cos(angle), y = origin.y + radius * Math.sin(angle);
      if (!collision.blocked(x, y)) return { x, y };
    }
  }
  return point;
}
