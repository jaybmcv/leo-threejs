import * as T from 'three';
import {wingFlight} from '../plan/structure-v2.js';
import {appendBox} from './ship-fixture-geometry.js';
const CELL=12;
export function landingGuardPlan(layout){
 const cells=new Map(),runs=new Map(),edges=[],store=(s,a,b,lo,z,y,look)=>{
  const e={axis:s,a,b,at:z,y,look,id:edges.length};edges.push(e);const x=s?z:(a+b)/2,k=s?(a+b)/2:z;
  for(let i=Math.floor((x-5)/CELL);i<=Math.floor((x+5)/CELL);i++)for(let j=Math.floor((k-5)/CELL);j<=Math.floor((k+5)/CELL);j++){
   const key=i+','+j,group=cells.get(key)||[];group.push(e);cells.set(key,group);}
 };
 const rect=(x0,x1,z0,z1,y,look)=>{store(0,x0,x1,0,z0,y,look);store(0,x0,x1,0,z1,y,look);store(1,z0,z1,0,x0,y,look);store(1,z0,z1,0,x1,y,look);};
 for(const s of layout.circulation?.stairs||[]){if(s.deck===2)continue;const y=layout.decks[s.deck-1].y;
  if(s.wing!==undefined){if(s.deck>=15)continue;const f=wingFlight(s,layout.circulation.stairs);rect(f.x+2.4,f.x+3.4,s.z-3,s.z+3,y+1.5,'White Refit');rect(f.x-3.8,f.x-2.6,s.z-3,s.z+3,y,'White Refit');rect(f.x-4,f.x-2.5,f.z-.8,f.z+.8,y+4,'White Refit');for(const side of [-1,1])store(0,f.x-4.02,f.x+3.45,0,f.z+side*.82,y+4,'White Refit');store(1,f.z-.85,f.z+.85,0,f.x+3.43,y+4,'White Refit');continue;}
  const limit=s.id.startsWith('forward_stairs')?20:s.id.startsWith('aft_stairs')?19:s.id==='aft-service-stair'?17:0;if(!limit)continue;
  const xs=s.polygon.map(p=>p[0]),zs=s.polygon.map(p=>p[1]),x=(Math.min(...xs)+Math.max(...xs))/2-1,z=(Math.min(...zs)+Math.max(...zs))/2;
  // At deck level these are the two long sides and the far end of
  // the actual slab cut. The main landing stays open at x - 4.5.
  if(s.deck>(s.id==='aft-service-stair'?4:1)){for(const side of [-1,1])store(0,x-2.53,x+4.54,0,z+side*2.53,y,s.deck);
   store(1,z-2.55,z+2.55,0,x+4.53,y,s.deck);store(1,z-.32,z+.32,0,x-2.52,y,s.deck);}
  rect(x-4.5,x-2.5,z-2.5,z+2.5,y,s.deck);if(s.deck<limit)rect(x+2.5,x+4.5,z-2.5,z+2.5,y+2,s.deck);
 }
 return {cells,runs,edges};
}
export function filterLandingGlass(mesh,plan,stats){
 const g=mesh.geometry,rs=g.userData.preparedRanges||[];if(!mesh.material?.transparent||!rs.some(r=>r.name==='V2_guard_glass'))return;
 const ix=g.index,p=g.attributes.position,total=(ix?.count??p.count)/3,drop=new Uint8Array(total);let removed=0;
 for(const r of rs){if(r.name!=='V2_guard_glass')continue;
  for(let f=r.start;f<r.start+r.count;f++){const i=f*3,a=ix?ix.getX(i):i,b=ix?ix.getX(i+1):i+1,c=ix?ix.getX(i+2):i+2;
   const x0=Math.min(p.getX(a),p.getX(b),p.getX(c)),x1=Math.max(p.getX(a),p.getX(b),p.getX(c)),z0=Math.min(p.getZ(a),p.getZ(b),p.getZ(c)),z1=Math.max(p.getZ(a),p.getZ(b),p.getZ(c)),y0=Math.min(p.getY(a),p.getY(b),p.getY(c)),y1=Math.max(p.getY(a),p.getY(b),p.getY(c));
   const candidates=plan.cells.get(Math.floor((x0+x1)/2/CELL)+','+Math.floor((z0+z1)/2/CELL));if(!candidates)continue;
   for(const e of candidates){const [lo,hi,z,Z]=e.axis?[z0,z1,x0,x1]:[x0,x1,z0,z1];
    // A stair landing's rim lies within 140 mm of the measured slab edge.
    // An entire triangle, including its thickness, must fit this one rim and storey.
    if(lo<e.a-.151||hi>e.b+.151||z<e.at-.145||Z>e.at+.145||Z-z>.095||y0<e.y-.015||y1>e.y+1.125)continue;
    if(Math.abs(y0-e.y)>.065&&Math.abs(y1-(e.y+1.08))>.065)continue;
    drop[f]=1;removed++;if(hi-lo>.05){const arr=plan.runs.get(e)||[];arr.push([lo,hi,(z+Z)/2]);plan.runs.set(e,arr);}break;
   }
  }
 }
 if(!removed)return;
 const prefix=new Uint32Array(total+1),idx=new (ix?.array?.constructor??Uint32Array)((total-removed)*3);let k=0;
 for(let j=0;j<total;j++){prefix[j+1]=prefix[j]+drop[j];if(!drop[j])for(let a=j*3;a<j*3+3;a++)idx[k++]=ix?ix.getX(a):a;}
 const next=new T.BufferGeometry();for(const [key,a] of Object.entries(g.attributes))next.setAttribute(key,a);next.setIndex(new T.BufferAttribute(idx,1));next.boundingBox=g.boundingBox?.clone()||null;next.boundingSphere=g.boundingSphere?.clone()||null;next.userData={...g.userData,preparedRanges:rs.map(r=>({...r,start:r.start-prefix[r.start],count:r.count-prefix[r.start+r.count]+prefix[r.start]})).filter(r=>r.count)};mesh.geometry=next;if(!idx.length)mesh.visible=false;stats.landingGlassFaces+=removed;
}
export function fitLandingPosts(plan,bands,batch,bath,get,stats){
 for(const [e,spans] of plan.runs){spans.sort((a,b)=>a[0]-b[0]);const union=[];
  for(const [l,h,t] of spans){const p=union.at(-1);if(p&&l<=p[1]+.08){p[1]=Math.max(h,p[1]);p[2]+=t;p[3]++;}else union.push([l,h,t,1]);}
  const k=Math.floor((e.y+.57+40.7)/4),group=bands.get(k)||bands.get(String(k)),look=typeof e.look==='number'?get('',e.look):e.look;if(!group||!look||look==='Preserve')continue;
  for(const [lo,hi,sum,n] of union){if(hi-lo<.12)continue;const at=sum/n,along=(a,y)=>e.axis?[at,y,a]:[a,y,at],c=along((hi+lo)/2,e.y+.54),dst=bath(batch,group,c[0],c[2]);appendBox(dst,e.axis?[.039,.039,hi-lo]:[hi-lo,.039,.039],c,look,'railStock');
   const count=Math.max(1,Math.ceil((hi-lo)/1.3));for(let i=0;i<=count;i++){appendBox(dst,[.046,1.08,.046],along(lo+.025+(hi-lo-.05)*i/count,e.y+.54),look,'railStock');stats.guardPosts++;}stats.landingGuardRuns++;
  }
 }
}
