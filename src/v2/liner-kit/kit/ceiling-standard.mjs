// Ceiling coordinates are metres. Positive depth points into the room.
import {finishes,tile as K} from './finishes.mjs';
export const ceilingOptions=['clean','ribs','service'],defaultCeilingTreatment='service';
export const resolveCeiling=(choice,fitted=true)=>!fitted?'clean':ceilingOptions.includes(choice)?choice:defaultCeilingTreatment;
export const ceilingStyles={
 white:{w:.248,d:.054,cw:.150,cd:.025,face:0xf3f4ee,flank:0xd1d7d2,bead:0xaebcb8},
 observatory:{w:.230,d:.048,cw:.142,cd:.022,face:0xe7eff0,flank:0xc1d1d5,bead:0x879fa8},
 liner:{w:.286,d:.067,cw:.164,cd:.031,face:0xf7f0df,flank:0xded2bb,bead:0xba9b68},
 flight:{w:.292,d:.068,cw:.168,cd:.034,face:0xe0e5e1,flank:0xb8c4c1,bead:0x7e8e8c}
};
export const coverSize={w:.74,h:.34,recess:.010};
const mix=(a,b,t)=>a+(b-a)*t,valid=([l,b,r,t])=>r-l>.00005&&t-b>.00005;
const rect=([l,b,r,t])=>[[l,b],[r,b],[r,t],[l,t]];
const overlap=(a,b)=>a[0]<b[2]&&a[2]>b[0]&&a[1]<b[3]&&a[3]>b[1];
const inset=([l,b,r,t],e)=>[l+e,b+e,r-e,t-e];
export function subtractRect(B,E){if(!overlap(B,E))return[B];const l=Math.max(B[0],E[0]),b=Math.max(B[1],E[1]),r=Math.min(B[2],E[2]),t=Math.min(B[3],E[3]);return[[B[0],B[1],B[2],b],[B[0],t,B[2],B[3]],[B[0],b,l,t],[r,b,B[2],t]].filter(valid)}
const face=(emit,P,d,c,t=K.plain,light=false)=>emit(P.map(([u,v])=>[u,v,d]),c,t,light);
const panel=(emit,B,d,c,t)=>{if(valid(B))face(emit,rect(B),d,c,t)};
function border(emit,A,B,d,D,c,t=K.plain,light=false){for(let i=0;i<A.length;i++){const j=(i+1)%A.length;emit([[...A[i],d],[...A[j],d],[...B[j],D],[...B[i],D]],c,t,light)}}
const oct=([l,b,r,t],e)=>[[l+e,b],[r-e,b],[r,b+e],[r,t-e],[r-e,t],[l+e,t],[l,t-e],[l,b+e]];
function corners(emit,B,e,d,c,t){const C=oct(B,e);for(const [i,v]of rect(B).entries())face(emit,[v,C[(i*2+7)%8],C[i*2]],d,c,t)}
// A cover replaces its rectangle. The three slots and two catches partition
// its face at the same height. No decal or additional draw is needed.
export function coverBounds(x,z,s=1){return[x-coverSize.w*s/2,z-coverSize.h*s/2,x+coverSize.w*s/2,z+coverSize.h*s/2]}
export function emitCover(emit,B,d,look,field=0xffffff,tile=K.plain){
 const F=finishes[look],s=(B[2]-B[0])/coverSize.w,e=.038*s,outer=oct(B,e),middle=oct(inset(B,.011*s),e*.85),I=inset(B,.023*s),inside=oct(I,e*.67),c=(B[0]+B[2])/2,z=(B[1]+B[3])/2,yd=d-coverSize.recess;
 corners(emit,B,e,d,field,tile);border(emit,outer,middle,d,d-.017,F.dark);border(emit,middle,inside,d-.017,yd,F.metal);
 const lines=[];for(const j of[-1,0,1])lines.push([c-.24*s,z+(j*.047-.007)*s,c+.01*s,z+(j*.047+.007)*s,F.dark]);
 for(const j of[-1,1])lines.push([c+.185*s,z+(j*.084-.008)*s,c+.240*s,z+(j*.084+.008)*s,F.metal]);
 const [l,b,r,t]=I,pad=e*.67;let rest=[[l,b+pad,r,t-pad]];
 face(emit,[[l,b+pad],[l+pad,b],[r-pad,b],[r,b+pad]],yd,F.face);face(emit,[[l,t-pad],[r,t-pad],[r-pad,t],[l+pad,t]],yd,F.face);
 for(const q of lines){rest=rest.flatMap(R=>subtractRect(R,q));panel(emit,q,yd,q[4])}for(const R of rest)panel(emit,R,yd,F.face);
}
function lampBox(B,look){const [l,b,r,t]=B,w=r-l,h=t-b,x=(r+l)/2,z=(t+b)/2;
 const [a,v]=look==='observatory'?[Math.min(w,h)*.28,Math.min(w,h)*.28]:look==='liner'?[w*.25,h*.115]:[w*.29,Math.min(.135,h*.075)];return[x-a,z-v,x+a,z+v]}
function lamp(emit,B,look,d,field,tile){const F=finishes[look],w=B[2]-B[0],h=B[3]-B[1],cx=(B[0]+B[2])/2,cz=(B[1]+B[3])/2;
 if(look==='observatory'){const n=32,rad=w/2,S=[],C=[],ring=r=>S.map(([x,y])=>[cx+x*r,cz+y*r]);
  // Cardinal corners are explicit vertices of the outside rectangle.
  for(let i=0;i<n;i++){const a=i*2*Math.PI/n;S.push([Math.cos(a),Math.sin(a)])}
  for(const [x,y] of S){const e=Math.max(Math.abs(x),Math.abs(y));C.push([cx+rad*x/e,cz+rad*y/e])}
  const outer=ring(rad),lip=ring(rad*.91),glass=ring(rad*.84),hub=ring(rad*.69);
  border(emit,C,outer,d,d,field,tile);border(emit,outer,lip,d,d,F.metal);border(emit,lip,glass,d,d-.021,F.dark);border(emit,glass,hub,d-.021,d-.021,F.light,K.lens,true);face(emit,hub,d-.021,F.soft,K.quiet);return}
 const bevel=Math.min(look==='liner'?.10:.045,h*.20,w*.15),m=Math.min(.033,h*.12),O=oct(B,bevel),I=inset(B,m),R=oct(I,Math.max(.005,bevel-m*.35));
 corners(emit,B,bevel,d,field,tile);border(emit,O,R,d,d-.022,F.metal);
 if(look!=='flight'){face(emit,R,d-.022,F.light,K.lens,true);return}
 const [l,b,r,t]=I,pad=Math.max(.005,bevel-m*.35),L=l+pad,H=r-pad,rows=[L,mix(L,H,.32),mix(L,H,.345),mix(L,H,.655),mix(L,H,.68),H];
 face(emit,[[L,b],[L,t],[l,t-pad],[l,b+pad]],d-.022,F.light,K.lens,true);face(emit,[[H,b],[r,b+pad],[r,t-pad],[H,t]],d-.022,F.light,K.lens,true);
 for(let i=1;i<rows.length;i++){const lit=i%2===1;panelLight([rows[i-1],b,rows[i],t],lit)}
 function panelLight(B,lit){face(emit,rect(B),d-.022,lit?F.light:F.dark,lit?K.lens:K.plain,lit)}
}
export function stations(edges){const n=edges.length-1;if(n<2)return[];const step=Math.max(2,Math.round(8.57/((edges[n]-edges[0])/n))),c=Math.max(1,Math.min(n-1,Math.round(n/2)));return edges.slice(1,-1).filter((_,j)=>(j+1-c)%step===0)}
export function gridCeiling(U,V,{look,treatment=defaultCeilingTreatment,blocks=[],eligible=()=>true,shallow=false}){
 const n=U.length-1,m=V.length-1,small=shallow||V[m]-V[0]<6.2,mode=resolveCeiling(treatment),width=small?ceilingStyles[look].cw:ceilingStyles[look].w;
 const active=new Map();if(mode!=='clean')for(const s of stations(U)){const runs=freeRuns(s,V[0],V[m],blocks,width);if(runs.length)active.set(s,runs)}
 const covers=new Set(),length=U[n]-U[0],breadth=V[m]-V[0],corridor=breadth<4.2;
 const su=Math.max(2,Math.round((corridor?23:17)*n/length)),sv=Math.max(2,Math.round(16*m/breadth));
 if(mode==='service')for(let a=0;a<n;a+=su)for(let b=0;b<m;b+=sv){const A=Math.min(n,a+su),B=Math.min(m,b+sv),u=a+(A-a)*.53,v=b+(B-b)*.36,options=[];
  for(let i=a;i<A;i++)for(let j=b;j<B;j++){const cell=[U[i],V[j],U[i+1],V[j+1]];if(cell[2]-cell[0]<1.12||cell[3]-cell[1]<.82||!eligible(cell,i,j))continue;options.push([Math.hypot(i+.5-u,j+.5-v),i,j])}
  options.sort((a,b)=>a[0]-b[0]);if(options.length)covers.add(options[0][1]+','+options[0][2])
 }
 const limit=corridor?Math.max(1,Math.ceil(length/23)):4;
 if(covers.size>limit){const all=[...covers];covers.clear();for(let i=0;i<limit;i++)covers.add(all[Math.floor((i+.5)*all.length/limit)])}
 return{treatment:mode,stations:active,small,bay(i,j){return{look,blocks,small,lower:active.get(U[i]),upper:active.get(U[i+1]),cover:covers.has(i+','+j)}}}
}
// Return the free lengths of one rib. Fixture, door and opening envelopes also
// provide the ends at which it feathers into the ceiling.
export function freeRuns(station,a,b,blocks,width){let free=[[a,b]];for(const R of blocks){if(station+width/2<R[0]||station-width/2>R[2])continue;free=free.flatMap(([l,h])=>R[1]>=h||R[3]<=l?[[l,h]]:[[l,Math.min(h,R[1])],[Math.max(l,R[3]),h]].filter(([s,t])=>t-s>.001))}return free.filter(([s,t])=>t-s>.70)}
export function halfRib(emit,station,inward,v0,v1,runs,look,small=false){const S=ceilingStyles[look],w=(small?S.cw:S.w)/2,drop=small?S.cd:S.d,levels=[0,.55,.78,1],depths=[drop,drop,drop*.32,0],colors=[S.face,S.flank,S.bead];
 let rows=[v0,v1],ramp=[];for(const [a,b]of runs){const l=b-a,quiet=Math.min(.82,l*.13),rise=Math.min(.46,l*.18);ramp.push([a+quiet,a+quiet+rise,b-quiet-rise,b-quiet]);rows.push(a+quiet,a+quiet+rise,b-quiet-rise,b-quiet)}
 rows=[...new Set(rows.filter(x=>x>=v0&&x<=v1))].sort((x,y)=>x-y);
 const fade=z=>{for(const [a,b,c,d]of ramp){if(z>a&&z<d)return Math.min(1,(z-a)/(b-a),(d-z)/(d-c))}return 0};
 for(let j=1;j<rows.length;j++){const z=rows[j-1],Z=rows[j],q=fade(z),Q=fade(Z);if(Z-z<.00001)continue;
  if(q+Q===0){panel(emit,[Math.min(station,station+inward*w),z,Math.max(station,station+inward*w),Z],0,S.face);continue}
  for(let i=1;i<levels.length;i++){const x=station+inward*levels[i-1]*w,X=station+inward*levels[i]*w;emit([[x,z,depths[i-1]*q],[X,z,depths[i]*q],[X,Z,depths[i]*Q],[x,Z,depths[i-1]*Q]],colors[i-1],K.plain,false)}
 }
}
export function emitCeilingBay(emit,B,opts){
 const {look,lower=null,upper=null,small=false,customField=null,cover=false,lit=false,blocks=[]}=opts,F=finishes[look],S=ceilingStyles[look],half=(small?S.cw:S.w)/2;
 let [l,b,r,t]=B;if(lower){halfRib(emit,l,1,b,t,lower,look,small);l+=half}if(upper){halfRib(emit,r,-1,b,t,upper,look,small);r-=half}
 if(!valid([l,b,r,t]))return{cover:null};const field=[l,b,r,t];
 let lampRect=lit&&r-l>.44&&t-b>.45?lampBox(B,look):null;
 if(lampRect&&(lampRect[0]<l+.012||lampRect[2]>r-.012))lampRect=lampBox(field,look);
 const aperture=cover&&fitCover(field,lampRect,blocks,customField?.margin??.07);
 if(customField){customField.draw(field,aperture);return{cover:aperture}}
 const d=0,seam=Math.min(.007,(r-l)/10,(t-b)/10),I=inset(field,seam);border(emit,rect(field),rect(I),-.005,d,F.soft);
 const tile=K.quiet,holes=[lampRect,aperture].filter(Boolean);let fragments=[I];for(const H of holes)fragments=fragments.flatMap(R=>subtractRect(R,H));
 for(const R of fragments)panel(emit,R,d,0xffffff,tile);if(lampRect)lamp(emit,lampRect,look,d,0xffffff,tile);if(aperture)emitCover(emit,aperture,d,look,0xffffff,tile);return{cover:aperture}
}
export function clearCoverBay(B,look,lit,blocks=[],margin=.07){return !!fitCover(B,lit?lampBox(B,look):null,blocks,margin)}
function fitCover(B,lamp,blocks,margin){const [l,b,r,t]=B,w=r-l,h=t-b;
 const near=(margin+coverSize.h/2+.012)/h,places=[[.48,.19],[.48,.81],[.27,.14],[.73,.86],[.24,.24],[.76,.24],[.5,.50]];if(lamp)places.push([.5,near],[.5,1-near]);
 for(const [u,v]of places){const R=coverBounds(l+w*u,b+h*v);if(R[0]<l+margin||R[2]>r-margin||R[1]<b+margin||R[3]>t-margin)continue;
 const safe=inset(R,-.07);if(!(lamp&&overlap(safe,lamp))&&!blocks.some(e=>overlap(safe,e)))return R}return null}
