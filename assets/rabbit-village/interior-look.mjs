// Pointer lock and press-drag feed the same view, without counting movement twice.
export function bindInteriorLook(canvas, view) {
  const doc = canvas.ownerDocument, win = doc.defaultView;
  let drag = null;
  let enabled = true;
  const turn = (x, y, sensitivity) => {
    view.yaw -= x * sensitivity;
    view.pitch = Math.max(-1.1, Math.min(1.1, view.pitch - y * sensitivity));
  };
  const reset = () => {
    const pointer = drag;
    drag = null;
    if (pointer && canvas.hasPointerCapture?.(pointer.id)) canvas.releasePointerCapture(pointer.id);
  };
  const down = event => {
    // A locked pointer already feeds relativeMove. Chrome rejects capture
    // during the lock, including the short hand-off when returning to 3D.
    if (!enabled || event.button !== 0 || drag || doc.pointerLockElement) return;
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId };
    try { canvas.setPointerCapture?.(event.pointerId); }
    catch (error) {
      if (error.name !== 'InvalidStateError' && error.name !== 'NotFoundError') throw error;
      // Keep press-drag on the canvas when capture is unavailable.
    }
    if (view.pointerLockAllowed !== false && event.pointerType === 'mouse' && !doc.pointerLockElement) {
      // Safari/older implementations may return void or throw instead of a Promise.
      try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* Press-drag still works. */ }
    }
  };
  const move = event => {
    if (!enabled || doc.pointerLockElement === canvas || drag?.id !== event.pointerId) return;
    if (event.pointerType === 'mouse' && !(event.buttons & 1)) { reset(); return; }
    turn(event.clientX - drag.x, event.clientY - drag.y, .006);
    drag.x = event.clientX; drag.y = event.clientY;
  };
  const relativeMove = event => {
    if (enabled && doc.pointerLockElement === canvas) turn(event.movementX, event.movementY, .0025);
  };
  const up = event => { if (drag?.id === event.pointerId) reset(); };
  const bindings = [
    [canvas, 'pointerdown', down], [canvas, 'pointermove', move],
    [canvas, 'pointerup', up], [canvas, 'pointercancel', up],
    [canvas, 'lostpointercapture', up], [canvas, 'blur', reset],
    [doc, 'mousemove', relativeMove], [doc, 'pointerlockchange', reset],
    [win, 'pointerup', up], [win, 'pointercancel', up], [win, 'blur', reset]
  ];
  for (const [target, type, listener] of bindings) target.addEventListener(type, listener);
  return {
    reset,
    setEnabled(value) {
      if (enabled === value) return;
      enabled = value;
      reset();
      if (!value && doc.pointerLockElement === canvas) doc.exitPointerLock();
    },
    dispose() {
      for (const [target, type, listener] of bindings) target.removeEventListener(type, listener);
      reset();
      if (doc.pointerLockElement === canvas) doc.exitPointerLock();
    }
  };
}
