import {firstCrop,seedPlates,cropBank} from './seed-plates.js';
import {stageAt} from './light-sources.js';
import {paint} from '../album.js';
import * as T from 'three';
import {growAtriumTree} from './arrival-garden-sky.js';

// Draw compound leaves once. A curved blade carries a whole pinna or spray.
// Cells have transparent gutters and a common root at bottom centre.
export function seed(n){return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296)}
const tau=2*Math.PI;
function oval(a,d){
 const x=Math.cos(a),z=Math.sin(a),m=Math.hypot(x/9.5,z/4.1);
 return [-4+x*(9.5+d/(9.5*m)),z*(4.1+d/(4.1*m))];
}
// Prepared Atrium_basket centres, used by both the foliage and
// the ceiling plates where the three stays meet the liner.
export function* basketCentres(){
 for(let i=0;i<16;i++){
  const a=i/16*tau+.1,[x,z]=oval(a,.9);
  if(z>0&&Math.abs(x+2.5)<.8)continue;
  yield [x,z];
 }
}
// The former 8 and 10 tiles carried the same oval leaf. The food
// crops share 8. Use the spare area for the climbing fig without
// changing atlas size, existing crop numbers or the animated UV row.
const fig=16,flush=17;
// One young shoot with alternating lance-shaped leaves. Ink the
// outside contour and let a single folded edge turn the whole spray.
function citrus(g){
 g.save();
 g.lineJoin='round';
 g.beginPath();g.moveTo(0,-3);
 g.lineTo(-13,-51);
 g.quadraticCurveTo(-116,-44,-235,-104);
 g.quadraticCurveTo(-202,-153,-109,-157);
 g.bezierCurveTo(-166,-171,-205,-213,-235,-286);
 g.quadraticCurveTo(-125,-296,-82,-252);
 g.quadraticCurveTo(-123,-328,-126,-417);
 g.quadraticCurveTo(-53,-407,-7,-328);
 g.quadraticCurveTo(-18,-437,95,-491);
 g.quadraticCurveTo(117,-427,47,-282);
 g.quadraticCurveTo(82,-338,216,-358);
 g.quadraticCurveTo(201,-256,91,-203);
 g.quadraticCurveTo(170,-230,238,-201);
 g.quadraticCurveTo(210,-128,75,-114);
 g.quadraticCurveTo(144,-118,181,-55);
 g.quadraticCurveTo(74,-32,20,-66);
 g.lineTo(0,-3);g.closePath();
 g.fillStyle=paint.shoot;g.fill();
 g.strokeStyle=paint.ink;g.lineWidth=7;g.stroke();g.clip();
 g.beginPath();g.moveTo(-256,-17);g.lineTo(-256,-248);
 g.lineTo(-29,-164);g.lineTo(-102,-370);
 g.lineTo(-12,-235);g.lineTo(69,-430);
 g.lineTo(19,-192);g.lineTo(176,-288);
 g.quadraticCurveTo(139,-234,38,-169);
 g.lineTo(11,-97);g.lineTo(115,-167);g.lineTo(52,-106);
 g.lineTo(214,-92);g.lineTo(180,0);
 g.lineTo(-256,0);g.fillStyle=paint.pine;g.fill();
 g.restore();
}
// The bottom of the blade is on the petiole and broadens into three
// lobes. One colour break turns under the crown. Where blades overlap,
// leave the little slit at the fork open to the leaf behind it.
function figFan(g){
 g.save();
 g.lineJoin='round';
 g.beginPath();
 g.moveTo(0,-4);
 g.bezierCurveTo(-12,-81,-209,-34,-241,-198);
 g.quadraticCurveTo(-191,-238,-127,-209);
 g.bezierCurveTo(-197,-261,-188,-340,-175,-380);
 g.quadraticCurveTo(-100,-365,-63,-316);
 g.bezierCurveTo(-54,-390,-29,-443,35,-487);
 g.quadraticCurveTo(93,-414,62,-321);
 g.quadraticCurveTo(89,-344,121,-349);
 g.bezierCurveTo(177,-361,193,-356,210,-368);
 g.quadraticCurveTo(211,-267,148,-217);
 g.lineTo(119,-204);
 g.quadraticCurveTo(173,-226,242,-216);
 g.bezierCurveTo(216,-79,48,-87,0,-4);
 g.closePath();
 g.fillStyle=paint.leaf;g.fill();
 g.strokeStyle=paint.ink;g.lineWidth=6;g.stroke();
 g.clip();
 g.beginPath();
 g.moveTo(-250,-86);g.lineTo(-245,-222);
 g.quadraticCurveTo(-81,-118,-36,-168);
 g.lineTo(-93,-268);g.lineTo(-11,-203);
 g.lineTo(20,-384);g.lineTo(16,-158);
 g.quadraticCurveTo(75,-184,122,-186);
 g.quadraticCurveTo(56,-144,12,-60);
 g.lineTo(0,0);g.lineTo(-250,0);g.closePath();
 g.fillStyle=paint.pine;g.fill();
 g.restore();
}
// One silhouette for a pair of pothos stems. Overlapping hearts
// have an unbroken lee side. Only the folds facing out catch light.
// At the scale of a distant balcony the short veins fall into the fold.
function pothos(c){
 c.save();c.lineJoin='round';c.lineCap='round';
 c.beginPath();
 c.moveTo(-10,0);c.lineTo(-17,-40);
 c.bezierCurveTo(-58,1,-181,-32,-211,-168);
 c.quadraticCurveTo(-179,-148,-126,-170);
 c.bezierCurveTo(-74,-189,-45,-142,-38,-112);
 c.quadraticCurveTo(-40,-158,-24,-194);
 c.bezierCurveTo(-93,-170,-147,-221,-136,-281);
 c.lineTo(-168,-354);
 c.bezierCurveTo(-119,-328,-20,-350,-31,-245);
 c.quadraticCurveTo(-15,-278,11,-296);
 c.bezierCurveTo(-64,-333,-33,-380,8,-412);
 c.quadraticCurveTo(47,-443,45,-493);
 c.bezierCurveTo(128,-389,103,-324,91,-312);
 c.bezierCurveTo(141,-371,216,-285,225,-214);
 c.quadraticCurveTo(185,-220,157,-192);
 c.bezierCurveTo(92,-133,47,-170,36,-213);
 c.quadraticCurveTo(16,-167,5,-124);
 c.bezierCurveTo(87,-188,152,-91,153,-67);
 c.quadraticCurveTo(168,-41,199,-32);
 c.bezierCurveTo(156,-20,109,-45,79,-26);
 c.quadraticCurveTo(32,3,9,-49);
 c.lineTo(7,0);c.closePath();
 c.fillStyle=paint.leaf;c.fill();
 c.strokeStyle=paint.ink;c.lineWidth=8;c.stroke();c.clip();
 c.fillStyle=paint.pine;
 c.beginPath();c.moveTo(-26,16);
 c.lineTo(-222,16);c.lineTo(-223,-167);
 c.quadraticCurveTo(-100,-133,-33,-71);
 c.quadraticCurveTo(-50,-138,-13,-203);
 c.quadraticCurveTo(-68,-196,-159,-339);
 c.bezierCurveTo(-91,-293,-59,-223,-26,-252);
 c.quadraticCurveTo(9,-281,12,-308);
 c.bezierCurveTo(89,-351,68,-436,48,-496);
 c.lineTo(123,-485);c.lineTo(96,-313);
 c.bezierCurveTo(83,-226,176,-232,238,-211);
 c.lineTo(260,-204);c.lineTo(115,-141);
 c.lineTo(76,-169);
 c.quadraticCurveTo(8,-179,15,-103);
 c.bezierCurveTo(46,-39,120,-101,223,-20);
 c.lineTo(199,9);c.fill();
 c.fillStyle=paint.shoot;
 c.beginPath();c.moveTo(26,-64);
 c.bezierCurveTo(55,-143,114,-111,189,-38);
 c.quadraticCurveTo(104,-105,26,-64);
 c.moveTo(-128,-297);c.quadraticCurveTo(-66,-285,-55,-230);
 c.quadraticCurveTo(-78,-264,-128,-297);c.fill();
 c.lineWidth=5;c.beginPath();
 c.moveTo(24,-63);c.quadraticCurveTo(58,-76,106,-67);
 c.moveTo(-58,-187);c.quadraticCurveTo(-19,-187,13,-213);
 c.moveTo(90,-315);c.quadraticCurveTo(64,-287,51,-290);
 c.stroke();c.restore();
}
function nursery(size){
 const cv=document.createElement('canvas');cv.width=cv.height=size;
 const c=cv.getContext('2d'),rand=seed(2117);
 c.scale(size/2048,size/2048);
 function line(x,y,u,v,w,col){c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()}
 function dot(x,y,r,a,b){
  const g=c.createRadialGradient(x-r*.35,y-r*.45,.2,x,y,r);g.addColorStop(0,a);g.addColorStop(1,b);
  c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,tau);c.fill();
 }
 // Draw a lobed cutout, a single folded half and its edge in the atlas.
 function leaf(x,y,l,w,a,k,heart=false){
  c.save();c.translate(x,y);c.rotate(a);c.scale(w/100,l/200);
  c.beginPath();c.moveTo(0,0);
  if(heart){c.bezierCurveTo(-55,49,-77,-70,0,-200);c.bezierCurveTo(77,-70,55,49,0,0)}
  else{c.bezierCurveTo(-59,-34,-72,-122,0,-200);c.bezierCurveTo(67,-138,61,-42,0,0)}
  c.closePath();c.fillStyle=k%3?paint.leaf:paint.shoot;c.fill();
  c.strokeStyle=paint.ink;c.lineWidth=Math.min(7,512/w);c.stroke();c.clip();
  c.beginPath();c.moveTo(0,0);c.lineTo(-5,-74);c.lineTo(0,-200);c.lineTo(-80,-200);c.lineTo(-80,0);
  c.fillStyle=paint.pine;c.fill();c.restore();
 }
 for(let k=0;k<12;k++){
  c.save();c.translate(k%4*512+256,(k>>2)*512+507);
  c.beginPath();c.rect(-251,-503,502,506);c.clip();
  if(k===10){
   c.scale(.5,1);c.translate(-254,0);figFan(c);
   c.translate(508,0);citrus(c);c.restore();continue;
  }
  if(k!==7)line(0,0,0,-403,6,'#506d2a');
  if(k<2){
   for(let i=0;i<10;i++)for(const d of [-1,1]){
    const t=i/10,h=54+t*411,L=(k?239:207)*(.65+.35*Math.sin(Math.PI*(.23+t)))*(1-t**3);
    leaf(0,-h+d*4,L+7,33+32*(1-t),d*(1.23-t*.55+rand()*.11),k);
   }
   leaf(0,-440,54,15,.01,k);
  }else if([2,3,4,8,9].includes(k)){
   leaf(0,-(k===4?14:95),k===4?478:396,k===4?304:473,0,k,k===2||k===3);
  }else if(k===7){
   pothos(c);
   // Leave the other species' seeded illustrations alone.
   for(let i=0;i<20;i++)rand();
  }else{
   for(const d of [-1,1])for(let j=0;j<5;j++){
    const q=55+j*71+rand()*20,ex=d*(155-j*20),ey=-q-rand()*48-28;
    line(0,-q,ex,ey,4,'#59782b');
    for(let i=0;i<3;i++){const t=.28+i*.32;leaf(ex*t,-q+(ey+q)*t,89+rand()*70,64+rand()*45,d*(i%2?1.61:.43),k,i%3===0)}
   }
   leaf(0,-382,109,77,0,k);
   if(k===5)for(let i=0;i<12;i++){
    const x=rand()*305-152,y=-123-rand()*271;
    for(let p=0;p<6;p++)dot(x+16*Math.cos(tau*p/6),y+16*Math.sin(tau*p/6),11,i%3?'#ffa435':'#ffdf9c','#c84312');
    dot(x,y,9,'#ffef8b','#d57713');
   }
  }
  c.restore();
 }
 seedPlates(c);
 const t=new T.CanvasTexture(cv);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return new T.MeshBasicMaterial({name:'Liner / botanical cutouts',map:t,alphaTest:.39,alphaToCoverage:true,side:T.DoubleSide,vertexColors:true,toneMapped:false});
}
const nurseryMaterials=new Map();
export function botany(size=2048){
 if(!nurseryMaterials.has(size))nurseryMaterials.set(size,nursery(size));
 const material=nurseryMaterials.get(size);
 return (parent,name,id,canopy=null)=>{
  const r=seed(id),p=[],uv=[],rgb=[],ix=[];
  function frond(k,x,y,z,yaw,reach,h,width,bend=0,steps=2,light=1,roll=0){
   const c=Math.cos(yaw),s=Math.sin(yaw),start=p.length/3;
   const crop=k-firstCrop;
   const spray=k===fig||k===flush;
   const cell=spray?10:k===10?8:k;
   const fresh=k===fig&&h>reach*.52,old=k===flush&&h<reach*.08;
   r(); // retired hue variation, retain the seeded placement sequence
   const lean=(r()-.5)*width*.25;
   for(let i=0;i<=steps;i++){
    const t=i/steps,d=t*reach,w=width*.5*(k===7?1.2-.39*t:1);
    for(const side of [-1,1]){
     const u=w*side+lean*t*t+(k===7?Math.sin(t*4.8)*width*.125:0);
     p.push(x+d*c-u*s,y+h*t+bend*4*t*(1-t)+side*w*roll*(canopy&&y>7?t:1),z+d*s+u*c);
     const face=spray?(k===fig?.252:.748)+side*.241:.5+side*.49;
     if(crop>=0)uv.push((crop%8+.5+side*.482)/8,1-(6+(crop>>3)+.965-.945*t)/8);
     else uv.push((cell%4+face)/4,1-((cell>>2)+.99-t*.98)/4);
     if(fresh)rgb.push(1.98,1.27,.89);
     else if(old)rgb.push(.36,.71,1.25);
     else rgb.push(1,1,1);
    }
    if(i){const j=start+i*2;ix.push(j-2,j-1,j,j,j-1,j+1)}
   }
  }
  function bush(x,y,z,size,kind=3,n=10,heading=0,arc=tau){
   for(let i=0;i<n;i++){
    const q=(i+.5)/n,a=heading-arc/2+arc*((q*3.618)%1),f=size*(.83+.28*r());
    const fern=kind===0||kind===1,spike=kind===4;
    frond(canopy&&kind===6?fig:kind,x,y,z,a,f*(spike?.1+.27*q:fern?.73+.3*q:.25+.52*q),f*(fern?.38-.44*q:1.1-q*.72),
     f*(spike?.18:fern?.44:kind===3?.49:.54),f*(fern?.30:spike?.02:.12),fern?4:3,.82+r()*.31,r()-.5);
   }
  }
  function crown(x,y,z,w,n=11,k=6){
   const group=k===6&&canopy;
   const count=group?Math.max(3,Math.ceil(n*.55)):n;
   for(let i=0;i<n;i++){
    // Keep the random stream pinned at every twig joint, including
    // where the rear spray folds over. The next sample positions the
    // next living tip. Six samples make a blade, two in frond.
    if(i>=count){for(let j=0;j<6;j++)r();continue}
    const a=i*2.399+r()*.5,t=(i+.5)/count;
    const kind=!group?k:canopy==='fig'?fig:flush;
    // On the upper trellis, train the new growth over the edge,
    // below the real skylight at 7.27 m. The flexible tip can move
    // sideways with the ventilation without crossing the pane.
    const hanging=canopy==='trellis'&&y>7;
    const lift=hanging?-.08-.371*t:.84-t*1.32;
    const tip=group&&canopy==='citrus'?1.08:1;
    frond(kind,x,y,z,a,tip*w*(.55+.58*r()),w*lift,w*(.83+.5*r()),w*(hanging?.018:.17),2,
     1.14-t*.38,(r()-.5)*(hanging?.26:1));
   }
  }
  function trail(x,y,z,len,a,n=3){
   for(let j=0;j<n;j++){
    const direction=a+(r()-.5)*2.1,span=len*(.51+r()*.56);
    frond(canopy&&j>0?flush:7,x+(r()-.5)*.125,y,z+(r()-.5)*.125,direction,.09+r()*.27,-span,.36+span*.21,.05,4,.79+r()*.27,r()-.5);
   }
  }
  function finish(){
   if(!ix.length)return;
   // The four open arbors have lenses at 2.76 m above the beds.
   // Train the sprigs flat at the crown. Keep the lower growth
   // and the attachment of every fruit branch in place.
   if(canopy==='citrus')for(let i=1;i<p.length;i+=3)if(p[i]>6.24)p[i]=6.24+.455*(p[i]-6.24);
   const g=new T.BufferGeometry();g.setIndex(ix);
   for(const [attr,data,sz] of [['position',p,3],['color',rgb,3],['uv',uv,2]])g.setAttribute(attr,new T.Float32BufferAttribute(data,sz));
   const mesh=new T.Mesh(g,material);mesh.name=name;mesh.userData.noCollide=true;parent.add(mesh);return mesh;
  }
  return {bush,crown,trail,frond,finish,r};
 };
}

// Same planting frames as the arrival assembly, including the clear bridge slot.
// Split by bed and shelf row so that a view along the hall never draws all racks.
export function plantArrival(group,make,layout,{hallOnly=false}={}){
 const room=layout.rooms.find(q=>q.id==='d02-arrival-1');
 group.position.set(...room.center);
 const hall=make(group,'Arrival / seating islands',501),{r}=hall;
 function palm(b,x,y,z,h){
  for(let i=0;i<11;i++){
   const a=i*2.4,q=i/11;
   b.frond(1,x,y,z,a,h*(.24+q*.48),h*(1-.61*q),h*.36,h*(.19+q*.16),5,.86+.24*q,.17);
  }
 }
 for(const [i,[x,z]] of [[-13,-9.5],[-12.5,9.5],[13,-9.5],[13.5,9.5],[-2.5,2.2]].entries()){
  const center=i===4,R=center?1.55:.86;
  if(!center){if(i%2)palm(hall,x,.86,z,1.94);else hall.bush(x,.86,z,1.71,3,15)}
  // The white ceramic lip is 0.9 m high. Plant the interior right up to that lip.
  for(let j=0;j<(center?35:21);j++){
   const a=j*2.4,u=(center?.51:.12)+(center?1.26:.95)*Math.sqrt(r());
   hall.crown(x+u*Math.sin(a),.875,z+u*Math.cos(a),.2+r()*.21,7,j%3?6:2);
  }
  for(let j=0;j<(center?19:13);j++){
   const a=j*tau/(center?19:13),dx=x+Math.cos(a)*R,dz=z+Math.sin(a)*R;
   hall.bush(dx,.82,dz,(center?.52:.71)*(.72+r()*.46),[0,2,5,0,4,3][j%6],7,a,4.8);
   hall.bush(dx,.85,dz,.38,7,4,a,3);
  }
 }
 const pots=[[-24.6,-15.6,1.1,1],[24.4,-15.6,1.2,1],[24.4,15.6,1.2,1],[24.6,-4.6,.9,4],[24.6,4.6,.9,4],
  [2.6,-15.9,.9,3],[-6.6,15.9,.9,0],[21.4,-15.9,.9,5],[20.6,15.9,.9,3]];
 for(const [x,z,s,k] of pots){
  if(k===1)palm(hall,x,.54*s,z,1.67*s);
  else hall.bush(x,.54*s,z,s*(k===3?1.17:1),k,13);
  hall.bush(x,.55*s,z,.4*s,2,7);
 }
 hall.finish();
 const lip=make(group,'Garden / spilling fern border',502,'trellis'),top=make(group,'Garden / trellis and pendant baskets',503,'trellis');
 for(let i=0;i<114;i++){
  const a=tau*(i+.2+r()*.6)/114,[x,z]=oval(a,.15),dir=Math.atan2(-z/16.81,-(x+4)/90.25);
  if(z>0&&Math.abs(x+2.5)<1.06)continue;
  lip.bush(x,4.28,z,.47+r()*.27,[0,2,6,0,3][i%5],6,dir,3.5);
  if(i%6===1)lip.bush(x,4.28,z,.42,5,4);
  const [vx,vz]=oval(a,-.035);
  const cascade=Math.pow(.5+.5*Math.sin(7*a+.6*Math.sin(a*11)),2);
  lip.crown(vx,4.32,vz,.22+r()*.31,5,i%3?2:6);
  if(r()>.21)lip.trail(vx,4.32,vz,.28+r()*.58+cascade*1.32,dir,r()>.4?3:2);
 }
 lip.finish();
 // Match the pots on the sixteen suspension points and the intersections
 // of the three runners with the 64 timber slats in arrival-atrium.
 // Leave the bays between trained shoots open to the sky.
 for(const [x,z] of basketCentres()){
  const turn=top.r()*tau;
  for(let j=0;j<5;j++){
   const t=turn+j*2.4;
   const reach=.31+.14*top.r(),lift=.09+top.r()*.21;
   top.frond(j%2?2:fig,x,6.478,z,t,reach,lift,.40,.13,3,1,.12*Math.sin(t));
  }
  for(let j=0;j<3;j++){
   const t=turn+j*tau/3;
   const drop=(j===1?.395:.28)+r()*.064;
   top.frond(j===2?2:7,x+.19*Math.cos(t),6.495,z+.19*Math.sin(t),t,
    .30,-drop,.34,.13,4,1,.045);
  }
 }
 // Two or three shoots from a joint read as a single crown at the door.
 // Grow along the tangent, then turn over the rail at the end.
 for(const [first,span,row] of [[2,3,1],[9,2,0],[16,4,2],[26,3,0],[31,2,1],
   [36,4,0],[43,2,2],[49,3,1],[56,3,0],[61,2,2]]){
  const rx=10.15+1.275*row,rz=4.75+.525*row;
  for(let i=0;i<span;i++){
   const a=tau*(first+i)/64,x=-4+rx*Math.cos(a),z=rz*Math.sin(a);
   const turn=Math.atan2(rz*Math.cos(a),-rx*Math.sin(a));
   const curl=.16+.26*top.r();
   top.frond(fig,x,7.215,z,turn,.63,-curl,.62,.022,3,1,.16);
   top.frond(2,x,7.215,z,turn-2.6,.41,-.28,.51,.012,2,1,-.2);
   if(i===0)top.frond(7,x,7.215,z,a,.22,-.57-top.r()*.25,.54,.02,3,1,-.11);
  }
 }
 // Preserve the placement stream for the beds and racks. The old
 // free planting used one size per tuft and one length per trailer.
 for(let i=0;i<125+42;i++)r();
 top.finish();
 growAtriumTree(group,make(group,'Garden / shade canopy',504,'fig'));
 // Stop at the aperture on the phone. The upper citrus beds and racks
 // belong to the separate Deck 3 finish and have their own budget.
 if(hallOnly)return;
 for(const side of [-1,1]){
  const bed=make(group,'Garden / citrus beds '+side,510+side,'citrus');
  for(const x of [-9,0]){
   for(const d of [-1,1]){
    const tx=x+1.4*d,z=side*7;
    bed.crown(tx,6.17,z,.95,19);bed.crown(tx,6.41,z,.76,13);
    for(let j=0;j<6;j++)bed.crown(tx+.51*Math.cos(j*1.047),6.12+r()*.29,z+.47*Math.sin(j*1.047),.58,8);
   }
   for(let j=0;j<27;j++)bed.bush(x-2.13+j*.164,4.61,side*7+(r()-.5)*.95,.47+r()*.58,[0,5,3,2,0][j%5],8);
   palm(bed,x,4.61,side*7,1.43);
  }
  bed.finish();
 }
 // The same sixteen labelled bays and three nutrient film heights as hydroponics.js.
 const bays=[[-18,-12,10],[-18,-7,8],[-18,7,11],[-18,12,15],[-9,-12,9],[-9,12,12],
  [0,-12,13],[0,12,8],[9,-12,11],[9,-7,12],[9,7,9],[9,12,14],[18,-12,8],[18,-7,10],[18,7,11],[18,12,13]];
 for(const line of [-12,-7,7,12]){
  const bed=make(group,'Hydroponics / row '+line,570+line),profile=[];
  for(const [x,z,k] of bays.filter(b=>b[1]===line)){
   const n=k===12?15:k===13?9:k===11||k===15?12:10;
   const stage=stageAt(x,z),pitch=4.16/(n-1);
   const fruit=k>=13,unitHeight=[.31,.31,.39,.36,.422,.55,.55,.32][k-8];
   const lift=unitHeight*[.60,.85,1][stage],span=pitch*[.84,1.27,1.25][stage];
   for(let shelf=0;shelf<3;shelf++)for(let row=0;row<2;row++)for(let i=0;i<n-row;i++){
    const u=x+pitch*(i+row*.5)-2.08,v=z+(row?-.33:.33),y=4.404+shelf*.88;
    const phase=1.87*shelf+2.35*row+.43*x,crest=Math.sin(phase+i*1.19);
    const h=lift*(.87+.116*crest+r()*.13);
    const lip=row===0&&(i===0||i===n-1);
    const w=Math.min(lip ? .38 : .515,span*(1.02-.094*crest+r()*.068));
    // Vary the pitch along the two planting lines. The outside
    // folds overlap, the lower leaf turns across the row. Show
    // the green reverse until this truss has started to fruit.
    const angle=(r()-.5)*1.18+(row?Math.PI:0);
    const reach=Math.min(.184,.41*w);
    const seed=firstCrop+k-8;
    const picking=fruit ? stage>0 && r()<(stage===2 ? .73 : .33) : r()>.29;
    bed.frond(picking?seed:seed+8,u,y,v,angle+Math.PI/2,reach,h,w,.032,2);
    bed.frond(seed+8,u,y,v,angle-Math.PI/2,reach,h*(.71+.29*r()),w*.98,.023,2);
    bed.frond(seed+8,u,y,v,angle+(i%2?Math.PI:0),.31*w,h*(.62+.28*r()),w*.92,0,1);
    cropBank(profile,x,y,z,i,row,n,pitch,stage,lift,phase);
   }
  }
  bed.finish().geometry.setAttribute('cropFold',new T.Float32BufferAttribute(profile,4));
 }
}

