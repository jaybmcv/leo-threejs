// A wall can have any orientation. Each edge and eye corner defines a plane.
// A receiver wholly behind the wall and inside every one of these half-spaces
// is hidden from *every* eye in the cell. The determinant is affine in each
// endpoint separately, so its extrema occur at pairs of box corners.
export function packAngledFaces(owners){
 const data=[];
 for(const [,ranges,side,faces] of owners)for(const r of faces||[]){
  if(ranges.some(([a,b])=>r.i>=a&&r.i+3<=b))data.push(side,...(r.original||r.xyz));
 }
 return new Float64Array(data);
}
export function angledCell(data,E,limit=128){
 const sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const center=E.slice(0,3).map((v,a)=>(v+E[a+3])*.5), eyes=Array.from({length:8},(_,k)=>[E[k&1?3:0],E[k&2?4:1],E[k&4?5:2]]),queue=[];
 for(let i=0;i<(data?.length||0);i+=10){
  const verts=[1,4,7].map(t=>Array.from(data.subarray(i+t,i+t+3))),[a,b,c]=verts,n=cross(sub(b,a),sub(c,a)),len=Math.hypot(...n);
  if(!(len>1e-5))continue;const normal=n.map(v=>v/len),offset=dot(normal,a),s=dot(normal,center)-offset,sign=s>0?1:-1,side=data[i];
  if((side===0&&sign<0)||(side===1&&sign>0)||eyes.some(e=>(dot(normal,e)-offset)*sign<.09))continue;
  const mid=a.map((v,j)=>(v+b[j]+c[j])/3),dist2=dot(sub(mid,center),sub(mid,center));
  queue.push({verts,normal,offset,sign,score:len*Math.abs(s)/(1+dist2)**1.5});
 }
 queue.sort((a,b)=>b.score-a.score);const selected=queue.slice(0,limit);
 for(const t of selected){
  t.edges=[];t.n=t.normal.map(q=>q*t.sign);t.neg=t.n.map(q=>-q);t.D=t.offset*t.sign;
  for(let j=0;j<3;j++){const a=t.verts[j],b=t.verts[(j+1)%3],c=t.verts[(j+2)%3],edge=sub(b,a);
   for(const e of eyes){const v=cross(edge,sub(e,a)),size=Math.hypot(...v),orientation=Math.sign(dot(v,sub(c,a)));
    if(!orientation||size<1e-10){t.edges=null;break;}const n=v.map(q=>q*orientation/size);
    t.edges.push([n,dot(n,a)+.025]);
   }if(!t.edges)break;
  }
 }
 const min=(n,B)=>n[0]*B[n[0]<0?3:0]+n[1]*B[n[1]<0?4:1]+n[2]*B[n[2]<0?5:2];
 const behind=(p,B)=>min(p.neg,B)+p.D>.065;
 function test(p,B){
  if(!p.edges||!behind(p,B)||p.edges.some(([n,d])=>min(n,B)<=d))return null;
  // Bound the real segment/plane intersections. This stays conservative even
  // when the nearest eye and farthest target corners lie on different rays.
  const n=p.n,D=p.D,neg=p.neg;
  const e0=min(n,E)-D,e1=-min(neg,E)-D,t0=D+min(neg,B),t1=D-min(n,B);
  const l=e0/(e0+t1),h=e1/(e1+t0);if(!(l>0&&h<1&&l<=h))return null;
  return Array.from({length:6},(_,k)=>{const a=E[k],b=B[k],x=a+l*(b-a),y=a+h*(b-a);return k<3?Math.min(x,y)-.002:Math.max(x,y)+.002;});
 }
 let prev=null;return B=>{if(prev){const q=test(prev,B);if(q)return q;}for(const p of selected){if(p===prev)continue;const q=test(p,B);if(q){prev=p;return q;}}return null;};
}
