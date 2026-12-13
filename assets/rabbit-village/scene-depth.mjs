import { footprint } from './model.mjs';

export const COTTAGE = Object.freeze({
  oak:'#ad804b', darkOak:'#765735', floor:'#c8a574', cream:'#f3e9cf',
  plaster:'#eee5cd', sage:'#899367', rose:'#c39791', clay:'#ae754f',
  trim:'#526f5b', ink:'#394836', sunlight:'#fff1bc',
});
export const KITCHEN_BAY = Object.freeze({ start: .55, end: 3.23, width: 2.12 });

export function furnitureBounds(item, cell) {
  const f=footprint(item),fixedHeight={chair:1.7,lamp:2.2,plant:1.15}[item.item];
  const width=fixedHeight?fixedHeight*cell.w/cell.h:f.w+.16;
  const height=fixedHeight||(item.item==='rug'?f.h*.8:width*cell.h/cell.w);
  return {x:item.x+(f.w-width)/2,y:item.y+f.h-height-.04,width,height};
}

export function compareDepth(a,b) {
  return a.depth-b.depth || String(a.key).localeCompare(String(b.key),'en');
}

export function overlap(a,b) {
  return a.x<b.x+b.width && a.x+a.width>b.x && a.y<b.y+b.height && a.y+a.height>b.y;
}

export function playerBounds(player) {
  return {x:player.x-.48,y:player.y-1.42,width:.96,height:1.65};
}

export function occluders(player,items,id) {
  const bounds=playerBounds(player);
  return items.filter(item=>item.key!=='player:'+id && item.bounds &&
    compareDepth({depth:player.y+.13,key:'player:'+id},item)<0 && overlap(bounds,item.bounds));
}
