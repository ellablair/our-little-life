import { blocked, distance } from './model.mjs?v=east-road-20261213';
import { shiftRunning } from './kitchen-shift.mjs?v=east-road-20261213';

export const HAMMER_COOLDOWN = 1900;
export const HAMMER_RECOVERY = 1350;
const REACH = 1.65;

export function canSwingHammer(world, actor, now) {
  const player = world?.players[actor];
  return Boolean(player && ['inside', 'outside'].includes(player.zone)
    && !(player.fishing?.until >= now)
    && !(world.kitchenShift?.cooks[actor] && shiftRunning(world.kitchenShift, now)));
}

export function hammerTarget(world, actor, online, now) {
  const player = world.players[actor];
  return online.find(id => {
    const partner = world.players[id];
    if (id === actor || partner?.zone !== player.zone || !canSwingHammer(world, id, now) || distance(player, partner) > REACH) return false;
    // Check the path between the players so walls and furniture absorb the swing.
    for (const fraction of [.25, .5, .75]) {
      const x = player.x + (partner.x - player.x) * fraction;
      const y = player.y + (partner.y - player.y) * fraction;
      if (blocked(world, player.zone, x, y)) return false;
    }
    return true;
  }) || null;
}

export function swingHammer(world, actor, online, now, recent) {
  const active = id => [...recent.values()].some(swing => swing.target === id && now - swing.at < HAMMER_RECOVERY);
  if (!canSwingHammer(world, actor, now) || now - (recent.get(actor)?.at ?? -Infinity) < HAMMER_COOLDOWN || active(actor)) return null;
  const player = world.players[actor], candidate = hammerTarget(world, actor, online, now);
  const target = candidate && !active(candidate) ? candidate : null;
  const partner = world.players[target];
  const heading = partner && distance(player, partner) > .01
    ? Math.atan2(partner.x - player.x, partner.y - player.y) : player.heading;
  const event = { type: 'hammer', actor, target, zone: player.zone, heading, at: now };
  recent.set(actor, event);
  return event;
}
