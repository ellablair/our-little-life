import { FURNITURE_CELLS } from './cottage-v4/cells.mjs';
import { REVERSE_CELLS } from './cottage-v4/reverse-cells.mjs';

export function furnitureView(item) {
  const direction = item.rotation || 0;
  const reverse = direction >= 2 && Boolean(REVERSE_CELLS[item.item]);
  return {
    cell: reverse ? REVERSE_CELLS[item.item][direction - 2] : FURNITURE_CELLS[item.item][direction % 2],
    reverse
  };
}
