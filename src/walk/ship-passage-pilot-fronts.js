const liner=/^(?:D02_Liner_|Arrival_Liner_(?:single_glazing|partition_fittings)|Liner_(?:wall|cove|portal))/;
export function pilotFrontages(g,ranges,spatial,remap,visited){
 const p=g.attributes.position,ix=g.index;if(!ranges?.some(r=>liner.test(r.name)))return 0;
 let done=visited.get(p.array);if(!done){done=new Uint8Array(Math.ceil(p.count/8));visited.set(p.array,done);}let count=0;
 for(const r of ranges){if(!liner.test(r.name)||r.owner||r.patchOwner||r.userData?.room)continue;
  for(let a=r.start*3,hi=a+r.count*3;a<hi;a+=3){
   const ids=[0,1,2].map(k=>ix?ix.getX(a+k):a+k),ys=ids.map(i=>p.getY(i));
   if(Math.max(...ys)-Math.min(...ys)<.00015&&(ys[0]<-35.54||ys[0]>-32.21||Math.abs(ys[0]+32.38)<.016))continue;
   for(let j=a;j<a+3;j++){const i=ix?ix.getX(j):j,byte=i>>3,bit=1<<(i&7);if(done[byte]&bit)continue;
   const x=p.getX(i),z=p.getZ(i),y=p.getY(i);if(y<-35.85||y>-31.67)continue;
   const s=spatial(2,x,z);if(!s)continue;const near=s.b.some((v,k)=>s.cut[k]>.001&&Math.abs((k<2?x:z)-v)<.27);
   if(!near)continue;const [X,Z]=remap(s,x,z);if(Math.abs(x-X)+Math.abs(z-Z)<.00001)continue;done[byte]|=bit;p.setXYZ(i,X,y,Z);count++;}}
 }if(count){p.needsUpdate=true;if(g.boundingBox)g.boundingBox.expandByScalar(5);if(g.boundingSphere)g.boundingSphere.radius+=5;}return count;
}
