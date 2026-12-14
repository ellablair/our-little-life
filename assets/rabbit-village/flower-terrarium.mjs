// Both paintings use the same flower-house coordinates. The outline is traced
// in source pixels so it follows the desk through cropping and screen rotation.
import { FLOWER_BENCH, SPACES, spaceExit } from './village-spaces.mjs?v=rain-garden-1';

const room = SPACES['flower-house'];
const backWall = room.obstacles[0][3];
const exit = spaceExit(room);
const panorama = {
  name: 'glasshouse-lane', width: 1816, height: 866, feet: 504, tabletop: 310,
  desk: [[715,338],[1095,338],[1095,354],[1077,354],
    [1076,504],[1049,504],[1049,486],[761,486],[761,504],[733,504],[733,354],[715,354]],
};
const tall = {
  name: 'glasshouse-lane-tall', width: 941, height: 1672, feet: 735, tabletop: 587,
  desk: [[342,608],[598,608],[598,620],[585,620],
    [585,735],[567,735],[567,717],[373,717],[373,735],[355,735],[355,620],[342,620]],
};

export function flowerRoomView(width, height) {
  // Keep the path centred on the entrance, with the back row below the
  // potting bench. Show the glass roof in portrait orientation.
  const scale = Math.min(width / (room.w - .25), height / (room.h + 2.95));
  const vw = width / scale, vh = height / scale;
  const art = width / height >= 1.48 ? panorama : tall;
  const w = Math.max(vw, art === panorama ? 20.4 : 10.85);
  // Even when cropping the roof on a wide screen, leave ground beyond the exit.
  const h = Math.max(vh, w * art.height / art.width, (room.h + .35 - backWall) / (1 - art.feet / art.height));
  const x = FLOWER_BENCH.x - w / 2;
  const y = backWall - art.feet * h / art.height;
  const centerY = Math.max(y + vh / 2, Math.min(room.h / 2, y + h - vh / 2));
  const desk = art.desk.map(([u,v]) => [x + u * w / art.width, y + v * h / art.height]);
  // Highlight the front lip, so the outline never cuts through the vase.
  // The entire work surface above the lip still accepts clicks.
  const top = y + art.tabletop * h / art.height;
  const bounds = { x: desk[0][0], y: top, width: desk[1][0] - desk[0][0], height: backWall - top };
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
    g.fillStyle = '#738755';
    g.fillRect(x, y, w, h);
    g.fillStyle = '#e4bd79';
    g.fillRect(x, backWall, w, y + h - backWall);
    g.fillStyle = '#b9a989';
    g.fillRect(room.w / 2 - .7, backWall, 1.4, y + h - backWall);
    drawDeskMask(g, view);
  }
  g.restore();
}

// A small engraved waystone remains visible at the same point on both paths.
export function drawExitStone(g) {
  g.save();
  g.translate(exit.x, exit.y);
  g.lineWidth = .025;
  g.strokeStyle = '#6b5639';
  for (const color of ['#806b48', '#b3a480']) {
    if (color === '#b3a480') g.translate(0,-.044);
    g.beginPath();
    g.moveTo(-.63,-.1);
    g.quadraticCurveTo(-.54,-.23,-.14,-.22);
    g.lineTo(.45,-.19);
    g.quadraticCurveTo(.74,-.13,.65,.03);
    g.quadraticCurveTo(.6,.21,.41,.2);
    g.lineTo(-.36,.22);
    g.quadraticCurveTo(-.75,.20,-.63,-.1);
    g.closePath();
    g.fillStyle = color;
    g.fill();
    g.stroke();
  }
  g.beginPath();
  g.moveTo(-.49,-.105);
  g.lineTo(-.26,-.135);
  g.moveTo(.38,.124);
  g.lineTo(.47,.105);
  g.strokeStyle = '#dccc9e';
  g.stroke();
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  g.moveTo(-.185,-.062);
  g.lineTo(0,.065);
  g.lineTo(.185,-.062);
  g.strokeStyle = '#625a39';
  g.lineWidth = .112;
  g.stroke();
  g.strokeStyle = '#fff1c5';
  g.lineWidth = .056;
  g.stroke();
  g.restore();
}
