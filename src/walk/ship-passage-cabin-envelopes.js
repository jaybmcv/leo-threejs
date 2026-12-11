// Outer cabin shells are ordinary meshes with finishParts. Their movable core
// and privacy leaves are instances. Follow the same passage transform at the
// entrance and leave the hull/window perimeter fixed.
export function refitCabinEnvelopes(root, cabins, transforms) {
  const rows=new Map(), changed=new Map(), bounds=new Set();
  for(const c of cabins)if(c.row==='outer'&&transforms.has(c.id)){
    const [x,,z]=c.door.center,[u,v]=c.door.outward;
    rows.set(c.id,{x,z,u,v,reach:Math.min(c.coreDepth||7.4,7.4),m:transforms.get(c.id).elements});
  }
  let vertices=0,meshes=0;
  root?.traverse(o=>{
    const g=o.geometry,p=g?.attributes?.position,parts=g?.userData?.finishParts;
    if(!p||!parts?.length||!o.userData?.batchedEnvelope||!o.userData?.cabins)return;
    // The prepared shell batches use absolute ship coordinates. Keep the
    // hull-anchored panes and their machined reveals on the exterior skin.
    let flags=changed.get(p.array);
    if(!flags){flags=new Uint8Array(Math.ceil(p.count/8));changed.set(p.array,flags);}
    const ix=g.index?.array,a=p.array;
    let count=0;
    for(const part of parts){
      const r=rows.get(part.room);
      if(!r||/hull_wall|window_reveal|window_collision/.test(part.name))continue;
      const {x,z,u,v,reach,m}=r;
      for(let j=part.start,end=j+part.count;j<end;j++){
        const i=ix?ix[j]:j,k=i>>3,bit=1<<(i&7);if(flags[k]&bit)continue;
        const offset=i*3,X=a[offset],Z=a[offset+2],d=(X-x)*u+(Z-z)*v;
        if(d<=-reach)continue;
        // Beyond the front 0.35 m the enclosing floor, ceiling and trims
        // taper back to their original hull join, which has no free movement.
        const t=Math.min(1,(d+reach)/(reach-.35));
        const nx=X+t*(m[0]*X+m[8]*Z+m[12]-X),nz=Z+t*(m[2]*X+m[10]*Z+m[14]-Z);
        if(Math.abs(nx-X)+Math.abs(nz-Z)<.00001)continue;
        flags[k]|=bit;a[offset]=nx;a[offset+2]=nz;count++;
      }
    }
    if(count){vertices+=count;meshes++;p.needsUpdate=true;bounds.add(g);}
  });
  for(const g of bounds){g.boundingBox?.expandByScalar(1.55);if(g.boundingSphere)g.boundingSphere.radius+=1.55;}
  return {meshes,vertices};
}
