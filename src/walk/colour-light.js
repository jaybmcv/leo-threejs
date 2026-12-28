import * as T from 'three';
import {registerBay} from './service-light.js';

// The printing bench has one colour-check lamp. Carry the five
// samples on the service apron, out of the diffuser, in the same
// order as the swatches on the bench. The ray is in the room frame.
const mixingLamp={
 name:'mixing table opal',pieces:['table','seat','proof stand','low table','reservoir','leaf','viewing stool','counter','brew head','bar sign','paint pot','brush holder'],followPlan:true,
 ray:[.32,.24],x:-.06,z:-3.109,height:3.36,ground:.013
};

// Roll the ends of one straight-sided lens. The drawing of the
// housing, glass and light on the deck all use these four bends.
// The wider bend is over the mixing tray.
function opalOutline(x,z,h,rim=0,apron=0){
 const points=[];
 for(let j=0;j<4;j++){
  const r=[.54,.54,.84,.84][j],u=x+(j===0||j===3 ? 1:-1)*(1.913-r);
  const y=z+(j<2?1.048+apron-r:r-1.227);
  for(let i=0;i<=13;i++){
   const a=(j+i/13)*Math.PI/2;
   points.push([u+Math.cos(a)*(r+rim),y+Math.sin(a)*(r+rim),h]);
  }
 }
 return points;
}
function mixingBenchLamp(shop,chips){
 const {x,z,height:h}=mixingLamp;
 const under=shop.face((u,v,y)=>shop.point(v,y,-u));
 let previous=opalOutline(x,z,h);
 under.polygon('opal',previous);
 function ring(tone,next){
  const points=previous.concat(next),ix=[],n=next.length;
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   ix.push(n+i,n+j,j,n+i,j,i);
  }
  under.polygon(tone,points,ix);
  previous=next;
 }
 ring('ink',opalOutline(x,z,h,.037));
 ring('flight',opalOutline(x,z,h-.002,.115,.283));
 // Stop the rolled lip below both heights of ceiling. A recessed
 // back box bridges the step above it, inside the footprint of
 // the lens. The join between the ceiling plates stays visible.
 ring('ocean',opalOutline(x,z,h+.016,.139,.283));
 const skirt=[[-1.19,-.612],[1.19,-.612],[1.19,.616],[-1.19,.616]];
 for(const [i,[u,v]] of skirt.entries()){
  const [a,b]=skirt[(i+1)%4];
  // Stop behind the retaining lip. At a 1 mm gap the edge
  // samples of the housing bled through the opal on phones.
  under.polygon('ink',[[x+u,z+v,h+.022],[x+u,z+v,h+.145],
   [x+a,z+b,h+.145],[x+a,z+b,h+.022]]);
 }

 // A removable cassette on the wide edge. The strip is secured at
 // the ends. Only the coloured windows are open between the sleeves.
 const rim=(fill,l,b,r,t,drop)=>under.rect(fill,x+l,z+b,x+r,z+t,h-drop);
 const plate=(l,r,b,t,w)=>[[l+w,b],[r-w,b],[r,b+w],[r,t-w],
  [r-w,t],[l+w,t],[l,t-w],[l,b+w]].map(([u,v])=>[x+u,z+v,h-.012]);
 under.pressing('ink',plate(-1.19,.361,1.111,1.419,.057),h+.008);
 for(let [i,tone] of chips.entries()){
  const u=-.02-i*.232;
  rim(tone,u,1.163,u+.195,1.368,.014);
  rim('chalk',u,1.335,u+.195,1.368,.015);
 }
 for(let u of [-1.063,.226]){
  rim('brass',u-.044,1.191,u+.044,1.341,.014);
  rim('ink',u-.044,1.252,u+.044,1.275,.016);
 }
 // Index the latch to the samples along the proof strip.
 rim('ripple',.53,1.137,1.11,1.386,.005);
 for(let j=0;j<5;j++)rim('ink',.576+j*.113,1.176,.613+j*.113,1.344,.006);
 rim('gilt',.764,1.126,.875,1.398,.009);
 rim('brass',.764,1.36,.875,1.398,.011);
 // Two spring clips retain the short edge of the glass. The
 // engraved line is on the frame, away from the lit area.
 for(const u of [-1,1]){
  const mid=u*.887;
  under.pressing('current',plate(mid-.127,mid+.127,-1.34,-1.146,.033),h+.003);
  rim('flight',mid-.078,-1.302,mid+.078,-1.211,.013);
  rim('ink',mid-.032,-1.281,mid+.032,-1.243,.015);
 }
}

// The walking outline has two half-metre returns at the openings.
// Leave their stock on the passage side of the rubber joint, without
// a tongue of enamel showing beyond it. The joint covers the last
// 94 mm of the corridor light. Deck coordinates here are (z,x).
function bondedPlate(deck,plan){
 const front=Math.max(...plan.map(p=>p.y)),back=Math.min(...plan.map(p=>p.y));
 const stop=Math.max(...plan.filter(p=>p.y===front).map(p=>Math.abs(p.x)));
 const door=Math.min(...plan.map(p=>Math.abs(p.x))),lip=door+.102;
 const jamb=(p,q)=>p.y===q.y&&Math.abs(q.x-p.x)===.5;
 const field=[],rim=[];
 for(const [i,p] of plan.entries()){
  const z=Math.abs(p.x);
  if(z===door||z===door+.5){
   const a=plan[(i+plan.length-1)%plan.length],b=plan[(i+1)%plan.length];
   if(jamb(p,a)||jamb(p,b))continue;
   field.push(new T.Vector2(Math.sign(p.x)*door,p.y));
   // The opening into the alcove ends 100 mm short of the
   // transverse plate seam. Seat the trim in that seam.
   rim.push(new T.Vector2(Math.sign(p.x)*lip,p.y+(z===door ? 0:.1)));
  }else{
   field.push(p);
   rim.push(p);
  }
 }
 const faces=T.ShapeUtils.triangulateShape(field,[]).flat();
 deck.polygon('enamel',field.map(p=>[p.x,p.y,.010]),faces);
 const last=rim.length;
 const normal=rim.map((p,i)=>{
  const q=rim[(i+1)%last];
  // Glass on both sides of the bar and beside the low table.
  const wall=p.y===q.y&&(p.y===back||p.y<0&&Math.min(Math.abs(p.x),Math.abs(q.x))<stop);
  if(!wall&&Math.max(Math.abs(p.x),Math.abs(q.x))>stop)return;
  const width=p.x===q.x&&Math.abs(p.x)===lip ? .122:.064;
  return new T.Vector2(q.y-p.y,p.x-q.x).setLength(width);
 });
 const face=({x,y})=>[x,y,.012];
 const sole=rim.map((p,i)=>{
  const a=normal[(i+last-1)%last],b=normal[i];
  if(!a&&!b)return;
  return face(p.clone().add(a&&b?a.clone().add(b):a||b));
 });
 for(let i=0;i<last;i++)if(normal[i]){
  const j=(i+1)%last;
  deck.polygon('ripple',[face(rim[i]),sole[i],sole[j],face(rim[j])]);
 }
}

// One shallow throw, including the cast that starts under the seat.
// Passing the real supports through the same deck print keeps each
// outline registered with its plate seams as the camera moves.
function worklightFloor(shop,room,rests,tableSites,alcoveTables,reservoirs,blades){
 const deck=shop.deck(0,0,'bonded'),cast=.018;
 const {ray:[dx,dz],x,z,height,ground}=mixingLamp;
 // Use one set of seams under the cast, on the enamel and in the light.
 const [ox,,oz]=room.frame.origin;
 bondedPlate(deck,room.polygon.map(([px,pz])=>new T.Vector2(pz-oz,px-ox)));
 const print=opalOutline(x+(height-ground)*dx,z+(height-ground)*dz,ground);
 deck.polygon('warmPool',print.map(([px,pz,h])=>[pz,px,h]),
  print.slice(2).flatMap((_,i)=>[0,i+2,i+1]));
 function piece(x,z,rx,rz,b,h,surface=deck){
  // A box and the convex outline swept by its upper four corners.
  // z goes along the first axis of a deck page, x along the second.
  const point=(a,c,k)=>[z+a+(k-cast)*dz,x+c+(k-cast)*dx,cast];
  b=Math.max(cast,b);
  surface.polygon('lavender',[point(-rz,-rx,b),point(rz,-rx,b),point(rz,-rx,h),
   point(rz,rx,h),point(-rz,rx,h),point(-rz,rx,b)]);
 }
 for(const [z,u,small] of tableSites){
  const p=small ? .125:.175;
  piece(-u,z,p+.043,p+.042,0,.067);
  piece(-u,z,p,p,.065,.72);
  piece(-u,z,small ? .413:.638,small ? .338:.513,.695,.806);
 }
 for(const [z,u,r] of alcoveTables){
  for(const hand of [-1,1]){
   const span=z+hand*(r-.116);
   piece(-u,span,.279,.044,0,.057);
   for(const leg of [-1,1])piece(-u+leg*.219,span,.047,.032,.05,.356);
  }
  piece(-u,z,.356,r+.006,.347,.475);
 }
 // The square feet and the three leaves that clear each rim.
 // Use the same rises, bearings and reaches as the folded leaves.
 for(const [i,[x,z]] of reservoirs.entries()){
  piece(x,z,.264,.264,0,.484);
  for(const n of (i?[0,3,4]:[0,1,4])){
   const [angle,rise,reach,width]=blades[n],a=angle+i*1.31;
   const u=reach*Math.sin(a)+rise*dz,v=reach*Math.cos(a)+rise*dx;
   const cx=x+(.48-cast)*dx,cz=z+(.48-cast)*dz;
   const turn=width/Math.hypot(u,v);
   deck.polygon('lavender',[[cz,cx,cast],[cz+.58*u+v*turn,cx+.58*v-u*turn,cast],
    [cz+u,cx+v,cast],[cz+.58*u-v*turn,cx+.58*v+u*turn,cast]]);
  }
 }
 // At the tank the view along the key hides the throw behind
 // its caster. Match the short contact at the pedestal feet.
 for(const [x,z] of reservoirs){
  const r=.307;
  deck.rect('lavender',z-r,x-r,z+r,x+r,cast);
 }
 // The window ledge carries no plate joints. Keep the casts
 // there on unruled stock, in the same band as the upholstery.
 const plain=shop.floor(0,0);
 const edge=Math.max(...room.polygon.map(p=>p[0]));
 const centre=room.frame.origin;
 for(const s of rests||[]){
  if(s.room!==room.id)continue;
  const sheet=s.point.x>edge?plain:deck;
  const a=s.point.x-centre[0],b=s.point.z-centre[2];
  const {x:n,z:m}=s.facing;
  piece(a,b,.197,.197,0,.067,sheet);
  piece(a,b,.156,.156,.067,.432,sheet);
  piece(a,b,.319,.319,.412,.57,sheet);
  const along=Math.abs(n)>.5;
  piece(a-n*.3,b-m*.3,along ? .067:.322,along ? .322:.067,.54,1.01,sheet);
 }
 // The aft portion of each counter ends at the return wall,
 // 20 cm from the uprights. Stop the shadow there. The serving
 // end in the open keeps its full throw past the corner.
 const edgeOfWall=235.496-ox,corner=9.496-oz;
 for(const [z,r,h,xLip,zLip] of [[9.4,.5,.97,.06,.06],[11.4,.4,.93,.04,.03]]){
  const left=-7.8,right=-2.2,s=(h-cast)*dx,t=(h-cast)*dz;
  // The lip overhangs the body on all four sides. Connect the
  // cabinet corners to the projected corners of the top.
  const q=[[z-r,left],[z+r,left],[z+r+t+zLip,left+s-xLip],[z+r+t+zLip,edgeOfWall]];
  const front=z-r+t-zLip;
  if(front<corner){
   q.push([corner,edgeOfWall],[corner,right+s+xLip],[front,right+s+xLip]);
  }else{
   q.push([z-r+(edgeOfWall-right)*(t-zLip)/(s+xLip),edgeOfWall]);
  }
  q.push([z-r,right]);
  const ix=T.ShapeUtils.triangulateShape(q.map(([z,x])=>new T.Vector2(z,x)),[]).flat();
  deck.polygon('lavender',q.map(([z,x])=>[z,x,cast]),ix);
 }
}

// The underside of the menu extends beyond its uprights. Tie the
// two ends to the posts with open braces. Use these same four bends
// to cast each one on the service counter below.
const knee=[[1.724,.786],[2.372,1.273],[2.141,1.273],[1.724,.991]];
const near=9.041,far=9.134;
export function barBraces({casework,front,rear}){
 for(const sign of [-1,1]){
  const path=knee.map(([x,y])=>[-sign*x,y]);
  casework('ink',sign>0?path.reverse():path,9.05-near,9.05-far);
  // The pale stripe follows the lower edge into the socket.
  const stripe=[[1.789,.868],[2.234,1.204],[2.152,1.204],[1.789,.941]];
  for(const face of [front,rear]){
   const side=face===front?-sign:sign;
   const d=face===front?9.053-near:far-9.047;
   const strip=stripe.map(([x,y])=>[side*x,y,d]);
   face.polygon('teal',side<0?strip.reverse():strip);
  }
 }
}

// Cast onto the 970 mm oak. The bar, its name and the five-colour
// sampler sit under the same key as the floor. Keep the dark sides
// of the objects separate from their lilac shadows.
function barCasts(shop){
 const oak=shop.face((z,x,h)=>shop.point(z,h,5-x));
 const [dx,dz]=mixingLamp.ray;
 const top=.973;
 function project(x,z,rx,rz,foot,head){
  const p=(a,b,y)=>[z+a+y*dz,Math.min(2.856,x+b+y*dx),top];
  oak.polygon('lavender',[p(-rz,-rx,foot),p(rz,-rx,foot),p(rz,-rx,head),
   p(rz,rx,head),p(-rz,rx,head),p(-rz,rx,foot)]);
 }
 // Tray, tank and shoulders.
 project(0,8.949,.61,.102,0,.078);
 project(0,9.406,.607,.364,0,.67);
 project(0,9.337,.62,.439,.369,.691);
 for(const x of [-1.7,1.7]){
  project(x,9.1,.041,.029,0,1.34);
  project(x,9.094,.083,.072,0,.094);
 }
 project(0,9.1,2.713,.051,1.291,1.969);
 project(1.16,9.4,.325,.21,0,.04);
 for(const sign of [-1,1]){
  // Walk round the two tangencies of each folded support. On the
  // left, the upper corner of the heel projects past its foot.
  const [heel,toe,lip,neck]=knee.map(([x,h])=>{
   const at=z=>[z+dz*h,sign*x+dx*h,top];
   return [at(near),at(far)];
  });
  oak.polygon('lavender',sign<0
   ?[heel[0],toe[0],toe[1],lip[1],neck[1],neck[0]]
   :[heel[0],heel[1],neck[1],lip[1],toe[1],toe[0]]);
 }
}

// The two longer folds on the compact bow plant are only present
// when the matching foliage run arrives. Project their real edges
// into the existing deck sheet in the same turn as the leaves.
export function leafCast(shop,room,{x,y,z},contour){
 const [ox,oy,oz]=room.frame.origin,[dx,dz]=mixingLamp.ray;
 const cast=.018,deck=shop.deck(z-oz,ox-x,'bonded');
 const rim=contour.map(([u,h,v])=>{
  const lift=y-oy-.46+h-cast;
  return new T.Vector2(v+lift*dz,u+lift*dx);
 });
 const faces=T.ShapeUtils.triangulateShape(rim,[]).flat();
 deck.polygon('lavender',rim.map(p=>[p.x,p.y,cast]),faces);
}

// The rolled rim overhangs the ceramic foot by more than its
// entire throw. Its projection encloses the contact on the pan.
export function rinseCast(top,disc,x,sectors){
 const [dx,dz]=mixingLamp.ray,h=.106-.022;
 top.polygon('lavender',disc(x-dx*h,dz*h,.023,.213,sectors));
}

// A paint pot sweeps its top rim along the same ray as the
// bench. Join the two tangents at the foot, below the pot.
export function potCast(top,x,z,r,rise,n){
 const [dx,dz]=mixingLamp.ray,start=Math.atan2(dz,-dx)-Math.PI/2;
 const point=(angle,h)=>[x+r*Math.cos(angle)-h*dx,z+r*Math.sin(angle)+h*dz,.177];
 const outline=[point(start,0)];
 for(let i=0;i<=n;i++)outline.push(point(start+i*Math.PI/n,rise));
 outline.push(point(start+Math.PI,0));
 top.polygon('walnut',outline);
}

export function* colourLight(shop,room,rests,tableSites,alcoveTables,chips,reservoirs,blades){
 mixingBenchLamp(shop,chips);
 barCasts(shop);
 yield;
 worklightFloor(shop,room,rests,tableSites,alcoveTables,reservoirs,blades);
 registerBay(room,mixingLamp);
}
