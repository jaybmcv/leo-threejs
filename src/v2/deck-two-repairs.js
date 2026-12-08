import * as T from 'three';
import fitout from '../plan/room-fitout-overrides-v2.json' with {type:'json'};
import {K} from './liner-kit/bridge/surface-kit.mjs';
import {guideMaterials} from './arrival-bridge-fields.js';

const hangar='d02-hangar-9', workshop='d02-maintenance-aft';
const structuralBack=new T.MeshStandardMaterial({name:'D02_Liner_recess_backing',color:0xc2b59f,roughness:.94});
const railBronze=new T.MeshStandardMaterial({name:'D02_Liner_handrail',color:0xa88960,metalness:.47,roughness:.41});
const stringer=new T.MeshStandardMaterial({name:'D02_Liner_stair_stringer',color:0x66523e,metalness:.28,roughness:.62});
import {inDeckTwoStair} from './deck-two-stair-bounds.js';
function footprint(b,pad){return [b.min.x-pad,b.min.z-pad,b.max.x+pad,b.max.z+pad]}
function rect([x,z,X,Z]){return [[x,z],[X,z],[X,Z],[x,Z]];}
function fitStairSurface(o,kind){
 const g=o.geometry.clone(),P=g.attributes.position,N=g.attributes.normal;if(!N||!P)return;
 const uv=new Float32Array(P.count*2),rgb=new Float32Array(P.count*3),v=new T.Vector3(),n=new T.Vector3(),normal=new T.Matrix3().getNormalMatrix(o.matrixWorld);
 g.computeBoundingBox();const B=new T.Box3().setFromObject(o,true),col=new T.Color();
 for(let i=0;i<P.count;i++){v.fromBufferAttribute(P,i).applyMatrix4(o.matrixWorld);n.fromBufferAttribute(N,i).applyMatrix3(normal).normalize();
  const wood=kind!=='riser'&&n.y>.66,under=n.y<-.66,tile=wood?K.walk:K.plain;
  const u=(v.x-B.min.x)/Math.max(.001,B.max.x-B.min.x),z=(v.z-B.min.z)/Math.max(.001,B.max.z-B.min.z);
  uv[i*2]=(tile%4+.012+.976*(wood?(.07+.55*u):.5))/4;uv[i*2+1]=(Math.floor(tile/4)+.012+.976*(wood?(.06+.88*z):.5))/4;
  col.setHex(wood?0xd5bd9a:under?0xbda982:0xe5d7bb);rgb.set([col.r,col.g,col.b],i*3);
 }g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(rgb,3));o.geometry=g;o.material=guideMaterials().metal;o.userData.linerStair=true;
}
// Before batching, use the actual placed workshop meshes and paint bounds. These can be moved by a fit-out override.
export function collectDeckTwoRepairs(ship,layout){
 const d=layout.decks.find(d=>d.number===2),y=d.y,extraPads=new Map(),inlays=new Map(),stats={benches:0,paint:0,stairs:0,shaftGlass:0,bulkhead:0};
 const add=(map,id,row)=>{if(!map.has(id))map.set(id,[]);map.get(id).push(row);};
 const box=new T.Box3(),c=new T.Vector3(),items=[];ship.root.updateMatrixWorld(true);
 ship.root.traverse(o=>{if(o.isMesh&&(o.name==='Worktop'||/^(Pad_(safety_edge|guide_line|number_stencil)|Handling_lane|Shuttle_transfer_bulkhead|Stair_(tread_up|tread_return|riser_up|riser_return|main_landing|half_landing|support_stringer|outer_wall|end_wall)|Transit_handrail)$/i.test(o.name)))items.push(o);});
 for(const o of items){
  if(!o.visible||!o.geometry?.attributes.position)continue;box.setFromObject(o,true);box.getCenter(c);
  if(o.name==='Worktop'&&c.x>=-214&&c.x<=-154&&Math.abs(c.z)<18&&Math.abs(c.y-y-.86)<.2){add(extraPads,workshop,footprint(box,.38));stats.benches++;continue}
  if(c.x>148&&c.x<223&&Math.abs(c.z)<60&&Math.abs(c.y-y)<.12&&/^(Pad_|Handling_lane)/.test(o.name)){
   // The stencil is the sole surface in this footprint. Its underside is below the deck and its painted top meets the tile.
   add(inlays,hangar,rect(footprint(box,0)));o.position.y+=y+.025-box.max.y;stats.paint++;continue;
  }
  if(o.name==='Shuttle_transfer_bulkhead'&&c.x>210&&c.x<222&&Math.abs(c.z)<1&&Math.abs(c.y-y-3.25)<.15){o.removeFromParent();stats.bulkhead++;continue}
  if(!inDeckTwoStair(layout,c.x,c.z)||c.y<y-.15||c.y>=y+3.999)continue;
  // The open rails already guard the actual drops. A hidden baked shaft
  // wall would still seal both ends of the landing in the collision export.
  if(o.userData.clearStair){o.removeFromParent();stats.shaftGlass++;continue;}
  if(/^Stair_(tread_|riser_|main_landing|half_landing)/.test(o.name)){fitStairSurface(o,o.name.includes('riser')?'riser':'tread');stats.stairs++;}
  else if(o.name==='Transit_handrail')o.material=railBronze;else if(o.name==='Stair_support_stringer')o.material=stringer;
 }
 const r=layout.rooms.find(r=>r.id===workshop),rug=fitout[workshop]?.add?.find(p=>p.part==='mission_timer_rug');if(r&&rug){const x=r.center[0]+rug.at[0],z=r.center[2]+rug.at[2],w=rug.size[0]/2,h=rug.size[2]/2;
  // The source rug top is +.025 m, exactly the floor plane. Cut its footprint out; preserve the red rug and operational timer.
  add(inlays,workshop,rect([x-w,z-h,x+w,z+h]));
 }
 return {extraPads,inlays,stats};
}
export function finishBackings(shell,r){
 // Only uniform, opaque structural wall runs receive the two-sided wall kit. The structural mesh retains collision.
 // The backing is deliberately blank in the shadow joints. No previous decorative finish is submitted underneath.
 for(const o of shell.children)if(o.name==='V2_glass_wall'&&o.visible&&!o.material.transparent){o.material=structuralBack;}
}

