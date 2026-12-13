import { HAMMER_RECOVERY } from './hammer.mjs?v=east-road-20261213';

const IMPACT = 230;
const SQUASH_START = 300;
const BOUNCE_START = 840;
const WINDUP = 115;
const FOLLOW_THROUGH = 300;
const SWING_END = 600;
const clamp = value => Math.max(0, Math.min(1, value));
const easeOut = value => 1 - (1 - value) ** 3;
const smooth = value => { const t=clamp(value);return t*t*(3-2*t); };
const mix = (from, to, amount) => from+(to-from)*amount;

export class HammerMotion {
  swings = new Map();

  receive(event, time) {
    this.swings.set(event.actor, { ...event, started: time });
  }

  hitRecently(id, zone, time) {
    return [...this.swings.values()].some(event => event.target === id
      && event.zone === zone && time - event.started < HAMMER_RECOVERY);
  }

  frame(time, zone) {
    for (const [actor, event] of this.swings) {
      if (time - event.started >= HAMMER_RECOVERY) this.swings.delete(actor);
    }
    return [...this.swings.values()].filter(event => event.zone === zone);
  }
}

export function squashPose(pose, age, reduced) {
  if (age < IMPACT) return pose;
  if (reduced) return age < BOUNCE_START
    ? { x: 0, y: 0, rotation: 0, scaleX: 1.22, scaleY: .28 } : pose;
  if (age < BOUNCE_START) {
    const amount = easeOut(clamp((age - IMPACT) / (SQUASH_START - IMPACT)));
    return { x:mix(pose.x,0,amount), y:mix(pose.y,0,amount), rotation:mix(pose.rotation,0,amount),
      scaleX:mix(pose.scaleX,1.43,amount), scaleY:mix(pose.scaleY,.21,amount) };
  }
  const elapsed = age - BOUNCE_START;
  const release = easeOut(clamp(elapsed / 220));
  const spring = Math.sin(Math.PI * release) * .24;
  const settle=smooth((elapsed-220)/120);
  return { x:pose.x*settle, y:pose.y*settle-.13*Math.sin(Math.PI*clamp(elapsed/340)),
    rotation:pose.rotation*settle, scaleX:1.43-.43*release-spring*.35+(pose.scaleX-1)*settle,
    scaleY:.21+.79*release+spring+(pose.scaleY-1)*settle };
}

function wood(g, x, y, w, h, radius, fill, stroke = '#563821') {
  g.beginPath();
  g.roundRect(x, y, w, h, radius);
  g.fillStyle = fill;
  g.fill();
  g.strokeStyle = stroke;
  g.lineWidth = .045;
  g.stroke();
}

export function hammerPose(player, heading, age, reduced) {
  if (age < 0 || age >= SWING_END) return null;
  const side = Math.sin(heading) < -.1 ? -1 : 1;
  const lift=smooth(age/WINDUP), drop=clamp((age-WINDUP)/(IMPACT-WINDUP))**2;
  const follow=easeOut(clamp((age-IMPACT)/(FOLLOW_THROUGH-IMPACT)));
  const settle=smooth((age-FOLLOW_THROUGH)/(SWING_END-FOLLOW_THROUGH));
  const angle=mix(1.9-2.62*lift+2.32*drop+.43*follow,2.18,settle);
  const armBlend=reduced?1:smooth(age/95)*(1-smooth((age-410)/190));
  const alpha=reduced?1:smooth((age-20)/80)*(1-smooth((age-360)/180));
  return {
    side, angle: reduced ? .65 : angle,
    hand: { x:player.x+side*(reduced?.37:mix(.23-.07*lift+.35*drop+.05*follow,.23,settle)),
      y:player.y+(reduced?-.53:mix(-.39-.44*lift+.31*drop+.11*follow,-.39,settle)) },
    support: { x:player.x-side*(.24+.07*(lift-drop)*(1-settle)),
      y:player.y-.36-(reduced?0:(.11*lift+.06*drop)*(1-settle)) },
    lean: reduced ? 0 : side * (-.095*lift+.20*drop+.035*follow)*(1-settle),
    armBlend, alpha,
  };
}

export function drawHammer(g, player, heading, age, reduced, pose=hammerPose(player,heading,age,reduced)) {
  if (!pose) return;
  const {side,hand,angle,alpha}=pose;
  g.save();
  g.translate(hand.x,hand.y);
  g.scale(side, 1);
  g.globalAlpha *= alpha;
  const trail=smooth((age-145)/42)*(1-smooth((age-235)/82));
  if (!reduced && trail>0) {
    g.save();g.globalAlpha*=trail;
    g.beginPath();
    g.arc(0, 0, 1.03, -Math.PI / 2 + angle - 1, -Math.PI / 2 + angle - .13);
    g.lineWidth = .045;
    g.strokeStyle = '#fff0bf';
    g.lineCap = 'round';
    g.stroke();
    g.restore();
  }
  g.rotate(angle);
  wood(g, -.075, -.9, .15, 1.06, .065, '#ad7442');
  wood(g, -.54, -1.21, 1.08, .42, .15, '#c48d50');
  wood(g, -.51, -1.195, .19, .39, .085, '#eac487');
  wood(g, .24, -1.21, .14, .42, .04, '#7d8a61');
  g.beginPath();
  g.moveTo(-.23, -1.08);
  g.quadraticCurveTo(-.01, -1.14, .17, -1.06);
  g.moveTo(-.21, -.93);
  g.quadraticCurveTo(-.05, -.99, .12, -.94);
  g.strokeStyle = '#8e5d38';
  g.lineWidth = .022;
  g.stroke();
  g.restore();
}

export function drawHammerImpact(g, player, age, reduced) {
  if (age < IMPACT || age >= 910) return;
  const progress = clamp((age - IMPACT) / 680);
  g.save();
  g.translate(player.x, player.y - .58);
  g.globalAlpha *= 1 - clamp((progress - .55) / .45);
  const spread = reduced ? .65 : easeOut(progress);
  for (const [i, angle] of [-2.9, -2.25, -.9, -.23].entries()) {
    g.save();
    g.translate(Math.cos(angle) * (.46 + .51 * spread), Math.sin(angle) * (.27 + .33 * spread));
    g.rotate(angle + spread * .4);
    g.beginPath();
    for (let point = 0; point < 8; point++) {
      const ray = Math.PI * point / 4, radius = point % 2 ? .048 : .135;
      g.lineTo(Math.cos(ray) * radius, Math.sin(ray) * radius);
    }
    g.closePath();
    g.fillStyle = i % 2 ? '#fbd998' : '#fff0be';
    g.strokeStyle = '#81573a';
    g.lineWidth = .025;
    g.stroke();
    g.fill();
    g.restore();
  }
  g.font = '900 .43px system-ui, sans-serif';
  g.textAlign = 'center';
  g.lineJoin = 'round';
  g.lineWidth = .08;
  g.strokeStyle = '#8b4e3e';
  g.fillStyle = '#fff2ce';
  const y = -.38 - .24 * spread;
  g.strokeText('砰！', .095, y);
  g.fillText('砰！', .095, y);
  g.restore();
}
