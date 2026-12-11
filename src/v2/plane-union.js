// A sweep of native planar faces. Each output rectangle is contained in the
// union of the source faces at exactly one depth, with no tolerance for gaps.
// Source visibility and draw ranges are certified by the caller for this frame.
export function planeUnion(input,limit=300000){
 const out=[],planes=new Map();
 for(const r of input){const key=[r.n,r.d,r.side].join('/');let bin=planes.get(key);if(!bin)planes.set(key,bin=[]);bin.push(r);}
 for(const rs of planes.values()){
  if(rs.length<2)continue;
  const first=rs[0];
  for(let flip=0;flip<2;flip++){
   const [l,h,b,t]=flip?['b','t','l','h']:['l','h','b','t'];
   const events=new Map(),active=new Set(),open=new Map(),emit=run=>{
    if(run[1]-run[0]<1||run[3]-run[2]<1||run[4]<2)return;
    out.push({n:first.n,d:first.d,u:first.u,v:first.v,side:first.side,[l]:run[0],[h]:run[1],[b]:run[2],[t]:run[3]});
   };
   for(const r of rs){
    for(const [x,add] of [[r[l],true],[r[h],false]]){let e=events.get(x);if(!e)events.set(x,e=[]);e.push([r,add]);}
   }
   const xs=[...events.keys()].sort((a,b)=>a-b);
   for(let i=0;i+1<xs.length;i++){
    const x=xs[i],X=xs[i+1];for(const [q,add] of events.get(x)){if(add)active.add(q);else active.delete(q);}
    limit-=active.size+1;if(limit<0)return out;
    const cols=[...active].sort((q,r)=>q[b]-r[b]||q[t]-r[t]),ranges=[];
    for(const q of cols){
     const a=ranges.at(-1);
     if(a&&q[b]<=a[1]){a[1]=Math.max(a[1],q[t]);a[2]++;}
     else ranges.push([q[b],q[t],1]);
    }
    const live=new Set();
    for(const [bottom,top,count] of ranges){
     const k=bottom+'/'+top;live.add(k);const run=open.get(k);
     if(run){run[1]=X;run[4]+=count;}else open.set(k,[x,X,bottom,top,count]);
    }
    for(const [k,run] of open)if(!live.has(k)){emit(run);open.delete(k);}
   }
   for(const run of open.values())emit(run);
  }
 }
 return out;
}
export function collectPlanes(owners){
 const rs=[];
 for(const [faces,ranges,side] of owners)for(const r of faces){
  if(r.face||r.count===3||r.joined||r.tag253&&!r.rec.mat.onBeforeCompile.solidPlateWitness||!ranges.some(([a,b])=>r.i>=a&&r.i+(r.count??6)<=b))continue;
  rs.push({...r,side:side===2?0:side===0?r.sign:-r.sign});
 }
 return planeUnion(rs);
}
