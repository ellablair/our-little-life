// Both paintings use the same flower-house coordinates. The outline is traced
// in source pixels so it follows the desk through cropping and screen rotation.
import { FLOWER_BENCH, SPACES } from './village-spaces.mjs?v=rain-garden-1';

const room = SPACES['flower-house'];
const backWall = room.obstacles[0][3];
const panorama = {
  name: 'rain-dome', width: 1817, height: 866, feet: 472,
  desk: [[723,347],[744,324],[1067,324],[1087,347],[1087,355],[1077,355],
    [1077,472],[1061,472],[1061,454],[751,454],[751,472],[734,472],[734,355],[723,355]],
};
const tall = {
  name: 'rain-dome-tall', width: 941, height: 1672, feet: 702,
  desk: [[342,586],[359,570],[590,570],[607,586],[607,593],[599,593],
    [599,702],[588,702],[588,685],[363,685],[363,702],[351,702],[351,593],[342,593]],
};

export function flowerRoomView(width, height) {
  // Match the other rooms' world scale. The phone painting includes more
  // canopy and a garden path, instead of cutting off both sides of the room.
  const scale = Math.min(width / (room.w + .65), height / (room.h + 3.3));
  const vw = width / scale, vh = height / scale;
  const art = width / height >= 1.41 ? panorama : tall;
  // Keep the pool and chair in frame on laptops. On extra-wide screens
  // crop spare canopy and floor instead of tiling the edges of the image.
  const span = art === panorama ? Math.max(20, Math.min(22, vw * 1.09)) : 11.65;
  const w = Math.max(vw, span);
  const h = Math.max(vh, w * art.height / art.width);
  const x = FLOWER_BENCH.x - w / 2;
  const y = backWall - art.feet * h / art.height;
  const centerY = Math.max(y + vh / 2, Math.min(room.h / 2, y + h - vh / 2));
  const desk = art.desk.map(([u,v]) => [x + u * w / art.width, y + v * h / art.height]);
  const top = desk[1][1];
  const bounds = { x: desk[0][0], y: top, width: desk[3][0] - desk[0][0], height: backWall - top };
  return { width, height, scale, centerY, asset: art.name, x, y, w, h, desk, bounds };
}

export function drawDeskMask(g, view) {
  g.beginPath();
  g.moveTo(...view.desk[0]);
  for (const [x, y] of view.desk.slice(1)) g.lineTo(x, y);
  g.closePath();
  g.fillStyle = '#80512f';
  g.fill();
}

export function drawFlowerRoom(g, view, image) {
  const { x, y, w, h } = view;
  g.save();
  if (image?.naturalWidth) {
    g.imageSmoothingEnabled = true;
    g.drawImage(image, x, y, w, h);
  } else {
    // The room remains usable while the illustration decodes.
    g.fillStyle = '#234638';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#bc814c';
    g.fillRect(x, backWall, w, y + h - backWall);
    drawDeskMask(g, view);
  }
  g.restore();
}
