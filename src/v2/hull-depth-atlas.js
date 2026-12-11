// Rasterize the intersection of the angular silhouettes from all eight eye
// corners. A texel only gains depth if its *entire* footprint is covered.
// Checking linear edge tests at the four extreme ray directions also covers
// any ray between them. No readback, camera-heading cache or pixel sampling.
export function addHullDepth(cube,data,E,limit=1800,owners=null){
 if(!cube||!data?.length)return 0;
 const {size,scale,depth}=cube,step=2*scale/size,mid=[0,1,2].map(i=>(E[i]+E[i+3])*.5);
 const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const eyes=Array.from({length:8},(_,i)=>[E[i&1?3:0],E[i&2?4:1],E[i&4?5:2]]),list=[];let writes=0;
 for(let i=0;i<data.length;i+=10){
  const v=[1,4,7].map(k=>Array.from(data.subarray(i+k,i+k+3))),[a,b,c]=v,N=cross(sub(b,a),sub(c,a)),area=Math.hypot(...N);if(!(area>.01))continue;
  const n=N.map(q=>q/area),d=dot(n,a),s=dot(n,mid)-d,sgn=Math.sign(s);
  if(!sgn||data[i]!==2&&(data[i]===0)!==(sgn>0))continue;
  const es=eyes.map(e=>sgn*(dot(n,e)-d)),emin=Math.min(...es),emax=Math.max(...es);if(emin<.06)continue;
  const center=a.map((q,j)=>(q+b[j]+c[j])/3),dist=sub(mid,center),score=area*Math.abs(s)/(1+dot(dist,dist))**1.5;
  list.push({owner:owners?.[i/10],v,n:n.map(k=>k*sgn),emin,emax,score});
 }
 list.sort((a,b)=>b.score-a.score);
 for(const {owner,v,n,emin,emax} of list.slice(0,limit)){
  const planes=[];for(let i=0;i<3;i++){const a=v[i],e=sub(v[(i+1)%3],a),inside=sub(v[(i+2)%3],a);
   for(const eye of eyes){const raw=cross(e,sub(eye,a)),len=Math.hypot(...raw),sgn=Math.sign(dot(raw,inside));if(!(len>1e-7&&sgn))break;planes.push(raw.map(k=>k*sgn/len));}}
  if(planes.length!==24)continue;
  for(let f=0;f<6;f++){
   const axis=f>>1,sign=f%2?1:-1,u=(axis+1)%3,w=(axis+2)%3;let poly=[[-scale,-scale],[scale,-scale],[scale,scale],[-scale,scale]];
   // Coordinates in this polygon denote centres of texels. Erode each edge
   // by the exact support radius of a texel square before rasterizing.
   for(const p of planes){
    const A=p[u],B=p[w],C=sign*p[axis]-step*.5*(Math.abs(A)+Math.abs(B))-.00002,newPoly=[];
    for(let j=0,k=poly.length-1;j<poly.length;k=j++){const a=poly[k],b=poly[j],x=A*a[0]+B*a[1]+C,y=A*b[0]+B*b[1]+C;if((x>0)!==(y>0)){const t=x/(x-y);newPoly.push([a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]);}if(y>0)newPoly.push(b);}
    poly=newPoly;if(poly.length<3)break;
   }if(poly.length<3)continue;
   const imin=q=>Math.max(0,Math.ceil((q+scale)/step-.5+1e-6)),imax=q=>Math.min(size-1,Math.floor((q+scale)/step-.5-1e-6));
   const y0=imin(Math.min(...poly.map(a=>a[1]))),y1=imax(Math.max(...poly.map(a=>a[1]))),pad=(Math.abs(n[u])+Math.abs(n[w]))*step*.5+.00001;
   for(let iy=y0;iy<=y1;iy++){const y=(iy+.5)*step-scale;let L=Infinity,H=-Infinity;
    for(let j=0,k=poly.length-1;j<poly.length;k=j++){const a=poly[k],b=poly[j];if(y<Math.min(a[1],b[1])||y>Math.max(a[1],b[1])||a[1]===b[1])continue;const x=a[0]+(b[0]-a[0])*(y-a[1])/(b[1]-a[1]);L=Math.min(L,x);H=Math.max(H,x);}
    for(let ix=imin(L),end=imax(H);ix<=end;ix++){const x=(ix+.5)*step-scale,h=-(sign*n[axis]+x*n[u]+y*n[w]);if(!(h>pad&&emin/(h+pad)>.65))continue;
     const z=emax/(h-pad)+.045,index=(f*size+iy)*size+ix;if(z<380&&z<depth[index]){if(cube.rearDepth&&cube.owner[index]!==owner){cube.rearDepth[index]=depth[index];cube.rearOwner[index]=cube.owner[index];}depth[index]=z;if(cube.owner)cube.owner[index]=owner??-1;writes++;}else if(z<380&&cube.rearDepth&&cube.owner[index]!==owner&&z<cube.rearDepth[index]){cube.rearDepth[index]=z;cube.rearOwner[index]=owner;}}
   }
  }
 }return writes;
}
