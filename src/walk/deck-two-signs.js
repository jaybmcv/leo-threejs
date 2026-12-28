import {buildInTurns} from '../v2/yield-to-page.js';
import {transitMount} from './transit-sign-mounts.js';
import entranceRows from '../plan/desktop-room-sign-rows.json' with {type:'json'};
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {toWorld,yawToWorld} from '../plan/rooms.js';
import {podMarkings} from '../v2/pod-markings.js';
import {signPlace} from '../plan/signs-v2.js';
import {nameCase,transom,brass,destination,line,enamel,podCard,podStrip,petrol,ivory} from './liner-type.js';
export {carouselSigns} from './reclaim-belt.js';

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
function returnMark(c){
 // The stairway is behind a visitor reading this face. A hooked
 // direction takes the place of the rule on the right.
 c.save();c.translate(431,33);
 c.fillStyle=petrol;c.fillRect(-27,-16,54,32);
 c.beginPath();c.moveTo(-10,12);c.lineTo(-10,-2);
 c.arc(0,-2,10,Math.PI,Math.PI*2);c.lineTo(10,8);
 c.lineWidth=4.3;c.strokeStyle=brass;c.stroke();
 c.beginPath();c.moveTo(2,4);c.lineTo(18,4);c.lineTo(10,14);c.fillStyle=brass;c.fill();
 c.restore();
}
export function transitSigns(group,layout){
 const fixtures=[...layout.circulation.stairs,...layout.circulation.lifts],world=new T.Vector3(),found=new Map(),textures=new Map();let fitted=0;
 for(const o of group.children)found.set(o.position.toArray().map(v=>v.toFixed(3)).join('/'),o);
 for(const s of fixtures){const old=signPlace(layout,s),o=found.get(old.at.map(v=>v.toFixed(3)).join('/')),mount=transitMount(layout,s);if(!o||!mount)continue;
  const txt='DECK '+String(s.deck).padStart(2,'0')+'   /   '+(mount.face??(s.kind==='lift'?'LIFT':'STAIRS')),key=txt+'/'+mount.label;
  if(!textures.has(key)){
   const c=canvas(512,128),ctx=c.getContext('2d');
   destination(ctx,512,128,txt,mount.label,true);
   if(mount.turnBack)returnMark(ctx);
   textures.set(key,texture(c));
  }
  o.position.fromArray(mount.at);o.rotation.set(0,mount.yaw,0);o.scale.setScalar(mount.width/old.width);o.updateMatrix();
  o.traverse(m=>{if(!m.isMesh)return;m.material=m.material.clone();m.material.map=textures.get(key);m.material.side=T.FrontSide;});
  o.userData.desktopTransitMount=s.id;fitted++;
 }group.userData.desktopTransitSigns=fitted;
}
export function finishTerminalSigns(roots,layout,owned=[],turn=null){
 return buildInTurns(finishPages(roots,layout,owned),turn);
}
function* finishPages(roots,layout,owned){
 const menus=new Map(),entrances=new Map(),letters=[];
 for(const root of roots)root.traverse(o=>{
  const m=o.material;
  if(!m)return;
  const id=/^P4_menu_deck_2_(boats|hatches|\d+)$/.exec(m.name)?.[1];
  if(id)menus.set(m,id);const key=/^P4_menu_deck_(\d+_\d+)(?:_Winter_plaza)?$/.exec(m.name)?.[1];if(key&&!key.startsWith('2_')&&entranceRows[key])entrances.set(m,key);
  if(m.name==='Atrium_sign_lettering')letters.push(o);
 });
 yield;
 if(menus.size){
  const pages=terminalAtlases(layout),maps=new Map();
  for(const [m,id] of menus){
   const c=pages.get(id);if(!c)continue;
   if(!maps.has(c)){const t=texture(c);maps.set(c,t);owned.push(t)}
   m.map=maps.get(c);if(m.emissiveMap)m.emissiveMap=m.map;
  }
 }
 yield;
 const pages=new Map();
 for(const [m,k]of entrances){
  const page=entranceRows[k];
  if(!pages.has(k)){
   const c=canvas(1024,128*page.rows),ctx=c.getContext('2d'),image=m.map?.image;
   if(!image)continue;
   ctx.drawImage(image,0,0,c.width,c.height);
   for(const cell of page.cells){
    ctx.save();ctx.translate(0,cell.row*128);ctx.scale(8/cell.aspect,1);
    transom(ctx,128*cell.aspect,128,nameCase(cell.title));ctx.restore();
   }
   pages.set(k,texture(c));owned.push(pages.get(k));
  }
  m.map=pages.get(k);if(m.emissiveMap)m.emissiveMap=m.map;
  yield;
 }
 if(letters.length)replaceHallLettering(letters,owned);
}
// A shallow enamel wing fits to the glass beside the original sign.
// Its centre is the raised mullion of the outer pod partition. Both
// faces lie inside the existing 50 mm collision skin, the upper edge
// stays below the transom and the lower edge clears every pod number.
function greetingWing(c,faces){
 const w=592,h=170,x=1432,y=629;
 c.save();c.translate(x,y);enamel(c,w,h);
 line(c,'Welcome,',w*.94,h*.56,w*.674,h*.478,{display:true,align:'right',track:-.016});
 // The sunburst cast into the walls of the adjoining passage.
 c.save();c.fillStyle=brass;c.translate(w*.145,h*.571);
 for(let i=-4;i<=4;i++){
  c.save();c.rotate(i*.31);c.beginPath();
  c.moveTo(-1,-16);c.lineTo(-2.9,-47);c.lineTo(2.9,-47);c.lineTo(1,-16);
  c.closePath();c.fill();c.restore();
 }
 c.fillRect(-36,3,72,4);c.restore();c.restore();
 const back=y+h+20;
 c.save();c.translate(x,back);enamel(c,w,h);
 // The fixing post divides the reverse. Keep each side clear of it.
 line(c,'DECK',w*.27,h*.507,w*.31,h*.344,{ink:brass,track:.09});
 line(c,'02',w*.73,h*.525,w*.32,h*.617,{display:true});
 c.restore();
 const panel=new T.BoxGeometry(3.40,.976,.014),uv=panel.attributes.uv;
 for(let j=0;j<uv.count;j++){
  const side=Math.floor(j/4);
  if(side<4)uv.setXY(j,(x+w*.35)/2048,1-(y+h*.079)/1024);
  else uv.setXY(j,(x+w*uv.getX(j))/2048,1-((side===4?y:back)+h*(1-uv.getY(j)))/1024);
 }
 panel.rotateY(yawToWorld('arrival-assembly',-Math.PI/2));
 panel.translate(...toWorld('arrival-assembly',[25.962,2.55,-5.2015]));
 faces.push(panel);
}

// Only the inset on the end wall changes. Carry the greeting from
// the wing onto the original board and give the fig a quiet stretch
// of ship to overlap. Keep both words on a common baseline.
function passageBoard(c,w,h){
 line(c,'Voyager',w*.022,h*.585,w*.243,h*.576,{display:true,align:'left',track:-.038});
 c.fillStyle=brass;
 c.fillRect(w*.286,h*.201,h*.016,h*.598);
 // Side elevation, aft at the left. Follow the stepped keel, short
 // neck and swept nose of LEO. Mark this deck below the gallery.
 c.save();c.translate(0.318*w,.50*h-0.536*w*55/600);c.scale(0.536*w/600,0.536*w/600);
 c.fillStyle=ivory;
 c.beginPath();c.moveTo(0,37);
 c.bezierCurveTo(54,16,117,22,163,13);
 c.bezierCurveTo(267,-5,359,0,450,1);
 c.bezierCurveTo(537,2,523,24,600,79);
 c.bezierCurveTo(584,101,567,108,537,109);
 c.lineTo(196,109);c.bezierCurveTo(92,109,94,90,0,73);
 c.closePath();c.fill();
 c.save();c.clip();
 c.fillStyle=petrol;
 c.fillRect(0,48,502,11);c.fillRect(530,53,78,6);
 for(let x=56;x<=470;x+=28)c.fillRect(x,30,12,7);
 for(const x of [101,482,505])c.fillRect(x,22,7,49);
 c.fillStyle=brass;c.fillRect(0,83,620,13);
 c.restore();
 c.strokeStyle=petrol;c.lineWidth=4;c.fillStyle=ivory;
 c.beginPath();c.arc(198,90,10,0,2*Math.PI);c.fill();c.stroke();
 c.restore();
 line(c,'DECK',0.936*w,.267*h,0.082*w,.181*h,{ink:brass,track:.06});
 line(c,'02',0.936*w,.611*h,0.082*w,.584*h,{display:true});
}

// Retain the timber boards, posts and trim. Replace the old extruded glyphs
// on their existing faces with one atlas. Back faces get their own orientation.
export function replaceHallLettering(letters,owned,{compact=false}={}){
 const scale=compact ? .5 : 1;
 const faces=[],page=canvas(2048*scale,1024*scale),c=page.getContext('2d');
 c.scale(scale,scale);
 // The extra wing belongs to the wider desktop passage. The original
 // single board on the phone ship must carry the entire greeting.
 if(!compact)greetingWing(c,faces);
 const treeAngle=Math.PI+.75;
 const boards=[
  [25.81,2.55,0,.42,false,false],
  [-14.6,2.86,0,.22,true,false],
  [-2.5+Math.cos(treeAngle)*3.1,1.5,2.2+Math.sin(treeAngle)*3.1,.11,true,true]
 ];
 for(const [x,y,z,size,both,arrow] of boards){
  // Widths of the original Helvetiker lettering in em, plus its icon and padding.
  const width=((arrow?8.744+2.1:14.568)+1.7)*size-.032,height=(arrow?3.86:2.36)*size-.032;
  const w=arrow?1384:2000,h=Math.round(w*height/width),v=arrow?608:both?12:312;
  c.save();c.translate(24,v);enamel(c,w,h);
  if(arrow){
   line(c,'↑',w*.129,h*.466,w*.18,h*.64,{ink:brass});
   line(c,'CLIMB TO',w*.57,h*.282,w*.7,h*.203,{ink:brass,track:.13});
   line(c,'The Garden',w*.57,h*.645,w*.75,h*.398,{display:true});
  }else if(!both&&!compact){
   passageBoard(c,w,h);
  }else{
   line(c,'Welcome, Voyager',w*.5,h*.516,w*.82,h*.749,{display:true});
   for(const a of [.028,.93]){c.fillStyle=brass;c.fillRect(w*a,h*.51,w*.042,h*.017)}
  }
  c.restore();
  for(const side of (both?[-1,1]:[-1])){
   const geo=new T.PlaneGeometry(width,height),uv=geo.attributes.uv;
   for(let j=0;j<uv.count;j++)uv.setXY(j,(24+w*uv.getX(j))/2048,1-(v+h*(1-uv.getY(j)))/1024);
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
