// One outward sweep and one return. Only the server chooses the fish and target.
const profiles = {
  minnow: { sweep: 1700, width: .26 },
  carp:   { sweep: 1500, width: .22 },
  perch:  { sweep: 1300, width: .19 },
};
export const onShore = p => p.zone === 'outside' && p.x > 19 && p.y > 5 && p.y < 19;

export function startCast(id, now, random) {
  const biteAt = now + 3000 + Math.floor(random() * 1500);
  const fish = Object.keys(profiles)[Math.floor(random() * 3)];
  const center = .32 + random() * .36;
  return { id, biteAt, until: biteAt + 2 * profiles[fish].sweep, fish, center };
}

// The renderer and the Worker use the very same clock-based trajectory, independent of FPS.
export function fishingAim(cast, time) {
  const { biteAt, until, center, fish } = cast;
  const width = profiles[fish].width;
  const elapsed = (time - biteAt) / (until - biteAt);
  const position = Math.max(0, 1 - Math.abs(2 * elapsed - 1));
  const left = center - width / 2;
  const returning = elapsed >= .5;
  const hit = position >= left && position <= left + width;
  return { left, width, position, returning, hit };
}

export function resolveReel(cast, pressedAt, now) {
  // Compensate for the last displayed frame and network transit, never a future or stale hit.
  const time = Number.isFinite(pressedAt) ? Math.max(now - 300, Math.min(now, pressedAt)) : now;
  const { hit, returning, position } = fishingAim(cast, time);
  const early = returning ? position > cast.center : position < cast.center;
  return { castId: cast.id, fish: hit ? cast.fish : null, timing: hit ? 'hit' : early ? 'early' : 'late' };
}
