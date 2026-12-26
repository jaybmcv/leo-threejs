import {screenEnd} from './suite-partitions.js';
import {registerKey,roomKeys} from './light-sources.js';

// The centre opening is centred on the existing inboard ceiling
// strip at local Z 12. It has one continuous throat over the three
// bed positions, with cut-outs at the partition returns.
registerKey('suite',-23.7,[-71,-19,-38,-4],[.42,-.93],
 'procedure rail',['beds','capsule controls','capsule crowns','carts','monitor units','bins','procedure partitions'],.028);

export const lampHeight=3.148;
const deck=.006;

// Describe the two end cheeks and the open sides of the carrier
// once. Faces and projected light therefore have the same mitres.
// All runs are convex and share their end stations.
export function railAperture(edge=0){
 const rows=[];
 let end=-20.24-edge,h=.62+edge;
 function span(x,nextH){
  rows.push([[end,12-h],[x,12-nextH],[x,12+nextH],[end,12+h]]);
  h=nextH;end=x;
 }
 for(const x of [-15,0,15]){
  span(x-4.78,1.367+edge);
  span(x+2.18,1.367+edge);
  span(x+3.227+(x===15?edge:0),.62+edge);
  if(x!==15)span(x+9.173,.62+edge);
 }
 return rows;
}

export function suiteFootprint(){
 const [a,b]=roomKeys.suite.ray,h=lampHeight-deck;
 return railAperture().map(run=>run.map(([x,z])=>[x+a*h,z+b*h]));
}

// Three pressed diffusers in each broad reach. Thin seals close
// against both edges of the glass. The pale dividing bars share
// the lit cavity. Mark the spring clip where the pane lifts out.
function diffuser({rect}){
 const seam=lampHeight-.005;
 function join(x){
  rect('ocean',x-.031,10.63,x+.031,13.37,seam);
  rect('flight',x-.019,10.63,x+.019,13.37,seam-.002);
  for(const s of [-1,1]){
   const z=12+s*1.34;
   rect('ink',x-.17,z-.144,x+.17,z+.144,seam-.003);
   rect('sky',x-.139,z-.122,x+.139,z+.122,seam-.004);
   rect('flight',x-.103,z-.082,x+.103,z+.082,seam-.006);
   rect('ocean',x-.059,z-.017,x+.059,z+.017,seam-.008);
  }
 }
 for(const x of [-15,0,15]){
  for(const dx of [-4.74,-2.45,-.15,2.14])join(x+dx);
  for(const z of [10.83,13.17]){
   rect('flight',x-4.74,z-.018,x+2.14,z+.018,seam+.001);
  }
 }
}

// A detachable carrier runs from each real arm mount back to its
// nearest strip at Z +/-6. The rotating stem ends below this work.
// The saddle closes over only 584 mm of the existing strip.
export function carriers(shop,bays){
 for(const [x,z] of bays){
  const s=Math.sign(z),base=z+.15,l=Math.abs(base-s*6);
  const {rect,polygon}=shop.face((u,v,h)=>shop.point(x+u*s,h,base+v*s));
  rect('ocean',-.292,-l-.136,.292,-l+.128,3.232);
  rect('flight',-.263,-l-.103,.263,-l+.105,3.23);
  rect('teal',-.134,-l-.035,.134,-l+.034,3.228);
  rect('ink',-.179,-l+.119,.179,-.345,3.268);
  rect('sky',-.154,-l+.121,.154,-.345,3.264);
  rect('flight',-.117,-l+.121,.117,-.345,3.262);
  rect('ocean',-.182,-l+.257,.182,-l+.317,3.258);
  // Folded cheeks follow each end into the actual ceiling slab.
  const crown=3.4;
  for(const f of [-1,1]){
   const wall=shop.upright(x+f*.179,base-s*(l+.21)*.5,f,0);
   const half=(l-.47)*.5;
   wall.rect('sky',-half,3.268,half,crown);
  }
  for(let j=0;j<16;j++){
   const angle=(j+.5)*Math.PI/8,u=Math.cos(angle),v=Math.sin(angle);
   const p=.495*Math.cos(Math.PI/16),w=.495*Math.sin(Math.PI/16);
   const {rect:fold}=shop.upright(x+p*u,base+p*v,u,v);
   fold('sky',-w,3.252,w,crown);
  }
  const disc=(c,r,h)=>polygon(c,Array.from({length:16},(_,i)=>[r*Math.cos(i*Math.PI/8),r*Math.sin(i*Math.PI/8),h]));
  disc('ocean',.495,3.252);
  disc('porcelain',.462,3.247);
  disc('sky',.389,3.244);
  disc('key',.354,3.24);
  for(const u of [-.413,.413])rect('ink',u-.019,-.036,u+.019,.036,3.239);
 }
}

function casing(shop){
 const below=shop.face((x,z,y)=>shop.point(x,y,z));
 const cast=shop.floor(0,0);
 // Narrow blue reveal below a pale pressed housing.
 for(const [colour,r,offset] of [['ink',.204,.016],['flight',.173,.013],
  ['ocean',.075,.008],['frost',.039,.004],['opal',0,0]]){
  for(const run of railAperture(r))below.polygon(colour,run.map(([x,z])=>[x,z,lampHeight+offset]));
 }
 diffuser(below);
 const edge=railAperture(.204);
 function returnFace([x,z],[a,b]){
  const len=Math.hypot(a-x,b-z);
  const {rect}=shop.upright((x+a)*.5,(z+b)*.5,(b-z)/len,(x-a)/len);
  rect('ink',-len*.5,lampHeight+.016,len*.5,3.39);
  rect('sky',-len*.5+.014,lampHeight+.043,len*.5-.014,3.361,.003);
  rect('porcelain',-len*.5+.014,lampHeight+.044,len*.5-.014,3.28,.004);
 }
 for(const [a,b,c,d] of edge){
  returnFace(a,b);
  returnFace(c,d);
 }
 returnFace(edge[0][3],edge[0][0]);
 returnFace(edge.at(-1)[1],edge.at(-1)[2]);
 for(const run of suiteFootprint()){
  cast.polygon('opal',run.map(([x,z])=>[x,-z,.014]).reverse());
 }
}

// Cast in room X and Z. A suspended piece starts at its real
// underside. In particular the capsule glass never becomes a slab.
export function suiteBeam(shop,bays,compact){
 casing(shop);
 const floor=shop.floor(0,0),{tone,ray:[dx,dz]}=roomKeys.suite;
 function box(x,z,w,d,bottom,top){
  const low=Math.max(0,bottom-deck),high=top-deck;
  const a=x+dx*low,b=z+dz*low,c=x+dx*high,e=z+dz*high;
  const u=w*.5,v=d*.5;
  // The far wall stands inside the room rectangle. Cut the two
  // long edges there so no partition throws through the return.
  const rear=compact?-16.94:-13.50;
  const end=Math.max(rear,e-v);
  const turn=c-u-Math.max(0,end-e+v)*dx/-dz;
  floor.polygon(tone,[[a-u,b+v],[a+u,b+v],[c+u,e+v],[c+u,end],[turn,end],[a-u,b-v]]
   .map(([s,t])=>[s,-t,.019]));
 }
 function round(x,z,r,h){
  const a=x+dx*(h-deck),b=z+dz*(h-deck);
  floor.polygon(tone,Array.from({length:18},(_,i)=>{
   const angle=i*Math.PI/9;
   return [a+r*Math.cos(angle),-b+r*Math.sin(angle),.019];
  }));
 }
 for(const [x,z] of bays){
  box(x,z,.95,1.70,0,.08);
  box(x,z,.50,1.10,.08,.42);
  box(x,z,1.12,2.24,.41,.73);
  box(x,z-1.20,.69,.20,.17,.68);
  box(x+.68,z+.45,.05,.05,.45,1.05);
  box(x+.70,z+.45,.05,.48,.94,1.26);
  const side=Math.sign(z);
  box(x-5,side*10.4,.52,.48,0,1.12);
  box(x-5,side*7.55,.45,.45,0,.72);
  // Only the desktop bank is cut back to the corridor return.
  const end=screenEnd(z,compact);
  box(x-6,side*(4+end)*.5,.10,end-4,0,2.8);
  if(compact){
   round(x+2,z-1,.45,.8);
   round(x+2,z-1,.45,deck);
   box(x+2,z-1,.62,.50,0,.8);
  }else{
   box(x+2,z-1,.69,.73,0,.27);
   box(x+2,z-1,.895,.886,.56,.8);
  }
  const rx=x-3.3;
  box(rx-1.45,z,.72,.82,0,1.50);
  round(rx,z,.80,deck);
  round(rx,z,.76,2.6);
  for(const a of [.75,1,1.25]){
   box(rx-side*.63*Math.sin(a*Math.PI),z-side*.63*Math.cos(a*Math.PI),.06,.06,.22,2.45);
  }
 }
}
