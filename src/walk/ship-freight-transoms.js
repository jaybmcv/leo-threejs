import * as T from 'three';

// Fit a single inner transom to each measured window opening. The outer
// pressure skin and its collider keep the native half-metre hull tessellation.
let apertureTable;
export function measuredApertures(){return apertureTable??=fetch(__SHIP_APERTURES__).then(r=>{if(!r.ok)throw Error('Could not read measured desktop apertures');return r.json();});}
export async function freightTransoms(scene,layout,atlas){
 const room=layout.rooms.find(r=>r.id==='d01-logistics-6');
 // The published player strips the detailed window list from the room JSON.
 // Use the same measured four-corner openings as the installed casings.
 const rows=(await measuredApertures()).filter(q=>q[0]===1&&!q[2]&&q[5]>=108000&&q[5]<157500&&q[7]>76000).sort((a,b)=>a[5]-b[5]);
 if(!room||rows.length<2)return 0;
 const bays=rows.map((q,i)=>({width:q[3]/1000,pitch:Math.abs((i?rows[i-1][5]:rows[1][5])-q[5])/1000,roomWallOpening:{corners:[0,1,2,3].map(j=>q.slice(5+j*3,8+j*3).map(v=>v/1000))}}));
 const pos=[],tex=[],idx=[],cap=room.y+room.height+.025;
 const edges=bays.map(w=>{const v=w.roomWallOpening.corners.slice(2).sort((a,b)=>a[0]-b[0]);return v;});
 const boundary=edges.map(([a,b],i)=>i?[0,1,2].map(k=>(edges[i-1][1][k]+a[k])*.5):[a[0]-(bays[i].pitch-bays[i].width)/2,a[1],a[2]]);
 const b=edges.at(-1)[1],last=bays.at(-1);boundary.push([b[0]+(last.pitch-last.width)/2,b[1],b[2]]);
 // The measured liner leans outward toward the ceiling. The return at the
 // foot of the transom meets the existing extended metal head moulding.
 for(let i=0;i<bays.length;i++){
  const base=pos.length/3;
  for(const [edge,top,u,v]of [[boundary[i],false,.009,.332],[boundary[i+1],false,.991,.332],[boundary[i+1],true,.991,.992],[boundary[i],true,.009,.992]]){
   const y=top?cap:edge[1]+.095;pos.push(edge[0],y,edge[2]-.103+(y-edge[1])*.31);
   tex.push(u/8,(3+v)/8); // Flight Test wall, tile 32 of the approved 8×8 atlas.
  }
  idx.push(base,base+2,base+1,base,base+3,base+2);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(tex,2));g.setIndex(idx);g.computeVertexNormals();g.computeBoundingSphere();
 const m=new T.MeshStandardMaterial({name:'Flight Test window heads',map:atlas,roughness:.74,side:T.DoubleSide});
 const mesh=new T.Mesh(g,m);mesh.name='Freight Control window heads';mesh.userData={noCollide:true,renderOnly:true};
 const band=scene.getObjectByName('Walk_band_0');(band||scene).add(mesh);return bays.length;
}
