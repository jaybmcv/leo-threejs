import assert from 'node:assert/strict';
import * as T from 'three';
import {dressWaterfalls} from '../src/walk/ship-waterfall.js';
import {lineZenWaterfall} from '../src/walk/ship-stone-ledges.js';

// From the middle crossing the old back of the top two shelves was
// suspended above the next shelf. A view through the falls may have
// gaps in the water, but not through the retaining stones.
const garden=new T.Group();
lineZenWaterfall(garden);
assert.equal(garden.children.length,1);
const cliff=garden.children[0],tris=cliff.geometry.index.count/3;
assert(cliff.userData.noCollide);
assert(tris<=1968);
cliff.updateMatrixWorld(true);
const ray=new T.Raycaster();
ray.ray.direction.set(1,0,0);
ray.far=2.05;
let count=0;
for(const [x,top,width] of [[128.5,3.05,4.8],[127.5,2.05,5.4],[126.5,1.1,6]]){
 // Inside the matching waterfall wall. Stay below the turned lip and
 // start at the waterline, including the original floating back.
 for(let k=-22;k<=22;k++){
  for(let h=.30;h<=top-.14;h+=.083){
   const z=26+k*width/50;
   ray.ray.origin.set(x-1,24.3+h,z);
   const hits=ray.intersectObject(cliff,false);
   assert(hits.some(({point:p})=>p.x>=x-.4&&p.x<=x+1),'Unbacked water at '+[x,h,z]);
   count++;
  }
 }
}

// Each of the three original spill planes still has its main sheet.
// The two edge returns flow from inside its lip down into the pond,
// without widening its original collision box or adding a draw.
const tiers=[[128.5,3.05,2.05,4.8],[127.5,2.05,1.1,5.4],[126.5,1.1,.3,6]].map(([x,top,bottom,width])=>{
 const g=new T.PlaneGeometry(width,top-bottom).rotateY(-Math.PI/2).translate(x-.35,24.3+(top+bottom)/2,26);
 const o=new T.Mesh(g);o.name='Zen_waterfall_tier';return o;
});
const seconds={value:0};
assert.equal(dressWaterfalls(tiers,seconds,null),3);
for(const o of tiers){
 const {position:p,flowCoords:f}=o.geometry.attributes;
 assert.equal(o.material.uniforms.time,seconds);
 assert.equal(p.count,f.count);
 assert(p.count<144);
 const left=new T.Box3(),right=new T.Box3(),point=new T.Vector3();
 let main=0;
 for(let i=0;i<p.count;i++){
  point.fromBufferAttribute(p,i);
  if(f.getW(i)>0){main++;continue;}
  (point.z<26?left:right).expandByPoint(point);
 }
 assert.equal(main,6);
 const lip=p.getY(0),width=Math.abs(p.getZ(0)-26);
 const centres=o.material.uniforms.spillCentres.value;
 assert.match(o.material.vertexShader,/spillAlpha=smoothstep/);
 assert.match(o.material.fragmentShader,/vec4\(c,spillAlpha\)/);
 // Both folds of each end vanish with their vertical water at grazing
 // incidence. The room's outer rail sees the rock. The crossings see water.
 for(const [side,b,eye] of [[0,left,[129.18,26,19.82]],[2,right,[135.73,25.93,33.16]]]){
  const mid=new T.Vector3(centres.getComponent(side),(lip+24.6)*.5,centres.getComponent(side+1));
  assert(b.containsPoint(mid));
  const facing=at=>Math.abs(new T.Vector3(...at).sub(mid).normalize().z);
  assert(facing(eye)>.33);
  if(side===2)assert(facing([121.30,26,29.51])<.145);
 }
 for(const b of [left,right]){
  assert(b.max.y>lip&&b.min.y<24.6,'Interrupted fall');
  assert(b.min.x>=p.getX(0)-.05&&b.max.x<=p.getX(0)+1.35);
  assert(b.min.z>=26-width-.5&&b.max.z<=26+width+.5);
 }
}

// Each exposed joint has a flush corner between pond and coping.
for(const [x,top,width] of [[128.5,3.05,4.8],[127.5,2.05,5.4],[126.5,1.1,6]]){
 for(const side of [-1,1]){
  const p=cliff.geometry.attributes.position;
  const end=26+side*(width/2+.125),levels=new Set();
  for(let i=0;i<p.count;i++)if(Math.abs(p.getZ(i)-end)<1e-4&&Math.abs(p.getX(i)-x-.76)<1e-4)levels.add(p.getY(i));
  assert.equal(levels.size,6,'Stepped return on pond end '+[x,top,side]);
 }
}
console.log('Pond retaining stone:',count,'sections backed,',tris,'triangles, one mesh');
