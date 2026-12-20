import {flightPane} from './bridge-casings.js';
import * as T from 'three';
import {measuredApertures} from './ship-freight-transoms.js';
import {installWallFrames,partitionSection,installCabinFrontFrames,fitBridgeClerestory} from './ship-wall-frames.js';
import {emitPart} from '../v2/liner-kit/kit/modules.mjs';
import {ROOM_ENTRY_HEIGHT,ROOM_WALL_DEPTH,FREIGHT_AIRLOCK_ROOM} from '../v2/room-entries.js';
import register from '../plan/ship-finish-register.json' with {type:'json'};
// The hull opening's original four inner corners include pitch and taper. The
// existing single optical face stays at its original setback.
// One continuous interior surround for the telescope sightline. Keep the
// measured pressure glass and its separate panes, including the tapered head.
export function observationSurround(rows){
 const nose=r=>r[0]===17&&r[1]===3&&!r[2]&&r[5]>200000&&r[6]===26750;
 const left=rows.find(r=>nose(r)&&r[10]===-150);
 const right=rows.find(r=>nose(r)&&r[7]===150);
 if(!left||!right||left[4]!==right[4])return rows;
 const span=left.slice();
 span[3]=right[10]-left[7];
 span.splice(8,6,...right.slice(8,14));
 return rows.filter(r=>r!==right).map(r=>r===left?span:r);
}
export async function installKitCasings(baked,layout){
 const rooms=new Map([...layout.fixedRooms,...layout.rooms].map(r=>[r.id,r])),chunks=new Map(),color=new T.Color(),reports={windows:{},portals:{},wideWindowMullions:0,triangles:0},used=new Set();
 const mat=new T.MeshStandardMaterial({name:'Guide_fitted_casings',vertexColors:true,side:T.DoubleSide,roughness:.51,metalness:.18}),lum=new T.MeshBasicMaterial({name:'Guide_casing_markers',vertexColors:true,side:T.DoubleSide});
 const bands=[...baked.bands.values()].filter(g=>/^Walk_band_/.test(g.name));
 function sink(d,x,z,l){const key=[d,Math.floor(x/36),Math.floor(z/36),l].join('|');let s=chunks.get(key);if(s)return s;
 let p=[],c=[],ix=[];s={p,c,ix,d,l,poly(v,t,col){let i=p.length/3;color.setHex(col);for(const a of v){p.push(...a);c.push(color.r,color.g,color.b);}for(let j=1;j+1<v.length;j++){ix.push(i,i+j,i+j+1);reports.triangles++;}}};chunks.set(key,s);return s;}
 const style=(id,deck)=>register.rooms[id]||register.decks[deck];
 const packed=observationSurround(await measuredApertures());
 const high=rooms.get('d20-bridge-9')?.hullFacadeContract?.reveal;
 for(const row of packed){
  // The flight sheet wraps these three rings to the skin. Count them
  // once and keep the legacy 2.2 m transom clear of the new glass.
  if(high&&flightPane(row)){reports.windows[20]=(reports.windows[20]||0)+1;continue;}
  const [deck,styleIndex,cabin]=row,look=['white','liner','flight','observatory'][styleIndex];const q=row.slice(3).map(n=>n*.001),W=q[0],H=q[1],a=Array.from({length:4},(_,i)=>new T.Vector3(...q.slice(2+3*i,5+3*i))),offset=a[0].clone().sub(new T.Vector3(...q.slice(14,17)));if(offset.lengthSq()<.0001)continue;offset.normalize();const {x,z}=a[0],w={deck,cabinId:!!cabin};
 const map=(u,v,depth)=>{const U=u/W,V=v/H;return [0,1,2].map(k=>((1-U)*a[0].getComponent(k)+U*a[1].getComponent(k))*(1-V)+((1-U)*a[3].getComponent(k)+U*a[2].getComponent(k))*V+offset.getComponent(k)*depth);};
 emitPart({solid:sink(deck,x,z,false),light:sink(deck,x,z,true)},{kind:'window',pass:cabin?1:2,look,W,H,map,provision:{margin:cabin ? .076 : .106,curveStep:1}});
 const panorama=deck===17&&x>200&&z<0&&a[1].z>0;
 if(W>3.25&&!panorama){const n=Math.ceil(W/3.25),mt=sink(deck,x,z,false),palette=look==='liner'?[0xfff0d7,0xeadcc5,0xc6a77a]:look==='observatory'?[0xc7d7df,0x9cb0bc,0x7e96a8]:[0xcbd4d1,0x8b9c9e,0x779095];for(let i=1;i<n;i++){partitionSection((p,c)=>mt.poly(p,null,c),(y,v,d)=>map(i*W/n+v,y,d),.006,H-.006,.054,.032,palette);reports.wideWindowMullions++;}}
 reports.windows[deck]=(reports.windows[deck]||0)+(panorama?2:1);}
 for(const r of rooms.values()){const assigned=style(r.id,r.deck),look=assigned==='preserve'?register.decks[r.deck]:assigned;if(r.deck===2||r.id===FREIGHT_AIRLOCK_ROOM||r.openPlan||!r.door||r.kind==='craft'||r.height<2.5)continue;
 for(const d of [r.door,...(r.bayAccessDoors||[])]){if(!d.outward||!d.width||!d.center)continue;const [x,y,z]=d.center,[nx,nz]=d.outward,tag=[r.deck,Math.round(x*10),Math.round(z*10)].join('|');if(used.has(tag))continue;used.add(tag);
 const W=d.width,H=ROOM_ENTRY_HEIGHT,den=Math.hypot(nx,nz);if(!den)continue;const X=nx/den,Z=nz/den;
 const map=(u,v,depth)=>[x+(u-W/2)*Z+(ROOM_WALL_DEPTH*.5+depth+.004)*X,y+v,z-(u-W/2)*X+(ROOM_WALL_DEPTH*.5+depth+.004)*Z];
 emitPart({solid:sink(r.deck,x,z,false),light:sink(r.deck,x,z,true)},{kind:'portal',W,H,map,look,pass:2,provision:{margin:.115}});reports.portals[r.deck]=(reports.portals[r.deck]||0)+1;}}
 const bridge=rooms.get('d20-bridge-9');reports.bridgeUpperPanels=fitBridgeClerestory(bridge,(p,c)=>sink(20,p[0][0],p[0][2],false).poly(p,null,c));
 for(const s of chunks.values()){if(!s.ix.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(s.p,3));g.setAttribute('color',new T.Float32BufferAttribute(s.c,3));g.setIndex(s.ix);g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,s.l?lum:mat);
 const k=Math.floor((-39.7+(s.d-1)*4+40.7)/4),band=baked.bands.get(k)||baked.bands.get(String(k))||bands.find(g=>g.userData.band===k);if(!band)throw Error('Missing ceiling/door band '+k);mesh.name='Guide_door_and_window_casing';band.add(mesh);}
 reports.partitions=installWallFrames(baked,layout);baked.cabinFrontFrames=installCabinFrontFrames(baked,layout);reports.cabinFronts=baked.cabinFrontFrames.count;return reports;
}
