// Resolve an otherwise inconclusive edge cell using the projected boundaries of
// the submitted solids. All polygons are convex. Keeping even a sliver of the
// target means it must draw. Numerical slack always shrinks the blocker.
export function edgeCoverage(w,h){
 const buckets=Array.from({length:80},()=>[]),stride=w/10,rows=h/8;
 let budget=0;
 // Intersect the target with the complement of each closer convex surface.
 // Only an empty remainder is a certificate. The number of fragments and
 // arithmetic work are capped; a slit or exhausted budget leaves the draw in.
 function half(poly,a,b,c,keep){
  const out=[];let j=poly.length-2,x=poly[j],y=poly[j+1],v=(a*x+b*y+c)*keep;
  for(let i=0;i<poly.length;i+=2){const X=poly[i],Y=poly[i+1],V=(a*X+b*Y+c)*keep;
   if((v>=0)!==(V>=0)){const t=v/(v-V);out.push(x+t*(X-x),y+t*(Y-y));}
   if(V>=0)out.push(X,Y);x=X;y=Y;v=V;
  }return out;
 }

 const clamp=(x,n)=>Math.max(0,Math.min(n-1,x));
 function begin(){for(const b of buckets)b.length=0;budget=6500;}
 function add(s,n,dx,dy,bias,l,r,b,t){
  if(r<0||l>w||t<0||b>h)return;
  let area=0;for(let i=0,j=n-3;i<n;j=i,i+=3)area+=s[j]*s[i+1]-s[i]*s[j+1];
  if(!area)return;const sign=Math.sign(area),planes=[];
  for(let i=0,j=n-3;i<n;j=i,i+=3){const x=s[j],y=s[j+1],a=(y-s[i+1])*sign,f=(s[i]-x)*sign;
   if(a||f)planes.push([a,f,-a*x-f*y-.00001*Math.hypot(a,f)]);}
  const p={planes,dx,dy,bias,l,r,b,t};
  for(let y=clamp(Math.floor(b/rows),8);y<=clamp(Math.floor(t/rows),8);y++)for(let x=clamp(Math.floor(l/stride),10);x<=clamp(Math.floor(r/stride),10);x++)buckets[y*10+x].push(p);
 }
 function cell(l,r,b,t,z){
  if(!(budget>0&&r>=l&&t>=b))return false;const list=buckets[clamp(Math.floor((b+t)*.5/rows),8)*10+clamp(Math.floor((l+r)*.5/stride),10)],min=1/(z-.095);
  const partial=[];for(const p of list){
   if(p.r>=l&&p.l<=r&&p.t>=b&&p.b<=t&&p.bias+p.dx*(p.dx<0?r:l)+p.dy*(p.dy<0?t:b)>min&&partial.length<20)partial.push(p);
   if(--budget<0)return false;if(p.l>l||p.r<r||p.b>b||p.t<t||p.bias+p.dx*(p.dx<0?r:l)+p.dy*(p.dy<0?t:b)<=min)continue;
   if(p.planes.every(([a,f,c])=>a*(a<0?r:l)+f*(f<0?t:b)+c>0))return true;
  }
  if(partial.length<2)return false;
  let rem=[[l,b,r,b,r,t,l,t]];
  for(const p of partial){
   const left=[];
   for(let poly of rem){
    for(const [a,f,c] of p.planes){if(--budget<0)return false;
     const outside=half(poly,a,f,c,-1);if(outside.length>=6)left.push(outside);
     if(left.length>12)return false;poly=half(poly,a,f,c,1);if(poly.length<6)break;
    }
   }
   if(!left.length)return true;
   rem=left;
  }return false;
 }
 return {begin,add,cell,renew(){budget=6500;}};
}
