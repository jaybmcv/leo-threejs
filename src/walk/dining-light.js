import * as T from 'three';
import {dinnerX,dinnerZ} from './light-sources.js';

// All points in deck metres. The louvres above the tables aim along
// the same rays as the aft/starboard sun. Project each characteristic
// face once and merge it into the enamel draw. No shadow render pass.
const fall=[.5/.3,-.81/.3];
const project=([x,y,z])=>[x+fall[0]*y,z+fall[1]*y];
function crop(poly,dist){
 const cut=[];
 for(let i=0;i<poly.length;i++){
  const a=poly[i],b=poly[(i+1)%poly.length],u=dist(a),v=dist(b);
  if(u>=0)cut.push(a);
  if((u<0)!==(v<0))cut.push(a.map((q,j)=>q+(b[j]-q)*u/(u-v)));
 }
 return cut;
}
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

export function diningCasts(layout,room,kit){
 const {box,add}=kit;
 const [cx,,cz]=room.center;
 function print(p,tone='plum',y=.012){
  for(const [k,b,s] of [[0,-.94,1],[0,50.94,-1],[1,27.46,1],[1,67.64,-1]])p=crop(p,v=>s*(v[k]-b));
  if(p.length<3)return;
  const shape=new T.Shape(p.map(([x,z])=>new T.Vector2(x,-z)));
  add(new T.ShapeGeometry(shape).rotateX(-Math.PI/2),0,y,0,tone);
 }
 function top(x,z,w,d,h){
  const a=x-w/2,b=z-d/2;
  print([[a,b],[a+w,b],[a+w,b+d],[a,b+d]].map(([u,v])=>project([u,h,v])));
 }
 function block(x,z,w,d,h,start=0){
  const a=x-w/2,b=z-d/2;
  print([[a,start,b],[a,h,b],[a+w,h,b],[a+w,h,b+d],[a+w,start,b+d],[a,start,b+d]].map(project));
 }
 // The buffet hides the low window return. The sill, jambs and reveal
 // determine where direct sunlight resumes behind the service line.
 print([[-1,60],[51,60],[51,68],[-1,68]],'plum',.009);
 for(const w of layout.windows.filter(w=>w.roomId===room.id))print(aperturePrint(w,room.y),'chalk',.011);
 block(cx,cz+15,39,1.18,.98);
 top(cx,cz+15,39.26,1.81,2.74);
 for(const u of [-15,-8,8,15]){
  top(cx+u,cz+15,4.08,1.11,1.92);
  for(const t of [-1,1])block(cx+u+t*1.886,cz+15,.09,.098,2.41);
 }
 for(const dx of dinnerX)for(const dz of dinnerZ){
  const x=cx+dx,z=cz+dz;
  top(x,z,3.52,1.67,.842);
  for(const k of [-1,1]){
   block(x+k*1.29,z,.18,1.19,.79);
   for(const s of [-1,1]){
    const u=x+k,v=z+s*1.25;
    top(u,v,.64,.62,.5);
    block(u,v+s*.284,.707,.124,1.04,.43);
    for(const h of [-1,1])for(const j of [-1,1])block(u+h*.23,v+j*.22,.058,.058,.5);
   }
  }
  top(x,z,1.98,.196,3.24);
  for(const u of [-.77,0,.77]){
   const drop=u?2.823:2.761;
   block(x+u,z,.044,.044,3.245,drop-.06);
   block(x+u,z,.236,.19,drop,drop-.208);
  }
 }
 // Continuous light boxes just above the opal rods. Their return fins
 // follow the keyed throw. Keep breaks between the light runs.
 for(const dx of [-21,-11,7,18]){
  const x=cx+dx;
  box(x,3.378,cz+2,1.02,.209,30,'ink',.031);
  box(x,3.272,cz+2,.46,.037,29.7,'chalk');
  for(let j=-12;j<=16;j+=2)box(x,3.243,cz+j,1.04,.112,.072,'walnut');
  top(x-.46,cz+2,.23,30,3.27);
 }
 return {block,top};
}
