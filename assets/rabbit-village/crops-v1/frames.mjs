import { cropDuration, cropReady } from '../homestead.mjs?v=east-road-20261213';

export const CROP_COLUMNS = ['carrot', 'lettuce', 'tomato', 'radish', 'potato', 'corn', 'strawberry', 'pumpkin'];
export const CROP_CELL = 224;
export const CROP_BASELINE = 202;

export function cropStage(plot, time) {
  if (plot.wateredAt == null) return 0;
  if (cropReady(plot, time)) return 2;
  return time - plot.wateredAt < cropDuration(plot) * .3 ? 0 : 1;
}
