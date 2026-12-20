import {transferCart,transferSlip} from './arrival-cart.js';
import * as T from 'three';
import {albumKit,fixtureStops} from './album-kit.js';
import {paint,fonts} from '../album.js';
import {shipHour} from './ship-time.js';
import {figLeader,figLimbs} from './arrival-garden-sky.js';
import {castSheet,crop} from './cast-sheet.js';
import {portal,fittings,hallClock,roomKeys,gardenWell} from './light-sources.js';

// The same New York time the atrium follows. Day/night overrides are
// lighting controls. They should not make a visitor's clock run wrong.
// Two faces share one plate. Update only on the minute without a frame callback.
function stationDial(){
 const c=document.createElement('canvas');
 c.width=512;c.height=768;
 const g=c.getContext('2d');
 const map=new T.CanvasTexture(c);
 map.colorSpace=T.SRGBColorSpace;
 map.anisotropy=4;
 transferSlip(g);
 let timer;
 const tick=(now=new Date())=>{
  g.save();
  g.fillStyle='#fff';g.fillRect(0,0,512,512);
  g.translate(256,256);
  g.fillStyle=paint.paper;
  g.beginPath();g.arc(0,0,256,0,Math.PI*2);g.fill();
  g.fillStyle=paint.ink;
  for(let j=0;j<60;j++){
   const heavy=j%5===0;
   g.fillRect(heavy?-6:-2,-245,heavy?12:4,heavy?28:12);
   g.rotate(Math.PI/30);
  }
  g.textAlign='center';g.textBaseline='middle';
  g.font='800 56px '+fonts.title;
  for(const [n,x,y] of [[12,0,-174],[3,181,4],[6,0,180],[9,-180,4]])g.fillText(String(n),x,y);
  g.font='bold 29px '+fonts.label;g.fillText('SHIP TIME',0,-97);
  g.fillStyle=paint.pine;g.fillText('NEW YORK',0,102);
  const hm=Math.floor(shipHour(now)*60+1e-6);
  const hand=(a,w,r,tone)=>{
   g.save();g.rotate(a);g.fillStyle=tone;
   g.beginPath();g.moveTo(-w,28);g.lineTo(-w,-r+28);
   g.lineTo(0,-r);g.lineTo(w,-r+28);g.lineTo(w,28);
   g.closePath();g.fill();g.restore();
  };
  hand(hm*Math.PI/360,16,141,paint.ink);
  hand(hm*Math.PI/30,9,214,paint.orange);
  g.fillStyle=paint.ink;g.beginPath();g.arc(0,0,19,0,Math.PI*2);g.fill();
  g.restore();map.needsUpdate=true;
  timer=setTimeout(()=>tick(),60050-(now.getTime()%60000));
  timer.unref?.();
 };
 tick();
 map.addEventListener('dispose',()=>clearTimeout(timer));
 return map;
}

// The transfer hall reuses six of the helm's large opal bays. Their
// apertures are fourth-power ovals, split at the two 23.7% joints.
// Fit a metal lip and cheeks at those actual locations. The lenses
// themselves are already part of the ship.
function concourseLamps({box,add,pipe}){
 const shape=(a,b)=>Array.from({length:16},(_,i)=>{
  const u=Math.cos(i*Math.PI/8),v=Math.sin(i*Math.PI/8);
  const scale=Math.pow(u**4+v**4,-.25);
  return new T.Vector2(a*u*scale,b*v*scale);
 });
 for(const [x,z] of fittings.opal.centres){
  function casing(a,b,y,h,tone,inward=false){
   const g=new T.CylinderGeometry(1,1,h,16,1,true);
   const p=g.attributes.position;
   for(let j=0;j<p.count;j++){
    const u=p.getX(j),v=p.getZ(j);
    const scale=Math.pow(u**4+v**4,-.25);
    p.setX(j,(inward?-a:a)*u*scale);p.setZ(j,b*v*scale);
   }
   add(g,x,y,z,tone);
  }
  const lip=new T.Shape(shape(1.833,.767));
  lip.holes.push(new T.Path(shape(1.639,.549)));
  add(new T.ShapeGeometry(lip).rotateX(Math.PI/2),x,3.112,z,'ink');
  casing(1.833,.767,3.25,.276,'ocean');
  casing(1.64,.549,3.228,.236,'clay',true);
  casing(1.835,.771,3.162,.047,'ink');
  for(const s of [-1,1]){
   box(x+s*.872,3.211,z,.057,.095,1.138,'ink');
   box(x+s*.872,3.193,z,.04,.04,1.511,'oak');
   for(const d of [-1,1])box(x+s*.872,3.192,z+d*.745,.236,.214,.184,'key',.025,true);
  }
 }
 // Double-faced clock hung by two clevises from the aisle socket.
 const {x,y,z,radius}=hallClock;
 for(const s of [-1,1]){
  box(x,2.989,z+s*.594,.157,.359,.104,'ocean',.019,true);
  box(x,3.105,z+s*.63,.277,.166,.357,'ink',.022,true);
  pipe([x-.124,y,z+s*.548],[x+.124,y,z+s*.548],.101,'ink');
  pipe([x-.139,y,z+s*.548],[x+.139,y,z+s*.548],.054,'clay');
 }
 const belt=(a,w,tone)=>add(new T.CylinderGeometry(a,a,w,48,1,true).rotateZ(Math.PI*.5),x,y,z,tone);
 belt(radius,.372,'ink');
 belt(radius+.006,.094,'ocean');
 for(const s of [-1,1]){
  const yaw=s*Math.PI*.5;
  add(new T.RingGeometry(.429,radius,48).rotateY(yaw),x+s*.186,y,z,'ink');
  add(new T.RingGeometry(.434,.457,48).rotateY(yaw),x+s*.19,y,z,'oak');
  add(new T.CircleGeometry(.437,48).rotateY(yaw),x+s*.184,y,z,null,false,null,[0,0,2048,2048*2/3]);
 }
}

// Paired stone panels have a 6 mm cutback on each side. At a low
// angle those slits expose the lower deck in single-pixel fragments.
// Butt only full opposing edges of the ivory facing, across batches.
// Preserve the actual cuts around seats and the edge of the shell.
function buttStone(patches,tolerance=0){
 for(const axis of [0,2]){
  const spans=new Map(),joints=new Map();
  for(const [a,indices] of patches)for(const i of indices){
   const key=Math.round(a.getComponent(i,axis)*10000);
   const u=a.getComponent(i,2-axis),s=spans.get(key);
   if(!s)spans.set(key,[u,u]);
   else{s[0]=Math.min(s[0],u);s[1]=Math.max(s[1],u)}
  }
  for(const [k,[a,b]] of spans){
   // Tenths of a millimetre. The transverse strips in the passage
   // are cut from the master panel at a slightly different scale.
   for(let l=k+120-tolerance;l<=k+120+tolerance;l++){
    const other=spans.get(l);
    if(!other||Math.min(b,other[1])-Math.max(a,other[0])<.15)continue;
    const join=(k+l)/20000;
    joints.set(k,join);joints.set(l,join);break;
   }
  }
  for(const [a,indices] of patches)for(const i of indices){
   const join=joints.get(Math.round(a.getComponent(i,axis)*10000));
   if(join!==undefined)a.setComponent(i,axis,join);
  }
 }
}

// The passage refit shifts the partition away from the hall, but
// deliberately leaves the two liner fields in place. Their old sill
// is now visible. Match the passenger-side height there, then close
// just the exposed transverse cuts in the adjoining deck and soffit.
// Work on the owner's planar finish only, never glazing or collision.
function matchTransom(g,row,level,moved){
 if(row.patchOwner!=='d02-launch-d-02|shell')return;
 const a=g.attributes.position,ix=g.index;
 for(let t=3*row.start;t<3*(row.start+row.count);t+=3){
  const i=ix.getX(t),j=ix.getX(t+1),k=ix.getX(t+2);
  const h=a.getY(i)-level,floor=h<1;
  if(Math.abs(h-(floor?.027:3.318))>.0021)continue;
  const target=floor?.025:3.32;
  // One of the other triangles may have joined the street already.
  if(Math.abs(a.getY(j)-a.getY(i))>.0021||Math.abs(a.getY(k)-a.getY(i))>.0021)continue;
  for(let u=t;u<t+3;u++){
   const id=ix.getX(u),z=a.getZ(id);
   if(Math.abs(z+29.72)<.0002)a.setY(id,level+target);
   else if(floor&&Math.abs(z+29.1266)<.0072)a.setZ(id,-29.1266);
   else if(!floor&&Math.abs(z+28.839)<.0038)a.setZ(id,-28.839);
   else continue;
   moved.add(id);
  }
 }
}

// The first material pass places the original trail at +22 mm. The
// current arrival parquet tops out at +31 mm. Bring just the ground
// ink up to the surface. Keep its UVs, plan, colour and the platform
// and bridge marks as authored. Do this before the low decks batch.
export function registerTrail(band,level,soffit){
 const patches=[],passage=[],refresh=[];
 let count=0;
 for(const part of [band,soffit])for(const o of part?.children||[]){
  const g=o.geometry,rs=g?.userData.preparedRanges;
  if(!rs||!g.index||o.isInstancedMesh)continue;
  const moved=new Set();
  for(const r of rs){
   const a=g.attributes.position;
   if(part===soffit){
    if(r.name?.startsWith('D02_Liner_'))matchTransom(g,r,level,moved);
    continue;
   }
   if(r.name==='Arrival_Liner_guide_deck'){
    const ids=new Set();
    for(let j=3*r.start;j<3*(r.start+r.count);j++){
     const i=g.index.getX(j);
     if(Math.abs(a.getY(i)-level-.025)<.0005)ids.add(i);
    }
    if(ids.size){patches.push([a,ids]);for(const i of ids)moved.add(i)}
   }
   // The arrival pavement continues across the passenger passage on
   // the far side of the glass. Its sections are in the liner batch.
   // The 12 mm visible cuts show the backing slab through the glass
   // as little changes of depth between successive pixels.
   if(/^D02_Liner_-(3|4|5)_-(1|2)_0$/.test(r.name)){
    matchTransom(g,r,level,moved);
    const ids=new Set();
    for(let j=3*r.start;j<3*(r.start+r.count);j++){
     const i=g.index.getX(j);
     // Carry the longitudinal butt joints through the old sill too.
     if(moved.has(i)){ids.add(i);continue}
     if(Math.abs(a.getY(i)-level-.025)>.0004)continue;
     const z=a.getZ(i);
     if(z< -35.518||z> -29.719)continue;
     const x=a.getX(i);
     if(x>= -141&&x<= -89)ids.add(i);
    }
    if(ids.size){passage.push([a,ids]);for(const i of ids)moved.add(i)}
   }
   if(r.name!=='Atrium_paw_decal')continue;
   for(let j=3*r.start;j<3*(r.start+r.count);j++){
    const i=g.index.getX(j);
    if(Math.abs(a.getY(i)-level-.022)>.0005)continue;
    a.setY(i,level+.034);
    moved.add(i);count++;
   }
  }
  if(moved.size)refresh.push([g,moved]);
 }
 buttStone(patches);
 buttStone(passage,4);
 // Several batches index the same ship-sized position array.
 // Keep their tight culling bounds. Scanning all vertices here
 // would give each batch the bounds of the entire deck.
 const p=new T.Vector3();
 for(const [g,moved] of refresh){
  const a=g.attributes.position;
  a.needsUpdate=true;
  for(const i of moved){
   p.fromBufferAttribute(a,i);
   g.boundingBox?.expandByPoint(p);
   g.boundingSphere?.expandByPoint(p);
  }
 }
 return count;
}

// Follow the fig through the actual two openings. The roots, the
// lower steps and the trunk below the return are in throughOculus.
// Above the lip use the paths of the real wood. Group the leaves by
// branch end, rather than projecting hundreds of individual cards.
function concourseCasts(kit){
 const key=roomKeys.arrival;
 const [dx,dz]=key.ray;
 const cast=castSheet(key,kit,{...key,lift:.036});
 const {centre:[cx,cz],lip,sky,mullions,sash,spine}=gardenWell;
 const screens=[lip,sky].map(([h,x,z])=>
  Array.from({length:48},(_,i)=>{
   const t=i*Math.PI/24,a=Math.cos(t)/x,b=Math.sin(t)/z;
   return ([u,v])=>1-a*(u-cx-h*dx)-b*(v-cz-h*dz);
  }));
 function through(p){
  for(const screen of screens)for(const inside of screen){
   if(p.every(v=>inside(v)>=0))continue;
   p=crop(p,inside);if(p.length<3)return;
  }
  cast.print(p);
 }
 // The lit oval is interrupted by the same glazing bars you see
 // through the leaves. Clip the shadow, not just the pool.
 const [height,rx,rz]=sky;
 function channel(x,z,w,d){
  const u=cx+x+height*dx,v=cz+z+height*dz;
  through([[u-w,v-d],[u+w,v-d],[u+w,v+d],[u-w,v+d]]);
 }
 for(const x of mullions)for(const side of [-1,1])channel(side*x,0,sash,rz);
 channel(0,0,rx,spine);
 const project=([u,h,v])=>[-117.5+u+h*dx,-50.31751+v+h*dz];
 function arm(path){
  for(let j=1;j<path.length;j++){
   const [x,z]=project(path[j-1]),[u,v]=project(path[j]);
   const length=Math.hypot(u-x,v-z),a=(v-z)/length,b=(x-u)/length;
   const l=path[j-1][3],r=path[j][3];
   through([[x+l*a,z+l*b],[u+r*a,v+r*b],[u-r*a,v-r*b],[x-l*a,z-l*b]]);
  }
 }
 arm([[0,3.17,0,.391],...figLeader.slice(4)]);
 for(const path of figLimbs){
  arm(path);
  const end=path.at(-1),fork=path.at(-2);
  const [u,v]=project(end),[a,b]=project(fork);
  const angle=Math.atan2(v-b,u-a),c=Math.cos(angle),s=Math.sin(angle);
  // Group each spray into a few folded leaf masses. Each starts
  // on the actual sweep, opening out along the direction of light.
  const run=Math.min(1,Math.hypot(v-b,u-a));
  const drift=.37*Math.sin(4.38*angle);
  for(const [h,w,l,d,root] of [[1.24,.06+drift,.30,.03,-.67],[.53,.94-drift,.335,.1,-.54],
                             [.48,-.67+drift,.33,-.075,-.71],[-.54,.71+drift,.235,.15,-.88],
                             [-.57,-.51-drift,.27,-.04,-.94]]){
   const q=Math.hypot(h,w);
   through([[0,0],[.22,-.87],[.54,-1],[.86,-.57],[1.10,d],[.82,.44],[.55,.86],[.17,.81]].map(([t,e])=>{
    const i=t*h-w*e*l/q,k=t*w+h*e*l/q;
    return [u+c*root*run+1.18*(c*i-s*k),v+s*root*run+s*i+c*k];
   }));
  }
 }
 // Last ledge and the short plank to the gallery.
 const [x,z]=project([0,4,1.15]);
 through(Array.from({length:20},(_,i)=>[x+.65*Math.cos(i*Math.PI/10),z+.65*Math.sin(i*Math.PI/10)]));
 const end=lip[2]*Math.sqrt(1-(.9/lip[1])**2)+.03-3.35;
 through([[x-.60,z],[x+.60,z],[x+.60,z+end],[x-.60,z+end]]);
 // The notice and its single stem stand on the inside trim.
 cast.block(-119.768,-52.431,.084,.084,1.29);
 cast.block(-119.768,-52.431,.079,1.43,1.737,1.263);
}

// The concourse takes its section from the actual oval in the deck.
// The white enamel curls up to meet the underside of the cut. The
// outside of that same profile becomes the stop for the bay ribs.
function galleryLip({add,box}){
 const {centre:[cx,cz],lip:[,rx,rz]}=gardenWell;
 const steps=96;
 function at(t,offset){
  const u=Math.cos(t),v=Math.sin(t),a=u/rx,b=v/rz,l=Math.hypot(a,b);
  return [rx*u+offset*a/l,rz*v+offset*b/l];
 }
 // Assume a visitor both below and above. Index the inner and outer
 // cheeks with opposite windings to leave the aperture unobstructed.
 function course(inset,h,end,k,tone){
  const vertices=[],tri=[];
  // The triple opal takes the west joint, just under the fold.
  const shoe=(x,h)=>Math.max(h,3.279-1.5*Math.max(0,cx+x-(portal.x+portal.halfX+.12)));
  for(let j=0;j<=steps;j++){
   const t=2*Math.PI*j/steps,[x,z]=at(t,inset),[a,b]=at(t,end);
   const i=vertices.length/3;
   vertices.push(x,shoe(x,h),z,a,shoe(a,k),b);
   if(j)tri.push(i-2,i-1,i+1,i-2,i+1,i);
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  g.setIndex(tri);g.computeVertexNormals();
  add(g,cx,0,cz,tone,'flat');
 }
 course(0,3.32,0,3.128,'pine');
 course(0,3.128,.055,3.078,'key');
 course(.055,3.078,.166,3.078,'oak');
 course(.166,3.078,.228,3.094,'walnut');
 course(.228,3.094,.552,3.208,'paper');
 course(.552,3.208,.599,3.208,'ocean');
 course(.599,3.208,.599,3.345,'vapour');
 // Radial keys, like the clock, catch both sides of the fold.
 for(let i=0;i<12;i++){
  if(i===6)continue;
  const a=i*Math.PI/6,[x,z]=at(a,.304);
  const yaw=-Math.atan2(Math.sin(a)/rz,Math.cos(a)/rx);
  const q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
  const hook=(u,h,w,d,tone)=>{
   const p=new T.Vector3(u,0,0).applyQuaternion(q);
   box(cx+x+p.x,h,cz+z+p.z,w,.079,d,tone,0,true,q);
  };
  const cardinal=i%3===0;
  hook(.006,3.099,.592,cardinal?.317:.161,'ink');
  hook(-.044,3.059,cardinal?.449:.231,cardinal?.235:.098,cardinal?'oak':'clay');
 }
}

// Nine native slit lenses among the larger opals. These are the
// full stamped bays, in the same coordinate system as the aisle.
function concourseSlots({box,add},colliders,origin){
 const poses=[];
 for(const [i,j] of [[1,-1],[2,2],[6,-4],[6,2],[9,-1],[10,-4],[10,2],[11,-1],[12,-2]]){
  const x=-141+(i-.5)*4.285,z=-54.41751+j*4.65;
  for(const s of [-1,1]){
   box(x,3.277,z+s*.178,2.087,.16,.105,'ink');
   box(x,3.207,z+s*.193,1.784,.044,.059,'oak');
   box(x+s*.965,3.252,z,.198,.232,.496,'pine',.043,true);
  }
  poses.push([x,origin+3.136,z]);
  // The opal steps below the ceiling skin and into the socket.
  add(new T.BoxGeometry(1.784,.089,.26),x,3.256,z,'opal','flat');
 }
 fixtureStops(colliders,'Arrival_slot',poses);
}

function galleryStops(colliders,origin){
 // Short, equal-length chords follow the return under the cutout.
 // Nothing crosses the jump from the upper tree to the garden.
 const {centre:[x,z],lip:[,rx,rz]}=gardenWell;
 const rim=new T.EllipseCurve(x,z,rx+.30,rz+.30).getSpacedPoints(56);
 const poses=rim.slice(1).map((b,i)=>{
  const a=rim[i],m=a.clone().lerp(b,.5);
  const sill=m.x<portal.x+portal.halfX+.14?3.152:3.020;
  return [m.x,origin+sill,m.y,0,-Math.atan2(b.y-a.y,b.x-a.x)];
 });
 fixtureStops(colliders,'Arrival_lip',poses);
}


// At the lip of the opening into garden A. The board hangs immediately
// below the middle leaf. The long end shoes meet the intact liner.
export function welcomeRail(layout,colliders,baked){
 const room=layout.rooms.find(r=>r.id==='d02-arrival-1');
 const kit=albumKit(room.y,stationDial());
 // Street and soffit are delivered on adjacent prepared bands.
 registerTrail(baked?.bands.get(1),room.y,baked?.bands.get(2));
 concourseLamps(kit);
 galleryLip(kit);
 galleryStops(colliders,room.y);
 concourseSlots(kit,colliders,room.y);
 transferCart(kit,colliders,room.y);
 concourseCasts(kit);
 fixtureStops(colliders,'Arrival_opals',fittings.opal.centres.map(([x,z])=>[x,room.y+3.107,z]));
 fixtureStops(colliders,'Arrival_clock',[[hallClock.x,room.y+hallClock.y-hallClock.radius,hallClock.z]]);
 const {box,add,finish}=kit;
 const {x,y,z,halfX:w,halfZ:d,split,web}=portal;
 // Let the three leaves share the garden's oval. The webs end
 // just inside the retaining ring, at the chord of that leaf.
 box(x,y+.085,z,2*w+.29,.134,2*d+.46,'mist',.04,true);
 const disc=(g,h,tone)=>add(g.scale(w,d,1).rotateX(Math.PI/2),x,h,z,tone,'flat');
 disc(new T.CircleGeometry(1,64),y,'opal');
 disc(new T.RingGeometry(1,1.041,64),y,'ink');
 const chord=2*w*Math.sqrt(1-(split/d)**2);
 for(const s of [-1,1]){
  box(x,y,z+s*split,chord+.059,.039,web,'ink');
  box(x,y+.019,z+s*(d+.16),2*w+.43,.151,.32,'ocean',.031,true);
  box(x,y-.06,z+s*(d+.16),1.29,.031,.123,'teal');
 }
 fixtureStops(colliders,'Arrival_transom',[[x,room.y+y-.076,z]]);
 const mesh=finish();mesh.name='Welcome / triple opal';
 return mesh;
}
