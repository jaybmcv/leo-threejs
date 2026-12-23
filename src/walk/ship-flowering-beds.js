import * as T from 'three';
const shapes=[0,1].map(detail=>{
 const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position,verts=new Map(),ids=[];
 for(let i=0;i<p.count;i++){const s=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>x.toFixed(4)).join('/');if(!verts.has(s))verts.set(s,verts.size);ids.push(verts.get(s));}g.dispose();
 const first=[],pairs=[];for(let i=0;i<ids.length;i++){if(first[ids[i]]===undefined)first[ids[i]]=i;else pairs.push([i,first[ids[i]]]);}
 return {ids,pairs,unique:first};
});
const stock=new Map();
function asset(plant,kind){
 if(stock.has(kind))return stock.get(kind);
 const group=new T.Group(),b=plant(group,'Atrium / flowering-bed foliage',854+kind);
 if(kind===2)b.crown(0,.25,0,.74,12,6);
 else {b.bush(0,0,0,.64,kind===0?0:3,8);for(let i=0;i<5;i++){const a=i*2.399+.4;b.frond(kind===0?0:6,Math.cos(a)*.14,.18,Math.sin(a)*.14,a,.39,.23+(i%2)*.14,.32,.10,3,.97,.12);}}
 const mesh=b.finish(),g=mesh.geometry;g.computeVertexNormals();g.computeBoundingBox();const sz=g.boundingBox.getSize(new T.Vector3()),ctr=g.boundingBox.getCenter(new T.Vector3());g.translate(-ctr.x,-ctr.y,-ctr.z).scale(1/sz.x,1/sz.y,1/sz.z);g.computeBoundingSphere();g.computeBoundingBox();stock.set(kind,mesh);return mesh;
}
// Replace only complete faceted leaf masses in the prepared garden draw.
// The topology match leaves flower petals, stems, rocks and existing leaf blades intact.
export function dressFloweringBeds(o,plant,floorY,isolatedIndex){
 const g=o.geometry,p=g.attributes.position,c=g.attributes.color,idx=g.index;if(!idx||!c)return 0;
 const src=idx.array,n=src.length,batches=[[],[],[]],box=new T.Box3(),v=new T.Vector3(),center=new T.Vector3(),size=new T.Vector3(),up=new T.Vector3(0,1,0),q=new T.Quaternion(),mat=new T.Matrix4();
 const same=(a,b)=>a===b||(Math.abs(p.getX(a)-p.getX(b))+Math.abs(p.getY(a)-p.getY(b))+Math.abs(p.getZ(a)-p.getZ(b)))<.001;
 let cut,count=0;
 for(let i=0;i+60<=n;i+=3){
  const a=src[i],yy=p.getY(a)-floorY;if(src[i+1]===a||yy<-.08||yy>6.7||c.getY(a)<c.getX(a)*1.24||c.getY(a)<c.getZ(a)*1.43)continue;
  for(const s of shapes){if(i+s.ids.length>n)continue;
   if(!s.pairs.every(([j,k])=>same(src[i+j],src[i+k])))continue;
   // Check representative palette and face area independently of vertex order.
   let ok=true;for(let j=0;j<s.ids.length;j+=9){const k=src[i+j];if(k===src[i+j+1]||c.getY(k)<c.getX(k)*1.18||c.getY(k)<c.getZ(k)*1.3){ok=false;break;}}if(!ok)continue;
   box.makeEmpty();for(const k of s.unique)box.expandByPoint(v.fromBufferAttribute(p,src[i+k]));box.getSize(size);box.getCenter(center);
   if(size.x<.13||size.x>4.2||size.y<.075||size.z<.12||size.z>4.2)continue;
   const kind=center.y>floorY+1.85?2:count%2;cut??=isolatedIndex(o);
   for(let j=i;j<i+s.ids.length;j+=3)cut[j+1]=cut[j+2]=cut[j];size.multiplyScalar(1.07);
   batches[kind].push(mat.compose(center,q.setFromAxisAngle(up,count*2.39996),size).clone());count++;i+=s.ids.length-3;break;
  }
 }
 batches.forEach((items,k)=>{if(!items.length)return;const mesh=asset(plant,k),im=new T.InstancedMesh(mesh.geometry,mesh.material,items.length);im.name='Atrium / flowering-bed foliage';im.userData.noCollide=true;items.forEach((m,i)=>im.setMatrixAt(i,m));im.computeBoundingSphere();o.add(im);});return count;
}
