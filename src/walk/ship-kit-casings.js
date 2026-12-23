import {flightPane} from './bridge-casings.js';
import * as T from 'three';
import {paint} from '../album.js';
import {measuredApertures} from './ship-freight-transoms.js';
import {installWallFrames,partitionSection,installCabinFrontFrames,fitBridgeClerestory} from './ship-wall-frames.js';
import {emitPart} from '../v2/liner-kit/kit/modules.mjs';
import {ROOM_ENTRY_HEIGHT,ROOM_WALL_DEPTH,FREIGHT_AIRLOCK_ROOM} from '../v2/room-entries.js';
import register from '../plan/ship-finish-register.json' with {type:'json'};
// The hull opening's original four inner corners include pitch and taper. The
// existing single optical face stays at its original setback.
// A continuous cabin-side lining follows the curved head. Preserve
// every measured piece of pressure glass. The two inner mouldings
// used to cut straight through the telescope and reading panoramas.
const nose=r=>r[0]===17&&r[1]===3&&!r[2]&&r[5]>200000&&r[6]===26750;
export function observationSurround(rows){
 const panes=rows.filter(nose).sort((a,b)=>a[7]-b[7]);
 if(panes.length!==4||panes[0][7]!==-6450||panes[3][10]!==6450)return rows;
 const left=panes[0],right=panes[3];
 if(!panes.every((r,i)=>r[4]===left[4]&&(!i||r[7]-panes[i-1][10]===300)))return rows;
 const span=left.slice();
 span.jambs=panes.flatMap(r=>[[r[7],r[5],r[14]],[r[10],r[8],r[11]]]);
 span[3]=right[10]-left[7];
 span.splice(8,6,...right.slice(8,14));
 return rows.filter(r=>!nose(r)||r===left).map(r=>r===left?span:r);
}

// Follow both measured curves independently, through all eight jamb
// stations. Linear extension beyond an end preserves the corner return.
export function sightReturn(row,u,v){
 const a=row.jambs,last=a.at(-1),z=a[0][0]+row[3]*u;
 let i=1;
 while(i<a.length-1&&a[i][0]<z)i++;
 const at=p=>p[1]+v*(p[2]-p[1]);
 const t=(z-a[i-1][0])/(a[i][0]-a[i-1][0]);
 return .001*((1-t)*at(a[i-1])+t*at(a[i])-(1-u)*at(a[0])-u*at(last));
}
// The long wings have two rows of ten pressure panes. Two individual
// ogees leave a slit of sky between them under the metal stay. Where
// the apertures share a web, run a single steel return from one
// measured edge to the next. Keep the head, sill and end mouldings.
export function wingWebs(rows){
 const bank=rows.filter(r=>r[0]===17&&r[1]===3&&!r[2]&&r[5]>0&&r[8]<=203000&&r[6]===26750);
 const webs=new Map();
 for(const a of bank){
  const b=bank.find(r=>r[5]-a[8]===300&&r[14]-a[11]===300&&
   r[6]===a[9]&&r[15]===a[12]&&Math.sign(r[7])===Math.sign(a[10]));
  if(!b)continue;
  const corner=(r,i)=>[r[i]*.001,r[i+1]*.001,r[i+2]*.001-Math.sign(r[i+2])*.07];
  webs.set(a,{...webs.get(a),right:[corner(a,8),corner(b,5),corner(b,14),corner(a,11)]});
  webs.set(b,{...webs.get(b),left:true});
 }
 return webs;
}
import {yieldEvery} from '../v2/yield-to-page.js';
export async function installKitCasings(baked,layout,portalSigns=[],turn=null){
 const pause=turn&&yieldEvery(10,turn);
 // Each opening takes a single casing. The sign array includes both
 // faces of a public jamb. Keep the original moulding for every other
 // opening, including side entrances to the same room.
 const enamel=new Set(portalSigns.flatMap(s=>s.doors));
 const rooms=new Map([...layout.fixedRooms,...layout.rooms].map(r=>[r.id,r])),chunks=new Map(),color=new T.Color(),reports={windows:{},portals:{},wideWindowMullions:0,triangles:0},used=new Set();
 const mat=new T.MeshStandardMaterial({name:'Guide_fitted_casings',vertexColors:true,side:T.DoubleSide,roughness:.51,metalness:.18}),lum=new T.MeshBasicMaterial({name:'Guide_casing_markers',vertexColors:true,side:T.DoubleSide});
 const bands=[...baked.bands.values()].filter(g=>/^Walk_band_/.test(g.name));
 function sink(d,x,z,l){const key=[d,Math.floor(x/36),Math.floor(z/36),l].join('|');let s=chunks.get(key);if(s)return s;
 let p=[],c=[],ix=[];s={p,c,ix,d,l,poly(v,t,col){let i=p.length/3;color.setHex(col);for(const a of v){p.push(...a);c.push(color.r,color.g,color.b);}for(let j=1;j+1<v.length;j++){ix.push(i,i+j,i+j+1);reports.triangles++;}}};chunks.set(key,s);return s;}
 const style=(id,deck)=>register.rooms[id]||register.decks[deck];
 const jointInk=new T.Color(paint.key).getHex();
 const packed=observationSurround(await measuredApertures()),webs=wingWebs(packed);
 const high=rooms.get('d20-bridge-9')?.hullFacadeContract?.reveal;
 for(const row of packed){if(pause)await pause();
  // The flight sheet wraps these rings to the skin. Count them
  // once in the aperture count. The native glass is unchanged.
  if(high&&flightPane(row)){reports.windows[20]=(reports.windows[20]||0)+1;continue;}
  const [deck,styleIndex,cabin]=row,look=['white','liner','flight','observatory'][styleIndex];const q=row.slice(3).map(n=>n*.001),W=q[0],H=q[1],a=Array.from({length:4},(_,i)=>new T.Vector3(...q.slice(2+3*i,5+3*i))),offset=a[0].clone().sub(new T.Vector3(...q.slice(14,17)));if(offset.lengthSq()<.0001)continue;offset.normalize();const {x,z}=a[0],w={deck,cabinId:!!cabin};
 const panorama=!!row.jambs;
 const map=(u,v,depth)=>{const U=u/W,V=v/H;return [0,1,2].map(k=>((1-U)*a[0].getComponent(k)+U*a[1].getComponent(k))*(1-V)+((1-U)*a[3].getComponent(k)+U*a[2].getComponent(k))*V+offset.getComponent(k)*depth+(panorama&&k===0?sightReturn(row,U,V):0));};
 const web=webs.get(row),solid=sink(deck,x,z,false);
 if(web?.right)solid.poly(web.right,null,jointInk);
 emitPart({solid,light:sink(deck,x,z,true)},{kind:'window',pass:cabin?1:2,look,W,H,map,provision:{web,margin:cabin ? .076 : .106,curveStep:panorama?.7:1}});
 if(W>3.25&&!panorama){const n=Math.ceil(W/3.25),mt=sink(deck,x,z,false),palette=look==='liner'?[0xfff0d7,0xeadcc5,0xc6a77a]:look==='observatory'?[0xc7d7df,0x9cb0bc,0x7e96a8]:[0xcbd4d1,0x8b9c9e,0x779095];for(let i=1;i<n;i++){partitionSection((p,c)=>mt.poly(p,null,c),(y,v,d)=>map(i*W/n+v,y,d),.006,H-.006,.054,.032,palette);reports.wideWindowMullions++;}}
 reports.windows[deck]=(reports.windows[deck]||0)+(panorama?4:1);}
 for(const r of rooms.values()){if(pause)await pause();const assigned=style(r.id,r.deck),look=assigned==='preserve'?register.decks[r.deck]:assigned;if(r.deck===2||r.id===FREIGHT_AIRLOCK_ROOM||r.openPlan||!r.door||r.kind==='craft'||r.height<2.5)continue;
 for(const d of [r.door,...(r.bayAccessDoors||[])]){if(!d.outward||!d.width||!d.center)continue;const [x,y,z]=d.center,[nx,nz]=d.outward,tag=[r.deck,Math.round(x*10),Math.round(z*10)].join('|');if(used.has(tag))continue;used.add(tag);
 if(d===r.door&&enamel.has(r.id))continue;
 const W=d.width,H=ROOM_ENTRY_HEIGHT,den=Math.hypot(nx,nz);if(!den)continue;const X=nx/den,Z=nz/den;
 const map=(u,v,depth)=>[x+(u-W/2)*Z+(ROOM_WALL_DEPTH*.5+depth+.004)*X,y+v,z-(u-W/2)*X+(ROOM_WALL_DEPTH*.5+depth+.004)*Z];
 emitPart({solid:sink(r.deck,x,z,false),light:sink(r.deck,x,z,true)},{kind:'portal',W,H,map,look,pass:2,provision:{margin:.115}});reports.portals[r.deck]=(reports.portals[r.deck]||0)+1;}}
 const bridge=rooms.get('d20-bridge-9');reports.bridgeUpperPanels=fitBridgeClerestory(bridge,(p,c)=>sink(20,p[0][0],p[0][2],false).poly(p,null,c));
 for(const s of chunks.values()){if(pause)await pause();if(!s.ix.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(s.p,3));g.setAttribute('color',new T.Float32BufferAttribute(s.c,3));g.setIndex(s.ix);g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,s.l?lum:mat);
 const k=Math.floor((-39.7+(s.d-1)*4+40.7)/4),band=baked.bands.get(k)||baked.bands.get(String(k))||bands.find(g=>g.userData.band===k);if(!band)throw Error('Missing ceiling/door band '+k);mesh.name='Guide_door_and_window_casing';band.add(mesh);}
 if(pause)await pause();
 reports.partitions=await installWallFrames(baked,layout,turn);
 if(pause)await pause();
 baked.cabinFrontFrames=installCabinFrontFrames(baked,layout);reports.cabinFronts=baked.cabinFrontFrames.count;return reports;
}
