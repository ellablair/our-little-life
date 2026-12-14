import { BOUQUET_SPRITE, DISPLAY_BOUQUET } from './bouquet-display.mjs';
import { FURNITURE_CELLS } from './cottage-v4/cells.mjs';
import { REVERSE_CELLS } from './cottage-v4/reverse-cells.mjs';

export function furnitureView(item) {
  if (item.item === DISPLAY_BOUQUET && item.flowerDesign) {
    const column = ['letter','sunrise','seaside','moonlight'].indexOf(item.flowerDesign);
    if (column >= 0) return { cell: {x:column*320, y:0, w:320, h:428}, reverse:false, standalone:'garden-vases' };
  }
  if (item.item === DISPLAY_BOUQUET) return { cell: BOUQUET_SPRITE, reverse: false, standalone: 'bouquet-display' };
  const direction = item.rotation || 0;
  const reverse = direction >= 2 && Boolean(REVERSE_CELLS[item.item]);
  return {
    cell: reverse ? REVERSE_CELLS[item.item][direction - 2] : FURNITURE_CELLS[item.item][direction % 2],
    reverse
  };
}
