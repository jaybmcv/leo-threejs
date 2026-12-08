import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {toWorld,yawToWorld} from '../plan/rooms.js';
import {podMarkings} from '../v2/pod-markings.js';
import {signPlace} from '../plan/signs-v2.js';
import {nameCase,transom,brass,destination,line,enamel,podCard,podStrip,petrol,carousel} from './liner-type.js';

function canvas(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;return c;
}
function texture(c){
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;return map;
}
// The prepared world keeps UVs and material names. Repaint only the desktop
// cells, before menu and transit sheets are consolidated for rendering.
export function terminalAtlases(layout){
 const shuttles=layout.shuttles.filter(s=>s.deck===2);
 const cards=shuttles.map(s=>{
  const [,bank,n]=/-escape-([ps])-(\d+)$/.exec(s.id);
  return 'EMERGENCY ESCAPE\nPOD D2-'+bank.toUpperCase()+n+'\n100 SEATS';
 });
 const pod=canvas(1,1);
 const cells=podMarkings(pod,cards,['BOARDING HATCH','EXIT','BRACE']);
 const ctx=pod.getContext('2d');
 ctx.fillStyle=petrol;ctx.fillRect(0,0,pod.width,pod.height);
 for(const [text,[x,y,w,h]] of cells){
  const id=text.split('\n')[1],side=text.endsWith('|side');
  ctx.save();ctx.translate(x,y);
  if(id&&!side)podCard(ctx,id);
  else{
   // Hatches are 1.76 x .16 m, cabin notices 1.6 x .2 or .8 x .1.
   const width=side?w:h*(text==='BOARDING HATCH'?11:8);
   ctx.scale(w/width,1);podStrip(ctx,width,h,id||text,side);
  }
  ctx.restore();
 }
 const rooms=layout.rooms.filter(r=>/^d02-(new-|launch-d-)\d+$/.test(r.id));
 const pages=new Map([['boats',pod],['hatches',pod]]);
 for(let i=0;i<rooms.length;i+=32){
  const rows=rooms.slice(i,i+32),sheet=canvas(1024,128*rows.length),c=sheet.getContext('2d');
  rows.forEach((room,j)=>{
   const title=nameCase(room.name)+(room.id==='d02-new-1'?'  /  Fresh Meals':'');
   const aspect=room.id.startsWith('d02-new-')?(room.id==='d02-new-1'?7.5:7.4)/.65:Math.min(7.4,(room.door.outward[0]?room.depth:room.width)-1)/.48;
   c.save();c.translate(0,j*128);c.scale(8/aspect,1);transom(c,128*aspect,128,title);c.restore();
  });
  pages.set(String(i),sheet);
 }
 return pages;
}
export function carouselSigns(group){
 // The two faces of each carousel share one canvas in bay order.
 const maps=new Set(group.children.map(o=>o.material?.map).filter(t=>t?.image?.getContext));
 let n=0;
 for(const t of maps){
  carousel(t.image.getContext('2d'),++n);t.needsUpdate=true;
 }
}
export function transitSigns(group,layout){
 const fixtures=[...layout.circulation.stairs,...layout.circulation.lifts].filter(s=>s.deck===2);
 for(const s of fixtures){
  const point=new T.Vector3(...signPlace(layout,s).at);
  const o=group.children.find(obj=>obj.position.distanceToSquared(point)<.0001);
  if(!o)continue;
  const c=canvas(512,128);
  destination(c.getContext('2d'),512,128,'DECK 02   /   '+(s.kind==='lift'?'LIFT':'STAIRS'),'FORWARD   /   AFT TRANSIT',true);
  const map=texture(c);
  o.traverse(m=>{
   if(!m.isMesh)return;
   m.material.map=map;
   // Core signs were a double-sided plane, so the reverse read backwards.
   // Give the return approach an outward face with its own reading direction.
   if(m.material.side===T.DoubleSide){
    const back=m.geometry.clone().rotateY(Math.PI);
    m.geometry=mergeGeometries([m.geometry,back]);back.dispose();
    m.material.side=T.FrontSide;
   }
  });
 }
}
export function finishTerminalSigns(roots,layout,owned=[]){
 const menus=new Map(),letters=[];
 for(const root of roots)root.traverse(o=>{
  const m=o.material;
  if(!m)return;
  const id=/^P4_menu_deck_2_(boats|hatches|\d+)$/.exec(m.name)?.[1];
  if(id)menus.set(m,id);
  if(m.name==='Atrium_sign_lettering')letters.push(o);
 });
 if(menus.size){
  const pages=terminalAtlases(layout),maps=new Map();
  for(const [m,id] of menus){
   const c=pages.get(id);if(!c)continue;
   if(!maps.has(c)){const t=texture(c);maps.set(c,t);owned.push(t)}
   m.map=maps.get(c);if(m.emissiveMap)m.emissiveMap=m.map;
  }
 }
 if(letters.length)replaceHallLettering(letters,owned);
}
// Retain the timber boards, posts and trim. Replace the old extruded glyphs
// on their existing faces with one atlas. Back faces get their own orientation.
function replaceHallLettering(letters,owned){
 const faces=[],page=canvas(2048,1024),c=page.getContext('2d');
 const treeAngle=Math.PI+.75;
 const boards=[
  [25.81,2.55,0,.42,false,false],
  [-14.6,2.86,0,.22,true,false],
  [-2.5+Math.cos(treeAngle)*3.1,1.5,2.2+Math.sin(treeAngle)*3.1,.11,true,true]
 ];
 for(const [x,y,z,size,both,arrow] of boards){
  // Widths of the original Helvetiker lettering in em, plus its icon and padding.
  const width=((arrow?8.744+2.1:14.568)+1.7)*size-.032,height=(arrow?3.86:2.36)*size-.032;
  const w=2000,h=Math.round(w*height/width),v=arrow?352:12;
  c.save();c.translate(24,v);enamel(c,w,h);
  if(arrow){
   line(c,'↑',w*.129,h*.466,w*.18,h*.64,{ink:brass});
   line(c,'CLIMB TO',w*.57,h*.282,w*.7,h*.203,{ink:brass,track:.13});
   line(c,'The Garden',w*.57,h*.645,w*.75,h*.398,{display:true});
  }else{
   line(c,'Welcome, Voyager',w*.5,h*.516,w*.82,h*.749,{display:true});
   for(const a of [.054,.849]){c.fillStyle=brass;c.fillRect(w*a,h*.51,w*.097,h*.017)}
  }
  c.restore();
  for(const side of (both?[-1,1]:[-1])){
   const geo=new T.PlaneGeometry(width,height),uv=geo.attributes.uv;
   for(let j=0;j<uv.count;j++)uv.setXY(j,(24+w*uv.getX(j))/page.width,1-(v+h*(1-uv.getY(j)))/page.height);
   geo.rotateY(yawToWorld('arrival-assembly',side*Math.PI/2));
   geo.translate(...toWorld('arrival-assembly',[x+side*.034,y,z]));faces.push(geo);
  }
 }
 const mat=new T.MeshBasicMaterial({map:texture(page),toneMapped:false,name:'Liner • Arrival lettering'});
 const geo=mergeGeometries(faces),mesh=new T.Mesh(geo,mat);
 mesh.name='Deck_02_arrival_boards';mesh.userData.noCollide=true;
 owned.push(geo,mat,mat.map);
 const parent=letters[0].parent;
 for(const old of letters)old.removeFromParent();
 parent.add(mesh);
}

