import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {patchDepth} from './patch-sampler.js';

// A room wall closer than this in front of the partition leaves only a sideways
// slot to the hatch: Deck 1's launch rooms stand 0.78 m off, too narrow to walk.
// Those berths keep the open front of a bank-access bay. Pass the runtime layout:
// its ocean terminal plan has already moved Deck 2's launch rooms clear.
const ROOM_CLEARANCE=.9;
// Behind an open berth's craft a walkway stays clear along the hull, as it was
// before the berths were glazed: the way in to the port craft. Past it, the side
// glass still closes the edge of the hull's launch opening down to the floor.
const BEHIND_WALKWAY=2.4;
function openFront(s,layout,front){
 return !!s.bankAccess||layout.rooms.some(r=>!r.aggregate&&r.deck===s.deck&&r.polygon?.some((a,i,p)=>{
  const b=p[(i+1)%p.length],gap=front-Math.abs(a[1]);
  return Math.abs(a[1]-b[1])<1e-6&&Math.sign(a[1])===Math.sign(s.z)&&gap>0&&gap<ROOM_CLEARANCE&&Math.min(a[0],b[0])<=s.x+1.12&&Math.max(a[0],b[0])>=s.x-1.12;
 }));
}

// A single transparent skin per lite. Keep the centred 2.24 m approach open to
// the existing sliding hatch. Aft access walls already own four entrances.
export function installPodBerths(parent,layout){
 const clear=new T.MeshStandardMaterial({name:'Terminal_pressure_glass',transparent:true,opacity:.072,color:0xa9dbd9,side:T.DoubleSide,depthWrite:false});
 const frame=new T.MeshStandardMaterial({name:'Terminal_berth_metal',vertexColors:true,roughness:.42,metalness:.22});
 const seals=new Map(layout.hullPrototypes.prototypes.filter(p=>p.kind==='bay').map(p=>[p.id,p]));
 for(const s of layout.shuttles){
  const p=seals.get(s.id);if(!p)continue;
  const sg=Math.sign(s.z),front=Math.abs(s.z)-11.17,top=s.deck===2?3.32:3.40;
  const open=openFront(s,layout,front);
  const panes=[],rails=[],pearl=0xe3d8bd,gold=0xc19655,rubber=0x18343c;
  const toHull=(u,h)=>patchDepth(p.inner,u,Math.min(3.397,Math.max(.003,h)));
  function box(x,y,z,w,h,d,col,tilt=0){
   const g=new T.BoxGeometry(w,h,d).rotateX(tilt*sg).translate(x,y,z*sg),c=new T.Color(col),v=new T.BufferAttribute(new Float32Array(72),3);
   for(let i=0;i<24;i++)v.setXYZ(i,c.r,c.g,c.b);g.setAttribute('color',v);rails.push(g);
  }
  function pane(a,b,c,d){
   const g=new T.BufferGeometry().setFromPoints([a,b,c,d].map(([x,y,z])=>new T.Vector3(x,y,z*sg)));
   g.setIndex([0,1,2,0,2,3]);g.computeVertexNormals();panes.push(g);
  }
  for(const sign of [-1,1]){
   const x=sign*4.38,edge=y=>toHull(x,y)-.01;
   const z=open?p.fixedV+BEHIND_WALKWAY:front;
   // The side continues into the swept reveal, including its changing rake.
   let last=0;
   for(const h of [.8,1.65,2.48,top]){
    pane([x,last,z],[x,last,edge(last)],[x,h,edge(h)],[x,h,z]);
    const dz=edge(h)-edge(last);
    box(x,(h+last)/2,(edge(last)+edge(h))/2,.09,Math.hypot(h-last,dz),.1,rubber,Math.atan2(dz,h-last));last=h;
   }
   for(const y of [.055,top-.055]){
    const end=edge(y);box(x,y,(z+end)/2,.085,.109,end-z,pearl);box(x,y,(z+end)/2,.094,.021,end-z,gold);
   }
   if(!open){
    const n=Math.ceil((p.fixedV-z)/3.25);
    for(let i=0;i<=n;i++){
     const a=z+(p.fixedV-z)*i/n;box(x,top/2,a,.075,top,.074,pearl);box(x,top/2,a,.08,top,.017,gold);
    }
    const a=sign*1.12,m=(x+a)/2,w=Math.abs(x-a);
    pane([a,0,z],[x,0,z],[x,top,z],[a,top,z]);
    for(const y of [.05,top-.05])box(m,y,z,w,.1,.09,pearl);
    box(a,top/2,z,.13,top,.13,rubber);box(a,top/2,z-.075,.078,top,.026,gold);
    box(a,2.49,z-.092,.055,.28,.02,0xb0ece2);
   }
   // Clamping blocks and two bronze hinge bars on the actual outboard hatch.
   for(const u of [sign*1.73,sign*3.94]){
    let a=.12;
    for(const b of [.86,1.62,2.43,top-.1]){
     const v=toHull(u,a),w=toHull(u,b);
     box(u,(a+b)/2,(v+w)/2-.056,.11,Math.hypot(b-a,w-v),.12,rubber,Math.atan2(w-v,b-a));a=b;
    }
    for(const h of [.55,1.62,2.82]){
     const v=toHull(u,h);box(u,h,v-.112,.43,.22,.149,pearl);box(u,h,v-.193,.265,.105,.024,gold);
    }
   }
  }
  if(!open){
   box(0,2.8,front,2.37,.154,.155,rubber);box(0,2.8,front-.083,2.21,.046,.022,gold);
   pane([-1.12,2.87,front],[1.12,2.87,front],[1.12,top,front],[-1.12,top,front]);
   box(0,top-.05,front,2.24,.1,.09,pearl);
  }
  // Where the hull curves under a 1 m bar (the stern berths) its ends stood up to 6 mm past the skin gate:
  // the bar steps in by that curve, at most 15 mm. On a flat hull it stays on the face.
  for(const h of [.34,.82,2.39,top-.26])for(let i=-4;i<4;i++){
   const u=i+.5,v=toHull(u,h),inset=Math.min(.015,Math.max(0,v-Math.min(toHull(i,h),toHull(i+1,h))));
   box(u,h,v-.05-inset,1,.07,.1,h<.4||h>2.7?gold:rubber);
  }
  for(const [list,mat,name] of [[rails,frame,'seal'],[panes,clear,'partition']]){
   const mesh=new T.Mesh(mergeGeometries(list),mat);mesh.name='Berth_'+s.id+'_'+name;
   mesh.position.set(s.x,s.y,0);mesh.userData={v2Deck:s.deck,noCollide:mat===frame};parent.add(mesh);
   for(const g of list)g.dispose();
  }
 }
}
