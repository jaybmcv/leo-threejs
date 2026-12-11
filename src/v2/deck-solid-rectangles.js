// Merge only exactly coplanar, touching or overlapping solid rectangles with the
// same transverse extent. Retain the inputs: a changing draw group may contain
// one original rectangle without containing the full index interval of the union.
export function mergeSolidRectangles(faces){
 const originals=faces.filter(r=>!r.face&&r.count!==3);
 function along(rows,l,h,b,t){
  const bins=new Map(),out=[];
  for(const r of rows){const key=[r.n,r.d,r.sign,r[b],r[t],+r.tag253].join('/');let bin=bins.get(key);if(!bin)bins.set(key,bin=[]);bin.push(r);}
  for(const bin of bins.values()){bin.sort((a,b)=>a[l]-b[l]||a[h]-b[h]);let prev;
   for(const r of bin){if(!prev||r[l]>prev[h]){if(prev?.joined)out.push(prev);prev=r;continue;}
    if(r[h]<=prev[h])continue;
    const end=Math.max(prev.i+(prev.count??6),r.i+(r.count??6)),start=Math.min(prev.i,r.i);
    prev={...prev,[h]:r[h],i:start,count:end-start,joined:true};
   }if(prev?.joined)out.push(prev);
  }return out;
 }
 const horizontal=along(originals,'l','h','b','t'),vertical=along([...originals,...horizontal],'b','t','l','h');
 return faces.concat(horizontal,vertical);
}
