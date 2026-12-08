import * as T from 'three';
import {emitPart} from '../v2/liner-kit/kit/modules.mjs';
import {ROOM_ENTRY_HEIGHT,ROOM_WALL_DEPTH,FREIGHT_AIRLOCK_ROOM} from '../v2/room-entries.js';
import register from '../plan/ship-finish-register.json' with {type:'json'};
// The hull opening's original four inner corners include pitch and taper. The
// existing single optical face stays at its original setback.
export async function installKitCasings(baked,layout){
 const rooms=new Map([...layout.fixedRooms,...layout.rooms].map(r=>[r.id,r])),chunks=new Map(),color=new T.Color(),reports={windows:{},portals:{},triangles:0},used=new Set();
 const mat=new T.MeshStandardMaterial({name:'Guide_fitted_casings',vertexColors:true,side:T.DoubleSide,roughness:.51,metalness:.18}),lum=new T.MeshBasicMaterial({name:'Guide_casing_markers',vertexColors:true,side:T.DoubleSide});
 const bands=[...baked.bands.values()].filter(g=>/^Walk_band_/.test(g.name));
 function sink(d,x,z,l){const key=[d,Math.floor(x/36),Math.floor(z/36),l].join('|');let s=chunks.get(key);if(s)return s;
 let p=[],c=[],ix=[];s={p,c,ix,d,l,poly(v,t,col){let i=p.length/3;color.setHex(col);for(const a of v){p.push(...a);c.push(color.r,color.g,color.b);}for(let j=1;j+1<v.length;j++){ix.push(i,i+j,i+j+1);reports.triangles++;}}};chunks.set(key,s);return s;}
 const style=(id,deck)=>register.rooms[id]||register.decks[deck];
 const res=await fetch(__SHIP_APERTURES__);if(!res.ok)throw Error('Could not read measured desktop apertures');const packed=await res.json();
 for(const row of packed){const [deck,styleIndex,cabin]=row,look=['white','liner','flight','observatory'][styleIndex];const q=row.slice(3).map(n=>n*.001),W=q[0],H=q[1],a=Array.from({length:4},(_,i)=>new T.Vector3(...q.slice(2+3*i,5+3*i))),offset=a[0].clone().sub(new T.Vector3(...q.slice(14,17)));if(offset.lengthSq()<.0001)continue;offset.normalize();const {x,z}=a[0],w={deck,cabinId:!!cabin};
 const map=(u,v,depth)=>{const U=u/W,V=v/H;return [0,1,2].map(k=>((1-U)*a[0].getComponent(k)+U*a[1].getComponent(k))*(1-V)+((1-U)*a[3].getComponent(k)+U*a[2].getComponent(k))*V+offset.getComponent(k)*depth);};
 emitPart({solid:sink(deck,x,z,false),light:sink(deck,x,z,true)},{kind:'window',pass:cabin?1:2,look,W,H,map,provision:{margin:cabin ? .076 : .106,curveStep:1}});
 reports.windows[deck]=(reports.windows[deck]||0)+1;}
 for(const r of rooms.values()){const assigned=style(r.id,r.deck),look=assigned==='preserve'?register.decks[r.deck]:assigned;if(r.deck===2||r.id===FREIGHT_AIRLOCK_ROOM||r.openPlan||!r.door||r.kind==='craft'||r.height<2.5)continue;
 for(const d of [r.door,...(r.bayAccessDoors||[])]){if(!d.outward||!d.width||!d.center)continue;const [x,y,z]=d.center,[nx,nz]=d.outward,tag=[r.deck,Math.round(x*10),Math.round(z*10)].join('|');if(used.has(tag))continue;used.add(tag);
 const W=d.width,H=ROOM_ENTRY_HEIGHT,den=Math.hypot(nx,nz);if(!den)continue;const X=nx/den,Z=nz/den;
 const map=(u,v,depth)=>[x+(u-W/2)*Z+(ROOM_WALL_DEPTH*.5+depth+.004)*X,y+v,z-(u-W/2)*X+(ROOM_WALL_DEPTH*.5+depth+.004)*Z];
 emitPart({solid:sink(r.deck,x,z,false),light:sink(r.deck,x,z,true)},{kind:'portal',W,H,map,look,pass:2,provision:{margin:.115}});reports.portals[r.deck]=(reports.portals[r.deck]||0)+1;}}
 for(const s of chunks.values()){if(!s.ix.length)continue;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(s.p,3));g.setAttribute('color',new T.Float32BufferAttribute(s.c,3));g.setIndex(s.ix);g.computeVertexNormals();g.computeBoundingSphere();const mesh=new T.Mesh(g,s.l?lum:mat);
 const k=Math.floor((-39.7+(s.d-1)*4+40.7)/4),band=baked.bands.get(k)||baked.bands.get(String(k))||bands.find(g=>g.userData.band===k);if(!band)throw Error('Missing ceiling/door band '+k);mesh.name='Guide_door_and_window_casing';band.add(mesh);}
 return reports;
}
