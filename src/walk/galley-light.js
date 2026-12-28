import {Ray,ShapeUtils,Vector2,Vector3} from 'three';
import {registerBay} from './service-light.js';

// A continuous work light follows the hot pass round to the
// serving side. Each rolled end is on the far side of the last
// prep board. Look along the return from the bread rack.
const galleyLamp={
 name:'galley pass opal',pieces:['hob','table','cupboard','steam relief','pass','range','bread rack'],
 followPlan:true,ray:[.37,.72],height:3.235,ground:.013
};
function lens(lip=0){
 const rail=[],left=-19.1,bend=2.74,w=1.365+lip,hot=-11.275,cold=6.725;
 // Right hand end, inside bends, second end and the outside sweep.
 function bendAt(x,z,r,from,to,n){
  for(let i=0;i<=n;i++){
   const a=(from+(to-from)*i/n)*Math.PI*.5;
   rail.push([x+r*Math.cos(a),z+r*Math.sin(a)]);
  }
 }
 bendAt(18.13,hot,w,-1,1,16);
 bendAt(left,hot+bend,bend-w,-1,-2,9);
 bendAt(left,cold-bend,bend-w,2,1,9);
 bendAt(18.72,cold,w,-1,1,16);
 bendAt(left,cold-bend,bend+w,1,2,9);
 bendAt(left,hot+bend,bend+w,2,3,9);
 return rail;
}
function fill(shape){
 return ShapeUtils.triangulateShape(shape.map(([a,b])=>new Vector2(a,b)),[]).flat();
}
// Draw exactly one warm footprint from the same corners as the
// face of the glass. A projection reverses the winding on the deck.
function passLight(under,deck){
 const {height:h,ground:g,ray:[dx,dz]}=galleyLamp;
 const rail=lens(),ix=fill(rail);
 under.polygon('opal',rail.map(([a,b])=>[a,b,h]),ix);
 deck.polygon('warmPool',rail.map(([a,b])=>[b+(h-g)*dz,a+(h-g)*dx,g]),ix.slice().reverse());
 let previous=rail.map(([a,b])=>[a,b,h]);
 function join(colour,lip,y){
  const next=lens(lip).map(([a,b])=>[a,b,y]),n=next.length,faces=[];
  for(let i=0;i<n;i++){
   const j=(i+1)%n;
   faces.push(i,n+i,n+j,i,n+j,j);
  }
  under.polygon(colour,previous.concat(next),faces);
  previous=next;
 }
 join('ink',.045,h-.011);
 join('flight',.114,h-.011);
 join('weft',.16,h+.012);
 join('ink',.168,3.296);
}

// The existing hull runs on past the main pass into the windows.
// Work in the corrected footprint. The passage and the threshold
// occupy different amounts of space on the two ships.
function stock(room,under,deck){
 const [ox,,oz]=room.frame.origin;
 const field=room.polygon.map(([x,z])=>[x-ox,z-oz]),ix=fill(field);
 under.polygon('paper',field.map(([x,z])=>[x,z,3.293]),ix);
 deck.polygon('enamel',field.map(([x,z])=>[z,x,.01]),ix.slice().reverse());
 const a=Math.min(...field.map(p=>p[1]));
 // The side facing the pod hall is open on desktop. Finish the
 // ends of the ceiling and the deck at the cut, above the clearway.
 const x=Math.min(...field.map(p=>p[0])),z=Math.max(...field.filter(p=>p[0]===x).map(p=>p[1]));
 under.pressing('weft',[[x,a,3.255],[x+.26,a,3.255],[x+.26,z,3.255],[x,z,3.255]],3.399);
 under.rect('flight',x+.047,a,x+.214,z,3.254);
 deck.rect('ripple',a,x,z,x+.126,.012);
 // Keep the through strip aligned with the real galley door. The
 // lighter lane crosses the work light, which continues over it.
 const reach=16.922;
 deck.rect('flight',a,-1.981,reach,1.103,.011);
 for(const u of [-1.958,1.051])deck.rect('ripple',a,u,reach,u+.03,.012);
 deck.rect('ripple',reach-.032,-1.958,reach,1.081,.012);
 // The work runs turn with the ship. Mark a sill joint only along
 // the curve, using its measured chords under the window band.
 for(let i=0;i<field.length;i++){
  const [x,z]=field[i],[u,v]=field[(i+1)%field.length];
  if(z<16||v<16||x>=u)continue;
  deck.polygon('ripple',[[z-.186,x,.011],[z-.12,x,.011],[v-.12,u,.011],[v-.186,u,.011]]);
 }
}

// Clear wash panels over each pair of islands. The joints carry
// across the aisle and end at the inner lip of the work light.
function lining({rect,polygon,pressing}){
 // Close the five original light channels in their housings.
 // On the light ship the stock strips extend to y=3.25. Both
 // long sides of the opal pass below these lids.
 // Return the vertical walls just inside the rolled edge. Running
 // them beneath the glass causes subpixel breaks on grazing views.
 for(const [z,l,r] of [[-12,-21.542,-20.68],[-12,18.79,21.542],
  [-6,-20.86,21.542],[0,-20.86,21.542],[6,19.42,21.542],[12,-21.542,21.542]]){
  const v=.153;
  pressing('flight',[[l,z-v,3.244],[r,z-v,3.244],[r,z+v,3.244],[l,z+v,3.244]],3.309);
  rect('paper',l+.058,z-.127,r-.058,z+.127,3.242);
  for(const a of [-18.94,-11.63,-.5,10.62,18.62]){
   if(a<l||a>r)continue;
   rect('ripple',a-.075,z-.141,a+.075,z+.141,3.24);
   rect('flight',a-.046,z-.088,a+.047,z+.088,3.239);
  }
 }
 const start=-9.797,end=5.237;
 for(let i=0;i<4;i++){
  const x=i*11-17;
  const seam=(h,v)=>[[x-4.89-v,start+.59-v,h],[x+4.654+v,start+.59-v,h],
   [x+5.004+v,start+.94-v,h],[x+5.004+v,end-.29+v,h],
   [x+4.744+v,end-.03+v,h],[x-4.88-v,end-.03+v,h],
   [x-5.2-v,end-.35+v,h],[x-5.2-v,start+.9-v,h]];
  polygon('flight',seam(3.289,.029));
  polygon('paper',seam(3.284,0));
  const a=x-.466;
  rect('flight',a-4.565,-2.04,a+5.30,-1.99,3.281);
  for(const u of [x-4.66,x+4.44]){
   rect('ripple',u-.136,-2.082,u+.136,-1.967,3.277);
   rect('teal',u-.076,-2.041,u+.073,-2.006,3.275);
  }
 }
}

// A single throw. Sweep the two tangent edges of each box through
// the height of the piece. The raised pass has its own four feet
// and a shelf separated from the top by the open air underneath.
function shadows(deck,room,colliders,islands,cases,pot){
 const {ray:[dx,dz]}=galleyLamp,ground=.018;
 function piece(x,z,w,d,top,low=ground){
  const at=(a,b,y)=>[z+a+(y-ground)*dz,x+b+(y-ground)*dx,ground];
  deck.polygon('lavender',[at(-d,-w,low),at(d,-w,low),at(d,-w,top),
   at(d,w,top),at(-d,w,top),at(-d,w,low)]);
 }
 for(const c of cases){
  const w=((c.right??1.1)+1.1)*.5,x=c.x-1.1+w,z=c.front+.55;
  piece(x,z,w,.551,2.6);
  if(c===pot){
   piece(x,z,.939,.46,2.78,2.59);
   piece(x-.431,z,.128,.126,3.036,2.77);
  }
 }
 for(const {x,z} of islands){
  piece(x,z,3.5,.551,.90);
  piece(x,z,3.55,.625,.98,.90);
 }
 // The high carts and second range are supplied by the ship at
 // these mounts on the large payload. Never print one on bare deck.
 const probe=new Ray(new Vector3(),new Vector3(0,-1,0)),[ox,oy,oz]=room.frame.origin;
 function meets(x,z,h){
  probe.origin.set(ox+x,oy+h+.12,oz+z);
  const r=colliders.raycast(probe,.14);
  return r&&r.normal.y>.999&&Math.abs(r.distance-.12)<.012;
 }
 for(const {x,z} of islands){
  const a=z+3.65;
  if(!meets(x,a-.17,1.829)||!meets(x,a+.34,1.019))continue;
  for(const i of [-1,1]){
   for(const j of [-1,1])piece(x+1.465*i,a+.465*j,.061,.061,.97);
   piece(x+1.39*i,a-.43,.047,.044,1.81,.99);
  }
  piece(x,a,1.575,.565,1.024,.914);
  piece(x,a-.18,1.48,.29,1.822,1.754);
 }
 for(const [x,z] of [[-126,47.2],[-107,58.6]]){
  const u=x-ox,v=z-oz;
  if(meets(u,v,2.149))piece(u,v,.868,.466,2.149);
 }
 for(const [x,z] of [[-129,54.4],[-101,56.6]]){
  const u=x-ox,v=z-oz;
  if(!meets(u,v,2.784))continue;
  piece(u,v,1.775,.68,1.074);
  for(const side of [-1,1])piece(u+side*1.55,v-.55,.052,.052,2.45,1.046);
  piece(u,v-.04,1.765,.66,2.78,2.442);
 }
}

export function* lightGalley(shop,room,colliders,islands,cases,pot){
 const under=shop.face((x,z,h)=>shop.point(z,h,-x));
 const deck=shop.deck(0,0,'bonded');
 stock(room,under,deck);
 lining(under);
 yield;
 passLight(under,deck);
 yield;
 shadows(deck,room,colliders,islands,cases,pot);
 registerBay(room,galleyLamp);
}
