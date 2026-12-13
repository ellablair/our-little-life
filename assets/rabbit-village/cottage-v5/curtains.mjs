import * as THREE from '../vendor/three.module.js';
import { COTTAGE as C } from '../scene-depth.mjs?v=east-road-20261213';
import { batchFurniture } from './geometry.mjs';

const brass = '#bf975d', rodY = 2.63, depth = .26;
const top = rodY - .035, length = 1.66, gather = .7, tieY = top - length * gather;

// The same four pleats run through the gather and fan back out below the cord.
// Keep UVs in uncompressed fabric space so the weave follows the folds.
function linen(side, rows) {
  const columns = 32;
  const geometry = new THREE.PlaneGeometry(1, 1, columns, rows.length - 1);
  const { position, uv } = geometry.attributes;
  rows.forEach((t, row) => {
    const above = t < gather;
    const f = above ? t / gather : (t - gather) / (1 - gather);
    const ease = above ? Math.sin(f * Math.PI / 2) : Math.cos(f * Math.PI / 2);
    const width = .16 + (above ? .48 : .28) * ease;
    const center = 1.26 - (above ? .14 : .055) * ease;
    for (let col = 0; col <= columns; col++) {
      // Mirror the drape, keeping both front faces pointed into the cottage.
      const u = side > 0 ? col / columns : 1 - col / columns;
      const phase = u * 8 * Math.PI + Math.sin(f * Math.PI) * Math.sin(u * 5 + side) * .65;
      const scallop = (1 - Math.cos(phase)) * .5;
      const sag = above ? Math.sin(f * Math.PI) * .065 * (1 - u) : f * .025;
      const x = center + (u - .5) * width;
      const y = top - t * length - sag - (.012 + .015 * t) * scallop;
      const z = depth + (.016 + .039 * ease) * Math.sin(phase) + .034 * Math.sin(f * Math.PI);
      const i = row * (columns + 1) + col;
      position.setXYZ(i, side * x, y, z);
      uv.setXY(i, .94 * u, (1 - t) * length);
    }
  });
  geometry.computeVertexNormals();
  return geometry;
}

export function curtains(view, x) {
  const group = new THREE.Group();
  group.name = 'linen-curtains';
  group.position.x = x;
  view.room.add(group);
  const metal = (geometry, x, y, z) => view.mesh(geometry, brass, group, x, y, z, 'brass');
  view.mesh(new THREE.CylinderGeometry(.022, .022, 3.14, 12), C.darkOak, group, 0, rodY, depth, 'wood').rotation.z = Math.PI / 2;
  for (const side of [-1, 1]) {
    metal(new THREE.SphereGeometry(.047, 12, 8), side * 1.57, rodY, depth);
    metal(new THREE.CylinderGeometry(.015, .024, .29, 8), side * 1.49, rodY, .12).rotation.x = Math.PI / 2;
    for (let i = 0; i <= 4; i++) {
      metal(new THREE.TorusGeometry(.037, .007, 5, 12), side * (.8 + i * .16), rodY, depth).rotation.y = Math.PI / 2;
    }

    // The rose hem is part of the fabric, with a shared contour rather than an
    // overlapping decal that would flicker when viewed from across the room.
    const rows = Array.from({length: 20}, (_, i) => i / 20);
    for (const [samples, color] of [[rows, C.cream], [[.95, .966], C.rose], [[.966, 1], C.cream]]) {
      view.mesh(linen(side, samples), color, group, 0, 0, 0, 'cloth').castShadow = false;
    }

    const knot = side * 1.26;
    for (const offset of [-.012, .012]) {
      const loop = Array.from({length: 8}, (_, i) => {
        const a = i * Math.PI / 4;
        return [knot + side * .095 * Math.cos(a), tieY + offset + .015 * Math.cos(a), depth + .04 * Math.sin(a)];
      });
      view.tube(group, loop, C.rose, .013, true, 'cloth');
    }
    view.tube(group, [[knot, tieY, .3], [knot - side * .033, tieY - .07, .342], [knot - side * .035, tieY - .135, .356]], C.rose, .008, false, 'cloth');
    const tassel = knot - side * .035;
    metal(new THREE.SphereGeometry(.021, 10, 6), tassel, tieY - .14, .356);
    view.mesh(new THREE.CylinderGeometry(.012, .033, .087, 10), C.rose, group, tassel, tieY - .196, .356, 'cloth');
  }
  batchFurniture(group, view.roomResources);
}
