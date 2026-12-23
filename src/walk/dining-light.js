import {carryPlace,coatPlace,joinPlaces,windowPlaces,leaves,wing,leaf,across} from '../plan/dining-places.js';
import * as T from 'three';
import {bevelBox} from './ship-fixture-geometry.js';
import {crop,castSheet} from './cast-sheet.js';
import {passTop,passStop,passLight,fittings,peelRadius,galley,galleyEnd,dinnerX,dinnerZ,roomKeys} from './light-sources.js';

// Two stacks at the ends of the 39.1 m bar in area-finish.
export const china={pitch:.02,count:8,radius:.132,end:19.37};

// The serving glass, its two-part bracket and their projections all
// meet the rear rebate. Only the tray return carries the taller post.
export const guard={end:1.886,back:.496,y:1.997,h:.072,foot:.9635,lip:2.0965,top:2.807};

// A reading blade hung across the queue. Mounted at the back lip,
// clear of the guard brackets and out of the bakery reflector.
export const breadBlade={
 dx:-12.18,dz:1.03,y:2.371,w:1.219,h:.49,depth:.091,
 get size(){return [this.depth,this.h,this.w];}
};

// The packet goes on the aisle face of one green booth, between
// its two existing brass studs. The saddle, stop and shadow all
// follow the native seat screen, not a camera position.
export const lateOrder={
 offset:-.9,lower:.71,size:[.112,.806,.7],
 centre(x,z){return [x-wing.width/2-this.size[0]/2,z+this.offset];}
};


// This is the solid timber above the pass. Its camera guard also
// includes the cutout letters, which only project on the front.
export const passCrown={y:3.094,size:[39.26,.65,1.81]};

// All points in deck metres. The louvres above the tables aim along
// the same rays as the aft/starboard sun. Project each characteristic
// face once and merge it into the enamel draw. No shadow render pass.
const fall=roomKeys.dining.ray;
const project=([x,y,z])=>[x+fall[0]*y,z+fall[1]*y];
export function aperturePrint(w,y){
 // Intersect the outside pane and inside reveal in projection space.
 const cast=c=>c.map(([x,h,z])=>project([x,h-y,z]));
 let p=cast(w.corners);
 const q=cast(w.roomWallOpening.corners);
 const cross=([x,z],[u,v],[a,b])=>(u-x)*(b-z)-(v-z)*(a-x);
 const side=Math.sign(cross(...q));
 for(let i=0;i<4;i++)p=crop(p,a=>side*cross(q[i],q[(i+1)%4],a));
 return p;
}

// The legs, grip and open arch are separate silhouettes on the boards.
// The carry grip lets light through on the communal row. The backs of
// the side chairs narrow towards the rail.
function backShadow(sheet,at,carry,coat,turned){
 // On the turned booths the far wing folds behind the near one.
 // Use their common chord to avoid a crossing contour at the crown.
 const face=(u,h,d=.31)=>project(at(u,turned?.286:d,h));
 if(carry){
  const outline=[[-.364,.43],[-.364,1.014],[-.346,1.08],[-.303,1.114],[-.211,1.124],
   [.214,1.124],[.3,1.114],[.346,1.08],[.364,1.014],[.364,.43],
   [.137,.43],[.137,.822],[.086,.898],[0,.917],[-.086,.898],[-.137,.822],[-.137,.43]];
  // The two lips leave only the centre open at this angle.
  const slot=[[-.098,1.027],[-.074,1.003],[.074,1.003],[.098,1.027],[.074,1.051],[-.074,1.051]];
  sheet.perforated(outline.map(([u,h])=>face(u,h,.34)),[slot.map(([u,h])=>face(u,h))]);
 }else{
  // The welt turns down over the wings of the fan. Outline the
  // shoulders and the curved rail, leaving the passage for the tail.
  const rim=a=>face(.401*Math.sin(a),.798+.307*Math.cos(a)**.66,.025+.401*Math.cos(a));
  const along=[-1.4,-1,-.6,-.3,0,.3,.6,1,1.4];
  sheet.print([face(-.34,.41,.052),...along.map(rim),face(.34,.41,.052),
   face(.239,.45,.169),face(.211,.839,.262),face(.117,.922,.311),
   face(0,.955,.36),face(-.117,.922,.311),face(-.211,.839,.262),face(-.239,.45,.169)]);
 }
 if(coat)sheet.print([face(-.094,1.217,.241),face(.108,1.199,.352),face(.339,1.135,.404),
  face(.5,.77,.41),face(.481,.57,.47),face(.402,.393,.435),
  face(.184,.462,.39),face(.177,.692,.39),face(-.07,.834,.411),face(0,.996,.437),face(-.025,1.166,.415)]);
}

// Physical bar from areas.js. The dishes keep their original gaps and
// slot order from the buffet in area-finish.js. Clip the footprints
// to the worktop, leaving the boards on the far side alone.
function onThePass(print,cx,cz){
 const [dx,dz]=fall;
 const span=39.1/2,lip=.603,right=cx+span-.032;
 const first=cx-span+.45,length=2*(span-.45),last=Math.floor(length/.62);
 const stamp=path=>{
  const floor=crop(crop(path,q=>lip+q[1]-cz),q=>right-q[0]);
  if(floor.length>=3)print(floor,undefined,.981);
 };
 const point=(x,z,h)=>[x+dx*h,z+dz*h];
 const roll=(x,z,r,h,n=12)=>stamp(Array.from({length:n},(_,j)=>{
  const t=2*j*Math.PI/n;
  return point(x+r*Math.sin(t),z+r*Math.cos(t),h);
 }));
 const edge=(x,z,a,b,h)=>stamp([
   point(x-a,z-b,0),point(x-a,z-b,h),point(x+a,z-b,h),point(x+a,z+b,h),
   point(x+a,z+b,0),point(x-a,z+b,0)
 ]);
 // Each berry casts an ellipse. At the back lip of a plate the
 // shape drops 30 mm onto the worktop. Clip the upper landing to
 // the actual fourteen-sided plate instead of floating beyond it.
 const rakes=Array.from({length:14},(_,j)=>{
  const t=2*j*Math.PI/14,a=Math.cos(t),b=Math.sin(t),k=a*dx+b*dz;
  const scale=1/Math.sqrt(1+k*k);
  return [(a+k*dx)*scale,(b+k*dz)*scale];
 });
 const rim=Array.from({length:14},(_,i)=>{
  const t=2*Math.PI*(i+.5)/14;
  return [Math.sin(t),Math.cos(t)];
 });
 const z=cz-.15,contact=.24*Math.cos(Math.PI/14);
 function platter(i,x){
  roll(x,z,.24,.03,14);
  for(let j=0;j<7;j++){
   const a=i+j*.9,r=peelRadius*(j%3?.055:.07),offset=j?.13:0;
   const u=x+offset*Math.cos(a),v=z+offset*Math.sin(a);
   const foot=h=>rakes.map(([s,t])=>point(u+s*r,v+t*r,h));
   const h=j?.08:.12;
   stamp(foot(h));
   let plate=foot(h-.03);
   for(const [s,t] of rim){
    plate=crop(plate,([p,q])=>contact-(p-x)*s-(q-z)*t);
    if(plate.length<3)break;
   }
   if(plate.length>=3)print(plate,undefined,1.011);
  }
 }
 for(let i=0;i<=last;i++){
  const x=first+length*i/last;
  if([-15,-5,5,15].some(d=>Math.abs(x-cx-d)<1.25))continue;
  const course=i/last;
  if(course<.22){ // rim of salad bowl and a lower foot
   roll(x,z,.2,.1);roll(x,z,.159,.033);
  }else if(course<.44)edge(x,z,.25,.16,.03); // bread board
  else if(course<.66)platter(i,x);
  else if(i%3===1){
   roll(x,z,.2,.159,14);
   roll(x,z,.053,.013);
   const u=.033,v=.021;
   stamp([point(x-u,z-v,0),point(x+u,z+v,0),
    point(x+u,z+v,.155),point(x-u,z-v,.155)]);
  }else{
   edge(x,z,.24,.16,.021);
   // The icing throws beyond the shallow cupcake tray.
   for(const u of [-.15,0,.15]){
    for(const v of [-.08,.08]){
     roll(x+u,z+v,.046,.07,9);
     roll(x+u,z+v,.054,.10,9);
    }
   }
  }
 }
 for(const u of [-18,-6,6,12,18])edge(cx+u,cz+.481,.0415,.041,.47);
 for(const u of [-15,-8,8,15])for(const s of [-1,1])
  edge(cx+u+s*guard.end,cz+guard.back,.045,.049,.47);
 for(const x of [-15,-5,5,15])edge(cx+x,cz,1,.425,.47);
 // The foot, low shoulder and the loop of the water jug.
 const x=cx-length/last;
 roll(x,cz-.402,.108,.019);
 roll(x,cz-.402,.123,.069);
 stamp([[-.13,.112],[-.194,.155],[-.159,.152],[-.103,.108]]
  .map(([u,h])=>point(x+u,cz-.402,h)));
 stamp([[-.116,.002,.011],[-.114,-.036,.098],[.12,-.029,.092],[.108,.015,.009]]
  .map(([u,v,h])=>point(x+u,cz-.402+v,h)));
 for(const s of [-1,1]){
  const x=cx+s*china.end;
  for(const y of [.02,.075,china.count*china.pitch])roll(x,z,china.radius,y,24);
 }
}

// The screens at the booths block sunlight but are well behind the
// serving lamps. Keep only the opening left on the boards, subtracting
// the bar itself. Its lip shields the narrow strip nearest the feet.
function aperture(a,b,d){
 return [[-a+d,-b],[a-d,-b],[a,-b+d],[a,b-d],[a-d,b],[-a+d,b],[-a,b-d],[-a,-b+d]];
}
function passSpill(){
 const [a,b]=passLight(0),d=fittings.pastry.corner;
 const {end,centre,lip}=passStop();
 return fittings.pastry.centres.flatMap(([x,z])=>{
  const q=aperture(a,b,d).map(([u,v])=>[x+u,z+v]);
  return [crop(q,t=>centre-lip-t[1]),crop(q,t=>t[1]-centre-lip),
   crop(crop(crop(q,t=>t[0]-end),t=>t[1]-centre+lip),t=>centre+lip-t[1])].filter(v=>v.length>2);
 });
}

// The folded aluminium edge carries a single plane. Split that plane
// where the two reflectors open instead of laying a second shade on
// it. Even at the far end of the queue there's only one depth here.
function warmPass({box,add},cx,cz){
 const {height:y,half:[u,v]}=passTop,r=.022,width=2*u,depth=2*v;
 const rim=bevelBox(width,.079,depth,r);
 rim.setIndex(Array.from(rim.index.array).filter(i=>rim.attributes.normal.getY(i)<.999));
 add(rim,cx,y-.079/2,cz,'porcelain','flat');
 const [w]=passLight(y),top=depth/2-r,end=cx+width/2-r;
 const {centres,height,half,mitre}=fittings.pastry;
 const strip=(l,h,tone)=>add(new T.PlaneGeometry(h-l,2*top).rotateX(-Math.PI/2),(l+h)/2,y,cz,tone);
 // The counter intercepts the full depth of the cut at this height.
 // Its two mitres land past the fold. The last lens lights to the end.
 let start=cx-width/2+r;
 for(const [x] of centres){
  strip(start,x-w,'paper');
  start=Math.min(x+w,end);
  strip(x-w,start,'warmPool');
 }
 if(start<end)strip(start,end,'paper');
 // One folded return over the full line of plates. The posts rise
 // clear of the two lamps through the capping along its back edge.
 box(cx,height+.029,cz,39.154,.026,1.694,'linen',.009);
 box(cx,height+.042,cz+.854,39.136,.064,.069,'clay',.014);
 box(cx,height+.028,cz-.663,39.132,.048,.139,'ink');
 box(cx,height+.024,cz-.667,39.11,.048,.083,'chalk',0,'flat');
 for(const [x,z] of centres){
  const face=(margin,h,colour)=>{
   const a=half[0]+margin,b=half[1]+margin,d=mitre;
   const shape=new T.Shape(aperture(a,b,d).map(([u,v])=>new T.Vector2(u,v)));
   add(new T.ShapeGeometry(shape).rotateX(Math.PI/2),x,height+h,z,colour,'flat');
  };
  face(.087,.012,'walnut');
  face(.034,.006,'ochre');
  face(0,0,'opal');
 }
}

export function diningCasts(layout,room,kit,gallery=false){
 const {box}=kit;
 const [cx,,cz]=room.center;
 const key=roomKeys.dining;
 const sheet=castSheet(key,kit,gallery?{...key,spill:passSpill()}:key);
 const {print,top,block,oval}=sheet;
 // Only the strip between each pair of projected apertures is
 // occluded by a pier. White and shadow can't be painted on top of
 // each other in the MIN draw. Leave the boards visible in the light.
 const panes=layout.windows.filter(w=>w.roomId===room.id)
  .map(w=>aperturePrint(w,room.y)).filter(q=>q.length===4);
 if(gallery){
  warmPass(kit,cx,cz+15);
  // The shadow of the rolled rim falls across the next table bay.
  const bowl=fittings.tureen;
  const [[x,z]]=bowl.centres;
  oval(x,z,bowl.half[0]*1.101,bowl.half[1]*1.101,bowl.height+.457);
  panes.sort((a,b)=>a[1][0]-b[1][0]);
  for(let i=1;i<panes.length;i++){
   const a=panes[i-1],b=panes[i];
   print([a[0],a[3],b[2],b[1]]);
  }
 }else{
  print([[-1,60],[51,60],[51,68],[-1,68]],'lavender',.009);
  for(const q of panes)print(q,'chalk',.011);
 }
 block(cx,cz+15,39,1.18,.98);
 top(cx,cz+15,39.26,1.81,2.74);
 const blade=breadBlade;
 block(cx+blade.dx,cz+15+blade.dz,blade.depth,blade.w,blade.y+blade.h/2,blade.y-blade.h/2);
 for(const u of [-15,-8,8,15]){
  top(cx+u,cz+15,4.08,1.11,guard.y+guard.h/2);
  for(const t of [-1,1]){
   const height=u===-15&&t===1?guard.top:guard.lip;
   block(cx+u+t*guard.end,cz+15+guard.back,.09,.098,height,guard.foot);
  }
 }
 function supper(dx,dz,turned=false){
  const x=cx+dx,z=cz+dz;
  const place=(u,v)=>{const [a,b]=across(u,v,turned);return [x+a,z+b];};
  const size=(w,d)=>turned?[d,w]:[w,d];
  top(x,z,...size(3.52,1.67),.842);
  for(const k of [-1,1]){
   block(...place(k*1.29,0),...size(.18,1.19),.79);
   for(const s of [-1,1]){
    const [u,v]=place(k,s*1.25);
    top(u,v,...size(.64,.62),.5);
    if(gallery){
     const carry=carryPlace(dx,dz,k,s);
     const coat=s<0&&coatPlace(dinnerZ.indexOf(dz)*dinnerX.length+dinnerX.indexOf(dx))===k;
     backShadow(sheet,(a,b,h)=>{
      const [i,j]=place(k+s*a,s*(1.25+b));
      return [i,h,j];
     },carry,coat,turned);
    }else block(...place(k,s*1.534),...size(.707,.124),1.04,.43);
    for(const h of [-1,1])for(const j of [-1,1])block(u+h*.23,v+j*.22,.058,.058,.5);
   }
  }
 }
 for(const dx of dinnerX)for(const dz of dinnerZ)supper(dx,dz);
 if(gallery){
  for(const [dx,dz] of joinPlaces)supper(dx,dz);
  for(const [dx,dz] of leaves)top(cx+dx,cz+dz,leaf.width,leaf.depth,.852);
  for(const [dx,dz] of windowPlaces){
   supper(dx,dz,true);
   for(const s of [-1,1])block(cx+dx+s*wing.offset,cz+dz,wing.width,wing.depth,wing.height);
  }
 }
 // Continuous light boxes just above the opal rods. Their return fins
 // follow the keyed throw. Keep breaks between the light runs.
 for(const dx of [-21,-11,7,18]){
  const x=cx+dx;
  box(x,3.378,cz+2,1.02,.209,30,'ink',.031);
  box(x,3.272,cz+2,.78,.037,29.7,'chalk');
  for(let j=-12;j<=16;j+=2)box(x,3.243,cz+j,1.04,.112,.072,'walnut');

 }
 // Two runs of porcelain warming lamps, each fed from a single
 // spine. Clip the shades at the long axis with three retaining hoops.
 for(const x of galley.x){
  box(x,3.235,cz-2.98,.137,.113,22.59,'walnut',.018);
  // The pass end has a flush lens between the last table lamps.
  // It must leave the side cards and the room name visible together.
  const {z:end,height:h}=galleyEnd;
  box(x,h+.092,end,.804,.139,2.821,'walnut',.041,true);
  box(x,h+.045,end,.743,.062,2.687,'pewter',.016);
  box(x,h+.029,end,.641,.057,2.53,'opal',.026);
  for(const d of [-.91,0,.91])box(x,h+.023,end+d,.661,.065,.048,'plum');
  for(const z of galley.z){
   const h=galley.height;
   for(const t of [-1,1]){
    box(x,3.311,z+t*1.25,.099,.357,.115,'key');
    box(x,3.094,z+t*1.12,.253,.332,.121,'plum',.023);
    box(x+t*.34,h+.115,z,.047,.184,2.53,'claret',.017);
    box(x,h+.071,z+t*1.31,.77,.269,.182,'walnut',.056,true);
    box(x,h+.079,z+t*1.41,.34,.077,.023,'pewter');
   }
   box(x,h+.168,z,.653,.119,2.45,'roseClay',.031);
   box(x,h+.044,z,.668,.124,2.51,'opal',.049);
   for(const t of [-.91,0,.91])box(x,h+.028,z+t,.699,.158,.042,'plum',.022);
  }
 }
 onThePass(print,cx,cz+15);
 return {block,top,oval};
}
