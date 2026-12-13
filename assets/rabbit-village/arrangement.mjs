import { footprint, placementProblem, roomSize } from './model.mjs?v=east-road-20261213';

export function createPlacement(world, item, source = null) {
  if (source) return { ...source, expected: { x: source.x, y: source.y, rotation: source.rotation || 0 }, pending: null };
  const draft = { item, x: 0, y: 0, rotation: 0, pending: null };
  const { w, h } = roomSize(world);
  for (let y = 1; y < h; y++) for (let x = 1; x < w; x++) {
    Object.assign(draft, { x, y });
    if (!placementProblem(world, draft)) return draft;
  }
  return { ...draft, x: 1, y: 1 };
}

export function turnPlacement(draft) {
  const before = footprint(draft);
  draft.rotation = (draft.rotation + 1) % 4;
  const after = footprint(draft);
  // Keep the centre as close as possible on the integer room grid.
  // Floor/ceil alternate so four turns restore the exact initial pose.
  const snap = draft.rotation % 2 ? Math.floor : Math.ceil;
  draft.x += snap((before.w - after.w) / 2);
  draft.y += snap((before.h - after.h) / 2);
}
