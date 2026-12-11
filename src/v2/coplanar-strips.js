// Exact unions on one source plane. Keep interval gaps of every positive width.
// If more than one native wall contributes, all must be available at draw time.
export function coplanarStrips(planes){
 const groups=new Map(),certs=[],byDeps=new Map(),out=[];
 for(const p of planes){const key=[p.n,p.d,p.sign].join('/');let g=groups.get(key);if(!g)groups.set(key,g=[]);g.push(p);}
 function add(input){
  if(input.length<2||input.length>250)return;const first=input[0],edges=[...new Set(input.flatMap(p=>[p.l,p.h]))].sort((a,b)=>a-b),strips=[];
  const deps=[...new Set(input.map(p=>p.owner))].sort((a,b)=>a-b);if(deps.length>32)return;
  let fused=false;for(let i=1;i<edges.length;i++){
   const lo=edges[i-1],hi=edges[i],r=input.filter(p=>p.l<=lo&&p.h>=hi).sort((p,q)=>p.b-q.b),s=[];
   for(const p of r){if(s.length&&p.b<=s[s.length-1]){s[s.length-1]=Math.max(p.t,s[s.length-1]);fused=true;}else s.push(p.b,p.t);}strips.push(s);
  }
  if(!fused&&strips.every((s,i)=>!i||!s.some((b,j)=>!(j%2)&&strips[i-1].some((a,k)=>!(k%2)&&Math.max(a,b)<Math.min(strips[i-1][k+1],s[j+1])))))return;
  let owner=deps[0];if(deps.length>1){const key=deps.join('/');owner=byDeps.get(key);if(owner===undefined){owner=-2-certs.length;certs.push(deps);byDeps.set(key,owner);}}
  out.push({...first,owner,l:edges[0],h:edges[edges.length-1],b:Math.min(...input.map(p=>p.b)),t:Math.max(...input.map(p=>p.t)),edges,strips,score:Math.max(...input.map(p=>p.score))*.998});
 }
 for(const group of groups.values()){
  // Components with no common edge or area cannot cover a seam.
  const ids=group.map((_,i)=>i);const find=i=>{while(ids[i]!==i){ids[i]=ids[ids[i]];i=ids[i];}return i;};
  for(let i=0;i<group.length;i++){const a=group[i];for(let j=0;j<i;j++){const b=group[j];if(Math.min(a.h,b.h)>=Math.max(a.l,b.l)&&Math.min(a.t,b.t)>=Math.max(a.b,b.b))ids[find(i)]=find(j);}}
  const comps=new Map();group.forEach((p,i)=>{const k=find(i);if(!comps.has(k))comps.set(k,[]);comps.get(k).push(p);});for(const a of comps.values())add(a);
 }
 return {planes:out,deps:certs};
}
