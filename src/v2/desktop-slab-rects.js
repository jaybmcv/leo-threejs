// Horizontal deck slabs are irregular polygons with real holes. For each
// height, cancel only *identical* reversed edges of equally facing triangles.
// Between consecutive z events their boundary is linear. Inscribe a rectangle
// in each filled span, so no doorway or even a very narrow cut can be bridged.
export function slabRects(g){
 const p=g.attributes.position,ix=g.index?.array,sets=new Map();
 if(!ix||!p?.array||p.itemSize!==3||p.normalized||p.isInterleavedBufferAttribute)return [];
 const a=p.array,tag=g.attributes.shipPart;
 for(let i=0;i<ix.length;i+=3){
  const u=ix[i]*3,v=ix[i+1]*3,w=ix[i+2]*3,y=a[u+1];
  if(!(y===a[v+1]&&y===a[w+1]))continue;
  // Both certified layers are opaque. A terrace has role 5 and a soffit
  // has role 3. Never join faces with a different role or normal.
  if(tag&&![u,v,w].every(j=>tag.getX(j/3)===5||tag.getX(j/3)===3))continue;
  const sign=Math.sign((a[v+2]-a[u+2])*(a[w]-a[u])-(a[w+2]-a[u+2])*(a[v]-a[u]));
  if(!sign)continue;
  const key=y+'_'+sign;
  let row=sets.get(key);if(!row){row={y,sign,edges:new Map()};sets.set(key,row);}
  for(let j=0;j<3;j++){
   const b=j===0?u:j===1?v:w,c=j===0?v:j===1?w:u;
   const z=a[b+2],Z=a[c+2];if(z===Z)continue;
   const l=z<Z?b:c,h=z<Z?c:b,x=a[l],X=a[h],k=x+','+a[l+2]+','+X+','+a[h+2];
   let line=row.edges.get(k);
   if(!line){line={x,z:a[l+2],Z:a[h+2],s:(X-x)/(a[h+2]-a[l+2]),weight:0};row.edges.set(k,line);}
   line.weight+=sign*Math.sign(Z-z);
  }
 }
 const rects=[];
 for(const {y,sign,edges} of sets.values()){
  const events=[];
  for(const e of edges.values())if(e.weight){events.push([e.z,e,1],[e.Z,e,0]);}
  events.sort((a,b)=>a[0]-b[0]);
  const open=new Set(),at=(e,z)=>e.x+(z-e.z)*e.s;
  let current=new Map(),bands=[];
  // A curved perimeter produces many thin strips, often narrower than a
  // screen cell. Inscribe a second, coarser set in successive intersections.
  // Every intermediate strip has to contain the full new rectangle.
  const finish=r=>{if(r.h-r.l>.5&&r.changed)rects.push(r);};
  for(let i=0;i<events.length;i++){
   const [z,line,on]=events[i];if(on)open.add(line);else open.delete(line);
   const Z=events[i+1]?.[0];if(!(Z>z))continue;
   const q=[...open];for(const e of q){e.l=at(e,z);e.r=at(e,Z);}
   q.sort((a,b)=>a.l-b.l||a.r-b.r);
   // Crossings inside the strip would invalidate the winding decomposition.
   if(q.some((e,j)=>j&&e.r<q[j-1].r-1e-8)){current.clear();continue;}
   let winding=0,start;
   const next=new Map();
   for(const e of q){
    if(winding===0)start=Math.max(e.l,e.r);
    winding+=e.weight;
    if(winding||!Number.isFinite(start))continue;
    const end=Math.min(e.l,e.r);if(end-start<.08)continue;
    const key=start+','+end,prev=current.get(key);
    if(prev&&prev.h===z){prev.h=Z;next.set(key,prev);}
    else{const f={n:1,u:2,v:0,d:y,sign,l:z,h:Z,b:start,t:end};rects.push(f);next.set(key,f);}
   }
   const wider=[];
   for(const f of next.values()){
    let best=null,area=0;
    for(const old of bands){
     if(old.h!==z||old.used)continue;
     const width=Math.min(old.t,f.t)-Math.max(old.b,f.b);
     if(width>area&&width>=.85*Math.max(old.t-old.b,f.t-f.b)){area=width;best=old;}
    }
    if(best){
     best.used=true;
     wider.push({n:1,u:2,v:0,d:y,sign,l:best.l,h:Z,b:Math.max(best.b,f.b),t:Math.min(best.t,f.t),
      changed:best.changed||best.b!==f.b||best.t!==f.t});
    }else wider.push({...f,l:z});
   }
   for(const old of bands)if(!old.used)finish(old);
   bands=wider;current=next;
  }
  for(const old of bands)finish(old);
 }
 return rects.filter(r=>r.h-r.l>.06);
}
