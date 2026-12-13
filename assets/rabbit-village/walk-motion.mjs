import { villageSpace } from './village-spaces.mjs';

const STILL = Object.freeze({ x: 0, y: 0, rotation: 0, scaleX: 1, scaleY: 1 });

export class WalkMotion {
  constructor() { this.players = new Map(); }

  sample(id, player, time, reduced = false) {
    const before = this.players.get(id), elapsed = before ? time - before.time : 0;
    const comparable = before && before.zone === player.zone && elapsed > 0 && elapsed < 250;
    const distance = comparable ? Math.hypot(player.x - before.x, player.y - before.y) : 0;
    const reset = !comparable || !Number.isFinite(distance) || distance >= .6 || (!['outside', 'inside'].includes(player.zone) && !villageSpace(player.zone));
    const moved = !reset && distance > .0001;
    const lastMove = moved ? time : comparable ? before.lastMove : -Infinity;
    // Hold across the normal 120ms network updates, then settle after stopping.
    const moving = !reset && !reduced && time - lastMove < 145;
    const amount = reset || reduced ? 0 : moving ? Math.min(1, before.amount + elapsed / 120) : Math.max(0, before.amount - elapsed / 180);
    const phase = reset ? 0 : before.phase + elapsed * .012;
    this.players.set(id, { x: player.x, y: player.y, zone: player.zone, time, lastMove, amount, phase });
    if (!amount) return STILL;
    const step = Math.sin(phase), squash = Math.cos(phase * 2) * amount;
    return { x: step * .035 * amount, y: -Math.abs(step) * .045 * amount, rotation: step * .065 * amount, scaleX: 1 + squash * .045, scaleY: 1 - squash * .035 };
  }
}
