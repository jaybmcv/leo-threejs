import * as T from 'three';

// A grazing view of the centre windscreen puts a long reflected rail
// across the outside skin's T junctions. Nothing seals the subpixel cracks
// in that skin. Draw the reflection on the continuous inboard laminate
// made by glazingGrid instead. The prepared world already carries it as
// window triangles. Read those once, never edit the collision tree.
const head=r=>r.owner?.component==='d20-bridge-9--head'&&r.name==='V2_hull_batch_d20_V2_prototype_hull_glass';
const bounds=new T.Box3(new T.Vector3(188.9,36.7,-7.5),new T.Vector3(201,42.75,7.5));
const inside=p=>bounds.containsPoint(p);

function laminate(bands){
 // Find the connected pane containing the centre of the glass chart.
 // Both surfaces have the window flag. Use the actual shared vertices,
 // including the rounded edge triangles, not a fitted plane.
 const sameX=new Map(),faces=[],seen=new Set();
 let centre;
 function vertex(p){
  const list=sameX.get(p.x);
  let v=list?.find(n=>n.p.y===p.y&&n.p.z===p.z);
  if(v)return v;
  v={p:p.clone(),faces:[]};
  if(list)list.push(v);else sameX.set(p.x,[v]);
  if(Math.abs(p.z)<.00001&&Math.abs(p.y-39.725)<.00001)centre=v;
  return v;
 }
 for(const band of bands.values()){
  const b=band.bvh;
  if(!b?.leoWindowFlags)continue;
  b.shapecast({intersectsBounds:box=>box.intersectsBox(bounds),intersectsTriangle:(t,i)=>{
   if(b.leoWindowFlags[i]&&inside(t.a)&&inside(t.b)&&inside(t.c)){
    const face=[vertex(t.a),vertex(t.b),vertex(t.c)];
    for(const v of face)v.faces.push(face);
   }
   return false;
  }});
 }
 if(!centre)return;
 const pile=[centre];
 while(pile.length){
  const v=pile.pop();
  if(seen.has(v))continue;
  seen.add(v);
  for(const f of v.faces)if(!f.added){f.added=true;faces.push(f);pile.push(...f);}
 }
 // Old prepared layouts have no such pane. Also refuse a partial grid
 // or one joined to the exterior triangulation by a future hull change.
 const box=new T.Box3();
 for(const v of seen)box.expandByPoint(v.p);
 if(Math.abs(box.min.y-36.8)>.001||Math.abs(box.max.y-42.65)>.001||
    Math.abs(box.min.z+7.4)>.001||Math.abs(box.max.z-7.4)>.001)return;
 const byBand=new Map([[19,[]],[20,[]],['19-20',[]]]);
 for(const f of faces){
  const [a,b,c]=f.map(v=>v.p),y=39.3;
  const k=Math.max(a.y,b.y,c.y)<=y?19:Math.min(a.y,b.y,c.y)>=y?20:'19-20';
  byBand.get(k).push(f);
 }
 return byBand;
}

function replacePane(g,pane){
 // The deck bake shares vertex buffers across materials. Compact only
 // this glass batch. Preserve the order and ownership of every range.
 const {position:p,normal:n}=g.attributes,ix=g.index.array,rs=g.userData.preparedRanges;
 const pos=[],normal=[],ids=[],offset=new Map(),ranges=[];
 const v=new T.Vector3(),unit=new T.Vector3();
 function add(key,a,b){
  let id=offset.get(key);
  if(id==null){
   id=pos.length/3;offset.set(key,id);
   pos.push(a.x,a.y,a.z);normal.push(b.x,b.y,b.z);
  }
  ids.push(id);
 }
 for(const r of rs){
  const start=ids.length/3,swap=head(r);
  for(let i=r.start*3,end=i+r.count*3;i<end;i+=3){
   if(swap&&inside(v.fromBufferAttribute(p,ix[i])))continue;
   for(let j=i;j<i+3;j++)add(ix[j],v.fromBufferAttribute(p,ix[j]),unit.fromBufferAttribute(n,ix[j]));
  }
  if(swap)for(const [a,b,c] of pane){
   T.Triangle.getNormal(a.p,b.p,c.p,unit);
   for(const pt of [a,b,c])add(pt,pt.p,unit);
  }
  ranges.push({...r,start,count:ids.length/3-start});
 }
 const out=new T.BufferGeometry();
 out.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 // Retain the quantised normal layout. A float copy here would split
 // this glass from the other deck bands at merge time.
 const attr=new T.BufferAttribute(new n.array.constructor(normal.length),3,n.normalized);
 for(let j=0;j<normal.length;j+=3)attr.setXYZ(j/3,normal[j],normal[j+1],normal[j+2]);
 out.setAttribute('normal',attr);
 out.setIndex(ids);out.computeBoundingBox();out.computeBoundingSphere();
 out.userData={...g.userData,preparedRanges:ranges};
 return out;
}

export function fitBridgeLaminate(baked,col){
 const glass=new Map();
 for(const key of [19,'19-20',20]){
  const o=baked.bands.get(key)?.children.find(o=>o.geometry?.userData.preparedRanges?.some(head));
  if(!o?.geometry.index||!o.geometry.attributes.normal)return;
  glass.set(key,o);
 }
 const sheet=laminate(col.bands);
 if(!sheet)return;
 let count=0;
 for(const [k,pane] of sheet){
  const o=glass.get(k);
  count+=pane.length;o.geometry=replacePane(o.geometry,pane);
 }
 return count;
}
