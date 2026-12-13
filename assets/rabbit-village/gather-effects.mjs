import { NODES } from './model.mjs?v=east-road-20261213';

const DURATION = 1400;

// Presentation only: an authoritative node cooldown change confirms collection.
export class GatherEffects {
  constructor() { this.effects = []; }

  observe(before, after, time) {
    if (!before) return;
    for (const node of NODES) {
      const stamp = after.nodes[node.id] || 0;
      if (stamp <= (before.nodes[node.id] || 0)) continue;
      if (this.effects.some(effect => effect.node === node.id && effect.stamp === stamp)) continue;
      this.effects.push({ node: node.id, kind: node.kind, x: node.x, y: node.y, amount:Math.max(0,(after.inventory[node.kind]||0)-(before.inventory[node.kind]||0))||3, stamp, started: time });
    }
    this.effects = this.effects.slice(-NODES.length);
  }

  sample(time, reduced = false) {
    this.effects = this.effects.filter(effect => time - effect.started < DURATION);
    return this.effects.map(effect => {
      const progress = Math.max(0, Math.min(1, (time - effect.started) / DURATION));
      const flight = Math.min(1, progress / .55), ease = 1 - (1 - flight) ** 3;
      return { ...effect, alpha: reduced ? 1 : Math.min(1, (1 - progress) * 4),
        lift: reduced ? 0 : .5 * (1 - (1 - progress) ** 3),
        chips: reduced || flight === 1 ? [] : Array.from({ length: 6 }, (_, i) => ({
          x: Math.cos(i * 2.4) * .6 * ease,
          y: -.25 - Math.sin(Math.PI * flight) * .6 + Math.sin(i * 2.4) * .2 * ease,
          rotation: i + flight * 2, alpha: 1 - flight,
        })),
      };
    });
  }
}
