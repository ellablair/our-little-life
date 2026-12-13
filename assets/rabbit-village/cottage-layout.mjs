export const KITCHEN_BAY = Object.freeze({ start: .55, end: 3.23, width: 2.12 });
export const KITCHEN_RANGE = 2.15;

export function roomSize(world) {
  return world.house.level > 1 ? { w: 14, h: 10 } : { w: 10, h: 8 };
}

export function kitchenStation(world) {
  if (!world.house.level || !world.progress?.upgrades?.kitchen) return null;
  return { kind: 'kitchen', title: '小厨房', x: roomSize(world).w - .9, y: (KITCHEN_BAY.start + KITCHEN_BAY.end) / 2 };
}

export function atKitchen(world, actor) {
  const player = world.players[actor], station = kitchenStation(world);
  return Boolean(player?.zone === 'inside' && station &&
    Math.hypot(player.x - station.x, player.y - station.y) <= KITCHEN_RANGE);
}
