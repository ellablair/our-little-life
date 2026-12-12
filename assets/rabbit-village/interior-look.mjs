// Pointer lock and press-drag feed the same view, without counting movement twice.
export function bindInteriorLook(canvas, view) {
  const doc = canvas.ownerDocument, win = doc.defaultView;
  let drag = null;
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
    if (event.button !== 0 || drag) return;
    drag = { x: event.clientX, y: event.clientY, id: event.pointerId };
    canvas.setPointerCapture(event.pointerId);
    if (event.pointerType === 'mouse' && !doc.pointerLockElement) {
      // Safari/older implementations may return void or throw instead of a Promise.
      try { canvas.requestPointerLock?.()?.catch?.(() => {}); } catch { /* Press-drag still works. */ }
    }
  };
  const move = event => {
    if (doc.pointerLockElement === canvas || drag?.id !== event.pointerId) return;
    if (event.pointerType === 'mouse' && !(event.buttons & 1)) { reset(); return; }
    turn(event.clientX - drag.x, event.clientY - drag.y, .006);
    drag.x = event.clientX; drag.y = event.clientY;
  };
  const relativeMove = event => {
    if (doc.pointerLockElement === canvas) turn(event.movementX, event.movementY, .0025);
  };
  const up = event => { if (drag?.id === event.pointerId) reset(); };
  const bindings = [
    [canvas, 'pointerdown', down], [canvas, 'pointermove', move],
    [canvas, 'pointerup', up], [canvas, 'pointercancel', up],
    [canvas, 'lostpointercapture', up], [canvas, 'blur', reset],
    [doc, 'mousemove', relativeMove], [doc, 'pointerlockchange', reset],
    [win, 'blur', reset]
  ];
  for (const [target, type, listener] of bindings) target.addEventListener(type, listener);
  return {
    reset,
    dispose() {
      for (const [target, type, listener] of bindings) target.removeEventListener(type, listener);
      reset();
      if (doc.pointerLockElement === canvas) doc.exitPointerLock();
    }
  };
}
