import * as T from 'three';

// offsetPatch offsets each skin triangle by the normal of its own facet.
// At a change of slope a single chart vertex can wind up at two depths.
// Those slots are hairline in colour but a full step in the depth resolve.
// Use one existing vertex for coincident points of a lining chart. Keep
// paint, aperture boundaries, the structural hull and colliders separate.
const wall=r=>r.owner?.room==='d20-bridge-9'&&r.finish==='V2_hull_room_hull_wall';

// At the vertical return the two charts have different sampling and
// neither can be flattened onto the other. Run a gusset between the
// open edges in order of beam. Keep each face in its own local range.
function closeReturn(rows,report){
 for(const row of rows){
  row.sort((a,b)=>a.z-b.z);
  const last=[];
  for(const {i,z,h,chart,change,j,a} of row){
   const v=last[chart],w=last[1-chart];
   if(v&&w&&z-v.z<.78&&z-w.z<.78&&Math.abs(h-w.h)<.45){
    const face=change.get(j)||[a[j],a[j+1],a[j+2]];
    face.push(v.i,w.i,i);change.set(j,face);
    report.joined++;
   }
   last[chart]={i,z,h};
  }
 }
}

function stitch(p,items,head,report,rows){
 const byPoint=new Map(),corners=new Map();
 function vertex(i,j,a,change){
  const u=head?p.getZ(i):p.getX(i),h=p.getY(i),d=head?p.getX(i):p.getZ(i);
  const key=Math.round(8192*u)*1048576+Math.round(8192*h);
  let v=byPoint.get(key);
  if(!v||Math.abs(v.d-d)>.042){
   v={i,u,h,d};byPoint.set(key,v);corners.set(i,v);
   if(Math.abs((head?d:u)-186.38)<.0001){
    const z=head?u:d;
    rows[Number(z>0)].push({i,z:Math.abs(z),h,chart:Number(head),j,a,change});
   }
  }else if(v.i!==i)report.welded++;
  return v;
 }
 // A short edge can meet the middle of a long one. Index the open
 // edges only, then split their opposite faces on the existing vertices.
 const open=new Map(),bins=new Map();
 const link=(i,j,k)=>{if(i===j)return;
  const key=i<j?i*p.count+j:j*p.count+i;
  if(open.has(key))open.delete(key);else open.set(key,{i,j,k});
 };
 for(const {a,r,change} of items)for(let j=3*r.start,end=j+3*r.count;j<end;j+=3){
  const l=a[j]=vertex(a[j],j,a,change).i,m=a[j+1]=vertex(a[j+1],j,a,change).i,n=a[j+2]=vertex(a[j+2],j,a,change).i;
  link(l,m,n);link(m,n,l);link(n,l,m);
 }
 for(const {i,j} of open.values())for(const k of [i,j]){
  const v=corners.get(k);
  if(v.added)continue;
  v.added=true;
  const key=Math.floor(v.u*3)*8192+Math.floor(v.h*3);
  let cell=bins.get(key);if(!cell)bins.set(key,cell=[]);cell.push(v);
 }
 const splits=new Map();
 for(const [edge,{i,j,k}] of open){
  const a=corners.get(i),b=corners.get(j),u=b.u-a.u,h=b.h-a.h;
  const length=u*u+h*h;
  if(length<1e-5)continue;
  let list;
  for(let x=Math.floor(Math.min(a.u,b.u)*3);x<=Math.floor(Math.max(a.u,b.u)*3);x++)
  for(let y=Math.floor(Math.min(a.h,b.h)*3);y<=Math.floor(Math.max(a.h,b.h)*3);y++){
   const points=bins.get(x*8192+y);if(!points)continue;
   for(const v of points){
    if(v.i===i||v.i===j||v.i===k)continue;
    const du=v.u-a.u,dh=v.h-a.h,cross=u*dh-h*du;
    if(cross*cross>length*4e-10)continue;
    const t=(u*du+h*dh)/length;
    // Leave coplanar joints alone. Only attach within 42 mm in
    // depth and 20 microns in the aperture chart itself.
    const depth=Math.abs(v.d-a.d-t*(b.d-a.d));
    if(t<=.0001||t>=.9999||depth>.042||depth<.00004)continue;
    (list??=[]).push({t,id:v.i});
   }
  }
  if(list){
   list.sort((a,b)=>a.t-b.t);
   splits.set(i*p.count+j,list.map(v=>v.id));
  }
 }
 // Insert in winding order. If a second edge needs a split, its
 // opposite vertex is the new corner from the preceding cut.
 for(const {a,r,change} of items)for(let j=3*r.start,end=j+3*r.count;j<end;j+=3){
  let out;
  for(let e=0;e<3;e++){
   const m=a[j+e],n=a[j+(e+1)%3],row=splits.get(m*p.count+n);
   if(!row)continue;
   out??=[a[j],a[j+1],a[j+2]];
   const size=out.length;
   for(let h=0;h<size;h++){
    const base=h-h%3;
    if(out[h]!==m||out[base+(h+1)%3]!==n)continue;
    const opp=out[base+(h+2)%3];let start=m;
    for(const id of row){out.push(start,id,opp);start=id;report.split++;}
    out[h]=start;break;
   }
  }
  if(out)change.set(j,out);
 }
}

export function joinBridgeLining(baked){
 const byPanel=new Map(),meshes=new Map(),report={welded:0,split:0,joined:0};
 for(const group of baked.bands.values())for(const o of group.children){
  const g=o.geometry,rs=g?.userData.preparedRanges;
  if(!g?.index||!rs?.some(wall))continue;
  const a=g.index.array.slice(),p=g.attributes.position,change=new Map();
  meshes.set(o,{a,change});
  for(const r of rs)if(wall(r)){
   const key=r.owner.component;
   let part=byPanel.get(key);
   if(!part)byPanel.set(key,part={items:[],p});
   if(p.array!==part.p.array)continue;
   part.items.push({r,a,change});
  }
 }
 const rims=new Map();
 for(const [name,{p,items}] of byPanel){
  if(!rims.has(p.array))rims.set(p.array,[[],[]]);
  stitch(p,items,name?.endsWith('--head'),report,rims.get(p.array));
 }
 for(const rows of rims.values())closeReturn(rows,report);
 for(const [o,{a:ids,change}] of meshes){
  const g=o.geometry,next=new T.BufferGeometry();
  for(const [k,a] of Object.entries(g.attributes))next.setAttribute(k,a);
  // Only the index is local. Copy untouched ranges exactly, including
  // any surrounding faces in a mixed-material batch.
  const cuts=Array.from(change.keys()).sort((a,b)=>a-b);
  let extra=0;
  for(const j of cuts)extra+=change.get(j).length-3;
  const result=new ids.constructor(ids.length+extra);
  let delta=0,last=0;
  for(const j of cuts){
   const sub=change.get(j);
   result.set(ids.subarray(last,j),last+delta);
   result.set(sub,j+delta);last=j+3;delta+=sub.length-3;
  }
  result.set(ids.subarray(last),last+delta);
  let cut=0,shift=0;
  const remap=f=>{
   while(cut<cuts.length&&cuts[cut]<3*f)shift+=change.get(cuts[cut++]).length/3-1;
   return f+shift;
  };
  const rs=g.userData.preparedRanges.map(r=>{
   const start=remap(r.start);
   return {...r,start,count:remap(r.start+r.count)-start};
  });
  next.setIndex(new T.BufferAttribute(result,1));
  next.userData={...g.userData,preparedRanges:rs};
  next.boundingBox=g.boundingBox;next.boundingSphere=g.boundingSphere;
  o.geometry=next;
 }
 return report;
}