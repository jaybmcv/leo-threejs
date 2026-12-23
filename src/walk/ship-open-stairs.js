import {retireHangarRaster} from './ship-hangar-raster.js';
import {shortenWingAmber} from './ship-wing-amber.js';
// Open the same switchback cores as the Deck 2 reference. The aft core's wall
// triangles were copied to the phase-six atrium render pass and its distant copy.
import * as T from 'three';
import {buildInTurns} from '../v2/yield-to-page.js';
import {TRANSIT_CORES} from '../plan/v1.js';
const cores=TRANSIT_CORES.flatMap(c=>[-1,1].map(s=>({x:c.stairX,z:s*c.stairZ,last:c.lastDeck})));
const clearNames=/^Stair_(outer_wall|end_wall|gallery_wall|gallery_door_header)$/;
const lining=/^Refined_(corridor_lining|well_clad_inlay|well_glass_inlay)$/;
const boxes=cores.map(c=>new T.Box3(new T.Vector3(c.x-4.75,-39.95,c.z-2.75),new T.Vector3(c.x+4.75,41.1,c.z+2.75)));
const storey=y=>Math.floor((y+39.7+.02)/4)+1;
function plane(c,l,h,tol=.018){
 const x0=l.x-c.x,x1=h.x-c.x,z0=l.z-c.z,z1=h.z-c.z;
 if(x0 < -4.68-tol||x1>4.68+tol||z0< -2.68-tol||z1>2.68+tol)return false;
 return [-1,1].some(s=>Math.min(s*z0,s*z1)>2.495-tol&&Math.max(s*z0,s*z1)<2.646+tol||
 Math.min(s*x0,s*x1)>4.495-tol&&Math.max(s*x0,s*x1)<4.646+tol);
}
function openFace(l,h,decorate=false){if(h.y< -39.96||l.y>40.0)return false;
 // The pilot's art and original apertures are kept as supplied.
 if(l.y>=-35.72&&h.y<=-31.69)return false;
 for(const c of cores)if(plane(c,l,h,decorate?.065:.006)&&l.y<-39.7+(c.last-1)*4+3.50)return true;return false;
}
const skinPoint=new T.Vector3();
function strip(o,report,unranged=false){
 const g=o.geometry,p=g?.attributes.position,rs=g?.userData?.preparedRanges;if(!p||o.isInstancedMesh||!unranged&&!rs?.some(r=>clearNames.test(r.name)||lining.test(r.name)))return;
 const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3(),lo=new T.Vector3(),hi=new T.Vector3(),ix=g.index,total=(ix?.count??p.count)/3,drop=new Uint8Array(total);
 let gone=0;const work=unranged?[{name:'Phase 6 stair envelope',start:0,count:total}]:rs;
 if(unranged){if(!g.boundingBox)g.computeBoundingBox();const b=g.boundingBox.clone().applyMatrix4(o.matrixWorld);if(!boxes.some(e=>b.intersectsBox(e)))return;}
 for(const row of work){if(!unranged&&!clearNames.test(row.name)&&!lining.test(row.name))continue;
  for(let f=row.start;f<row.start+row.count;f++){const i=f*3;
   for(const [j,v]of[[0,a],[1,b],[2,c]])v.fromBufferAttribute(p,ix?ix.getX(i+j):i+j).applyMatrix4(o.matrixWorld);
   lo.copy(a).min(b).min(c);hi.copy(a).max(b).max(c);
   if(!openFace(lo,hi,lining.test(row.name)))continue;
   // Keep the original landing and every tread, cap and support inside the shell.
   if(unranged&&hi.y-lo.y<1.18&&!(hi.y-lo.y<.025&&(hi.x-lo.x>.6||hi.z-lo.z>.6)&&Math.abs((hi.y+39.7)/4-Math.round((hi.y+39.7)/4))<.075))continue;
   drop[f]=1;gone++;report.sources[row.name]=(report.sources[row.name]||0)+1;
  }}
 if(!gone)return;const counts=new Uint32Array(total+1),ids=new (ix?.array.constructor??Uint32Array)((total-gone)*3);let n=0;
 for(let f=0;f<total;f++){counts[f+1]=counts[f]+drop[f];if(!drop[f])for(let i=f*3;i<f*3+3;i++)ids[n++]=ix?ix.getX(i):i;}
 const next=new T.BufferGeometry();for(const [k,a]of Object.entries(g.attributes))next.setAttribute(k,a);next.setIndex(new T.BufferAttribute(ids,1));
 next.boundingBox=g.boundingBox?.clone()??null;next.boundingSphere=g.boundingSphere?.clone()??null;next.userData={...g.userData};
 if(rs)next.userData.preparedRanges=rs.map(r=>({...r,start:r.start-counts[r.start],count:r.count-counts[r.start+r.count]+counts[r.start]})).filter(r=>r.count);
 o.geometry=next;if(!n)o.visible=false;
}
// The collider's indirect triangle order is independent of its render mesh. Remove
// only whole triangles on these six wall planes. Rebuild the affected index
// while preserving face numbers used by sight flags and the prepared BVH.
function* openCollisions(col,report){
 if(!col)return;
 for(const b of col.bands.values()){const g=b.geometry,ix=g.index;if(!ix)continue;const lost=new Map(),retained=new Map(),lo=new T.Vector3(),hi=new T.Vector3();
  // Only index slots visited by this cast can change. The new face
  // can lie outside its old leaf, so keep the path to the *old* slot.
  const nodes=new Set();
  b.bvh.shapecast({intersectsBounds:(bb,leaf,score,depth,id)=>{
   if(!boxes.some(box=>box.intersectsBox(bb)))return false;
   nodes.add(id);return true;
  },intersectsTriangle:(tri,f)=>{
   lo.copy(tri.a).min(tri.b).min(tri.c);hi.copy(tri.a).max(tri.b).max(tri.c);
   const core=cores.find(c=>Math.abs(c.x-tri.a.x)<7&&Math.abs(c.z-tri.a.z)<5);if(!core)return false;
   const height=hi.y-lo.y,span=Math.max(hi.x-lo.x,hi.z-lo.z);
   // The visible lining pass also removes both 6 mm skins of the trim. Their
   // original high strip at 0.57–0.65 m still stopped a standing player.
   // Match its narrow size and its two native height intervals on this storey.
   const fy=-39.7+4*Math.round((lo.y+39.7)/4),h0=lo.y-fy,h1=hi.y-fy;
   const retiredTrim=openFace(lo,hi,true)&&span>1.25&&height<=.095&&
    (h0>=.006&&h1<=.115||h0>=.55&&h1<=.665);
   if(openFace(lo,hi)&&height>1.18||retiredTrim)lost.set(f,core);else if(!openFace(lo,hi)&&Math.abs(hi.y-lo.y)<.5&&Math.abs(tri.a.y+39.7-Math.round((tri.a.y+39.7)/4)*4)<.35)retained.set(core,f);return false;}});
  if(!lost.size)continue;
  // Redirect retired face slots to an already retained stair/landing face in
  // the same core and band. This adds no new collision surface, preserves
  // the triangle numbering used by sight flags, and shares the vertex pool.
  const index=ix.array.slice();let changed=0;for(const [f,core]of lost){const other=retained.get(core);if(other==null)continue;index.set(ix.array.subarray(other*3,other*3+3),f*3);changed++;}
  if(!changed)continue;const ng=new T.BufferGeometry();ng.setAttribute('position',g.attributes.position);ng.setIndex(new T.BufferAttribute(index,1));ng.boundingBox=g.boundingBox;ng.boundingSphere=g.boundingSphere;b.geometry=ng;b.bvh.geometry=ng;b.bvh.refit(nodes);report.collisionTriangles+=changed;
  yield;
 }
}
export function openDesktopStairs(ship,baked,haze,turn=null){
 return buildInTurns(openings(ship,baked),turn);
}
function* openings(ship,baked){
 const report={sources:{},collisionTriangles:0,wingAmber:shortenWingAmber(ship,baked)};
 yield;
 report.hangarRaster=retireHangarRaster(ship,baked);
 yield;
 for(const band of baked.bands.values()){
  band.updateWorldMatrix(true,true);
  for(const o of band.children)if(o.isMesh)strip(o,report);
  yield;
 }
 for(const root of new Set([ship.v2PreparedFacade,ship.v2Haze,ship.v2PreparedHaze].filter(Boolean))){root.updateWorldMatrix(true,true);root.traverse(o=>{if(o.isMesh&&/P6_tower_architecture/.test(o.name))strip(o,report,true);});}
 yield;
 yield* openCollisions(ship.v2PreparedColliders,report);
 ship.root.userData.desktopOpenStairs=report;return report;
}
