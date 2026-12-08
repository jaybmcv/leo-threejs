// Shared tile emitter extracted verbatim from the approved fittedCeiling().
// The adapter supplies its originally closed-over sinks and receipt.
import {K,section} from './surface-kit.mjs';
import {finishes} from '../kit/finishes.mjs';
const TAU=2*Math.PI,mix=(a,b,t)=>a+(b-a)*t,corners=[[0,0],[1,0],[1,1],[0,1]];
const scale=(P,l,b,r,t)=>P.map(([u,v])=>[mix(l,r,u),mix(b,t,v)]);
const profile=(n,shape)=>Array.from({length:n},(_,i)=>{const a=TAU*i/n,c=Math.cos(a),s=Math.sin(a),m=shape===Infinity?Math.max(Math.abs(c),Math.abs(s)):(Math.abs(c)**shape+Math.abs(s)**shape)**(1/shape);return[c/m,s/m]});
const normalized=(p,cx,cz,rx,rz)=>p.map(([u,v])=>[cx+u*rx,cz+v*rz]);
function area(P){let s=0;for(let i=0,j=P.length-1;i<P.length;j=i++)s+=P[i][0]*P[j][1]-P[j][0]*P[i][1];return Math.abs(s)*.5}


export function linerPanelEmitter(g,em,receipt){
 const liner=true,obs=false,F=finishes.liner,seam=0xa39a88,ink=0x897a65;
 function tile(emit,W,D,feature,field,centerPos,relief=false,trace=0){
  receipt.field++;const su=.007/W,sv=.007/D,body=scale(corners,su,sv,1-su,1-sv);
  for(let j=0;j<4;j++){const k=(j+1)%4;emit([corners[j],corners[k],body[k],body[j]],[.011,.011,0,0],K.plain,seam)}
  // Each service stripe is a material change *within* the panel. Split the field
  // at the stencil edges so even a grazing view sees no free-standing stripes.
  function paint(P,y,t,c){
   if(!trace){emit(P,y,t,c);return}const zv=trace>0?.83:.17;
   const line=(z)=>section(section(P,q=>q[1]-z[0]),q=>z[1]-q[1]);
   for(const [v,V,col]of [[0,zv-.082/D,c],[zv-.082/D,zv-.052/D,ink],[zv-.052/D,zv+.035/D,F.accent],[zv+.035/D,zv+.055/D,ink],[zv+.055/D,1,c]]){
    const Q=line([v,V]);if(Q.length<3||area(Q)<1e-11)continue;emit(Q,y,col===c?t:K.plain,col);
   }
  }
  if(!feature){
   if(!relief){paint(body,0,field,0xffffff);return}
   // One shallow pressed face, with its folded rim forming part of this bay.
   const oct=(m,r)=>{const l=m/W,b=m/D,R=1-l,T=1-b,x=r/W,z=r/D;return[[l+x,b],[R-x,b],[R,b+z],[R,T-z],[R-x,T],[l+x,T],[l,T-z],[l,b+z]]};
   const B=oct(.076,.143),C=oct(.102,.137);
   for(let i=0;i<4;i++){const j=(i+1)%4,k=2*i;emit([body[i],body[j],B[k+1],B[k]],0,K.plain,0xf6f6ef);emit([body[i],B[k],B[(k+7)%8]],0,K.plain,0xf6f6ef)}
   for(let i=0;i<8;i++){const j=(i+1)%8;emit([B[i],B[j],C[j],C[i]],[0,0,.023,.023],K.plain,liner?0xd1c3a8:F.soft)}
   paint(C,.023,field,0xffffff);return;
  }
  const {kind,w,h}=feature,N=kind==='optic'?64:kind==='opal'?16:16,shape=kind==='optic'?2:kind==='opal'?4:9;
  const A=normalized(profile(N,Infinity),.5,.5,.5-su,.5-sv),S=profile(N,shape);
  const cx=feature.cx??.5,cz=feature.cz??.5,ring=(inset)=>normalized(S,cx,cz,(w/2-inset)/W,(h/2-inset)/D);
  const band=(P,Q,a,b,t,c,s=g,painted=false)=>{for(let j=0;j<N;j++){const k=(j+1)%N,V=[P[j],P[k],Q[k],Q[j]],col=typeof c==='function'?c(j):c;if(painted)paint(V,a,t,col);else emit(V,[a,a,b,b],t,col,s)}};
  if(kind==='cover'){
   const B=ring(0),C=ring(.012),I=ring(.021);
   band(A,B,0,0,field,0xffffff,g,true);band(B,C,0,.018,K.plain,ink);band(C,I,.018,.010,K.plain,F.metal);
   // Partition the face into sheet metal, ventilation slots and two latch marks.
   let pieces=[I];
   function stamp(x,z,sx,sz,col){
    const u=cx+x/W,v=cz+z/D,X=sx/(2*W),Z=sz/(2*D),next=[],cuts=[p=>p[0]-u+X,p=>u+X-p[0],p=>p[1]-v+Z,p=>v+Z-p[1]];
    for(const P of pieces){if(cuts.some(fn=>P.every(q=>fn(q)<=0))){next.push(P);continue}let Q=P;
     for(const fn of cuts){const out=section(Q,p=>-fn(p));if(out.length>=3&&area(out)>1e-10)next.push(out);Q=section(Q,fn);if(Q.length<3)break}
     if(Q.length>=3&&area(Q)>1e-10)emit(Q,.010,K.plain,col);
    }pieces=next;
   }
   for(const i of[-1,0,1])stamp(-.105,i*.045,.25,.013,ink);
   for(const i of[-1,1])stamp(.217,i*.094,.049,.013,liner?F.metal:F.dark);
   for(const P of pieces)emit(P,.010,K.plain,F.face);
   receipt.covers.push({at:centerPos,width:w,depth:h,recess:.010});return;
  }
  const B=ring(0),thin=kind==='optic'?.046:kind==='opal'?.051:.03,C=ring(thin),R=ring(thin+.028);
  band(A,B,0,0,field,0xffffff,g,true);band(B,C,0,0,K.plain,liner?0xc39459:obs?F.accent:F.metal);band(C,R,0,.046,K.plain,ink);
  if(kind==='optic'){
   const S1=ring(thin+.135),P=ring(thin+.185);
   band(R,S1,.046,.046,K.lens,F.light,em);band(S1,P,.046,.023,K.plain,F.metal);
   const Q=ring(thin+.27),hub=normalized(S,cx,cz,.22/W,.22/D),pupil=normalized(S,cx,cz,.13/W,.13/D);
   band(P,Q,.023,.023,K.plain,j=>j%8===0?F.dark:j%4===0?F.metal:F.face);band(Q,hub,.023,.023,K.plain,F.face);
   band(hub,pupil,.023,.056,K.plain,F.metal);emit(pupil,.056,K.plain,F.dark);
  }else if(kind==='guard'){
   // Two flush bridges divide the actual diffuser. There is no cage or rail below the panel.
   for(const [u,U,s,col]of [[0,.311,em,F.light],[.311,.323,g,ink],[.323,.677,em,F.light],[.677,.689,g,ink],[.689,1,em,F.light]]){
    const left=cx-(w/2-thin-.028)/W,right=2*cx-left;const part=section(section(R,p=>p[0]-mix(left,right,u)),p=>mix(left,right,U)-p[0]);if(part.length>2)emit(part,.046,s===em?K.lens:K.plain,col,s);
   }
  }else if(kind==='opal'&&w>2){
   // Three opal pieces share a single shallow socket. The metal joints terminate inside the rim.
   for(const [u,U,col]of [[0,.233,null],[.233,.241,F.metal],[.241,.759,null],[.759,.767,F.metal],[.767,1,null]]){
    const l=cx-(w/2-thin-.028)/W,r=2*cx-l,Q=section(section(R,p=>p[0]-mix(l,r,u)),p=>mix(l,r,U)-p[0]);
    if(Q.length>2)emit(Q,.046,col?K.plain:K.lens,col||F.light,col?g:em);
   }
  }else emit(R,.046,K.lens,F.light,em);
  receipt.fixtures.push({at:centerPos,kind,width:w,depth:h,recess:.046});
 }

 return tile;
}