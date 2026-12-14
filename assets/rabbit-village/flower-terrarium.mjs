// Both paintings use the same flower-house coordinates. The outline is traced
// in source pixels so it follows the desk through cropping and screen rotation.
import { FLOWER_BENCH, SPACES } from './village-spaces.mjs?v=flower-beds-1';

const room = SPACES['flower-house'];
const backWall = room.obstacles[0][3];
const panorama = {
  name: 'conservatory-panorama', width: 1914, height: 822, feet: 417,
  desk: [[803,301],[823,281],[1099,281],[1118,301],[1118,310],[1109,310],
    [1109,417],[1094,417],[1094,399],[829,399],[829,417],[814,417],[814,310],[803,310]],
};
const tall = {
  name: 'conservatory-tall', width: 941, height: 1672, feet: 746,
  desk: [[355,660],[370,644],[563,644],[578,660],[578,666],[571,666],
    [571,746],[560,746],[560,734],[374,734],[374,746],[363,746],[363,666],[355,666]],
};

export function flowerRoomView(width, height) {
  // Match the other rooms' world scale. The phone painting includes more
  // canopy and a garden path, instead of cutting off both sides of the room.
  const scale = Math.min(width / (room.w + .65), height / (room.h + 3.3));
  const vw = width / scale, vh = height / scale;
  const art = width / height >= 1.52 ? panorama : tall;
  // Keep the pool and chair in frame on laptops. On extra-wide screens
  // crop spare canopy and floor instead of tiling the edges of the image.
  const span = art === panorama ? Math.max(20.5, Math.min(24, vw * 1.18)) : 15.7;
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
