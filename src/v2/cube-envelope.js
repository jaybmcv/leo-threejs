// Test the receiver against every dominant cube face it actually subtends.
// For a bundle of directions derive a lower/upper bound on t in p=eye+t*dir
// by intersecting three coordinate intervals. No sample points or assumed
// occluders. A hole, unavailable source or exhausted work keeps the draw.
export function cubeEnvelopeHides(c,eye,b,near,far,ok,maxTests=3600,fill=null,fillLimit=maxTests){
 if(!c||!(near<.60&&far>near)||!(c.scale>=1&&c.scale<=2)||!Number.isInteger(c.size))return false;
 const {size,scale,depth}=c,s=2*scale/size;
 const lo=[b.min.x-eye[0]-.0003,b.min.y-eye[1]-.0003,b.min.z-eye[2]-.0003],hi=[b.max.x-eye[0]+.0003,b.max.y-eye[1]+.0003,b.max.z-eye[2]+.0003];
 if(!lo.every((v,i)=>Number.isFinite(v+hi[i])&&v<=hi[i]))return false;
 const closest=Math.max(0,lo[0],lo[1],lo[2],-hi[0],-hi[1],-hi[2]);if(!(closest>.66))return false;
 let used=0,any=false;
 for(let f=0;f<6;f++){
  const a=f>>1,sign=f&1?1:-1,u=(a+1)%3,v=(a+2)%3;
  const A=Math.max(closest,sign>0?lo[a]:-hi[a]),B=sign>0?hi[a]:-lo[a];
  if(B<A-1e-7)continue;
  const span=k=>[Math.max(-1,Math.min(lo[k]/A,lo[k]/B)-2e-7),Math.min(1,Math.max(hi[k]/A,hi[k]/B)+2e-7)];
  const X=span(u),Y=span(v);if(X[1]<X[0]||Y[1]<Y[0])continue;
  const left=Math.max(0,Math.floor((X[0]+scale)/s-.0001)),right=Math.min(size,Math.floor((X[1]+scale)/s+.0001)+1),bottom=Math.max(0,Math.floor((Y[0]+scale)/s-.0001)),top=Math.min(size,Math.floor((Y[1]+scale)/s+.0001)+1);
  for(let row=bottom;row<top;row++){
   const yl=row*s-scale-1e-7,yh=yl+s+2e-7;
   if(lo[v]>0&&yh<=0||hi[v]<0&&yl>=0)continue;
   const rowLo=Math.max(A,lo[v]>0?lo[v]/yh:hi[v]<0?hi[v]/yl:0),rowHi=Math.min(B,yl>0?hi[v]/yl:yh<0?lo[v]/yh:Infinity);
   if(rowLo>rowHi+.0001)continue;
   for(let x=left,i=(f*size+row)*size+left;x<right;x++,i++){
    if(++used>maxTests)return false;
    const xl=x*s-scale-1e-7,xh=xl+s+2e-7;
    if(lo[u]>0&&xh<=0||hi[u]<0&&xl>=0)continue;
    const lower=Math.max(rowLo,lo[u]>0?lo[u]/xh:hi[u]<0?hi[u]/xl:0),upper=Math.min(rowHi,xl>0?hi[u]/xl:xh<0?lo[u]/xh:Infinity);
    if(lower>upper+.0001)continue;
    if(!(depth[i]<lower-.065)||ok&&!ok(i)){
     // Once a secondary surface is needed, the shorter fallback budget
     // applies to the entire query, including cells already checked.
     if(!fill||used>fillLimit||!fill(f,x,row,lower-.065))return false;
     maxTests=Math.min(maxTests,fillLimit);
    }
    any=true;
   }
  }
 }
 return any;
}

// A coarse cube can supply a missing fine texel only if every cell it touches
// is certified before the receiver. Both cubes contain the exact current eye.
export function cubeFallback(from,to,f,x,y,z,ok){
 if(!from||!to)return false;
 const ratio=to.size*from.scale/(from.size*to.scale),off=to.size*(to.scale-from.scale)/(2*to.scale);
 const l=Math.floor(x*ratio+off-1e-8),r=Math.ceil((x+1)*ratio+off+1e-8),b=Math.floor(y*ratio+off-1e-8),t=Math.ceil((y+1)*ratio+off+1e-8);
 if(l<0||b<0||r>to.size||t>to.size||(r-l)*(t-b)>36)return false;
 for(let j=b;j<t;j++)for(let k=l,i=(f*to.size+j)*to.size+l;k<r;k++,i++)if(!(to.depth[i]<z)||!ok(i))return false;
 return true;
}
