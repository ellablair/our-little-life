const limit=(n,low,high)=>Math.max(low,Math.min(high,n));
export function readChatPosition(raw){
  try{const p=JSON.parse(raw);return p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&p.x>=0&&p.x<=1&&p.y>=0&&p.y<=1?{x:p.x,y:p.y}:null;}catch{return null;}
}
function edges(box){
  const {width,height,panelWidth,panelHeight,left=8,right=8,top=8,bottom=8}=box;
  return {left,right:Math.max(left,width-right-panelWidth),top:Math.min(top,Math.max(8,height-bottom-panelHeight)),bottom:Math.max(8,height-bottom-panelHeight)};
}
export function clampChatPosition(point,box){const e=edges(box);return{x:limit(point.x,e.left,e.right),y:limit(point.y,e.top,e.bottom)};}
export function chatPosition(ratio,box){const e=edges(box),p=ratio||{x:.5,y:1};return clampChatPosition({x:e.left+p.x*(e.right-e.left),y:e.top+p.y*(e.bottom-e.top)},box);}
export function chatRatio(point,box){const e=edges(box),p=clampChatPosition(point,box);return{x:e.right===e.left?.5:(p.x-e.left)/(e.right-e.left),y:e.bottom===e.top?1:(p.y-e.top)/(e.bottom-e.top)};}
export function chatPopover(anchor,menu,box){
  const {left=8,right=8,top=8,bottom=8}=box,above=anchor.y-menu.height-8,below=anchor.y+anchor.height+8;
  return {x:limit(anchor.x,left,Math.max(left,box.width-right-menu.width))-anchor.x,y:limit(above>=top?above:below,top,Math.max(top,box.height-bottom-menu.height))-anchor.y};
}
