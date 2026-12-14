import { FLOWER_BED_SIZE, FLOWER_CROPS } from './village-spaces.mjs?v=nemophila-1';

// Rooted clumps have their own artwork. The cut flowers in the bag and
// bouquet recipes still use the individual stems from the items atlas.
const flowers = {
  nemophila:  { tile: 0, height: .89, ownSheet: true },
  tulip:      { tile: 0, height: .96, color: '#df8879' },
  daisy:      { tile: 1, height: .82, color: '#fff4d0' },
  rose:       { tile: 2, height: .94 },
  sunflower:  { tile: 3, height: 1.09 },
  hydrangea:  { tile: 4, height: .91 },
  lavender:   { tile: 5, height: .94 },
};
const dirtTiles = [0, 2, 1, 3, 3, 1, 2, 0, 1, 3, 0, 2];

// Bake the damp colour only after decoding. Drawing or tinting an unfinished
// sheet can leave a blank layer cached for the rest of the session.
export function flowerPatchArt(soil, blooms, nemophila) {
  const art = { soil, blooms, nemophila, damp: null };
  const tint = () => {
    const canvas = document.createElement('canvas');
    canvas.width = soil.naturalWidth;
    canvas.height = soil.naturalHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(soil, 0, 0);
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = 'rgba(52,34,28,.30)';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    art.damp = canvas;
  };
  soil.addEventListener('load', tint, { once: true });
  return art;
}

export function flowerBedBounds({x, y, width = FLOWER_BED_SIZE.width}) {
  // Keep the tops of the blooms clickable without stealing taps from the
  // neighbouring patch or the walking lane between the two rows.
  return { x: x - width/2, y: y - .99, width, height: 1.39 };
}

function oval(g, x, y, w, h, color, tilt = 0) {
  g.beginPath();
  g.ellipse(x, y, w, h, tilt, 0, Math.PI * 2);
  g.fillStyle = color;
  g.fill();
}

function drawShoots(g, width, growth, color) {
  for (const [off, base, size] of [[-.24,.08,.83], [.02,-.055,1], [.25,.11,.74]]) {
    const x = off * width, h = (.11 + growth * .46) * size;
    oval(g, x, base, .102, .034, '#4b301b69');
    g.strokeStyle = '#50612c';
    g.lineWidth = .03;
    g.beginPath();
    g.moveTo(x, base);
    g.quadraticCurveTo(x-.032, base-h/2, x, base-h);
    g.stroke();
    oval(g, x-.072, base-h*.56, .1, .046, '#7e993e', .52);
    oval(g, x+.05, base-h*.72, .091, .042, '#a7b956', -.54);
    if (growth > .56) {
      const bud = .048 + (growth - .56) * .16;
      oval(g, x, base-h, bud*.85, bud, color);
      oval(g, x-.019, base-h-.028, bud*.39, bud*.41, '#fff1bd91');
    }
  }
}

export function drawFlowerBed(g, {x,y,width = FLOWER_BED_SIZE.width}, bed, time, index, {soil, damp, blooms, nemophila}) {
  const watered = bed?.wateredAt != null;
  g.save();
  g.translate(x, y);
  g.imageSmoothingEnabled = true;
  g.imageSmoothingQuality = 'high';
  if (soil?.naturalWidth) {
    const tile = dirtTiles[index], sw = soil.naturalWidth / 2, sh = soil.naturalHeight / 2;
    g.drawImage(watered && damp ? damp : soil, tile % 2 * sw, Math.floor(tile / 2) * sh,
      sw, sh, -width/2 - .03, -.51, width + .06, .99);
  } else {
    oval(g, 0, 0, width/2, .35, watered ? '#774a32' : '#ab7044');
  }
  const crop = FLOWER_CROPS[bed?.crop], flower = flowers[bed?.crop];
  if (crop && flower) {
    const sheet = flower.ownSheet ? nemophila : blooms;
    const duration = bed.durationMs || crop.minutes * 60000;
    const growth = watered ? Math.max(0, Math.min(1, (time - bed.wateredAt) / duration)) : 0;
    if (!watered) {
      for (const dx of [-.25, 0, .25]) {
        const row = dx ? .04 : -.08;
        oval(g, dx*width, row, .094, .054, '#815335');
        oval(g, dx*width, row-.02, .066, .04, '#ffe1a0', -.46);
      }
    } else if (growth === 1 && sheet?.naturalWidth) {
      const sw = sheet.naturalWidth / 3, sh = sw;
      const w = width * .98, h = flower.height;
      oval(g, 0, .112, width*.39, .135, '#3e301f59');
      // Each cell includes a small transparent gutter above and below.
      g.drawImage(sheet, flower.tile % 3 * sw, Math.floor(flower.tile / 3) * sh,
        sw, sh, -w/2, .16 - h*1.09, w, h*1.25);
    } else {
      drawShoots(g, width, growth, flower.color ?? crop.color);
      if (growth > 0 && growth < 1) {
        g.lineWidth = .039;
        g.lineCap = 'round';
        g.strokeStyle = '#bbd584';
        g.beginPath();
        g.moveTo(-width*.28, .235);
        g.lineTo(width*(growth-.5)*.56, .235);
        g.stroke();
      }
    }
  }
  g.restore();
}
