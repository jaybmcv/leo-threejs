import * as T from 'three';
import {appendBox,appendRange} from './ship-fixture-geometry.js';
import {fixtureUV} from './ship-fixture-atlas.js';
import {cushion,coverlet} from './ship-soft-furnishings.js';

// Reuse the constant quarter and centre swatches from the linen tray.
// A narrow turned lip, a folded towel and the tall enamel face stay
// the same colour when viewed edge-on. No separate material.
const dye=(u,v)=>fixtureUV('White Refit','damask',u,v);
const cream=dye(.75,.25),oak=dye(.75,.5),birch=dye(.25,.25),tan=dye(.25,.75),cocoa=dye(.75,.75);
const pine=dye(.5,.5),mint=dye(.25,.5),shade=dye(.375,.5);

// Each return fits inside the prepared collision box. Distances for a
// locker run back from its end at the foot of the bed, whichever way
// the cabin opens. All heights are from the floor.
function endLocker(add,w,h,d){
 const block=(a,b,c,u,t,v,stock,r=0)=>add(a,b,c,u,t+b/2-h/2,v+c/2-d/2,stock,r);
 const lip=.17;
 block(w,h-.09,d-lip,0,.09,lip,pine);
 block(w-.04,.09,d-.10,0,0,.05,cocoa);
 block(w,1.31,lip-.042,0,.09,.042,oak);
 block(w,.37,lip-.014,0,h-.37,.014,birch);
 for(const u of [-1,1])block(.035,.43,lip,u*(w/2-.0175),1.40,0,tan);
 block(w-.07,.022,lip-.016,0,1.40,.016,cocoa);
 block(w-.07,.029,lip,0,1.801,0,shade);
 // Linen stacked into the end pocket. One towel hangs over the
 // dark edge of the tray.
 block(.509,.099,.153,-.012,1.422,.017,mint,.018);
 block(.173,.018,.147,.114,1.515,.017,cream);
 block(.173,.316,.014,.114,1.217,.003,cream);
 for(const t of [1.243,1.267])block(.173,.009,.003,.114,t,0,pine);
 block(.414,.106,.15,-.055,1.531,.017,cream,.022);
 block(.023,.111,.009,-.193,1.53,.012,mint);
 // One flush panel and a shallow finger slot below the tray.
 block(w-.084,.35,.015,0,.16,.027,cocoa);
 block(w-.103,.331,.015,0,.168,.012,birch);
 block(.172,.028,.012,0,.428,0,pine);
 block(w-.068,.023,.014,0,h-.285,0,cream);
}

// A laundry hanger and a droplet, inlaid in the two opposing faces.
// The shared UV stays fixed across each silhouette, including the turns.
const badgeStock={ink:pine,paper:cream,mint};
function badge(dst,centre,x,out,wet){
 cabinBadge(wet,(s,y,u,stock)=>{
  const g=new T.ShapeGeometry(s,10).rotateY(out*Math.PI/2);
  g.translate(centre.x+x+u*out,centre.y+y,centre.z);
  appendRange(dst,g,0,g.index.count,'White Refit',badgeStock[stock]);
  g.dispose();
 });
}

// One pair of die cuts for the full ship and the small phone page.
// Return the height and the depth of each layer in metres.
export function cabinBadge(wet,mark){
 const s=new T.Shape();
 if(wet){
  // The gasket at shoulder height folds under the water mark. It runs
  // right up to both panel returns and turns toward the towel rail.
  const band=(a,b,w,h,z,stock)=>{
   const trim=new T.Shape(),dy=.5;
   trim.moveTo(-a,dy);
   trim.lineTo(a,dy);trim.lineTo(a,dy-b);
   trim.lineTo(w+.027,dy-b);trim.lineTo(w,dy-b-.027);
   trim.lineTo(w,h+.052);trim.lineTo(w-.052,h);
   trim.lineTo(.052-w,h);trim.lineTo(-w,h+.052);
   trim.lineTo(-w,dy-b-.027);trim.lineTo(-w-.027,dy-b);
   trim.lineTo(-a,dy-b);
   mark(trim,0,z,stock);
  };
  band(.883,.032,.143,.177,-.004,'ink');
  band(.876,.022,.133,.187,-.002,'mint');
  s.moveTo(0,.085);
  s.bezierCurveTo(-.016,.057,-.061,.011,-.061,-.026);
  s.bezierCurveTo(-.061,-.109,.061,-.109,.061,-.026);
  s.bezierCurveTo(.061,.011,.016,.057,0,.085);
  mark(s,.319,0,'ink');
  const gleam=new T.Shape();
  gleam.moveTo(-.043,-.023);
  gleam.quadraticCurveTo(-.045,-.062,-.007,-.067);
  gleam.quadraticCurveTo(-.034,-.05,-.035,-.021);
  mark(gleam,.319,.0018,'mint');
 }else{
  s.moveTo(-.031,.062);
  s.bezierCurveTo(-.024,.14,.081,.083,.009,.035);
  s.lineTo(.009,.026);s.lineTo(.135,-.031);s.lineTo(.135,-.055);
  s.lineTo(-.135,-.055);s.lineTo(-.135,-.031);s.lineTo(-.009,.026);
  s.lineTo(-.009,.042);
  s.bezierCurveTo(.045,.076,-.008,.106,-.014,.062);
  const cut=new T.Path();
  cut.moveTo(0,.011);cut.lineTo(-.102,-.036);cut.lineTo(.102,-.036);
  s.holes.push(cut);
  mark(s,.46,0,'paper');
 }
}

function cabinCase(dst,key,c,add,w,h,d){
 if(key==='wardrobe'){
  endLocker(add,w,h,d);
 }else if(key==='wardrobe_front'){
  // Keep the lower air slots and brass pull on their original mounts.
  add(w-.017,h,d,-.0085,0,0,cocoa);
  add(.012,h-.036,d-.035,w/2-.011,0,0,birch);
  add(.004,.227,d-.035,w/2-.003,.473,0,pine);
  add(.004,.438,.097,w/2-.003,.03,-.47,tan);
  add(.004,.004,d-.035,w/2-.003,-.536,0,cocoa);
  badge(dst,c,w/2,1,false);
 }else if(key==='wardrobe_vent'){
  add(w,h,d,0,0,0,pine);
 }else if(key==='ensuite_side_wall'){
  add(w-.022,h,d,.011,0,0,cream);
  add(.009,h-.056,d-.046,-w/2+.0175,0,0,birch);
  add(.005,h-.056,d-.068,-w/2+.0105,0,0,cream);
  add(.008,.098,d-.046,-w/2+.004,-h/2+.077,0,pine);
  add(.008,.04,d-.046,-w/2+.004,-.271,0,pine);
  add(.008,.023,d-.046,-w/2+.004,-.309,0,mint);
  badge(dst,c,-w/2+.002,-1,true);
 }else if(key==='ensuite_entry_wall'){
  add(w,h,d,0,0,0,cream);
 }else if(key==='ensuite_roof'){
  add(w,h,d,0,0,0,pine);
 }else if(key==='ensuite_door_header'){
  add(w,h,d-.022,0,0,.011,oak);
  add(w,h-.036,.016,0,.018,-d/2+.014,cream);
  add(.65,.098,.003,0,.017,-d/2+.0045,pine);
  add(.57,.029,.003,0,.021,-d/2+.0015,mint);
 }else return false;
 return true;
}

// The old box pillows had two flat decorative strips at 0.77 m. That
// geometry is batched with stitching on unrelated furniture. Keep the
// original material and all other indices, including the chair seams.
export function trimCabinStitching(mesh,cache){
 const source=mesh.geometry;
 if(cache.has(source)){mesh.geometry=cache.get(source);return;}
 const p=source.attributes.position,ix=source.index,kept=[],spans=[];
 for(const part of source.userData.finishParts||[{start:0,count:ix?.count||p.count}]){
  const start=kept.length;
  for(let j=part.start;j<part.start+part.count;j+=3){
   const i=ix?ix.getX(j):j;
   if(Math.abs(p.getY(i)-.768)<.004&&Math.abs(Math.abs(p.getZ(i))-1.28)<.21)continue;
   kept.push(i,ix?ix.getX(j+1):j+1,ix?ix.getX(j+2):j+2);
  }
  if(kept.length>start)spans.push({...part,start,count:kept.length-start});
 }
 const next=source.clone();next.setIndex(kept);next.userData.finishParts=spans;
 cache.set(source,next);mesh.geometry=next;
}

// Small horizontal work surfaces cross the print's shade cut at a
// shallow angle. Use one cut of the same stock for each whole board.
const desktopOak=fixtureUV('White Refit','oak',.5,.5);

// All offsets are local to the fitted cabin template, never world axes. +v
// always runs towards the picture window, regardless of the door handedness.
export function cabinFitting(dst,name,b){
 const look='White Refit',c=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3());
 const [w,h,d]=size.toArray(),[x,y,z]=c.toArray(),sign=z>=0?1:-1,side=Math.sign(x);
 const add=(a,e,f,u,t,v,skin,r=0)=>appendBox(dst,[a,e,f],[x+u,y+t,z+v*sign],look,skin,null,r);
 const object=(g,skin)=>{g.computeBoundingBox();appendRange(dst,g,0,g.index?.count||g.attributes.position.count,look,skin,g.boundingBox);g.dispose();};
 const key=name.replace(/^Cabin_v2_/,'');
 if(key==='pillow'){
  cushion(dst,look,[x,.802,z+sign*.089],[w+.079,.197,d+.054],'down',-sign*1.092,20);
  cushion(dst,look,[x,.73,z-sign*.103],[w*.76,.153,.315],'sage',-sign*.906,16);
 }else if(key==='mattress'){
  add(w,h,d,0,0,0,'down',.038);
 }else if(key==='bed_cover'){
  coverlet(dst,look,c.toArray(),[w,h,d],'ticking','juniper',sign<0);
 }else if(key==='upholstered_headboard'){
  add(w,h,d*.67,0,0,d*.145,'oak',.029);
  add(w-.016,h-.021,.053,0,.001,-.026,'brass',.018);
  add(w-.033,h-.036,.071,0,0,-.028,'ribbing',.021);
  // The small arc-light and shelf now terminate on a common back plate.
  add(.105,.64,.046,0,.684,.031,'oak',.008);
  for(const u of [-.341,.341])add(.044,.125,.105,u,.442,0,'brass',.006);
  // The print fits inside the solid centre stretch of the party wall.
  const wall=1.59*side;
  appendBox(dst,[.048,.592,1.33],[wall-.024*side,1.555,.517*sign],look,'oak',null,.009);
  appendBox(dst,[.012,.552,1.292],[wall-.049*side,1.555,.517*sign],look,side<0?'garnet':'nocturne');
 }else if(key==='bedside_controls'){
  add(w,h,d,0,0,0,'graphite',.007);
  add(w-.024,h-.031,.01,0,0,-.016,'blackglass',.003);
  add(.078,.007,.007,0,.042,-.023,'lamp');
  for(let j=-1;j<=1;j++)add(.016,.012,.006,j*.034,-.058,-.024,j?'brass':'amber');
 }else if(key==='personal_shelf'){
  add(w,.05,d,0,.015,0,desktopOak,.008);
  add(.48,.02,.05,0,-.016,-.088,'brass');
  add(.446,.012,.036,0,-.027,-.088,'lamp');
  const u=.245*side;
  add(.167,.222,.139,u,.151,.009,'juniper',.004);
  add(.165,.221,.003,u,.151,-.061,'volumes');
  // A few tapered, two-sided leaves cut from one shared atlas. These
  // are instanced with the shelf, so a distant closed cabin has no extras.
  const potX=x-u*.88,base=y+.04;
  const pot=new T.CylinderGeometry(.074,.054,.104,10).translate(potX,base+.052,z);
  object(pot,'creamCloth');
  object(new T.CylinderGeometry(.068,.067,.006,10).translate(potX,base+.106,z),'oak');
  const points=[],ix=[];
  for(let j=0;j<13;j++){
   const a=j*2.4,r=.048+(j%5)*.018,up=.17-.017*(j%5),dx=Math.cos(a),dz=Math.sin(a);
   const push=(l,k,e)=>points.push(potX+l*dx-k*dz,base+.106+e,z+l*dz+k*dx);
   const n=points.length/3;
   push(0,0,-.006);push(r*.55,-.027,up*.72);push(r*.6,0,up*.83);push(r*.55,.027,up*.72);push(r,0,up-(j%5)*.024);
   for(const [a,b,c] of [[0,1,2],[0,2,3],[1,4,2],[2,4,3]])ix.push(n+a,n+b,n+c);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(points,3));g.setIndex(ix);g.computeVertexNormals();
  object(g,'cropOuter');
  const other=new T.BufferGeometry();other.setAttribute('position',new T.Float32BufferAttribute(points,3));other.setIndex(ix.slice().reverse());other.computeVertexNormals();
  object(other,'cropHeart');
 }else if(key==='bed_base'){
  add(w-.045,.094,d-.045,0,-.163,0,'graphite');
  add(w,.327,d,0,.046,0,'enamel',.019);
 }else if(key==='bed_storage_drawer'){
  add(w,h,d,0,0,0,'oak',.006);
  add(w*.3,h-.021,d-.022,-side*w*.48,0,0,'enamel');
 }else if(key==='desk'){
  add(w,h,d,0,0,0,desktopOak,.012);add(w*.61,.007,d*.435,.055,.043,0,'juniper',.002);
  add(.172,.019,.157,.033,.05,.413,'clay',.005);add(.154,.025,.136,.034,.071,.413,'down');
 }else if(key==='runner'){
  add(w,h,d,0,0,0,'braid');
 }else if(/chair_seat|chair_back|lounge_padded_arm|lounge_footstool/.test(key)){
  add(w,h,d,0,0,0,key.includes('lounge')?'clay':'juniper',.029);
 }else return cabinCase(dst,key,c,add,w,h,d);
 return true;
}
