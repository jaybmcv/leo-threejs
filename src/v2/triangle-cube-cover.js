// A triangle's inverse axial depth is affine in its perspective projection.
// Clip against each cube face before projecting. For every touched row, use
// the nearest possible depth anywhere in that row and cover every touched
// texel, inclusive of both sides of shared edges. Owners remain live checks.
const eps=2e-6;
function clip(poly,dist){
 const out=[];if(!poly.length)return out;
 let p=poly[poly.length-1],a=dist(p);
 for(const q of poly){const b=dist(q);
  if((a<0)!==(b<0)){const t=a/(a-b);out.push(p.map((v,i)=>v+(q[i]-v)*t));}
  if(b>=0)out.push(q);p=q;a=b;
 }return out;
}
export function triangleCubeCover(c,eye,tri,near,far,test,work){
 if(!c||!test||!(near<.60&&far>near)||!(work.pixels>0)||tri.length!==3)return false;
 const p=tri.map(q=>[q.x-eye[0],q.y-eye[1],q.z-eye[2]]);
 if(!p.every(v=>v.every(Number.isFinite)))return false;
 const min=p[0].map((_,k)=>Math.min(...p.map(v=>v[k]))),max=p[0].map((_,k)=>Math.max(...p.map(v=>v[k])));
 if(Math.max(0,...min,...max.map(x=>-x))<.68)return false;
 const N=c.size,S=c.scale,k=N/(2*S);let covered=false;
 for(let f=0;f<6;f++){
  const a=f>>1,sg=f&1?1:-1,u=(a+1)%3,v=(a+2)%3;
  let g=p;for(const [axis,s] of [[u,1],[u,-1],[v,1],[v,-1]]){g=clip(g,q=>sg*q[a]+s*q[axis]+eps);if(!g.length)break;}if(!g.length)continue;
  if(g.some(q=>sg*q[a]<=.66))return false;
  const screen=g.map(q=>[(q[u]/(sg*q[a])+S)*k,(q[v]/(sg*q[a])+S)*k,1/(sg*q[a])]);
  const low=Math.floor(Math.min(...screen.map(q=>q[1]))-eps),high=Math.floor(Math.max(...screen.map(q=>q[1]))+eps);
  if(low<0||high>=N)return false;
  for(let y=low;y<=high;y++){
   const row=clip(clip(screen,q=>q[1]-y+eps),q=>y+1-q[1]+eps);if(!row.length)continue;
   const l=Math.floor(Math.min(...row.map(q=>q[0]))-eps),r=Math.floor(Math.max(...row.map(q=>q[0]))+eps);
   if(l<0||r>=N||(work.pixels-=(r-l+1))<0)return false;
   const depth=1/Math.max(...row.map(q=>q[2]))-.075;
   for(let x=l,i=(f*N+y)*N+x;x<=r;x++,i++){if(!(c.depth[i]<depth)||!test(i))return false;covered=true;}
  }
 }
 return covered;
}
