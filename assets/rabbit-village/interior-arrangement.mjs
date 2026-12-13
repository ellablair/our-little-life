import * as THREE from './vendor/three.module.js';
import { footprint, placementProblem, roomSize } from './model.mjs?v=east-road-20261213';
import { contactMap } from './cottage-v5/daylight.mjs?v=east-road-20261213';

import { RotationHandle } from './rotation-handle.mjs?v=east-road-20261213';

const UP = new THREE.Vector3(0, 1, 0);

export function rayAt(camera, box, x, y) {
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2(
    (x - box.left) / box.width * 2 - 1,
    1 - (y - box.top) / box.height * 2
  ), camera);
  return raycaster;
}

function visible(object) {
  for (let node = object; node; node = node.parent) if (!node.visible) return false;
  return true;
}

export function furnitureHit(raycaster, roots) {
  const meshes = [];
  for (const root of roots) root.traverse(object => {
    if (object.isMesh && visible(object)) meshes.push(object);
  });
  const hit = raycaster.intersectObjects(meshes, false)[0];
  if (!hit) return null;
  for (let object = hit.object; object; object = object.parent) {
    if (object.userData.furnitureId) return { ...hit, root: object, id: object.userData.furnitureId };
  }
  return null;
}

export function draggedPose(ray, plane, offset, world, draft) {
  const hit = ray.intersectPlane(plane, new THREE.Vector3());
  if (!hit || hit.distanceTo(ray.origin) > 28) return null;
  const size = footprint(draft), room = roomSize(world);
  return {
    x: Math.max(-1, Math.min(room.w - size.w + 1, Math.round(hit.x - offset.x))),
    y: Math.max(-1, Math.min(room.h - size.h + 1, Math.round(hit.z - offset.y)))
  };
}

export function viewNudge(yaw, dx, dy) {
  const quarter = Math.round(yaw / (Math.PI / 2));
  const sin = Math.round(Math.sin(quarter * Math.PI / 2));
  const cos = Math.round(Math.cos(quarter * Math.PI / 2));
  return { x: (-cos * dx - sin * dy) || 0, y: (sin * dx - cos * dy) || 0 };
}

// The editor owns a local furnishing preview. Only the client's existing
// explicit confirmation sends the authoritative place/rearrange command.
export class InteriorArrangement {
  constructor(view, options) {
    this.view = view;
    this.options = options;
    this.canvas = view.renderer.domElement;
    this.active = false;
    if (options.handle) this.rotationHandle = new RotationHandle(options.handle, {
      draft: options.draft,
      enabled: () => this.active && !this.looking && !this.gesture && options.canEdit(),
      changed: options.changed,
      bounds: options.handleBounds
    });
    this.looking = false;
    this.preview = null;
    this.previewResources = [];
    this.originalAO = new Map();
    this.outline = new THREE.Box3Helper(new THREE.Box3(), '#527b64');
    this.outline.visible = false;
    this.outline.material.depthTest = true;
    this.marker = new THREE.Mesh(new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: '#75a18b', transparent: true, opacity: .24, depthWrite: false }));
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.visible = false;
    view.scene.add(this.outline, this.marker);
    this.bindings = [
      [this.canvas, 'pointerdown', event => this.down(event)],
      [this.canvas, 'pointermove', event => this.move(event)],
      [this.canvas, 'pointerup', event => this.up(event)],
      [this.canvas, 'pointercancel', () => this.release()],
      [this.canvas, 'lostpointercapture', () => this.release()],
      [this.canvas, 'contextmenu', event => { if (this.active) event.preventDefault(); }],
      [this.canvas.ownerDocument.defaultView, 'blur', () => this.release()]
    ];
    for (const [target, type, listener] of this.bindings) target.addEventListener(type, listener);
  }

  setActive(active) {
    this.release();
    this.active = active;
    this.looking = false;
    this.view.pointerLockAllowed = !active;
    this.view.lookControls.setEnabled(!active);
    if (active && this.canvas.ownerDocument.pointerLockElement === this.canvas) this.canvas.ownerDocument.exitPointerLock();
    this.canvas.style.cursor = active ? 'default' : '';
    this.options.changed();
  }

  setLooking(looking) {
    this.release();
    this.looking = looking;
    this.view.lookControls.setEnabled(looking);
    this.canvas.style.cursor = looking ? 'grab' : 'default';
    this.options.changed();
  }

  nudge(dx, dy) { return viewNudge(this.view.yaw, dx, dy); }

  focus(draft) {
    const size = footprint(draft), camera = this.view.camera;
    const dx = draft.x + size.w / 2 - camera.position.x;
    const dz = draft.y + size.h / 2 - camera.position.z;
    this.view.yaw = Math.atan2(dx, dz);
    this.view.pitch = Math.max(-1.1, Math.min(1.1,
      Math.atan2(.65 - camera.position.y, Math.hypot(dx, dz))));
  }

  pointerRay(event) {
    this.view.camera.updateMatrixWorld();
    return rayAt(this.view.camera, this.canvas.getBoundingClientRect(), event.clientX, event.clientY);
  }

  down(event) {
    if (!this.active || this.looking || !this.options.canEdit() || this.options.draft()?.pending || this.gesture) return;
    if (![0, 2].includes(event.button)) return;
    if (event.button === 2) {
      this.gesture = { id: event.pointerId, type: 'look', x: event.clientX, y: event.clientY };
    } else {
      const raycaster = this.pointerRay(event);
      const hit = furnitureHit(raycaster, [this.view.room, this.view.players, ...(this.preview ? [this.preview] : [])]);
      let draft = this.options.draft();
      const selecting = !draft;
      if (selecting) {
        const saved = this.options.world().house.furniture.find(item => item.id === hit?.id);
        if (!saved) return;
        this.options.select(saved);
        draft = this.options.draft();
      }
      const onSelected = hit && hit.id === (draft.id || '__new-furniture');
      const plane = new THREE.Plane().setFromNormalAndCoplanarPoint(UP,
        new THREE.Vector3(0, onSelected ? hit.point.y : 0, 0));
      const point = raycaster.ray.intersectPlane(plane, new THREE.Vector3());
      if (!point) return;
      const size = footprint(draft);
      this.gesture = {
        id: event.pointerId, type: 'move', x: event.clientX, y: event.clientY, moved: false,
        plane, offset: onSelected ? { x: point.x - draft.x, y: point.z - draft.y } : { x: size.w / 2, y: size.h / 2 },
        tapMoves: !onSelected
      };
    }
    event.preventDefault();
    this.canvas.setPointerCapture(event.pointerId);
  }

  move(event) {
    if (!this.active || this.looking || !this.options.canEdit()) return;
    const gesture = this.gesture;
    if (!gesture) {
      if (!this.options.draft()) {
        const hit = furnitureHit(this.pointerRay(event), [this.view.room, this.view.players]);
        this.outline.visible = Boolean(hit);
        if (hit) this.outline.box.setFromObject(hit.root);
        this.canvas.style.cursor = hit ? 'grab' : 'default';
      }
      return;
    }
    if (event.pointerId !== gesture.id) return;
    if (gesture.type === 'look') {
      this.view.yaw -= (event.clientX - gesture.x) * .006;
      this.view.pitch = Math.max(-1.1, Math.min(1.1, this.view.pitch - (event.clientY - gesture.y) * .006));
      gesture.x = event.clientX;
      gesture.y = event.clientY;
      return;
    }
    if (Math.hypot(event.clientX - gesture.x, event.clientY - gesture.y) > 5) gesture.moved = true;
    if (gesture.moved) this.moveTo(event, gesture);
  }

  moveTo(event, gesture) {
    const draft = this.options.draft();
    if (!draft || draft.pending) return;
    const pose = draggedPose(this.pointerRay(event).ray, gesture.plane, gesture.offset, this.options.world(), draft);
    if (pose && (pose.x !== draft.x || pose.y !== draft.y)) {
      Object.assign(draft, pose);
      this.options.changed();
    }
  }

  up(event) {
    const gesture = this.gesture;
    if (!gesture || event.pointerId !== gesture.id) return;
    if (gesture.type === 'move' && !gesture.moved && gesture.tapMoves) this.moveTo(event, gesture);
    this.release();
  }

  release() {
    const gesture = this.gesture;
    this.gesture = null;
    if (gesture && this.canvas.hasPointerCapture(gesture.id)) this.canvas.releasePointerCapture(gesture.id);
  }

  makePreview(draft) {
    const source = draft.id && this.view.room.children.find(group => group.userData.furnitureId === draft.id);
    if (source) {
      this.source = source;
      this.source.visible = false;
      this.preview = source.clone(true);
    } else {
      const parent = new THREE.Group(), previousResources = this.view.roomResources, previousBuilding = this.view.buildingRoom;
      try {
        this.view.roomResources = this.previewResources;
        this.view.buildingRoom = true;
        this.view.furnishing(parent, draft);
        this.preview = parent.children[0];
      } finally {
        this.view.roomResources = previousResources;
        this.view.buildingRoom = previousBuilding;
      }
    }
    this.preview.visible = true;
    const copies = new Map();
    this.preview.traverse(object => {
      if (!object.isMesh) return;
      const clone = material => {
        if (!copies.has(material)) {
          const copy = material.clone();
          copy.aoMap = null;
          copies.set(material, copy);
          this.previewResources.push(copy);
        }
        return copies.get(material);
      };
      object.material = Array.isArray(object.material) ? object.material.map(clone) : clone(object.material);
    });
    this.preview.userData.furnitureId = draft.id || '__new-furniture';
    this.previewKey = (draft.id || draft.item);
    this.view.scene.add(this.preview);
  }

  shade(world, draft) {
    const view = this.view, size = roomSize(world);
    const pieces = [...world.house.furniture.filter(item => item.id !== draft.id), draft];
    const ao = contactMap(size.w, size.h, pieces);
    view.room.traverse(object => {
      if (!object.isMesh) return;
      const materials = Array.isArray(object.material) ? object.material : [object.material];
      for (const material of materials) {
        if (material.aoMap && material.aoMap !== view.wallOcclusion && !this.originalAO.has(material)) this.originalAO.set(material, material.aoMap);
        if (this.originalAO.has(material)) material.aoMap = ao;
      }
    });
    this.previewAO?.dispose();
    this.previewAO = ao;
    this.refreshShadows();
  }

  refreshShadows() {
    this.view.scene.traverse(object => { if (object.shadow) object.shadow.needsUpdate = true; });
  }

  sync() {
    if (!this.active) { this.rotationHandle?.hide(); if (this.preview) this.clearPreview(); return; }
    this.view.lookControls.setEnabled(this.looking && this.options.canEdit());
    const draft = this.options.draft();
    if (!draft) {
      this.rotationHandle?.hide();
      if (this.preview) this.clearPreview();
      return;
    }
    if (this.preview && this.previewKey !== (draft.id || draft.item)) this.clearPreview();
    if (!this.preview) this.makePreview(draft);
    const size = footprint(draft);
    const pose = [draft.x, draft.y, draft.rotation].join(',');
    if (pose !== this.pose) {
      this.preview.position.set(draft.x + size.w / 2, 0, draft.y + size.h / 2);
      this.preview.rotation.y = draft.rotation * Math.PI / 2;
      this.preview.updateWorldMatrix(true, true);
      this.pose = pose;
      this.shade(this.options.world(), draft);
      this.outline.box.setFromObject(this.preview);
    }
    const valid = !placementProblem(this.options.world(), draft, draft.id);
    this.outline.material.color.set(valid ? '#6c9c7b' : '#c9654e');
    this.marker.material.color.set(valid ? '#75a18b' : '#c9654e');
    this.outline.visible = this.marker.visible = true;
    this.marker.position.set(draft.x + size.w / 2, .046, draft.y + size.h / 2);
    this.marker.scale.set(size.w, size.h, 1);
  }

  updateHandle() {
    if (!this.rotationHandle) return;
    if (!this.preview) { this.rotationHandle.hide(); return; }
    const point = new THREE.Vector3(this.preview.position.x,
      Math.min(.95, this.outline.box.max.y), this.preview.position.z).project(this.view.camera);
    this.rotationHandle.update(point, this.view.viewWidth, this.view.viewHeight);
  }

  clearPreview() {
    this.rotationHandle?.hide();
    const hadPreview = Boolean(this.preview);
    this.release();
    if (this.source) this.source.visible = true;
    this.preview?.removeFromParent();
    for (const resource of this.previewResources) resource.dispose();
    this.previewResources = [];
    for (const [material, map] of this.originalAO) material.aoMap = map;
    this.originalAO.clear();
    this.previewAO?.dispose();
    this.previewAO = null;
    this.preview = this.source = null;
    this.previewKey = this.pose = null;
    this.outline.visible = this.marker.visible = false;
    if (hadPreview) this.refreshShadows();
  }

  dispose() {
    this.rotationHandle?.dispose();
    this.clearPreview();
    for (const [target, type, listener] of this.bindings) target.removeEventListener(type, listener);
    for (const mesh of [this.outline, this.marker]) {
      mesh.removeFromParent();
      mesh.geometry.dispose();
      mesh.material.dispose();
    }
    this.canvas.style.cursor = '';
  }
}
