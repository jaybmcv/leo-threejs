// A conservative certificate for every ray from an entire camera volume to
// an entire target volume. Each covered texel records the actual wall that
// occludes it. All those walls must pass runtime visibility checks.
export function proveBoxInCube(c,E,b){
 if(!c?.owner)return null;const {size,scale,depth,owner}=c,sc=size/(2*scale);
 for(let a=0;a<3;a++){const lo=b[a]-E[a+3],hi=b[a+3]-E[a];if(lo<=0&&hi>=0)continue;
  const positive=lo>0,front=positive?lo:-hi,back=positive?hi:-lo;if(front<=.8)continue;
  const u=(a+1)%3,v=(a+2)%3;
  const lower=k=>Math.floor((Math.min((b[k]-E[k+3])/front,(b[k]-E[k+3])/back)+scale)*sc-.003);
  const upper=k=>Math.ceil((Math.max((b[k+3]-E[k])/front,(b[k+3]-E[k])/back)+scale)*sc+.003);
  const L=lower(u),R=upper(u),B=lower(v),T=upper(v);if(L<0||B<0||R>size||T>size||L>=R||B>=T)continue;
  const base=(a*2+(positive?1:0))*size*size,ids=new Set();let ok=true;
  outer:for(let y=B;y<T;y++)for(let x=L,k=base+y*size+L;x<R;x++,k++){if(!(depth[k]<front-.09)||owner[k]<0){ok=false;break outer;}ids.add(owner[k]);}
  if(ok&&ids.size)return ids;
 }return null;
}
