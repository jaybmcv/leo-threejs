import {roomKeys,registerKey} from './light-sources.js';

// The inspection opal spans all four gates. The gate-side end has the
// clipped corner of the paper pass. Only the bright insert projects.
registerKey('screening',-35.7,[-64.98,-31.02,-78.1,-25.015],[.59,-.287],
 'inspection opal',['scanner posts','scanner heads','jack screws','desks','chairs','belts'],.052);

export const inspectionStrip={
 y:3.12,deck:.025,
 outline:[[-14.35,-.293],[11.97,-.293],[11.97,1.572],[10.692,2.85],[-14.35,2.85]]
};

export function screeningLight(){
 const {y,deck,outline}=inspectionStrip,[dx,dz]=roomKeys.screening.ray;
 return outline.map(([u,w])=>[u+dx*(y-deck),w+dz*(y-deck)]);
}

function opal(shop){
 const roof=shop.face((u,w,y)=>shop.point(u,y,w));
 const {y,outline}=inspectionStrip;
 const lip=r=>outline.map(([x,z])=>[x+(x<0?-r:r),z+(z<0?-r:r)]);
 const outside=lip(.241);
 for(let i=0;i<outside.length;i++){
  const [a,b]=outside[i],[c,d]=outside[(i+1)%outside.length];
  const du=c-a,dw=d-b,width=Math.hypot(du,dw);
  const f=shop.upright((a+c)*.5,(b+d)*.5,dw/width,-du/width);
  f.rect('ink',-width*.5,y+.009,width*.5,3.382);
  f.rect('sky',-width*.5+.017,y+.058,width*.5-.017,3.286,.005);
  f.rect('flight',-width*.5+.017,y+.061,width*.5-.017,3.219,.009);
 }
 function cut(t,r,h){
  roof.polygon(t,lip(r).map(([a,b])=>[a,b,h]));
 }
 cut('ink',.241,y+.009);
 cut('flight',.208,y+.006);
 cut('ocean',.121,y+.004);
 cut('frost',.062,y+.002);
 cut('opal',0,y);
}


// The two jack screws above each gate fit the lower edge of the
// pressed well. The opal reaches 220 mm above the post housings.
function jack(shop,x){
 const roof=shop.face((u,w,h)=>shop.point(x+u,h,w));
 const head=inspectionStrip.y;
 roof.rect('ink',-.222,-.243,.222,.376,head-.023);
 roof.rect('sky',-.201,.113,.201,.35,head-.026);
 roof.rect('ink',-.148,.231,.148,.307,head-.029);
 for(const s of [-1,1]){
  const side=shop.upright(x+.116*s,0,s,0);
  side.rect('ink',-.141,2.899,.141,head-.022);
  side.rect('lavender',-.119,2.921,.119,head-.061,.004);
  const face=shop.upright(x,.141*s,0,s);
  face.rect('ink',-.116,2.898,.116,head-.022);
  face.rect('flight',-.09,2.913,.09,head-.04,.005);
  face.rect('ink',-.038,2.94,.038,3.013,.009);
  face.rect('sky',-.023,2.956,.023,2.999,.012);
 }
}

// Use the runner's real three inlay widths from deck-two-fields. Its
// stock changes under the opening, the binding remains continuous.
function footprint(floor){
 const hit=screeningLight();
 floor.polygon('chalk',hit.map(([u,w])=>[u,w,.031]).reverse());
 const z0=hit[0][1],z1=hit.at(-1)[1];
 function lane(t,x0,x1,h){
  floor.rect(t,Math.min(x0,x1),z1,Math.max(x0,x1),z0,h);
 }
 lane('warmPool',-.797,.797,.034);
 for(const s of [-1,1]){
  const q=s*.9;
  lane('ink',q-.103*s,q,.034);
  lane('gilt',q-.073*s,q-.027*s,.037);
 }
}

// Convex silhouette of a box cast along the inspection beam. The first
// and last vertices sit at the foot, the opposite pair on the top edge.
// A suspended object projects from its actual base, never from the floor.
function casts(floor,lanes){
 const {tone,ray:[dx,dz]}=roomKeys.screening,{deck}=inspectionStrip;
 function box(u,w,width,depth,low,high){
  const a=width*.5,b=depth*.5;
  const x0=u+dx*Math.max(0,low-deck),z0=w+dz*Math.max(0,low-deck);
  const x1=u+dx*(high-deck),z1=w+dz*(high-deck);
  floor.polygon(tone,[
   [x0-a,z0+b,.041],[x0+a,z0+b,.041],[x1+a,z1+b,.041],
   [x1+a,z1-b,.041],[x1-a,z1-b,.041],[x0-a,z0-b,.041]
  ]);
 }
 for(const x of lanes){
  for(const s of [-1,1]){
   const post=x+s*1.3;
   box(post,0,.40,.42,0,2.90);
   box(post,0,.24,.282,2.90,inspectionStrip.y-.023);
   box(post,.0665,.444,.619,inspectionStrip.y-.029,inspectionStrip.y);
   box(x,12+s,.80,.14,0,.76);
   for(const t of [-1,1])box(x+1.2+.25*s,12+.25*t,.06,.06,0,.40);
  }
  box(x,0,3,.412,2.525,2.9);
  box(x,12,1.05,2.4,.76,.88);
  box(x+1.2,12,.70,.66,.38,.54);
  box(x+1.5,12,.12,.68,.525,1.175);
  box(x,-10,1,9,0,.755);
 }
}

export function screeningBeam(shop,lanes){
 opal(shop);
 for(const x of lanes)for(const s of [-1,1])jack(shop,x+s*1.3);
 const floor=shop.face((u,w,h)=>shop.point(u,h,w));
 footprint(floor);
 casts(floor,lanes);
}
