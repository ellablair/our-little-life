import { clearMovement } from './collision.mjs';

const GRID = .25;
const NEIGHBORS = [[1,0],[-1,0],[0,1],[0,-1]];
const distance = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);

export function walkingPath(collision, start, target, reach = 0) {
  const targetClear = !collision.blocked(target.x, target.y);
  if (reach ? distance(start, target) <= reach : targetClear && clearMovement(collision, start, target)) {
    return reach ? [] : [target];
  }
  const {left, right, top, bottom} = collision.bounds;
  const limitX = Math.floor(right / GRID), limitY = Math.floor(bottom / GRID);
  const width = limitX + 1;
  const visited = new Set(), queue = [];
  const add = (col,row,previous) => {
    const x=col*GRID,y=row*GRID,key=row*width+col;
    if(x<left||y<top||col>limitX||row>limitY||visited.has(key)||!clearMovement(collision,previous,{x,y}))return;
    visited.add(key);
    queue.push({x,y,col,row,previous});
  };
  const col = Math.round(start.x/GRID), row = Math.round(start.y/GRID);
  for (let dy=-1;dy<=1;dy++) for (let dx=-1;dx<=1;dx++) add(col+dx,row+dy,start);

  let best = start, bestDistance = distance(start,target);
  for (const point of queue) {
    const remaining = distance(point,target);
    if (remaining < bestDistance) {
      best = point;
      bestDistance = remaining;
    }
    if (reach && remaining <= reach) { best = point; break; }
    if (!reach && targetClear && remaining < GRID * 2 && clearMovement(collision,point,target)) {
      best = {...target, previous:point};
      break;
    }
    for (const [dx,dy] of NEIGHBORS) add(point.col+dx,point.row+dy,point);
  }
  if ((reach && distance(best,target)>reach) || best === start) return null;
  const path = [];
  for (let point=best;point!==start;point=point.previous) path.push({x:point.x,y:point.y});
  path.reverse();
  // Join straight segments without cutting through corners.
  const route = [];
  for (let i=0,current=start;i<path.length;) {
    let next = i;
    while (next + 1 < path.length && clearMovement(collision,current,path[next+1])) next++;
    current = path[next];
    route.push(current);
    i = next + 1;
  }
  return route;
}
