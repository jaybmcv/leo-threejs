// Scan the same pixels as the scalar test. Uniform-owner 4x4 tiles only need
// their farthest depth and one owner check. Partial tiles stay on the scalar path.
const saved=new WeakMap();
function table(c){
 let a=saved.get(c);if(a)return a;const n=c.size>>2,depth=new Float32Array(n*n*6),uniform=new Uint8Array(depth.length);
 for(let f=0;f<6;f++)for(let y=0;y<n;y++)for(let x=0;x<n;x++){
  const k=(f*n+y)*n+x,i=(f*c.size+4*y)*c.size+4*x,id=c.owner[i];let hi=-Infinity,same=true;
  for(let j=0;j<4;j++)for(let q=i+j*c.size,t=q;t<q+4;t++){hi=Math.max(hi,c.depth[t]);if(c.owner[t]!==id)same=false;}
  depth[k]=hi;uniform[k]=+same;
 }a={depth,uniform,n};saved.set(c,a);return a;
}
export function coveredByOwners(c,off,L,R,B,T,z,ok){
 const a=c.size%4===0&&R-L>=8&&T-B>=8?table(c):null,s=c.size;
 for(let y=B;y<T;){
  const h=a&&!(y%4)&&y+4<=T?4:1;
  for(let x=L;x<R;){
   const i=off+y*s+x;
   if(h===4&&!(x%4)&&x+4<=R){const k=(off/(s*s)*a.n+(y>>2))*a.n+(x>>2);
    if(!(a.depth[k]<z))return false;if(!a.uniform[k]){
     for(let j=0;j<4;j++)for(let t=i+j*s,end=t+4;t<end;t++)if(!ok(t))return false;
    }else if(!ok(i))return false;x+=4;
   }else{for(let j=0;j<h;j++){const t=i+j*s;if(!(c.depth[t]<z)||!ok(t))return false;}x++;}
  }y+=h;
 }return true;
}
