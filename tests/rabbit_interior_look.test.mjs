import test from 'node:test';
import assert from 'node:assert/strict';
import { bindInteriorLook } from '../assets/rabbit-village/interior-look.mjs';

function fixture(request = () => undefined) {
  const doc = new EventTarget(), canvas = new EventTarget(), view = { yaw: 0, pitch: 0 };
  doc.defaultView = new EventTarget(); doc.pointerLockElement = null;
  doc.exitPointerLock = () => { doc.pointerLockElement = null; doc.dispatchEvent(new Event('pointerlockchange')); };
  canvas.ownerDocument = doc; canvas.captured = new Set();
  canvas.setPointerCapture = id => canvas.captured.add(id);
  canvas.hasPointerCapture = id => canvas.captured.has(id);
  canvas.releasePointerCapture = id => canvas.captured.delete(id);
  canvas.requestPointerLock = request;
  const controls = bindInteriorLook(canvas, view);
  const send = (target, type, detail = {}) => target.dispatchEvent(Object.assign(new Event(type), {
    pointerId: 1, pointerType: 'mouse', button: 0, buttons: 1, clientX: 100, clientY: 100, ...detail
  }));
  return { doc, canvas, view, controls, send };
}

test('registered document movement turns a locked view, including fixed client coordinates, exactly once', () => {
  const { doc, canvas, view, send } = fixture();
  send(canvas, 'pointerdown');
  doc.pointerLockElement = canvas; send(doc, 'pointerlockchange');
  send(canvas, 'pointermove', { movementX: 80, movementY: -40 });
  send(doc, 'mousemove', { movementX: 80, movementY: -40 });
  assert.equal(view.yaw, -.2); assert.equal(view.pitch, .1);
  doc.pointerLockElement = {}; send(doc, 'mousemove', { movementX: 80, movementY: 40 });
  assert.equal(view.yaw, -.2);
});

test('trackpad press-drag works with void, missing, throwing, and rejected pointer-lock APIs', async () => {
  for (const request of [() => undefined, null, () => { throw new Error('Denied'); }, () => Promise.reject(new Error('Denied'))]) {
    const { canvas, view, controls, send } = fixture(); canvas.requestPointerLock = request;
    assert.doesNotThrow(() => send(canvas, 'pointerdown'));
    assert.ok(canvas.hasPointerCapture(1));
    send(canvas, 'pointermove', { clientX: 150, clientY: 80 });
    assert.equal(view.yaw, -.3); assert.equal(view.pitch, .12);
    send(canvas, 'pointerup'); assert.equal(canvas.captured.size, 0);
    send(canvas, 'pointermove', { clientX: 250 }); assert.equal(view.yaw, -.3);
    controls.dispose();
  }
  await new Promise(resolve => setImmediate(resolve)); // Rejected requests must be handled.
});

test('touch look works while another finger holds the joystick and ignores additional pointers', () => {
  let requests = 0;
  const { canvas, view, send } = fixture(() => { requests++; });
  send(canvas, 'pointerdown', { pointerType: 'touch', isPrimary: false, pointerId: 2 });
  send(canvas, 'pointerdown', { pointerType: 'touch', pointerId: 3 });
  send(canvas, 'pointermove', { pointerType: 'touch', pointerId: 3, clientX: 180 });
  send(canvas, 'pointerup', { pointerId: 3 });
  assert.equal(view.yaw, 0);
  send(canvas, 'pointermove', { pointerType: 'touch', pointerId: 2, clientX: 150 });
  assert.equal(view.yaw, -.3); assert.equal(requests, 0);
});

test('pitch stays bounded and an idle hover or secondary mouse button cannot rotate the view', () => {
  const { canvas, doc, view, send } = fixture();
  send(canvas, 'pointermove', { clientX: 200 });
  send(canvas, 'pointerdown', { button: 2 }); send(canvas, 'pointermove', { clientX: 200 });
  assert.deepEqual(view, { yaw: 0, pitch: 0 });
  doc.pointerLockElement = canvas;
  send(doc, 'mousemove', { movementX: 0, movementY: 10000 }); assert.equal(view.pitch, -1.1);
  send(doc, 'mousemove', { movementX: 0, movementY: -10000 }); assert.equal(view.pitch, 1.1);
});

test('lost capture, cancellations, focus loss, lock changes and opening UI clear a held drag', () => {
  for (const reason of ['lostpointercapture', 'pointercancel', 'canvas-blur', 'window-blur', 'pointerlockchange', 'reset', 'released-button']) {
    const { canvas, doc, view, controls, send } = fixture();
    send(canvas, 'pointerdown');
    if (reason === 'reset') controls.reset();
    else if (reason === 'released-button') send(canvas, 'pointermove', { buttons: 0, clientX: 180 });
    else if (reason === 'canvas-blur') send(canvas, 'blur');
    else if (reason === 'window-blur') send(doc.defaultView, 'blur');
    else send(reason === 'pointerlockchange' ? doc : canvas, reason);
    send(canvas, 'pointermove', { clientX: 250 });
    assert.equal(view.yaw, 0, reason); assert.equal(canvas.captured.size, 0, reason);
    controls.dispose();
  }
});

test('returning to 2D releases owned lock and removes listeners before a fresh 3D view binds', () => {
  const { canvas, doc, view, controls, send } = fixture();
  doc.pointerLockElement = canvas; controls.dispose();
  assert.equal(doc.pointerLockElement, null);
  const next = { yaw: 0, pitch: 0 }, nextControls = bindInteriorLook(canvas, next);
  doc.pointerLockElement = canvas; send(doc, 'mousemove', { movementX: 100, movementY: 0 });
  assert.equal(view.yaw, 0); assert.equal(next.yaw, -.25);
  nextControls.dispose();
  doc.pointerLockElement = canvas; send(doc, 'mousemove', { movementX: 100, movementY: 0 });
  assert.equal(next.yaw, -.25);
});

test('a second press during pointer lock never asks for capture or double-counts movement',()=>{
  const {canvas,doc,view,send}=fixture();
  doc.pointerLockElement=canvas;
  send(canvas,'pointerdown');
  assert.equal(canvas.captured.size,0);
  send(doc,'mousemove',{movementX:40,movementY:20});
  assert.equal(view.yaw,-.1);
  doc.exitPointerLock();
  send(canvas,'pointermove',{clientX:180});
  assert.equal(view.yaw,-.1);
});

test('a capture failure during view switching keeps dragging usable until release outside the canvas',()=>{
  for(const name of ['InvalidStateError','NotFoundError']){
    const {canvas,doc,view,send}=fixture(null);
    canvas.setPointerCapture=()=>{throw new DOMException('',name);};
    send(canvas,'pointerdown');
    send(canvas,'pointermove',{clientX:150});
    assert.equal(view.yaw,-.3);
    send(doc.defaultView,'pointerup');
    send(canvas,'pointermove',{clientX:160});
    assert.equal(view.yaw,-.3);
  }
});

test('furniture editing disables locked and dragged look, and view mode restores press-drag without pointer lock',()=>{
  let requests=0;
  const {canvas,doc,view,controls,send}=fixture(()=>{requests++;});
  doc.pointerLockElement=canvas;controls.setEnabled(false);
  assert.equal(doc.pointerLockElement,null);
  send(canvas,'pointerdown');send(canvas,'pointermove',{clientX:170});
  send(doc,'mousemove',{movementX:100,movementY:100});
  assert.equal(view.yaw,0);assert.equal(canvas.captured.size,0);assert.equal(requests,0);
  view.pointerLockAllowed=false;controls.setEnabled(true);
  send(canvas,'pointerdown');send(canvas,'pointermove',{clientX:150});
  assert.equal(view.yaw,-.3);assert.equal(requests,0);
  controls.setEnabled(false);assert.equal(canvas.captured.size,0);
  controls.setEnabled(true);view.pointerLockAllowed=true;
  send(canvas,'pointerdown');assert.equal(requests,1);
  controls.dispose();
});
