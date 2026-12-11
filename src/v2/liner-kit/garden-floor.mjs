function circle(x,z,r){return Array.from({length:72},(_,i)=>[x+r*Math.cos(i*Math.PI/36),z+r*Math.sin(i*Math.PI/36)])}
function pathway(a,b,r){const dx=b[0]-a[0],dz=b[1]-a[1],mag=Math.hypot(dx,dz),u=dx/mag*r,v=dz/mag*r;
 return [[a[0]-u+v,a[1]-v-u],[b[0]+u+v,b[1]+v-u],[b[0]+u-v,b[1]+v+u],[a[0]-u-v,a[1]-v+u]]}
const paws=[[.2,7.8],[.9,12],[1.9,16],[2.2,19.9]];
const areas=[circle(2.2,23.5,5.56),...paws.slice(1).map((p,i)=>pathway(paws[i],p,.23))].map(poly=>({poly,x:Math.min(...poly.map(a=>a[0])),X:Math.max(...poly.map(a=>a[0])),z:Math.min(...poly.map(a=>a[1])),Z:Math.max(...poly.map(a=>a[1]))}));
function spec(P,M){if(P.every(p=>p[0]<M.x)||P.every(p=>p[0]>M.X)||P.every(p=>p[2]<M.z)||P.every(p=>p[2]>M.Z))return[P];
 const pieces=[];let inner=P;
 for(let i=0;i<M.poly.length&&inner.length>=3;i++){const a=M.poly[i],b=M.poly[(i+1)%M.poly.length],edge=p=>(b[0]-a[0])*(p[2]-a[1])-(b[1]-a[1])*(p[0]-a[0]),next=[],outer=[];
 for(let j=0;j<inner.length;j++){const p=inner[j],q=inner[(j+1)%inner.length],h=edge(p),k=edge(q);(h>=0?next:outer).push(p);if((h>=0)!==(k>=0)){const mix=p.map((n,t)=>n+(q[t]-n)*h/(h-k));next.push(mix);outer.push(mix)}}if(outer.length>2)pieces.push(outer);inner=next}return pieces}
export function gardenGround(g){return {...g,poly(P,t,c,n,uv){if(n?.[1]<.96||!P.every(v=>v[1]>.003&&v[1]<.13))return g.poly(P,t,c,n,uv);
 const square=[[0,0],[1,0],[1,1],[0,1]];let parts=[P.map((p,i)=>p.concat(uv?.[i]||square[i%4]))];for(const a of areas)parts=parts.flatMap(p=>spec(p,a));for(const p of parts)g.poly(p.map(v=>v.slice(0,3)),t,c,n,p.map(v=>v.slice(3)))}}}
