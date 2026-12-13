import { roomSize, villageCollision } from './model.mjs?v=collisions-20261213';
import { openPosition, slideMovement } from './collision.mjs';

// A local camera only. It never enters the shared players or sends commands.
export const TOUR_ACTOR = '__house_visitor__';
export class HouseTour {
  player = null;
  get active() { return this.player !== null; }
  enter(world) {
    if (!world?.house.level) return false;
    const { w, h } = roomSize(world);
    const spot = openPosition(villageCollision(world, 'inside'), { x: w / 2, y: h - 1.2 });
    this.player = { ...spot, zone: 'inside', heading: Math.PI, spectator: true };
    return true;
  }
  leave() { this.player = null; }
  view(world) {
    if (!this.active) return world;
    if (!world?.house.level) { this.leave(); return world; }
    const spot = openPosition(villageCollision(world, 'inside'), this.player);
    Object.assign(this.player, { x: spot.x, y: spot.y });
    return { ...world, players: { ...world.players, [TOUR_ACTOR]: this.player } };
  }
  move(world, dx, dy, dt) {
    if (!this.active || !Number.isFinite(dx + dy + dt)) return;
    const length = Math.hypot(dx, dy);
    if (!length) return;
    const step = Math.min(.05, Math.max(0, dt)) * 2.6;
    const spot = slideMovement(villageCollision(world, 'inside'), this.player, {
      x: this.player.x + dx / Math.max(1, length) * step,
      y: this.player.y + dy / Math.max(1, length) * step
    });
    Object.assign(this.player, { x: spot.x, y: spot.y });
  }
}
