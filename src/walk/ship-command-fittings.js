import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {bucket,boundsFor,appendRange,appendBox,finishBucket} from './ship-fixture-geometry.js';
import {cushion} from './ship-soft-furnishings.js';
import {chartRects,flightInstruments} from './ship-flight-instruments.js';

// The captain's bridge and the two aft annexes use dedicated sets. Only the
// regular command rooms share the console and the pedestal chair below.
const command=/^(?:d20-(navigation|mission|briefing|communications|securityops|data|captain|crew)-|d07-enginecontrol-3$)/;
const seating=new Set(['Seat_back','Seat_cushion','Refined_command_seat_arms','Refined_command_upholstery','Polish_tailored_seam']);
const panels=new Set(['Propulsion_status_wall','Console_body','Mission_display_wall','Briefing_wall','Raised_display','Touchscreen','Refined_desk_equipment','Refined_command_instruments','Refined_display_graphics','Polish_instrument_bezel','Refined_command_console_trim','Refined_command_console_footrail']);
const targets=new Set(['Propulsion_status_wall','Console_body','Seat_back','Seat_cushion','Mission_display_wall','Briefing_wall','Raised_display','Touchscreen']);
const look='Observatory';
const owner=r=>r.owner?.room||(typeof r.owner==='string'?r.owner.split('|')[0]:null)||r.patchOwner?.split('|')[0];
const transform=(x,y,z,a=0)=>new T.Matrix4().makeRotationY(a).setPosition(x,y,z);
function chart(dst,id,x,y,z,w,h,tilt=0,turn=0){
 const [u,v,W,H]=chartRects[id],k=dst.p.length/3;
 const mat=transform(x,y,z,turn).multiply(new T.Matrix4().makeRotationX(tilt));
 const n=new T.Vector3(0,0,1).transformDirection(mat);
 for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
  const p=new T.Vector3(w*(a-.5),h*(b-.5),0).applyMatrix4(mat);
  dst.p.push(p.x,p.y,p.z);dst.n.push(n.x,n.y,n.z);dst.uv.push((u+4+a*(W-8))/3072,1-(v+4+(1-b)*(H-8))/1024);
 }
 dst.ix.push(k,k+1,k+2,k,k+2,k+3);
}
function parts(){
 const d=bucket(),screens=bucket();
 const solid=(g,skin)=>{
  g.computeBoundingBox();appendRange(d,g,0,g.index?.count??g.attributes.position.count,look,skin,g.boundingBox);
  g.dispose();
 };
 const rounded=(x,y,z,w,h,l,skin,r,ax=0,az=0)=>solid(new RoundedBoxGeometry(w,h,l,2,r).rotateX(ax).rotateZ(az).translate(x,y,z),skin);
 const box=(x,y,z,w,h,l,skin,r=0,ax=0,az=0)=>appendBox(d,[w,h,l],[x,y,z],look,skin,
  ax||az?new T.Quaternion().setFromEuler(new T.Euler(ax,0,az)):null,r);
 return {d,screens,solid,rounded,box};
}
function stool(){
 const {d,screens,box,rounded,solid}=parts();
 // Feet and spin collars remain the native meshes under the new shell.
 rounded(0,.453,-.009,.68,.102,.673,'enamel',.05);
 cushion(d,look,[0,.534,-.05],[.646,.128,.622],'midnight',0,28);
 rounded(0,.891,.253,.627,.86,.209,'midnight',.103,.115);
 for(let i=0;i<8;i++){
  const y=.653+i*.083;
  rounded(0,y,.149+(y-.86)*.116,.535+.053*Math.cos((i-3)*.66),.094,.082,'midnight',.041,.115);
 }
 rounded(0,1.226,.156,.511,.171,.113,'midnight',.055,.115);
 // A rounded trapezoid with broader shoulders, swept back above the base.
 const rim=new T.Shape();
 rim.moveTo(-.124,.463);rim.lineTo(.124,.463);
 rim.bezierCurveTo(.237,.463,.27,.554,.28,.694);rim.lineTo(.318,1.061);
 rim.bezierCurveTo(.329,1.174,.289,1.219,.219,1.219);rim.lineTo(-.219,1.219);
 rim.bezierCurveTo(-.289,1.219,-.329,1.174,-.318,1.061);rim.lineTo(-.28,.694);
 rim.bezierCurveTo(-.27,.554,-.237,.463,-.124,.463);
 solid(new T.ExtrudeGeometry(rim,{depth:.056,bevelThickness:.018,bevelSize:.018,bevelSegments:3,curveSegments:6}).rotateX(.115).translate(0,0,.2),'enamel');
 box(0,.726,.37,.018,.465,.016,'brass',.005,.115);
 box(0,1.068,.402,.178,.089,.012,'graphite',.005,.115);
 chart(screens,'badge',0,1.068,.409,.162,.078,.115);
 for(const s of [-1,1]){
  box(s*.315,.586,.076,.079,.314,.089,'stainless',.014,.11,-s*.255);
  rounded(s*.351,.721,.01,.098,.084,.426,'stainless',.042);
  rounded(s*.351,.761,.01,.1,.065,.399,'midnight',.031);
 }
 return [d,screens];
}
function workstation(signals){
 const {d,screens,box,rounded}=parts();
 // Back shell, recessed plinth and access face. The prepared station numbers
 // move back with this face, keeping their original glyphs and identifiers.
 rounded(0,.443,-.279,2.30,.795,.385,'flightBlue',.065);
 box(0,.447,-.078,1.963,.643,.035,'graphite',.016);
 box(0,.055,-.266,2.12,.082,.361,'softblack',.015);
 box(0,.084,-.075,1.84,.014,.025,'opal');
 rounded(0,.832,0,2.413,.147,1.032,'flightBlue',.062);
 box(0,.905,-.003,2.274,.016,.918,'graphite',.008);
 for(const s of [-1,1]){
  rounded(s*1.036,.441,.018,.292,.875,.993,'flightBlue',.076,0,s*.119);
  box(s*.899,.421,.489,.022,.747,.022,'brass',.006,0,s*.119);
  box(s*.819,.793,.505,.147,.019,.019,'brass',.003);
  box(s*.841,.441,-.049,.072,.34,.024,'blackglass',.01);
  for(let j=0;j<9;j++)box(s*.841,.322+.031*j,-.032,.061,.008,.012,'stainless');
  box(s*.645,.971,-.301,.091,.143,.067,'stainless',.01);
  box(s*1.009,.927,.037,.147,.035,.606,'blackglass',.009);
  for(let i=0;i<5;i++)box(s*1.009,.951,.077+.052*i,.086,.015,.029,i===2?'amber':'aluminium',.004);
 }
 rounded(0,1.27,-.32,1.826,.615,.095,'brass',.046);
 rounded(0,1.27,-.3,1.795,.585,.099,'blackglass',.042);
 chart(screens,signals?'signals':'flight',0,1.27,-.247,1.743,.54);
 box(0,1.27,-.37,1.55,.393,.019,'graphite',.008);
 chart(screens,'wing',0,1.271,-.382,1.044,.189,0,Math.PI);
 rounded(0,.939,.146,1.492,.067,.509,'softblack',.026,.059);
 chart(screens,'keys',0,.975,.146,1.414,.454,-Math.PI/2+.059);
 return [d,screens];
}
function viewer(w,h,topGap,side){
 const {d,screens,box,rounded}=parts();
 rounded(0,0,0,w,h,.148,'graphite',.073);
 for(const s of [-1,1]){
  box(0,s*(h/2-.037),0,w-.106,.027,.159,'brass',.008);
  for(const x of [.181,.391,.479]){
   const p=x*w*s;
   box(p,h/2+topGap*.5,0,.058,topGap+.04,.068,'stainless',.01);
   for(const y of [h/2,h/2+topGap-.025])box(p,y,0,.173,.057,.16,'graphite',.017);
  }
 }
 chart(screens,'wall',0,0,side*.079,w-.188,h-.148,0,side>0?0:Math.PI);
 for(let j=0;j<9;j++){
  const x=w*(j-4)/9;
  box(x,0,-side*.082,w/9-.022,h-.158,.041,'flightBlue',.016);
  if(j===4)chart(screens,'wing',x,0,-side*.107,1.61,.291,0,side>0?Math.PI:0);
  else for(let i=0;i<4;i++)box(x,-.23+i*.043,-side*.106,1.18,.016,.012,'blackglass');
 }
 return [d,screens];
}
function instance(group,parts,mat,charts,matrices,label){
 parts.forEach((b,index)=>{
  const mesh=new T.InstancedMesh(finishBucket(b),index?charts:mat,matrices.length);
  matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingBox();mesh.computeBoundingSphere();
  mesh.name='Ship_command_'+label+(index?'_prints':'_shell');mesh.userData.shipFixtureFinish=true;mesh.userData.noCollide=true;group.add(mesh);
 });
}
// Split batches can include unrelated signs on the same material. Copy just
// the changed position attribute, never modifying the pooled prepared data.
function recessLabels(mesh,ranges,rooms){
 const g=mesh.geometry,p=g.attributes.position,ix=g.index;let shifted;
 for(const r of ranges){
  const room=rooms.get(owner(r));if(!room?.hasDesk||r.name!=='Refined_wayfinding')continue;
  for(let i=r.start*3;i<(r.start+r.count)*3;i++){
   const k=ix?ix.getX(i):i,y=p.getY(k),x=p.getX(k),z=p.getZ(k);
   for(const {c,b}of room.Console_body){
    if(y-b.min.y<.28||y-b.min.y>.65||Math.abs(x-c.x)>.98||Math.abs(z-b.max.z-.013)>.01)continue;
    shifted??=p.clone();shifted.setXYZ(k,c.x+(x-c.x)*.74,y,c.z-.054);
   }
  }
 }
 if(!shifted)return;
 const copy=new T.BufferGeometry();for(const [name,attribute] of Object.entries(g.attributes))copy.setAttribute(name,name==='position'?shifted:attribute);
 copy.setIndex(g.index);copy.userData={...g.userData};copy.boundingBox=g.boundingBox?.clone()||null;copy.boundingSphere=g.boundingSphere?.clone()||null;
 mesh.geometry=copy;
}
export function* commandRoomSteps({bands,mat,canvasFactory,stats,contacts}){
 const rooms=new Map(),signs=[],omit=new WeakSet();
 for(const group of bands.values())for(const mesh of group.children){
  const g=mesh.geometry,ranges=g?.userData?.preparedRanges;
  if(!ranges||mesh.isInstancedMesh||!g.attributes.normal)continue;
  let sign=false;
  for(const r of ranges){
   const id=owner(r);if(!command.test(id))continue;
   if(r.name==='Refined_wayfinding'){sign=true;continue;}
   if(!seating.has(r.name)&&!panels.has(r.name))continue;
   let room=rooms.get(id);if(!room){room={ranges:[],group};rooms.set(id,room);}
   room.ranges.push(r);
   if(targets.has(r.name)){
    const b=boundsFor(g,r.start*3,r.count*3);
    (room[r.name]??=[]).push({b,c:b.getCenter(new T.Vector3()),group});
   }
  }
  if(sign)signs.push([mesh,ranges]);
 }
 if(!rooms.size)return omit;
 // Work on complete groups only. Neither the source scan above nor
 // the sign edit below may be interrupted partway through a range.
 yield;
 const charts=flightInstruments(canvasFactory),sets=new Map();
 const place=(group,name,fn,m)=>{
  let models=sets.get(group);if(!models){models=new Map();sets.set(group,models);}
  let set=models.get(name);if(!set){set={parts:fn(),matrices:[]};models.set(name,set);}
  set.matrices.push(m);
 };
 let chairs=0,desks=0,walls=0;
 for(const [id,r]of rooms){
  yield;
  const backs=r.Seat_back||[],seats=r.Seat_cushion||[];
  const engineering=id==='d07-enginecontrol-3',deck=engineering?7:20;
  const matches=backs.map(({c})=>seats.find(p=>Math.abs(c.x-p.c.x)+Math.abs(c.z-p.c.z)<.34));
  if(backs.length&&backs.length===seats.length&&matches.every(Boolean)&&new Set(matches).size===seats.length){
   for(const [i,{c,group}]of backs.entries()){
    const p=matches[i].c;
    contacts.push([deck,p.x,p.z,.83,.65],[deck,p.x,p.z,.48,.95]);
    place(group,'chair',stool,transform(p.x,p.y-.501,p.z,Math.atan2(c.x-p.x,c.z-p.z)));chairs++;
   }
   for(const range of r.ranges)if(seating.has(range.name))omit.add(range);
  }
  const count=r.Console_body?.length;
  if(!count||count!==r.Raised_display?.length||count!==r.Touchscreen?.length)continue;
  const signals=engineering||/communications|data|securityops/.test(id);
  (stats.equipment[id]??={})[signals?'signalConsole':'orbitConsole']=count;
  for(const {c,b,group}of r.Console_body){
   const side=engineering?-1:1;
   for(const x of [-1.08,-.64,0,.64,1.08])contacts.push([deck,c.x+x,c.z-.213*side,1.17,.83]);
   for(const s of [-1,1])contacts.push([deck,c.x+s*1.075,c.z+.291*side,.604,1]);
   place(group,signals?'signals':'orbital',()=>workstation(signals),transform(c.x,b.min.y,c.z,engineering?Math.PI:0));desks++;
  }
  for(const {c,b,group}of r.Mission_display_wall||r.Briefing_wall||r.Propulsion_status_wall||[]){
   const s=b.getSize(new T.Vector3()),side=c.z>0?-1:1;
   const ceiling=r.Console_body[0].b.min.y+3.34;
   place(group,'plot_'+deck+'_'+Math.round(s.x)+'_'+side,()=>viewer(s.x,s.y,ceiling-b.max.y,side),transform(c.x,c.y,c.z));walls++;
  }
  r.hasDesk=true;
  for(const range of r.ranges)if(panels.has(range.name))omit.add(range);
 }
 for(const [group,models] of sets)for(const [key,{parts,matrices}]of models){
  yield;
  instance(group,parts,mat,charts,matrices,key);
 }
 for(const [mesh,ranges] of signs)recessLabels(mesh,ranges,rooms);
 stats.command={chairs,desks,walls};return omit;
}
