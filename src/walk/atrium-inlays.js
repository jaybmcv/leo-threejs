import crowns from './atrium-crowns.json' with {type:'json'};
import {paint} from '../album.js';
import {castClock} from './atrium-clock.js';
import {roomKeys,avenueLamp,avenueJoint,landingOpal} from './light-sources.js';
import {ATRIUM_SIGNATURE_TREES,ATRIUM_BOULEVARD_TREES,ATRIUM_GARDEN_POCKETS} from '../plan/atrium-v2.js';
import * as T from 'three';
import {walkCanvas} from './canvas.js';
import {pathLights} from './atrium-meadow.js';
import {WELCOME_COURT} from '../v2/atrium-lobby-park.js';

const tau=2*Math.PI;
function canvas(w,h=w){
 const c=walkCanvas();c.width=w;c.height=h;return c.getContext('2d');
}
function map(g,name,repeat=false){
 const t=new T.CanvasTexture(g.canvas);t.name='Atrium / '+name;
 if(repeat)t.wrapS=t.wrapT=T.RepeatWrapping;
 t.anisotropy=8;t.colorSpace=T.SRGBColorSpace;return t;
}
function seeded(seed){return ()=>{seed=(Math.imul(1664525,seed)+1013904223)>>>0;return seed/4294967296;};}

// An enamel cartouche. All the fine radial strokes are mip-filtered together.
export function compass(flat=false){
 const g=canvas(1024),rand=seeded(8902);g.translate(512,512);
 const ring=(r,w,c)=>{g.beginPath();g.arc(0,0,r,0,tau);g.lineWidth=w;g.strokeStyle=c;g.stroke();};
 const path=(pts,c)=>{g.beginPath();for(const p of pts)g.lineTo(...p);g.closePath();g.fillStyle=c;g.fill();};
 if(!flat){
  const blue=g.createRadialGradient(-145,-200,10,0,0,415);
  blue.addColorStop(0,'#335468');blue.addColorStop(1,'#122736');
  g.fillStyle=blue;g.beginPath();g.arc(0,0,395,0,tau);g.fill();
  for(let i=0;i<6000;i++){
   const x=rand()*780-390,y=rand()*780-390;if(x*x+y*y<391**2){g.fillStyle='rgba(255,242,192,.08)';g.fillRect(x,y,1+rand()*2,1);}
  }
 }else{
  g.fillStyle=paint.ocean;g.beginPath();g.arc(0,0,395,0,tau);g.fill();
 }
 const gold='#ecbf70',high='#ffdf9a',low='#a87437';
 for(const [r,w,c] of [[493,5,low],[488,4,high],[449,4,gold],[391,10,low],[392,5,high],[370,2,gold],[266,2,low],[180,2,gold],[87,5,low]])ring(r,w,c);
 for(let i=0;i<96;i++){
  g.save();g.rotate(tau*i/96);
  const major=i%12===0,mid=i%3===0;
  g.fillStyle=major?high:gold;g.fillRect(mid?-2:-1,mid?328:348,mid?4:2,mid?35:16);
  if(major){
   path([[0,413],[10,448],[0,487],[-10,448]],gold);
   path([[0,413],[10,448],[0,487]],low);
   g.fillStyle=high;g.beginPath();g.arc(0,448,4,0,tau);g.fill();
  }
  g.restore();
 }
 for(const [n,l,w] of [[8,196,25],[4,268,41],[4,380,63]])for(let i=0;i<n;i++){
  g.save();g.rotate(tau*(i+(l===380?0:.5))/n);
  path([[0,l+6],[-w-5,52],[0,0],[w+5,52]],'#4c321a');
  path([[0,l],[-w,52],[0,0]],high);path([[0,l],[w,52],[0,0]],low);
  path([[0,l],[0,l-35],[w-6,54],[w,52]],gold);g.restore();
 }
 ring(37,9,gold);ring(25,16,'#152d37');ring(9,18,high);
 return map(g,'eight point compass');
}

// A single floor-only print for Deck 6. Red selects the floor inside the
// surveyed void. Green stores signed distance to each silhouette, so a
// long cast at the walker's feet has a ruled edge even at eight texels/m.
// Empty floors need no new geometry, depth prepass or per-frame painting.
export function plazaLightField(d,parts,clock,keyLight){
 const {texture,cast}=plazaPlate(d,clock,keyLight);
 cast(parts);
 return texture;
}

// Red holds the outline and cut of the architectural lights. Contacts
// contribute only to green by a maximum, so the two passes commute.
// Phones can show the actual paving during a jump straight from boarding,
// then add the tree and furniture silhouettes to the same texture.
export function plazaPlate(d,clock,keyLight){
 const W=2048,H=1024,scale=8,mask=canvas(W,H);
 mask.scale(scale,scale);mask.translate(128,64);
 mask.beginPath();for(const p of d.atrium.outline)mask.lineTo(...p);mask.closePath();mask.fill();
 const plan=mask.getImageData(0,0,W,H).data;
 const field=new Uint8Array(W*H*2);
 const [dx,dz]=roomKeys.promenade.ray;
 // The red band already carries the deck mask. Subdivide the inside
 // values into ambient stock (160) and a cut of light (255). Their
 // signed boundary is independent of the casters in green.
 const slot=keyLight?.opal;
 for(let i=0;i<W*H;i++)field[i*2]=slot?plan[i*4+3]*.63:plan[i*4+3];
 if(slot){
  // One continuous cut along the avenue. The diffuser sets its width,
  // the physical ends of the sill its length. It stops at the lifts.
  const h=slot.y-d.y,half=h*avenueLamp.spread,w=slot.width*.5;
  write(slot.x+dx*h,slot.z+dz*h,w,half,(p,q)=>
   Math.min(half-Math.abs(q),w-Math.abs(p)),true);
 }
 // A projected box is the intersection of three strips. Two run along its
 // footprint and the last joins the corners along the light's direction.
 function box(x,z,y,w,h,depth,yaw=0,crossing=false){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  x+=dx*y;z+=dz*y;
  const u=dx*c-dz*s,v=dx*s+dz*c;
  const inv=1/Math.hypot(u,v),a=w*.5,b=depth*.5;
  const halfX=a+Math.abs(u*h*.5),halfZ=b+Math.abs(v*h*.5);
  const side=(a*Math.abs(v)+b*Math.abs(u))*inv;
  const du=Math.abs(c*a)+Math.abs(s*b)+Math.abs(dx*h*.5);
  const dv=Math.abs(s*a)+Math.abs(c*b)+Math.abs(dz*h*.5);
  write(x,z,du,dv,(p,q)=>{
   const X=c*p-s*q,Z=s*p+c*q;
   return Math.min(halfX-Math.abs(X),halfZ-Math.abs(Z),side-Math.abs(v*X-u*Z)*inv);
  },false,crossing);
 }
 function disc(x,z,y,r){
  write(x+y*dx,z+y*dz,r,r,(p,q)=>r-Math.sqrt(p*p+q*q));
 }
 function write(x,z,w,h,distance,lit=false,crossing=false){
  const l=Math.max(0,Math.floor((128+x-w)*scale)-2),r=Math.min(W,Math.ceil((128+x+w)*scale)+2);
  const t=Math.max(0,Math.floor((64+z-h)*scale)-2),b=Math.min(H,Math.ceil((64+z+h)*scale)+2);
  for(let j=t;j<b;j++)for(let i=l;i<r;i++){
   const k=(j*W+i)*2+(lit?0:1);
   if(field[k]===255||lit&&!field[k])continue;
   let sd=distance((i+.5)/scale-128-x,(j+.5)/scale-64-z);
   // A high landing can interrupt the slot, never lay a second
   // dark field outside it. Contact casts remain on the entire slab.
   if(crossing)sd=Math.min(sd,(field[k-1]-207.5)/(scale*27));
   const value=Math.round(lit?207.5+scale*27*sd:127.5+scale*88*sd);
   if(value>field[k])field[k]=Math.min(255,value);
  }
 }
 function limb(x,z,endX,endZ,w){
  const u=endX-x,v=endZ-z,q=Math.max(.001,u*u+v*v);
  write(x+.5*u,z+.5*v,.5*Math.abs(u)+w,.5*Math.abs(v)+w,(a,b)=>{
   const t=Math.max(-.5,Math.min(.5,(a*u+b*v)/q));
   return w*(1.-.51*t)-Math.hypot(a-u*t,b-v*t);
  });
 }
 function crown(x,z,profile){
  const [,,u,v,radii]=profile;
  const size=Math.max(...radii)*.02,n=radii.length;
  write(x+u*.01,z+v*.01,size,size,(p,q)=>{
   const f=(Math.atan2(q,p)/tau+1)*n,i=Math.floor(f);
   const r=(radii[i%n]*(1-(f-i))+radii[(i+1)%n]*(f-i))*.02;
   return r-Math.hypot(p,q);
  });
 }
 function tree(x,z,h,r,hero){
  const profile=!hero&&crowns.profiles.find(p=>Math.abs(p[0]-x)<.025&&Math.abs(p[1]-z)<.025);
  // Same fork and main branch bearings as the geometry in atrium-gardens.
  // Join each group of leaves to a fork. Small gaps are left between tips.
  const fork=hero?h*.42:2.3;
  const random=seeded(hero?hero.seed*977:Math.round(x*31+z*17));
  if(hero)for(let j=0;j<10;j++)random(); // five low roots
  const n=hero?4+Math.floor(random()*2):3;
  box(x,z,fork*.5,.44,fork,.44);
  for(let i=0;i<n;i++){
   const a=i*tau/n+random()*(hero?.6:1);
   const reach=hero?r*(.55+random()*.25):1.1;
   const y=hero?h*(.68+random()*.14):h-.9;
   const u=x+reach*Math.cos(a),v=z+reach*Math.sin(a);
   limb(x+dx*fork,z+dz*fork,u+dx*y,v+dz*y,hero?.184:.119);
   if(!profile)disc(u,v,y,r*(hero?.46:.441));
  }
  if(profile)return crown(x,z,profile);
  const a=x*.703+z*.273;
  disc(x,z,h*.76,r*.677);
  for(let i=0;i<7;i++){
   const angle=a+i*tau/7,c=Math.cos(angle),s=Math.sin(angle);
   disc(x+c*r*.61,z+s*r*.57,h*(.79+.053*Math.cos(a+angle)),r*(.34+.081*s));
  }
 }
 // First opaque crossing below the light cuts the avenue at the
 // lift. The chart and its two wings are separate real plates.
 if(slot)for(const {y,nose,back,left,right,wings} of keyLight.bridges){
  if(y>=slot.y)continue;
  const h=y-d.y-.18;
  box((nose+back)*.5,(left+right)*.5,h,back-nose,.36,right-left,0,true);
  for(const {a,b,s,start,stop} of wings)box((a+b)*.5,s*(start+stop)*.5,h,b-a,.36,stop-start,0,true);
 }
 // Each opaque clamp takes a matching diagonal bite out of the
 // slot. The throw widens along z, retaining the true sweep on x.
 if(slot?.joint){
  const {first,pitch}=slot.joint;
  const drop=slot.y-d.y,spread=drop*avenueLamp.spread;
  const {width,skew}=avenueJoint,half=width*.5;
  for(let at=first;at<slot.x+slot.width*.5;at+=pitch){
   write(at+dx*drop,slot.z+dz*drop,skew+half,spread,
    (p,q)=>Math.min(spread-Math.abs(q),half-Math.abs(p+skew*q/spread)),false,true);
  }
 }
 // The first landing is beyond the long lamp's reach. The chart
 // throws from below the bridge. The crossing clips only the upper
 // beam. Both casts have the same direction, down to the brass rim.
 if(keyLight?.bridges){
  const opal=landingOpal(keyLight.bridges);
  if(opal){
   const {x,z,y,reach,span,mitre}=opal,h=y-d.y;
   write(x+dx*h,z+dz*h,reach,span,(p,q)=>{
    const s=reach-Math.abs(p),t=span-Math.abs(q);
    return Math.min(s,t,(s+t-mitre)*.7071);
   },true);
  }
 }
 // The five projecting cabin wings rise from the market court to the
 // first open gallery. Join the two cheeks across their corridor into
 // one foot. Keep the portside water, meadow and play area untouched.
 if(keyLight?.wings){
  const ends=new Map();
  for(const c of keyLight.wings){
   if(c.deck!==d.number||c.row!=='wing'||c.view!=='atrium'||c.z<=0)continue;
   let e=ends.get(c.corridor);
   if(!e)ends.set(c.corridor,e={lo:Infinity,hi:-Infinity,z:0});
   for(const [x,z] of c.polygon){
    e.lo=Math.min(e.lo,x);e.hi=Math.max(e.hi,x);e.z=Math.max(e.z,z);
   }
  }
  for(const {lo,hi,z} of ends.values()){
   let lip=z;
   for(const [x,v] of d.atrium.outline)if(v>0&&x>=lo&&x<=hi)lip=Math.min(lip,v);
   if(z<=lip)continue;
   const h=keyLight.gallery-d.y;
   box(.5*(lo+hi),.5*(lip+z),.5*h,hi-lo,h,z-lip);
  }
 }
 if(clock)castClock(clock,d.y,roomKeys.promenade.ray,write,box);
 for(const [x,z] of pathLights())box(x,z,.27,.2,.54,.2);
 const {x,z}=WELCOME_COURT;
 for(let i=0;i<4;i++){
  const a=tau*(i+.5)/4,lx=x+5.3*Math.cos(a),lz=z+5.3*Math.sin(a);
  box(lx,lz,1.81,.19,3.62,.19);
  disc(lx,lz,3.79,.32);
 }
 const t=new T.DataTexture(field,W,H,T.RGFormat);
 t.name='Atrium / cornice cast';
 t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;
 t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;
 function cast(parts){
  for(const p of parts){
   const [x,Y,z]=p.at,[w,h,depth]=p.size,y=Y-d.y;
   if(p.part==='p6_tree_trunk'){
    const hero=ATRIUM_SIGNATURE_TREES.find(t=>Math.hypot(t.x-x,t.z-z)<.12);
    const grove=ATRIUM_BOULEVARD_TREES.find(t=>Math.hypot(t.x-x,t.z-z)<.12)||
     ATRIUM_GARDEN_POCKETS.find(t=>Math.abs(t.z-1.1-z)<.12&&(Math.abs(t.x-x)<.12||Math.abs(t.x-3.5-x)<.12));
    tree(x,z,hero?.height??grove?.canopyHeight??4.4,hero?hero.spread*.91:2.1,hero);
   }else if(/^(?:garden_planter|seat_cushion|seat_back|seat_pedestal|sofa_plinth|counter_body|kitchen_base|community_table|counter_top|p6_exhibition_plinth|p6_exhibition_panel|p6_reflection_seat_base|p6_reflection_seat_back|p6_reflection_low_table|p6_reflection_planter|table_pedestal|table_top|p6_stall_post|p6_stall_canopy|directory_base|directory_stem|plant_pot|p6_welcome_desk_collider|p6_sign_post|p6_lake_sign_post|sign|p6_reflection_lamp_diffuser|p6_reflection_lamp_stem)$/.test(p.part)){
    box(x,z,y,w,h,depth,p.yaw);
    if(p.part==='p6_reflection_lamp_stem'&&x===6){
     // The quay map shares this support.
     box(x,z,1.098,.101,.42,.092);
     box(x,z,1.575,.117,.59,1.18);
    }
   }
  }
  t.needsUpdate=true;
 }
 return {texture:t,cast};
}
