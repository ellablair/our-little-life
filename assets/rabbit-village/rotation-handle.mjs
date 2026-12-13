import { turnPlacement } from './arrangement.mjs?v=east-road-20261213';

// Recompute from the gesture's origin, so reversing a drag cannot accumulate
// rounding drift for rectangular furniture on the integer floor grid.
export function rotationPose(origin, turns) {
  const pose = { ...origin };
  for (let n = 0; n < ((turns % 4) + 4) % 4; n++) turnPlacement(pose);
  return { x: pose.x, y: pose.y, rotation: pose.rotation };
}

export function dragTurns(dx, previous = 0) {
  const turn = dx / 64;
  if (turn > previous + .6) return Math.floor(turn + .4);
  if (turn < previous - .6) return Math.ceil(turn - .4) || 0;
  return previous;
}

export function rotationHandlePosition(point, bounds) {
  if (!Number.isFinite(point.x + point.y + point.z) || point.z < -1 || point.z > 1 || Math.abs(point.x) > 1.5) return null;
  const { width, height, top, bottom } = bounds;
  if (width < 96 || bottom < top) return null;
  return {
    x: Math.round(Math.max(48, Math.min(width - 48, (point.x + 1) * width / 2))),
    y: Math.round(Math.max(top, Math.min(bottom, (1 - point.y) * height / 2 - 60)))
  };
}

export class RotationHandle {
  constructor(root, options) {
    this.root = root;
    this.options = options;
    this.grip = root.querySelector('[role=slider]');
    this.angle = root.querySelector('[data-rotation-angle]');
    this.bindings = [
      [this.grip, 'pointerdown', event => this.down(event)],
      [this.grip, 'pointermove', event => this.move(event)],
      [this.grip, 'pointerup', event => this.up(event)],
      [this.grip, 'pointercancel', () => this.release(true)],
      [this.grip, 'lostpointercapture', () => this.release(true)],
      [this.grip, 'keydown', event => this.key(event)],
      [this.grip.ownerDocument.defaultView, 'blur', () => this.release(true)]
    ];
    for (const [target, type, listener] of this.bindings) target.addEventListener(type, listener);
  }

  available() { return this.options.enabled() && this.options.draft() && !this.options.draft().pending; }

  down(event) {
    if (event.button !== 0 || this.gesture || !this.available()) return;
    event.preventDefault();event.stopPropagation();
    const draft = this.options.draft();
    this.gesture = { id: event.pointerId, x: event.clientX, origin: { ...draft }, draft, turns: 0 };
    this.root.dataset.dragging = 'true';
    this.grip.focus({ preventScroll: true });
    this.grip.setPointerCapture(event.pointerId);
  }

  move(event) {
    const gesture = this.gesture;
    if (!gesture || gesture.id !== event.pointerId) return;
    event.preventDefault();event.stopPropagation();
    if (!this.available() || this.options.draft() !== gesture.draft) { this.release(false); return; }
    const turns = dragTurns(event.clientX - gesture.x, gesture.turns);
    if (turns === gesture.turns) return;
    gesture.turns = turns;
    Object.assign(gesture.draft, rotationPose(gesture.origin, turns));
    this.options.changed();
  }

  up(event) {
    if (this.gesture?.id !== event.pointerId) return;
    this.move(event);
    this.release(false);
  }

  release(restore = false) {
    const gesture = this.gesture;
    this.gesture = null;
    if (!gesture) return;
    this.root.dataset.dragging = 'false';
    if (this.grip.hasPointerCapture(gesture.id)) this.grip.releasePointerCapture(gesture.id);
    if (restore && gesture.turns && this.options.draft() === gesture.draft && !gesture.draft.pending) {
      Object.assign(gesture.draft, rotationPose(gesture.origin, 0));
      this.options.changed();
    }
  }

  key(event) {
    if (!this.available()) return;
    const step = { r: 1, R: 1, ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, Enter: 1, ' ': 1 }[event.key];
    const draft = this.options.draft();
    const turns = event.key === 'Home' ? -draft.rotation : event.key === 'End' ? 3 - draft.rotation : step;
    if (turns === undefined) return;
    event.preventDefault();event.stopPropagation();
    if (this.gesture) return;
    Object.assign(draft, rotationPose(draft, turns));
    this.options.changed();
  }

  update(point, width, height) {
    if (!this.available()) { this.hide(); return; }
    const draft = this.options.draft(), angle = draft.rotation * 90;
    if (this.value !== angle) {
      this.value = angle;
      this.grip.setAttribute('aria-valuenow', String(angle));
      this.grip.setAttribute('aria-valuetext', angle + ' 度，' + ['朝下','朝右','朝上','朝左'][draft.rotation]);
      this.angle.textContent = angle + '°';
    }
    // Keep the grip still during a drag, even when a rectangular footprint snaps.
    if (this.gesture) return;
    const key = [point.x, point.y, point.z, width, height, angle].join(',');
    if (key === this.layoutKey && !this.root.hidden) return;
    this.layoutKey = key;
    const position = rotationHandlePosition(point, { width, height, ...this.options.bounds() });
    this.root.hidden = !position;
    if (position) {
      this.root.style.left = position.x + 'px';
      this.root.style.top = position.y + 'px';
    }
  }

  hide() { this.release(false); if (!this.root.hidden) this.root.hidden = true; this.layoutKey = null; }

  dispose() {
    this.hide();
    for (const [target, type, listener] of this.bindings) target.removeEventListener(type, listener);
  }
}
