export const K={deck:0,service:1,walk:2,grate:3,coffer:4,air:5,wall:6,access:7,plain:8,metal:9,slots:10,lens:11,station:12,locker:13,plate:14,quiet:15};
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,base=36.3;
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],sub=(a,b)=>a.map((v,i)=>v-b[i]),dot=(a,b)=>a.reduce((s,v,i)=>s+v*b[i],0);
const square=[[0,0],[1,0],[1,1],[0,1]];
export class Kit{
 constructor(T){this.T=T;this.p=[];this.n=[];this.uv=[];this.c=[];this.ix=[];this.colors=new Map()}
 poly(P,tile=K.plain,tint=0xffffff,normal=null,UV=null){
  if(P.length<3)return;let n;for(let i=1;i<P.length-1;i++){n=cross(sub(P[i],P[0]),sub(P[i+1],P[0]));if(dot(n,n)>1e-13)break}const len=Math.hypot(...n);if(len<.000001)return;n=n.map(x=>x/len);const reverse=normal&&dot(n,normal)<0;if(reverse)n=n.map(v=>-v);
  if(!this.colors.has(tint))this.colors.set(tint,new this.T.Color(tint));const cc=this.colors.get(tint),u=tile%4,v=Math.floor(tile/4),idx=this.p.length/3;
  for(let i=0;i<P.length;i++){const a=P[i],pt=UV?.[i]||square[i%4];this.p.push(a[0],a[1]+base,a[2]);this.n.push(...n);this.c.push(cc.r,cc.g,cc.b);this.uv.push((u+.012+pt[0]*.976)/4,(v+.012+pt[1]*.976)/4)}
  for(let i=1;i<P.length-1;i++)reverse?this.ix.push(idx,idx+i+1,idx+i):this.ix.push(idx,idx+i,idx+i+1)
 }
 obj(mat,name){const T=this.T,g=new T.BufferGeometry();for(const [n,a,d]of [['position',this.p,3],['normal',this.n,3],['uv',this.uv,2],['color',this.c,3]])g.setAttribute(n,new T.Float32BufferAttribute(a,d));g.setIndex(this.ix);g.computeBoundingSphere();g.computeBoundingBox();const m=new T.Mesh(g,mat);m.name=name;m.userData.noCollide=true;m.matrixAutoUpdate=false;m.updateMatrix();return m}
}
export function box(g,x,y,z,w,h,d,t=K.plain,col=0xffffff){const a=x-w/2,b=x+w/2,c=y-h/2,e=y+h/2,k=z-d/2,l=z+d/2;
 g.poly([[a,e,k],[b,e,k],[b,e,l],[a,e,l]],t,col,[0,1,0]);g.poly([[a,c,k],[b,c,k],[b,c,l],[a,c,l]],t,col,[0,-1,0]);g.poly([[a,e,k],[b,e,k],[b,c,k],[a,c,k]],t,col,[0,0,-1]);g.poly([[a,e,l],[b,e,l],[b,c,l],[a,c,l]],t,col,[0,0,1]);g.poly([[a,e,k],[a,e,l],[a,c,l],[a,c,k]],t,col,[-1,0,0]);g.poly([[b,e,k],[b,e,l],[b,c,l],[b,c,k]],t,col,[1,0,0])}
// A flush panel or overhead fixture with chamfered corners and two distinct bevel catches.
export function bevel(g,x,y,z,w,d,h,corner,bevelWidth,tile,col,down=false){
 const sy=down?-1:1,pts=(inset,layer)=>{const a=Math.max(.002,w/2-inset),b=Math.max(.002,d/2-inset),c=Math.max(.001,Math.min(corner-inset*.35,a*.76,b*.76));return [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]].map(([u,v])=>[x+u,y+layer*sy,z+v])};
 const A=pts(0,0),B=pts(0,h*.65),C=pts(bevelWidth,h);for(let i=0;i<8;i++){const j=(i+1)%8,n=[(B[i][0]+B[j][0])*.5-x,0,(B[i][2]+B[j][2])*.5-z];g.poly([A[i],A[j],B[j],B[i]],K.plain,col,n);g.poly([B[i],B[j],C[j],C[i]],K.metal,col,[n[0],sy*.5,n[2]])}g.poly(C,tile,col,[0,sy,0],C.map(p=>[(p[0]-x)/w+.5,(p[2]-z)/d+.5]))
}
export const section=(poly,fn)=>{const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],va=fn(a),vb=fn(b);if(va>=0)out.push(a);if((va>=0)!==(vb>=0)){const s=va/(va-vb);out.push(a.map((v,j)=>mix(v,b[j],s)))}}return out};
export function lens(g,x,y,z,w,d,col=0xfff4dc){g.poly([[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]],K.lens,col,[0,-1,0])}
