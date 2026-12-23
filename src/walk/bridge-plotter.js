import stops from './album-stops.json' with {type:'json'};
import inscriptions from './album-type.json' with {type:'json'};
import {fixtureStops,typeFace} from './album-kit.js';
import * as T from 'three';
import {plates} from './bridge-plates.js';
import {roomKeys} from './light-sources.js';

// The bridge navigation projector in special-areas.js has a 4 m square
// base with two control strips at ±1.65, an equator at 1.90 and a
// transfer arc of radius 1.53. The bearing carrier clears that arc,
// and both trunnions sit on the table clear of the controls.
const X=162,Y=1.9,Z=12;
const turn=a=>new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),a);
const rad=deg=>deg*Math.PI/180;
const reach=(x,r,a)=>[X+x,Y+r*Math.sin(a),Z+r*Math.cos(a)];
const [dx,dz]=roomKeys.bridge.ray;
const land=([x,y,z])=>[x+dx*y,z+dz*y];
const fixStart=rad(106),fixEnd=rad(153);
const halfGauge=1.795,inner=1.663,outer=1.925;

export function plotStops(colliders,origin){
 const place=(id,poses)=>fixtureStops(colliders,id,poses);
 const arcs=[];
 for(let i=0;i<10;i++){
  const a=(i+.5)*Math.PI/10;
  arcs.push([X,origin+Y+halfGauge*Math.sin(a)-.144,Z+halfGauge*Math.cos(a),a+Math.PI/2,-Math.PI/2]);
 }
 place('Bridge_quadrant',arcs);
 place('Bridge_plot_title',[[title.x,origin+title.base,Z+title.back+title.d/2]]);
 place('Bridge_pivot',[-1,1].map(side=>[X,origin+.802,Z+side*halfGauge]));
 const [,h,z]=reach(0,1.476,bearing);
 place('Bridge_sight',[[X-.088,origin+h-.163,z]]);
 const [,y,v]=reach(0,halfGauge,bearing);
 place('Bridge_index',[[X,origin+y-.202,v,Math.PI/2+bearing,-Math.PI/2]]);
}
const bearing=rad(132);

// Split the identification at the corner. Put the room-facing
// word on the foot of the projector and the instrument name on
// its front service cover. Keep both clear of the control pads.
const title={x:X+0.22,w:2.096,h:.462,d:.184,back:1.799,base:.8};
function plotTitle({box,add},cast){
 const x=X+2,mid=Z-.423;
 box(x+.016,.416,mid,.024,.551,2.635,'ocean',.008,true);
 for(const s of [-1,1]){
  box(x+.029,.421,mid+1.23*s,.019,.154,.061,'ink',.009);
  box(x+.041,.446,mid+1.23*s,.012,.058,.036,'teal');
 }
 add(typeFace(inscriptions.orbitalPlot,2.174,.217).rotateY(Math.PI/2),x+.034,.492,mid,'paper','flat');
 // Recessed release and its indicator.
 box(x+.036,.276,mid,.019,.085,.806,'ink');
 box(x+.047,.286,mid,.007,.031,.622,'teal');
 const {x:centre,w,h,d,back,base}=title,face=Z+back+d;
 box(centre,base+h/2,face-d/2,w,h,d,'ink',.036,true);
 box(centre,base+.044,face-.054,w-.067,.087,.132,'sky',.019);
 box(centre,base+.282,face,w-.088,.292,.018,'ocean',.006);
 add(typeFace(inscriptions.navigation,1.835,.207),centre,base+.285,face+.014,'paper','flat');
 cast.block(centre,face-d/2,w,d,base+h,base);
}

// Chart drawer under the starboard trunnion. Set the fascia
// inside the corner returns of the original four-metre cabinet.
function plotTray({add,box}){
 const f=Z+2;
 box(X,.405,f+.016,3.546,.534,.032,'key',.012,true);
 // A folded cap returns across the exposed top of the original
 // metal edge. Its bead lines up with the returns at both ends.
 box(X,.733,f+.002,3.875,.144,.108,'ink',.012);
 box(X,.757,f+.054,3.837,.047,.009,'sand',0,'flat');
 const mid=X-.361;
 box(mid,.405,f+.038,2.698,.441,.019,'flight',.007,true);
 for(const s of [-1,1]){
  box(mid+s*1.224,.412,f+.051,.048,.126,.012,'ink');
  box(mid+s*1.224,.439,f+.058,.034,.026,.004,'sky');
 }
 box(mid,.394,f+.051,.836,.119,.009,'ink',.004);
 box(mid,.42,f+.057,.682,.033,.005,'sky');
 // An orbital plot on the drawer identifies its contents.
 const badge=X+1.362;
 add(new T.RingGeometry(.141,.156,36),badge,.406,f+.035,'sky','flat');
 add(new T.RingGeometry(.226,.251,44).scale(1,.282,1).rotateZ(.293),badge,.406,f+.038,'teal','flat');
 add(new T.CircleGeometry(.048,20),badge+.227,.475,f+.045,'chalk','flat');
}

export function bridgePlotter({add,box,label,pipe},cast){
 // Keep the native graticule and orbit visible in the opening.
 // A spun channel with an engraved near face and a raised lip at
 // the edge. Only the inner rim is brass on the return face.
 const strip=(a,b,x,c,direction,start=0,end=Math.PI)=>{
  const ring=new T.RingGeometry(a,b,48,1,start,end-start);
  if(direction>0)ring.rotateY(Math.PI/2);
  else ring.rotateY(-Math.PI/2);
  add(ring,X+x,Y,Z,c,'flat');
 };
 function rim(r,depth,colour,inside=false){
  const g=new T.CylinderGeometry(r,r,depth,48,1,true,0,Math.PI).rotateZ(Math.PI/2);
  if(inside){
   const ix=g.index.array;
   for(let j=0;j<ix.length;j+=3)[ix[j+1],ix[j+2]]=[ix[j+2],ix[j+1]];
   g.computeVertexNormals();
  }
  add(g,X,Y,Z,colour);
 }
 rim(outer,.21,'ocean');rim(inner,.21,'sky',true);
 for(const s of [-1,1]){
  strip(inner,outer,.105*s,'ink',s);
  strip(inner+.055,outer-.043,.108*s,s>0?'sky':'ochre',s);
 }
 strip(inner+.04,outer-.03,-.112,'teal',-1,fixStart,fixEnd);
 for(let i=1;i<36;i++){
  const major=i%3===0,t=rad(i*5);
  const length=major?.118:.064;
  box(...reach(-.116,inner+.05+length/2,t),.008,major?.031:.018,length,'key',0,false,turn(-t));
 }
 // The sight is set to the stroke on the inner quadrant. An offset
 // eyepiece and the knurled focus wheel make its orientation legible.

 box(...reach(0,halfGauge,bearing),.414,.397,.472,'ink',.054,true,turn(-bearing));
 box(...reach(-.217,halfGauge,bearing),.053,.294,.431,'paper',.02,true,turn(-bearing));
 box(...reach(-.25,halfGauge,bearing),.02,.041,.46,'lit',0,false,turn(-bearing));
 pipe(reach(-.553,1.476,bearing),reach(.46,1.476,bearing),.122,'ocean');
 pipe(reach(.318,1.476,bearing),reach(.53,1.476,bearing),.162,'ink');
 pipe(reach(-.564,1.476,bearing),reach(-.658,1.476,bearing),.094,'teal');
 pipe(reach(-.654,1.476,bearing),reach(-.693,1.476,bearing),.107,'key');
 pipe(reach(-.695,1.476,bearing),reach(-.704,1.476,bearing),.072,'sky');
 pipe(reach(-.218,1.47,bearing),reach(-.218,1.75,bearing),.064,'ink');
 // Gearboxes turn on a fork. At the port end the wheel is left
 // unlocked for fine correction, with the small crank hanging down.
 for(const s of [-1,1]){
  const z=Z+s*halfGauge;
  box(X,.897,z,.889,.196,.392,'key',.032,true);
  box(X,1.389,z,.431,.895,.302,'ocean',.045,true);
  box(X-.22,1.371,z,.048,.726,.17,'porcelain',.018,true);
  box(X-.25,1.264,z,.027,.221,.072,'key');
  box(X-.267,1.252,z,.022,.053,.065,'teal');
  for(const a of [-1,1]){
   pipe([X+a*.157,1.702,z],[X+a*.334,1.002,z],.092,'ink');
   pipe([X+a*.2,Y,z],[X+a*.331,Y,z],.172,'sky');
   pipe([X+a*.331,Y,z],[X+a*.36,Y,z],.124,'key');
   pipe([X+a*.36,Y,z],[X+a*.372,Y,z],.056,'paper');
  }
  pipe([X-.238,Y,z],[X+.238,Y,z],.234,'ocean');
  if(s<0){
   pipe([X-.3,Y,z],[X-.511,Y,z],.073,'ink');
   const wheel=new T.TorusGeometry(.221,.026,6,26).rotateY(Math.PI/2);
   add(wheel,X-.499,Y,z,'teal');
   for(let i=0;i<3;i++)pipe([X-.499,Y,z],reach(-.499,.221,rad(-60+i*120)).map((v,j)=>j===2?v-halfGauge:v),.017,'key');
   pipe([X-.499,Y-.19,z+.11],[X-.633,Y-.19,z+.11],.04,'ink');
  }
  cast.block(X,z,.436,.347,Y,.8);
 }
 // Put the name where you approach the platform. Keep the service
 // release and inspection mark on the side beside the operator.
 plotTray({box,add});
 for(const s of [-1,1]){
  const u=X+s*2;
  box(u,.42,Z,.032,.624,3.71,'key',.01,true);
  if(s>0){
   plotTitle({box,add},cast);
  }else{
   box(u-.016,.43,Z-.62,.024,.55,2.332,'flight',.01,true);
   for(const l of [-1,1]){
    box(u-.032,.541,Z-.62+l*1.012,.024,.148,.049,'ocean');
    box(u-.046,.526,Z-.621+l*1.012,.01,.057,.035,'teal');
   }
   box(u-.042,.31,Z-.62,.029,.105,.716,'ink');
   box(u-.056,.31,Z-.622,.024,.046,.518,'teal');
  }
  const vent=s>0?1.355:1.23;
  for(let i=0;i<6;i++)box(u+s*.018,.246+.071*i,Z+vent,.017,.029,s>0?.749:1.024,'sky');
  box(u+s*.013,.757,Z,.031,.047,3.913,'sand');
  // Tilted instrument strip over the five native pads.
  const x=X+s*1.65;
  box(x,.872,Z,.496,.068,2.75,'key',.017,true);
  for(let i=0;i<5;i++){
   const w=Z-1+.5*i;
   box(x,.914,w,.33,.036,.381,i===2?'teal':'sky',.016,true);
   box(x-.06*s,.936,w,.053,.017,.221,i===2?'key':'paper');
   if(i!==2)box(x+.137*s,.936,w,.024,.017,.283,'ink');
  }
 }
 // Graph sheets pulled across two controls, a brass parallel rule,
 // an inspection seal and a pencil in the small lip of the console.
 const u=X-1.621;
 label(plates.stamp,X-2.033,.555,Z-.011,.427,.174);
 box(u,.96,Z+.69,.633,.039,.834,'ocean',.015);
 label(plates.orbitCard,u,.986,Z+.69,.78,.557,-Math.PI/2,.049,-Math.PI/2);
 box(u,.993,Z+.713,.516,.012,.029,'sand',0,false,new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-.41));
 pipe([u-.248,1.008,Z+.541],[u-.179,1.008,Z+.874],.016,'ochre');
 box(u+.235,.996,Z+.907,.054,.021,.173,'returnFace');
 // Project the gimbal, the spherical globe and the table with the
 // same ray as the crew. The globe projects to an ellipse whose
 // major axis runs along the throw, tangent to the projected yoke.
 cast.block(X,Z,4,4,.8);
 const centre=land([X,Y,Z]),length=Math.hypot(dx,dz),stretch=Math.hypot(length,1);
 cast.print(Array.from({length:40},(_,i)=>{
  const t=i*Math.PI/20,u=1.105*Math.cos(t)/length,v=1.105*Math.sin(t)/length;
  return [centre[0]+dx*stretch*u-dz*v,centre[1]+dz*stretch*u+dx*v];
 }));
 const arc=(r,a)=>land(reach(0,r,a));
 for(let i=0;i<32;i++){
  const a=i*Math.PI/32,b=(i+1)*Math.PI/32;
  cast.print([arc(inner,a),arc(inner,b),arc(outer,b),arc(outer,a)]);
 }
 const [,y,z]=reach(0,1.476,bearing);
 cast.top(X,z,1.24,.25,y);
}

// PORT wing. A standing chart press for transferring the cross-bearing.
// The three independent solids leave the rolled head and face slope
// distinct when the player jumps. No new seat, input, or scripted camera.
const press={x:156.42,z:-34.32,yaw:-.328,tilt:.64};
export function chartPress({box,pipe,add,label,beginSection},cast,colliders,origin){
 const {x,z,yaw,tilt}=press;
 const c=Math.cos(yaw),s=Math.sin(yaw);
 const world=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
 const stop=(id,base,v,pitch=0)=>{
  const [x,z]=world(0,v);
  fixtureStops(colliders,id,[[x,origin+base,z,pitch,pitch?yaw+Math.PI/2:yaw]]);
 };
 const size=id=>stops[id].size;
 const W='Bridge_press_case',D='Bridge_press_roll',F='Bridge_press_glass';
 const [w,h,d]=size(W),[rw,rh,rd]=size(D),[fw,fh,fd]=size(F);
 const panelZ=.089,rollZ=(rd-d)*.5,mid=1.513;
 stop(W,0,0);
 stop(D,h,rollZ);
 stop(F,mid-fh/2,panelZ,tilt);

 // Project each of the solid envelopes to the same deck print as the
 // desks. A convex hull of the eight corners handles yaw and slope.
 function slab(x,y,z,w,h,d,angle=0){
  const C=Math.cos(angle),S=Math.sin(angle),p=[];
  for(const a of [-w/2,w/2])for(const b of [-h/2,h/2])for(const l of [-d/2,d/2]){
   const [u,v]=world(x+a,z+l*C+b*S),rise=y+b*C-l*S;
   p.push([u+rise*dx,v+rise*dz]);
  }
  const half=points=>{
   const out=[];
   for(const v of points){
    while(out.length>1){
     const l=out[out.length-2],r=out[out.length-1];
     if((r[0]-l[0])*(v[1]-r[1])>(r[1]-l[1])*(v[0]-r[0]))break;
     out.pop();
    }
    out.push(v);
   }
   return out.slice(0,-1);
  };
  p.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
  const left=half(p);
  cast.print([...left,...half(p.reverse())]);
 }
 slab(0,h/2,0,w,h,d);
 slab(0,h+rh/2,rollZ,rw,rh,rd);
 slab(0,mid,panelZ,fd,fh,fw,tilt);
 const set=beginSection();
 // A folded steel body and three chart drawers. Only the shallow
 // upper drawer is ajar. Its index tab stands above the other pulls.
 box(0,.098,0,w-.19,.196,d-.181,'key',.043);
 box(0,.583,0,w-.048,.841,d-.112,'ocean',.048,true);
 box(0,h-.059,0,w,.118,d,'key',.032,true);
 box(0,h+rh/2,rollZ,rw,rh,rd,'ocean',.057,true);
 for(const side of [-1,1]){
  const a=side*(w/2-.024);
  box(a,.598,0,.052,.814,1.388,'flight',.023,true);
  for(let j=0;j<5;j++)box(a+side*.031,.381+.071*j,-.117,.017,.037,.706,'key');
  box(a,.787,.233,.089,.155,.619,'ocean',.034);
  box(a+side*.045,.785,.233,.022,.054,.371,'teal');
  // Cheek plate and the stay that sets the drafting angle. The upper
  // edge follows the slope of the printed chart and clears its rail.
  const panel=new T.Shape([[-.305,1.676],[-.305,1.212],[-.239,1.144],[.364,1.144],
   [.411,1.199],[-.236,1.693]].map(([v,y])=>new T.Vector2(-v*side,y)));
  add(new T.ShapeGeometry(panel).rotateY(side*Math.PI/2),side*1.551,0,0,'flight','flat');
  const end=(y,v,r,c,depth=.024)=>pipe([side*1.545,y,v],[side*(1.554+depth),y,v],r,c);
  for(const [y,v] of [[1.609,-.246],[1.212,-.226],[1.2,.303]]){
   end(y,v,.026,'key');
   box(side*1.579,y,v,.005,.008,.027,'paper');
  }
  pipe([side*1.566,1.208,.18],[side*1.566,1.421,-.144],.029,'ocean');
  end(1.208,.18,.048,'key',.043);
  end(1.421,-.144,.116,'key',.052);
  end(1.421,-.144,.081,'teal',.065);
  box(side*1.622,1.421,-.144,.021,.027,.131,'ink',.006);
  for(let i=0;i<4;i++)box(side*1.561,1.266,-.109+.049*i,.018,.026+i*.016,.012,'ocean');
  // A stepped cheek carries the travelling paper roll.
  box(side*1.466,1.492,rollZ,.177,.911,.415,'key',.04);
  pipe([side*1.308,1.844,rollZ],[side*1.582,1.844,rollZ],.178,'sky');
  pipe([side*1.571,1.844,rollZ],[side*1.608,1.844,rollZ],.114,'ink');
 }
 box(0,.592,d*.5-.039,2.814,.76,.03,'ink',.013);
 for(let j=0;j<3;j++){
  const y=.341+.225*j,t=d*.5-(j===2?.012:.033);
  box(-.31,y,t,2.111,.187,.042,j===2?'porcelain':'flight',.017,true);
  box(-.31,y,t+.036,.411,.089,.04,'key',.015);
  box(-.31,y-.017,t+.057,.282,.024,.019,'teal');
  if(j===2)box(.284,y+.024,t+.022,.321,.126,.012,'ochre',0,true);
 }
 // The watch copied the arc off the press. The chart is wedged in
 // the open drawer by its top edge, with two creases and a dog-ear.
 // Keep the last turn inside the projection of the drawer pulls.
 const mouth=d/2;
 const folded=(a,b,c,corner,chip,plate=null)=>{
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute([...a,...b,...c,...corner],3));
  g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1],2));
  g.computeVertexNormals();
  add(g,0,0,mouth,chip,'flat',null,plate);
 };
 const [left,edge,width,height]=plates.orbitCard;
 // Leave the cross-bearing and its time together on the tilted pane.
 // The copy carries just the three pencilled points and the question.
 const creases=[[0,.022],[.398,.051],[.685,.023],[1,.047]];
 function point(i,top){
  const [u,v]=creases[i];
  return [-1.365+u*.732+(top?0:.047),.91-u*.015-(top?0:.467),v];
 }
 // Down the outer crease, one narrow step from each drawer that
 // actually catches it. The press faces diagonally, so transform
 // the room key into its local frame before projecting the edge.
 const end=point(3,0),head=point(3,1);
 const travel=dx*c-dz*s,depth=dx*s+dz*c;
 for(let j=0;j<3;j++){
  const v=j===2?.011:-.01;
  const drop=(end[2]-v)/-depth,run=drop*travel;
  const a=Math.max(.26+.225*j,end[1]-drop);
  const b=Math.min(.422+.225*j,head[1]-drop);
  const edgeAt=y=>end[0]+(head[0]-end[0])*(y+drop-end[1])/(head[1]-end[1]);
  if(a<b)folded([edgeAt(a)-.033,a,v],[edgeAt(a)+run,a,v],
   [edgeAt(b)+run,b,v],[edgeAt(b)-.033,b,v],j===2?'lavender':'shade');
 }
 for(let i=0;i<creases.length-1;i++){
  const a=point(i,0),b=point(i+1,0),c=point(i+1,1),e=point(i,1);
  const u=creases[i][0],span=creases[i+1][0]-u;
  // The atlas supplies the plot. Crop within its existing guard.
  folded(a,b,c,e,null,[left+u*(width-8),edge+55,8+span*(width-8),height-55]);
  // Pass the top through the 47 mm opening above the drawer.
  folded(e,c,[c[0],.903,-.04],[e[0],.903,-.04],'oyster');
  if(i)pipe(a,e,.003,i===1?'sand':'sky');
  pipe(a,b,.004,'cedar');
 }
 box(-1.268,.892,mouth+.018,.095,.057,.061,'ink',.008);
 box(-1.27,.896,mouth+.05,.074,.02,.009,'teal');
 // A corner folded back after filing. The ink line is on the fold.
 const lift=(p,t)=>p.map((v,i)=>v*t+(1-t)*end[i]+(i===2?.002:0));
 const lip=lift(point(2,0),.642),tip=lift(head,.266);
 folded(lip,lift(point(2,0),.06),lift(head,.042),tip,'sand');
 const atCase=([x,y,z])=>[x,y,mouth+z];
 pipe(atCase(lip),atCase(tip),.004,'cedar');
 label(plates.stamp,1.049,.68,d*.5-.018,.481,.214,0);
 // A small shade. The white slit is recessed in the lit edge, with a
 // chrome return. The rear of the roll housing carries a service grille.
 box(-.312,.584,-d/2+.026,1.772,.635,.072,'flight',.031,true);
 for(const h of [-1,1])box(-.315+h*.756,.655,-d/2-.025,.061,.279,.071,'key');
 box(-.317,.694,-d/2-.034,.523,.129,.046,'key',.022);
 box(-.317,.681,-d/2-.061,.391,.055,.043,'teal',.01);
 for(let j=0;j<4;j++)box(-.31,.348+.057*j,-d/2-.023,.847,.028,.031,'ink');
 box(-.31,2.09,rollZ+.067,2.438,.12,.483,'ink',.033,true);
 box(-.31,2.049,rollZ+.314,2.318,.033,.018,'chalk');
 for(const u of [-.73,.73]){
  box(u,1.485,-d/2,1.272,.632,.033,'flight',.015,true);
  for(let i=0;i<4;i++)box(u,1.367+i*.083,-d/2-.021,.817,.041,.017,'ocean');
 }
 // A narrow sprung catch between the two rear vents. Its slotted
 // index and polished slider are still legible over the pilot's shoulder.
 box(0,1.508,-d/2-.016,.217,.753,.062,'key',.019,true);
 box(0,1.509,-d/2-.048,.131,.534,.034,'sky',.013);
 box(0,1.48,-d/2-.067,.071,.371,.025,'ocean');
 box(0,1.582,-d/2-.087,.133,.143,.044,'teal',.016);
 box(0,1.596,-d/2-.112,.094,.018,.01,'key');
 for(const u of [-1,1]){
  box(u*.487,1.741,-d/2-.026,.288,.075,.019,'key');
  box(u*.487,1.744,-d/2-.043,.158,.038,.018,'teal');
 }
 pipe([-1.24,1.897,-.389],[1.28,1.897,-.389],.087,'ink');
 pipe([-.966,1.897,-.389],[.917,1.897,-.389],.094,'paper');
 // The drafting surface is a single rigid transform. The rule lies
 // off the fix, with one parallel chalk line and a clipped pencil.
 const tiltPanel=beginSection();
 box(0,0,0,fd,fh,fw,'key',.036,true);
 box(0,fh*.5+.008,0,fd-.112,.022,fw-.099,'sky',0,true);
 label(plates.watch,-.207,fh*.5+.026,-.018,2.191,1.143,0,0,-Math.PI/2);
 box(1.214,.106,-.042,.429,.118,1.144,'ocean',.036,true);
 for(let j=0;j<5;j++)box(1.224,.175,-.458+j*.133,.297,.036,.074,j===1?'teal':'flight',.011);
 box(1.215,.184,.324,.273,.037,.272,'key',.023);
 add(new T.CylinderGeometry(.092,.092,.089,20),1.215,.242,.322,'sand');
 box(1.215,.292,.298,.019,.013,.115,'key');
 for(const q of [-1.402,.951])box(q,.108,0,.032,.071,1.244,'ocean');
 box(-.654,.107,.354,1.485,.059,.036,'ink');
 box(-.658,.141,.354,1.439,.013,.015,'paper');
 box(-.762,.144,.354,.133,.031,.103,'teal',.011);
 // The grease pencil rests in the lip below the rule, clear of
 // the deck number. Its blunt end still sits in the small clip.
 box(-1.098,.091,.506,.519,.031,.099,'key',.008);
 pipe([-1.326,.122,.503],[-.926,.122,.503],.018,'ochre');
 pipe([-.926,.122,.503],[-.895,.122,.503],.014,'sand');
 pipe([-.895,.122,.503],[-.88,.122,.503],.008,'key');
 box(-1.27,.119,.504,.042,.045,.099,'sky',.01);
 // Leave the parallel rule free to slide to its lower stop. The
 // watch slip covers only the start of the line under the pencil.
 const note=-.068;
 const flat=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),note);
 box(-1.098,.083,.026,.452,.013,.482,'ocean',0,'flat',flat);
 label(plates.fixTime,-1.104,.091,.014,.447,.48,note,0,-Math.PI/2);
 box(-1.091,.096,-.222,.188,.009,.059,'sand',0,'flat',
  new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),-.142));
 const m=new T.Matrix4().makeRotationX(tilt);
 m.setPosition(0,origin+mid,panelZ).multiply(new T.Matrix4().makeTranslation(0,-origin,0));
 tiltPanel(m);
 set(new T.Matrix4().makeRotationY(yaw).setPosition(x,0,z));
}

// The port cabinet on the approach carries the outgoing papers.
// Place the tray at its true shelf height. Leave the full length of the passage behind it.
export function watchFiles({box,pipe,label},cast,colliders,y){
 const x=156.712,z=-19.35;
 fixtureStops(colliders,'Bridge_files',[[x,y+.969,z-.136]]);
 fixtureStops(colliders,'Bridge_intake',[[x,y+.121,-20.417]]);
 box(x,1.026,z,.864,.106,1.346,'ocean',.042,true);
 box(x+.312,1.282,z,.141,.461,1.29,'teal',.035);
 for(let i=0;i<4;i++){
  const u=z-.447+i*.322;
  box(x,1.241,u,.782,.426,.039,'key',.019);
  box(x-.317,1.419,u,.131,.122,.041,'key',.014);
  if(i===2)continue;
  const h=1.435+(i===3?.08:.01);
  box(x-.006,h-.112,u+.114,.562,.442,.087,i===1?'sand':'paper',.018,true,
   new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-.174));
  box(x-.184,h+.118,u+.073,.167,.06,.022,i===3?'teal':'sky');
 }
 // One packet in its cover against the near end, already checked.
 box(x-.049,1.267,z-.563,.688,.428,.064,'pine',.017);
 label(plates.log7,x-.241,1.246,z-.607,.207,.234,Math.PI);
 label(plates.stamp,x+.143,1.305,z-.607,.212,.09,Math.PI);
 // Two rolled sheets bound together. The coloured end faces point
 // towards the walkway, visibly a tube rather than a polished cylinder.
 for(const [v,h,r] of [[.871,1.091,.117],[1.067,1.061,.081]]){
  pipe([x-.361,h,z+v],[x+.292,h,z+v],r,'chalk');
  pipe([x-.366,h,z+v],[x-.357,h,z+v],r*.73,'sky');
  pipe([x-.373,h,z+v],[x-.357,h,z+v],r*.42,'key');
  pipe([x+.05,h,z+v],[x+.12,h,z+v],r+.007,'teal');
 }
 // Intake on the narrow end, with a sheet halfway through the slot.
 // Both sides still clear the original corners of the counter.
 const end=-20.352;
 box(x,.49,end,.883,.781,.037,'key',.021,true);
 box(x,.517,end-.022,.791,.691,.02,'flight',0,true);
 box(x,.621,end-.049,.713,.414,.045,'ocean',.018,true);
 label(plates.charts,x,.709,end-.076,.651,.239,Math.PI);
 box(x,.482,end-.08,.602,.054,.03,'key');
 const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),.21);
 box(x-.059,.342,end-.113,.357,.294,.014,'paper',0,true,q);
 for(let j=0;j<3;j++)box(x-.071,.319-j*.021,end-.138-j*.004,.258-.055*j,.012,.013,'sky',0,false,q);
 box(x+.233,.282,end-.052,.149,.081,.033,'teal');
 for(const d of [-1,1])box(x+.323*d,.192,end-.041,.039,.039,.017,'key');
 // Hand stamp with a bar across the pair of guide pins.
 box(x,1.083,z-.77,.576,.137,.333,'ink',.045,true);
 for(const d of [-1,1])pipe([x+.222*d,1.135,z-.757],[x+.222*d,1.442,z-.757],.026,'ocean');
 pipe([x-.269,1.423,z-.757],[x+.269,1.423,z-.757],.037,'key');
 pipe([x-.147,1.423,z-.757],[x+.127,1.423,z-.757],.044,'ochre');
 box(x,1.238,z-.757,.453,.068,.212,'sky',.02);
 pipe([x,1.423,z-.757],[x,1.272,z-.757],.033,'ocean');
 cast.block(x,z-.136,.868,1.618,1.578,.97);
}
