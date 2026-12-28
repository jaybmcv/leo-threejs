import * as T from 'three';
import {registerBay} from './service-light.js';

// The only task light in the café. The thumb recess in its rolled
// edge shows where the pool ends. Use the same edge to shape the
// ceiling fitting and the deck. Metres in the unrotated room frame.
const mixingLamp={
 name:'mixing table opal',pieces:['table','seat','proof stand','low table'],followPlan:true,
 ray:[.32,.24],x:-.06,z:-3.109,height:3.36,ground:.013,
 // Stations along the pan, near and far edge.
 curve:[
  [-1.64,-.27,.29],[-1.565,-.516,.544],[-1.419,-.745,.734],
  [-1.212,-.916,.877],[-.942,-1.028,.975],[-.558,-1.074,1.038],
  [.026,-1.071,1.038],[.172,-1.033,1.017],[.316,-.933,.994],
  [.414,-.789,.968],[.49,-.562,.946],[.584,-.46,.925],
  [.693,-.43,.891],[.805,-.459,.858],[.928,-.588,.814],
  [1.031,-.673,.771],[1.177,-.7,.697],[1.342,-.663,.603],
  [1.476,-.565,.479],[1.586,-.435,.325],[1.641,-.272,.132],
  [1.656,-.127,.005]
 ]
};
// Share one contour between the metal case, glass and its projection.
// At the inner turn even the pan is concave. Join the two rails in
// pairs to keep the notch open at all three heights.
function cutPan(face,tone,x,z,h,deck=false){
 const outline=[],cut=[];
 // Keep the thumb catch on the far edge so the recess can be
 // seen approaching the bench from the doorway.
 for(const [u,l,r] of mixingLamp.curve){
  const a=outline.length;
  for(const v of [l,r]){
   const p=x-u*1.19,q=z-v*1.31;
   outline.push(deck?[q,p,h]:[p,q,h]);
  }
  if(a)cut.push(a-2,a,a+1,a-2,a+1,a-1);
 }
 face.polygon(tone,outline,deck?cut.reverse():cut);
 return outline;
}
function mixingBenchLamp(shop){
 const {x,z,height:h}=mixingLamp;
 const under=shop.face((u,v,y)=>shop.point(v,y,-u));
 const glass=cutPan(under,'opal',x,z,h);
 const edge=glass.filter((_,i)=>!(i%2)).concat(glass.filter((_,i)=>i%2).reverse());
 const n=edge.length;
 // Offset perpendicular to each side of the contour. At the thumb
 // recess a scaled copy would cut back through the edge of the light.
 const normals=edge.map(([u,v],i)=>{
  const [p,q]=edge[(i+1)%n],a=p-u,b=q-v,l=Math.hypot(a,b);
  return [b/l,-a/l];
 });
 const mitre=normals.map(([a,b],i)=>{
  const [c,d]=normals[(i+n-1)%n],k=1+a*c+b*d;
  return [(a+c)/k,(b+d)/k];
 });
 let previous=edge;
 function ring(tone,offset,y){
  const next=edge.map(([u,v],i)=>[u+offset*mitre[i][0],v+offset*mitre[i][1],y]);
  const points=previous.concat(next),ix=[];
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   ix.push(n+i,n+j,j,n+i,j,i);
  }
  under.polygon(tone,points,ix);
  previous=next;
 }
 // All three lines meet, the shell turns up in the last two.
 ring('current',.028,h);
 ring('flight',.079,h+.012);
 ring('ink',.113,h+.012);
 ring('ocean',.113,h+.057);
 ring('flight',.106,h+.145);
 // Recess the pan in the soffit. Even at a high third-person angle
 // a visitor can pass below the catch and see the bench ahead.
 const catchX=x-.81,catchZ=z+.807;
 const knob=(w,y)=>Array.from({length:14},(_,i)=>{
  const a=i*Math.PI/7;return [catchX+w*Math.cos(a),catchZ+w*Math.sin(a),y];
 });
 const catchPlate=[[.663,-.98],[.955,-.98],[.955,-.54],[.663,-.54]];
 under.pressing('ocean',catchPlate.map(([u,v])=>[x-u,z-v,h+.014]),h+.145);
 under.pressing('ink',knob(.117,h-.006),h+.04);
 under.polygon('gilt',knob(.087,h-.01));
 under.rect('ink',catchX-.052,catchZ-.01,catchX+.052,catchZ+.01,h-.013);
}

// The blue-grey deck at the stools belongs to the curved hull.
// Meet it with a flush rubber joint. Continue that section round the
// two open throats, turning at the glass beside the service counter.
// The four arms past the returns have walls along their length.
function sillBinding(deck,plate){
 const last=plate.length;
 // Coordinates on the deck sheet run in (z,x) order. The forward
 // edge facing the stools determines how far its two returns lie.
 const front=Math.max(...plate.map(p=>p.y));
 const stop=Math.max(...plate.filter(p=>p.y===front).map(p=>Math.abs(p.x)));
 const back=Math.min(...plate.map(p=>p.y)),lip=.064;
 const normal=plate.map((p,i)=>{
  const q=plate[(i+1)%last];
  // Include the skirting under the long glass behind the bar,
  // and the glass that returns into the entrance by the low table.
  const wall=p.y===q.y&&(p.y===back||p.x< -stop&&q.x<0&&q.x> -stop);
  if(!wall&&Math.max(Math.abs(p.x),Math.abs(q.x))>stop)return;
  return new T.Vector2(q.y-p.y,p.x-q.x).setLength(lip);
 });
 const face=({x,y})=>[x,y,.012];
 const sole=plate.map((p,i)=>{
  const a=normal[(i+last-1)%last],b=normal[i];
  if(!a&&!b)return;
  // Mitre the right angles at full width, even at the two short
  // half-metre steps. The open ends butt against the jamb.
  return face(p.clone().add(a&&b?a.clone().add(b):a||b));
 });
 for(let i=0;i<last;i++)if(normal[i]){
  const j=(i+1)%last;
  deck.polygon('ripple',[face(plate[i]),sole[i],sole[j],face(plate[j])]);
 }
}

// One shallow throw, including the cast that starts under the seat.
// Passing the real supports through the same deck print keeps each
// outline registered with its plate seams as the camera moves.
function worklightFloor(shop,room,rests,tableSites,alcoveTables){
 const deck=shop.deck(0,0),cast=.018;
 const {ray:[dx,dz],x,z,height,ground}=mixingLamp;
 // The ship under this room has no plate print. Carry the seams
 // through the unlit field rather than leaving fragments of a hatch
 // visible only inside a cast. Use the plan, including its recesses.
 const [ox,,oz]=room.frame.origin;
 const plate=room.polygon.map(([px,pz])=>new T.Vector2(pz-oz,px-ox));
 const faces=T.ShapeUtils.triangulateShape(plate,[]).flat();
 deck.polygon('enamel',plate.map(p=>[p.x,p.y,.010]),faces);
 sillBinding(deck,plate);
 cutPan(deck,'warmPool',x+(height-ground)*dx,z+(height-ground)*dz,ground,true);
 function piece(x,z,rx,rz,b,h){
  // A box and the convex outline swept by its upper four corners.
  // z goes along the first axis of a deck page, x along the second.
  const point=(a,c,k)=>[z+a+(k-cast)*dz,x+c+(k-cast)*dx,cast];
  b=Math.max(cast,b);
  deck.polygon('lavender',[point(-rz,-rx,b),point(rz,-rx,b),point(rz,-rx,h),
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
 // Only the seats on the floor of the café. The row beyond
 // the hull seam has a separate receiver under its footrests.
 const edge=Math.max(...room.polygon.map(p=>p[0]));
 const centre=room.frame.origin;
 for(const s of rests||[]){
  if(s.room!==room.id||s.point.x>edge)continue;
  const a=s.point.x-centre[0],b=s.point.z-centre[2];
  const {x:n,z:m}=s.facing;
  piece(a,b,.197,.197,0,.067);
  piece(a,b,.156,.156,.067,.432);
  piece(a,b,.319,.319,.412,.57);
  const along=Math.abs(n)>.5;
  piece(a-n*.3,b-m*.3,along ? .067:.322,along ? .322:.067,.54,1.01);
 }
}

export function* colourLight(shop,room,rests,tableSites,alcoveTables){
 mixingBenchLamp(shop);
 yield;
 worklightFloor(shop,room,rests,tableSites,alcoveTables);
 registerBay(room,mixingLamp);
}
