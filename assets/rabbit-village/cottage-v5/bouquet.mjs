import * as THREE from '../vendor/three.module.js';
import { COTTAGE } from '../scene-depth.mjs?v=bouquet-display-1';

export function bouquetDisplay(view, parent, item) {
  const group = new THREE.Group();
  group.position.set(item.x + .5, 0, item.y + .5);
  group.rotation.y = item.rotation * Math.PI / 2;
  parent.add(group);

  const segment = (from, to, radius, color, pattern) => {
    const start = new THREE.Vector3(...from), end = new THREE.Vector3(...to);
    const center = start.clone().lerp(end, .5), axis = end.sub(start);
    const mesh = view.mesh(new THREE.CylinderGeometry(radius, radius, axis.length(), 6, 1, true),
      color, group, center.x, center.y, center.z, pattern);
    mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), axis.normalize());
  };
  const petal = (x, y, z, sx, sy, sz, color) => {
    const mesh = view.mesh(new THREE.SphereGeometry(1, 6, 3), color, group, x, y, z);
    mesh.scale.set(sx, sy, sz);
    return mesh;
  };
  view.mesh(new THREE.CylinderGeometry(.37, .35, .085, 16), COTTAGE.oak, group, 0, .45, 0, 'wood');
  for (const angle of [0, Math.PI * 2 / 3, Math.PI * 4 / 3]) {
    const dx = Math.cos(angle), dz = Math.sin(angle);
    segment([dx * .29, .02, dz * .29], [dx * .23, .43, dz * .23], .044, COTTAGE.oak, 'wood');
  }

  const profile = [[0, 0], [.123, 0], [.179, .09], [.181, .19], [.133, .27],
    [.083, .31], [.08, .365], [.096, .38], [.077, .38], [.066, .32]]
    .map(([r, y]) => new THREE.Vector2(r, y));
  view.mesh(new THREE.LatheGeometry(profile, 12), '#e9d9b9', group, 0, .492, 0, 'ceramic');
  view.mesh(new THREE.TorusGeometry(.086, .016, 5, 10), '#b97773', group, 0, .815, 0, 'cloth').rotation.x = Math.PI / 2;
  for (const side of [-1, 1]) {
    petal(side * .046, .816, .091, .055, .026, .021, '#cc8c8b');
  }

  const pair = {
    letter: ['#eb777b', '#a68ade'], sunrise: ['#ffbe38', '#ef8482'],
    seaside: ['#91bfff', '#ffc643'], moonlight: ['#b694ec', '#a5c2f1'],
  }[item.flowerDesign];
  const flowers = [
    [-.205, 1.15, -.035, true], [.115, 1.31, -.06, true], [.213, 1.13, .1, true],
    [-.095, 1.32, -.11, false], [-.125, 1.07, .145, false], [.075, 1.17, .166, false],
    [.007, 1.39, .025, false],
  ];
  for (const [x, y, z, tulip] of flowers) {
    segment([0, .85, 0], [x, y, z], .006, '#687d50');
    if(z>=0||tulip)view.leaf(group, x * .6, .97, z * .6, x * .65, .12, z * .78, '#82956b', .055);
    if (pair) {
      const color = pair[tulip ? 0 : 1];
      if (color === '#a68ade' || color === '#b694ec') {
        for (let i=0;i<6;i++) petal(x+(i%2?.016:-.016),y+i*.032,z,.026,.037,.031,color);
      } else {
        const sun = color === '#ffc643' || color === '#ffbe38';
        for (let i=0;i<9;i++) {
          const angle=i*Math.PI*2/9;
          petal(x+Math.cos(angle)*.059,y+Math.sin(angle)*.059,z,.038,.04,.04,color);
        }
        petal(x,y,z+.014,.051,.052,.048,sun?'#95542c':color);
      }
    } else if (tulip) {
      for (let i = 0; i < 4; i++) {
        const angle = i * Math.PI * 2 / 4;
        const bloom = petal(x + .033 * Math.cos(angle), y + .038, z + .033 * Math.sin(angle),
          .045, .061, .029, i % 2 ? '#d99187' : '#c67e74');
        bloom.rotation.y = -angle;
      }
    } else {
      for (let i = 0; i < 6; i++) {
        const angle = i * Math.PI * 2 / 6;
        const bloom = petal(x + .042 * Math.cos(angle), y + .008, z + .042 * Math.sin(angle),
          .037, .015, .018, '#f1e6c8');
        bloom.rotation.y = -angle;
      }
      petal(x, y + .023, z, .026, .022, .026, '#d9a64a');
    }
  }
}
