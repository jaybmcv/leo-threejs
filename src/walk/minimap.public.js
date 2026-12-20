import {paint} from '../album.js';
import {DECKS} from '../model.js';
import {floorY} from '../transit.js';
import {mapRooms as SHIP_AREAS,currentMapPlaces,mapPlaceOnDeck} from '../v2/map-labels.js';
import {contains} from '../plan/geometry-v2.js';
import {MAP,MAP_CLASS} from './deck-map.public.js';
import {FIN_PLATFORMS} from '../fin-crown.js';

// The ship map on the page. The image (scripts/walk-plan.mjs) holds every deck's plan as a band of class values; each
// deck is coloured into a canvas of its own the first time it shows. The mini-map turns with the camera, centred on
// the walker; the full map lays one deck out bow to the right, with its rooms named and the Go to places marked.
const COLOURS={[MAP_CLASS.empty]:[0,0,0,0],[MAP_CLASS.floor]:[201,206,199,235],[MAP_CLASS.raised]:[146,170,186,240],[MAP_CLASS.wall]:[58,63,72,255],[MAP_CLASS.rail]:[248,88,0,255],[MAP_CLASS.lift]:[47,214,197,255]};
// The deck whose floor the walker is on or above (up to the next); none in the fin (from its first platform up) and
// the crown.
export const deckOf=y=>{if(y>FIN_PLATFORMS[0]-.5)return null;let best=DECKS[0];for(const d of DECKS)if(y>=floorY(d.number)-1.2)best=d;return best;};

export class ShipMap{
 constructor(url,layout){
  this.layout=layout;this.lines=new Map();
  this.decks=new Map();this.image=new Image();this.image.decoding='async';
  this.ready=new Promise((resolve,reject)=>{this.image.onload=resolve;this.image.onerror=()=>reject(new Error('The ship map could not load'));});
  this.image.src=url;
 }
 // Trace the prepared outlines once per deck. Keep the navigation
 // raster underneath for features outside the room registry.
 drawing(number){
  if(!this.layout||typeof Path2D==='undefined')return null;
  if(this.lines.has(number))return this.lines.get(number);
  const slab=this.layout.decks[number-1]?.slab;
  if(!slab?.outline)return null;
  const hull=new Path2D(),rooms=new Path2D(),lifts=new Path2D();
  function trace(path,poly){
   if(!poly?.length)return;
   path.moveTo(...poly[0]);
   for(let i=1;i<poly.length;i++)path.lineTo(...poly[i]);
   path.closePath();
  }
  trace(hull,slab.outline);
  for(const h of slab.holes){
   trace(hull,h.polygon);
   if(h.id?.includes('lift'))trace(lifts,h.polygon);
  }
  for(const list of [this.layout.rooms,this.layout.cabins])for(const r of list)
   if(r.deck===number&&!r.aggregate)trace(rooms,r.polygon);
  const result={hull,rooms,lifts};
  this.lines.set(number,result);
  return result;
 }
 // The coloured plan of deck `number`, or null while the image loads.
 deck(number){
  if(!this.image.complete||!this.image.naturalWidth)return null;
  let c=this.decks.get(number);if(c)return c;
  c=document.createElement('canvas');c.width=MAP.nx;c.height=MAP.nz;const g=c.getContext('2d',{willReadFrequently:true});
  g.drawImage(this.image,0,(number-1)*MAP.nz,MAP.nx,MAP.nz,0,0,MAP.nx,MAP.nz);
  const px=g.getImageData(0,0,MAP.nx,MAP.nz),d=px.data;
  for(let i=0;i<d.length;i+=4){const col=COLOURS[Math.round(d[i]/50)]||COLOURS[0];d[i]=col[0];d[i+1]=col[1];d[i+2]=col[2];d[i+3]=col[3];}
  g.putImageData(px,0,0);this.decks.set(number,c);return c;
 }
}

// Map position (pixels of the deck canvas) of a world point.
const toMap=(x,z)=>[(x-MAP.x0)/MAP.cell,(z-MAP.z0)/MAP.cell];
// The walker's marker: an arrow pointing up, centred on the origin.
export function arrow(g,size,line){g.fillStyle='#f85800';g.strokeStyle='#050507';g.lineWidth=line;g.beginPath();g.moveTo(0,-size);g.lineTo(size*.7,size*.7);g.lineTo(0,size*.3);g.lineTo(-size*.7,size*.7);g.closePath();g.fill();g.stroke();}

// The corner chart turns several times a second. At the gangway on
// Deck 2 the outline alone has 3,960 points. Rasterise the contour
// once at twice the display density, with enough bleed to turn a full
// circle. Move that local crop after twelve metres, always aligned
// to the same world texels. Place names and bearings stay live.
function chartPatch(map,lines,x,z,w,h,dpr){
 const step=12,density=3.2*dpr*2;
 const radius=Math.ceil(Math.hypot(w,h)+step*density)+3;
 let tile=map.patch;
 if(tile?.lines===lines&&tile.radius===radius&&tile.density===density&&
    Math.abs(x-tile.x)<=step&&Math.abs(z-tile.z)<=step)return tile;
 const page=tile?.page||document.createElement('canvas');
 if(page.width!==radius*2||page.height!==radius*2)page.width=page.height=radius*2;
 const g=page.getContext('2d');
 const u=Math.round(x*density)/density,v=Math.round(z*density)/density;
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,page.width,page.height);
 g.setTransform(density,0,0,density,radius-u*density,radius-v*density);
 g.fillStyle=paint.paper;g.fill(lines.hull,'evenodd');
 g.lineWidth=.51;g.lineJoin='round';g.strokeStyle=paint.ink;g.stroke(lines.hull);
 g.fillStyle=paint.porcelain;g.fill(lines.rooms);
 g.lineWidth=.29;g.stroke(lines.rooms);
 g.fillStyle=paint.teal;g.fill(lines.lifts);g.stroke(lines.lifts);
 return map.patch={lines,x:u,z:v,page,density,radius};
}

// The corner mini-map, heading-up around the walker (yaw 0 looks along +z). Returns the deck shown.
export function drawMiniMap(canvas,map,{x,y,z,yaw,places=[]},last){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,dpr=w/(canvas.clientWidth||w);
 const deck=deckOf(y),plan=deck&&map.deck(deck.number),markers=plan&&currentMapPlaces(places);
 // The caller owns this canvas. These are all inputs to its ship plan, dots, names and arrow.
 if(last?.valid&&last.x===x&&last.z===z&&last.yaw===yaw&&last.w===w&&last.h===h&&last.dpr===dpr&&
    last.deck===deck&&last.plan===plan&&last.markers===markers)return deck;
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);
 if(plan){
  // 3.2 screen px a metre: about 25 m either side.
  const scale=3.2*dpr*MAP.cell,[mx,mz]=toMap(x,z);
  const turn=-Math.PI/2-Math.atan2(Math.cos(yaw),Math.sin(yaw));
  g.save();g.translate(w/2,h/2);g.rotate(turn);g.scale(scale,scale);g.imageSmoothingEnabled=true;
  const lines=map.drawing?.(deck.number);
  if(lines){
   const sheet=chartPatch(map,lines,x,z,w,h,dpr);
   g.save();
   g.scale(1/MAP.cell,1/MAP.cell);
   const r=sheet.radius/sheet.density;
   g.drawImage(sheet.page,sheet.x-x-r,sheet.z-z-r,2*r,2*r);
   g.restore();
  }
  g.globalAlpha=lines ? .32 : 1;
  g.drawImage(plan,-mx,-mz);g.globalAlpha=1;
  g.fillStyle='#f4f0e8';
  for(const p of markers){if(!mapPlaceOnDeck(p,deck.number,deckOf(p.at[1])?.number))continue;const [px,pz]=toMap(p.at[0],p.at[2]);g.beginPath();g.arc(px-mx,pz-mz,3*dpr/scale,0,Math.PI*2);g.fill();}
  g.restore();
  miniNames(g,{w,h,dpr,x,z,turn,y:floorY(deck.number)});
 }
 g.save();g.translate(w/2,h/2);arrow(g,7*dpr,1.5*dpr);g.restore();
 if(last)Object.assign(last,{valid:true,x,z,yaw,w,h,dpr,deck,plan,markers});
 return deck;
}

// Names of the nearest rooms on the mini-map, upright: at most three, none over the arrow, each other or the deck
// label. A name sits in the part of its room nearest the walker, moved further in (or out to its wall) until it fits,
// so the rooms along a corridor stay named before you reach them. The room the walker is in keeps its name at its
// centre, slid in from the edge of the map while the centre is out of view, and above or below the arrow if they meet.
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
function miniNames(g,{w,h,dpr,x,z,turn,y}){
 const m=3.2*dpr,c=Math.cos(turn),s=Math.sin(turn),px=Math.round(9*dpr),boxes=[{x0:w/2-14*dpr,x1:w/2+14*dpr,y0:h/2-14*dpr,y1:h/2+14*dpr}];
 const screen=(ax,az)=>{const dx=(ax-x)*m,dz=(az-z)*m;return [w/2+dx*c-dz*s,h/2+dx*s+dz*c];};
 const world=(sx,sy)=>{const u=sx-w/2,v=sy-h/2;return [x+(u*c+v*s)/m,z+(v*c-u*s)/m];};
 const inside=(a,[ax,az],e=0)=>a.polygon?contains(a.polygon,[ax,az]):Math.abs(ax-a.center[0])<=a.width/2-e&&Math.abs(az-a.center[2])<=a.depth/2-e;
 // Where the name of the walker's own room may go, in screen px: its centre held inside the map, then that point
 // moved just above or below the arrow.
 const own=(a,tw,th)=>{const [cx,cy]=screen(a.center[0],a.center[2]),sx=clamp(cx,4*dpr+tw/2+2*dpr,w-4*dpr-tw/2-2*dpr),sy=clamp(cy,4*dpr+th/2+dpr,h-18*dpr-th/2-dpr),off=14*dpr+th/2+2*dpr;
  return [[sx,sy],[sx,h/2+(cy<h/2?-off:off)],[sx,h/2+(cy<h/2?off:-off)]].filter(p=>inside(a,world(...p),1));};
 // The point `inset` metres inside room `a` nearest the walker (its centre once the room is too small for that).
 const spot=(a,inset)=>{const hx=a.width/2,hz=a.depth/2,ix=Math.min(inset,hx),iz=Math.min(inset,hz);
  return [clamp(x,a.center[0]-hx+ix,a.center[0]+hx-ix),clamp(z,a.center[2]-hz+iz,a.center[2]+hz-iz)];};
 // Every candidate label centre lies inside the room's plan rectangle. A rectangle
 // entirely beyond the map's half diagonal cannot place a label at any camera yaw.
 const reach=Math.hypot(w,h)/(2*m);
 const near=SHIP_AREAS.filter(a=>Math.abs(a.center[1]-y)<=2.2&&a.kind!=='lifeboats'&&Math.min(a.width,a.depth)*m>=22*dpr&&
  Math.abs(a.center[0]-x)<=a.width/2+reach&&Math.abs(a.center[2]-z)<=a.depth/2+reach)
  .map(a=>{const [ax,az]=spot(a,4);return {a,d:Math.hypot(ax-x,az-z)};})
  .sort((p,q)=>p.d-q.d);
 g.font=`500 ${px}px "Sora",sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
 let shown=0;
 for(const n of near){if(shown>=3)break;
  const lines=split(g,n.a.name,w*.42),tw=Math.max(...lines.map(l=>g.measureText(l).width)),th=lines.length*px*1.1;
  let at=null;
  const spots=inside(n.a,[x,z])?own(n.a,tw,th):[4,8,12,1e9,1].map(i=>screen(...spot(n.a,i)));
  for(const [sx,sy] of spots){
   const b={x0:sx-tw/2-2*dpr,x1:sx+tw/2+2*dpr,y0:sy-th/2-dpr,y1:sy+th/2+dpr};
   if(b.x0<4*dpr||b.x1>w-4*dpr||b.y0<4*dpr||b.y1>h-18*dpr)continue;
   if(boxes.some(o=>b.x0<o.x1&&b.x1>o.x0&&b.y0<o.y1&&b.y1>o.y0))continue;
   at={sx,sy,b};break;
  }
  if(!at)continue;
  boxes.push(at.b);shown++;
  g.strokeStyle=paint.paper;g.lineWidth=3*dpr;g.fillStyle=paint.ink;
  lines.forEach((l,i)=>{const ly=at.sy+(i-(lines.length-1)/2)*px*1.1;g.strokeText(l,at.sx,ly);g.fillText(l,at.sx,ly);});
 }
}

// The full map of one deck, fitted to `canvas`, bow to the right. Returns the places drawn, with where (CSS px).
export function drawFullMap(canvas,map,number,{walker,places=[]}){
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height,dpr=w/(canvas.clientWidth||w),plan=map.deck(number);
 g.setTransform(1,0,0,1,0,0);g.clearRect(0,0,w,h);if(!plan)return [];
 // Fit the deck's drawn extent (the grid is wider than any one deck).
 const box=extent(plan),pad=10,scale=Math.min(w/(box.x1-box.x0+2*pad),h/(box.z1-box.z0+2*pad));
 const ox=(w-(box.x1-box.x0)*scale)/2-box.x0*scale,oz=(h-(box.z1-box.z0)*scale)/2-box.z0*scale;
 g.imageSmoothingEnabled=scale<1.5;g.drawImage(plan,ox,oz,MAP.nx*scale,MAP.nz*scale);
 const at=(x,z)=>{const [mx,mz]=toMap(x,z);return [ox+mx*scale,oz+mz*scale];};
 // Room names, where a room is big enough on screen to hold one.
 g.textAlign='center';g.textBaseline='middle';
 const y=floorY(number),here=currentMapPlaces(places).filter(p=>mapPlaceOnDeck(p,number,deckOf(p.at[1])?.number));
 // (A room with a place marker in it is named by the marker.)
 for(const a of SHIP_AREAS){if(Math.abs(a.center[1]-y)>2.2||a.kind==='lifeboats')continue;
  if(here.some(p=>Math.abs(p.at[0]-a.center[0])<=a.width/2&&Math.abs(p.at[2]-a.center[2])<=a.depth/2))continue;const [cx,cz]=at(a.center[0],a.center[2]),size=Math.min(a.width,a.depth)/MAP.cell*scale;if(size<26*dpr)continue;
  const px=Math.round(Math.min(12,size/7)*dpr);g.font=`500 ${px}px "Sora",sans-serif`;g.fillStyle='rgba(20,24,30,.78)';wrap(g,a.name,cx,cz,a.width/MAP.cell*scale*.85,px*1.15);}
 if(number===20){for(const z of[-12.5,12.5]){const[cx,cz]=at(132,z);g.font='bold '+(10*dpr)+'px sans-serif';g.fillStyle='#f4c68c';g.strokeStyle='#121b24';g.lineWidth=3*dpr;for(const[label,dy]of[['Crew gallery',-7],['Crew only',7]]){g.strokeText(label,cx,cz+dy*dpr);g.fillText(label,cx,cz+dy*dpr);}}}
 const shown=[];
 for(const p of here){const [px,pz]=at(p.at[0],p.at[2]);
  g.fillStyle='#2fd6c5';g.strokeStyle='#050507';g.lineWidth=2*dpr;g.beginPath();g.arc(px,pz,6*dpr,0,Math.PI*2);g.fill();g.stroke();
  g.font=`500 ${11*dpr}px "JetBrains Mono",monospace`;g.fillStyle='#f4f0e8';g.strokeStyle='rgba(5,5,7,.9)';g.lineWidth=3*dpr;g.strokeText(p.name,px,pz-14*dpr);g.fillText(p.name,px,pz-14*dpr);
  shown.push({place:p,x:px/dpr,y:pz/dpr});}
 if(walker&&deckOf(walker.y)?.number===number){const [px,pz]=at(walker.x,walker.z);g.save();g.translate(px,pz);g.rotate(Math.atan2(Math.cos(walker.yaw),Math.sin(walker.yaw))+Math.PI/2);arrow(g,9*dpr,2*dpr);g.restore();}
 return shown;
}
const extents=new WeakMap();
function extent(plan){
 let e=extents.get(plan);if(e)return e;
 const d=plan.getContext('2d').getImageData(0,0,plan.width,plan.height).data;e={x0:plan.width,x1:0,z0:plan.height,z1:0};
 for(let j=0;j<plan.height;j++)for(let i=0;i<plan.width;i++)if(d[(j*plan.width+i)*4+3]){if(i<e.x0)e.x0=i;if(i>e.x1)e.x1=i;if(j<e.z0)e.z0=j;if(j>e.z1)e.z1=j;}
 if(e.x1<e.x0)e={x0:0,x1:plan.width,z0:0,z1:plan.height};
 extents.set(plan,e);return e;
}
// Words broken into lines no wider than `width`.
function split(g,text,width){
 const lines=[];let line='';for(const word of text.split(' ')){const next=line?line+' '+word:word;if(line&&g.measureText(next).width>width){lines.push(line);line=word;}else line=next;}lines.push(line);
 return lines;
}
function wrap(g,text,x,y,width,lineHeight){
 const lines=split(g,text,width);
 lines.forEach((l,i)=>g.fillText(l,x,y+(i-(lines.length-1)/2)*lineHeight));
}
