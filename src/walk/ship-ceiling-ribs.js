// The same shallow, feathered half-rib as the illustrated guide. Intersect three
// parallel lines with the actual ceiling underside so full-width ribs never bridge an opening.
import * as T from 'three';
import {paint} from '../album.js';
import {finishes} from '../v2/liner-kit/kit/finishes.mjs';
import {guideOwner} from './ship-interior-finish.js';
import {emitPart} from '../v2/liner-kit/kit/modules.mjs';
import {halfRib,ceilingStyles} from '../v2/liner-kit/kit/ceiling-standard.mjs';
import register from '../plan/ship-finish-register.json' with {type:'json'};
// Each run is the intersection of three lines on the surveyed roof.
// The ink line follows the outside bead. The joint interrupts the
// centre face only where a long rail crosses a ceiling panel group.
const tones=Object.fromEntries(Object.entries(paint).map(([k,v])=>[k,new T.Color(v)]));
function railFaces(out,poly,base,profile,side){
 if(poly.every(p=>p[2]<.00001))return;
 if(base===profile.bead)return out(poly,tones.ink);
 if(base===profile.flank)return out(poly,side>0?tones.lavender:tones.sky);
 const [[x,a,d],[X],[,b]]=poly;
 if(poly.some(p=>p[2]<.00001))return out(poly,tones.ocean);
 const strip=(lo,hi,tint)=>out([[x,lo,d],[X,lo,d],[X,hi,d],[x,hi,d]],tint);
 let q=a;
 for(let z=Math.ceil((a+1)/10.6)*10.6;z<b-1;z+=10.6){
  strip(q,z-.075,tones.porcelain);
  strip(z-.075,z+.075,tones.ocean);
  q=z+.075;
 }
 strip(q,b,tones.porcelain);
}

const P=3.12*4,OFFSET=-1.56;
function unite(a){a.sort((x,y)=>x[0]-y[0]);const out=[];for(const [l,h] of a){if(out.length&&l<=out.at(-1)[1]+.012)out.at(-1)[1]=Math.max(h,out.at(-1)[1]);else out.push([l,h]);}return out;}
function intersect(a,b){const out=[];let i=0,j=0;while(i<a.length&&j<b.length){let l=Math.max(a[i][0],b[j][0]),h=Math.min(a[i][1],b[j][1]);if(h>l)out.push([l,h]);if(a[i][1]<b[j][1])i++;else j++;}return out;}
import {buildInTurns} from '../v2/yield-to-page.js';
export function installCeilingRibs(baked,layout,turn=null){
 return buildInTurns(ceilingSteps(baked,layout),turn);
}
function* ceilingSteps(baked,layout){
 const owner=new Map([...layout.fixedRooms,...layout.rooms].map(r=>[r.id,r])),material=new T.MeshBasicMaterial({name:'Guide_practical_diffuser',side:T.DoubleSide,toneMapped:false,vertexColors:true}),report={practicals:0,runs:0,triangles:0,decks:{}};
 for(const band of baked.bands.values()){
 const lines=new Map(),chunks=new Map(),mounts=new Map();
 for(const obj of [...band.children]){yield;const g=obj.geometry,pos=g?.attributes.position,rs=g?.userData.preparedRanges;if(!rs||!pos||obj.isInstancedMesh||obj.material?.transparent)continue;
 const ia=g.index?.array,src=pos.array; if(!src||pos.itemSize!==3)continue;
 for(const r of rs){if(![r.name,r.finish].some(n=>/^(V2_(?:hull_room|room|commons_hall|distribution|prototype_garden)_ceiling)$/.test(n)))continue;
 const id=guideOwner(r),room=owner.get(id);for(let f=r.start*3,end=(r.start+r.count)*3;f<end;f+=3){
 const a=(ia?ia[f]:f)*3,b=(ia?ia[f+1]:f+1)*3,c=(ia?ia[f+2]:f+2)*3,y=src[a+1];if(Math.abs(y-src[b+1])>.012||Math.abs(y-src[c+1])>.012)continue;
 const X=[src[a],src[b],src[c]],Z=[src[a+2],src[b+2],src[c+2]];
 if((X[1]-X[0])*(Z[2]-Z[0])-(Z[1]-Z[0])*(X[2]-X[0])<.00001)continue;
 const deck=room?.deck??Math.max(1,Math.min(20,1+Math.floor((y+39.60)/4))),look=register.rooms[id]||register.decks[deck];if(!ceilingStyles[look]||deck===2)continue;
 // Measure the can and its corners against this horizontal triangle. A sampled
 // caisson never hangs across a stair, atrium opening or lowered hull soffit.
 const orient=(A,B,x,z)=>(X[B]-X[A])*(z-Z[A])-(Z[B]-Z[A])*(x-X[A]),contains=(x,z)=>orient(0,1,x,z)>=-.001&&orient(1,2,x,z)>=-.001&&orient(2,0,x,z)>=-.001;
 // Take the headroom at the heading repeater's mounting line as
 // part of this survey. The opals and their beam must fit below an
 // existing soffit even when the new glass is already in the skin.
 if(deck===20&&y>39&&contains(183.63,0))report.bridgeHeader=Math.min(report.bridgeHeader??Infinity,y);
 // Flight uses the actual drop between the central pressure chase
 // and the two rolled shoulders. Its hangers and opals take the place
 // of the guide's short strips. Survey the repeater clearance first.
 if(deck===20&&y>45.18&&y<45.32&&(id==='d20-bridge-9'||
    r.name==='V2_room_ceiling'&&Math.min(...X)>155.98&&Math.max(...X)<186.4&&
    Math.max(...Z)<5.54&&Math.min(...Z)>-5.54))continue;
 for(let ix=Math.ceil(Math.min(...X)/3.12);ix<=Math.floor(Math.max(...X)/3.12);ix++)for(let iz=Math.ceil(Math.min(...Z)/2.65);iz<=Math.floor(Math.max(...Z)/2.65);iz++){
 const freq=deck===19?14:6;if(((ix+2*iz+600)%freq)!==0||((ix-iz+600)%4)!==0)continue;
 const cx=ix*3.12,cz=iz*2.65;if(!contains(cx-.99,cz-.73)||!contains(cx+.99,cz-.73)||!contains(cx-.99,cz+.73)||!contains(cx+.99,cz+.73))continue;
 mounts.set([ix,iz,Math.round(y*100)].join('/'),{cx,cz,y,look,deck});}
 const lo=Math.min(...X),hi=Math.max(...X),small=room&&Math.min(room.width,room.depth)<6.2,w=(small?ceilingStyles[look].cw:ceilingStyles[look].w)*.51;
 for(let k=Math.ceil((lo-OFFSET-w)/P);k<=(hi-OFFSET+w)/P;k++){
 const x=k*P+OFFSET,key=[deck,id||'',Math.round(y*100),k,look].join('|');let row=lines.get(key);
 for(let q=0;q<3;q++){const s=x+(q-1)*w,zz=[];for(let j=0;j<3;j++){let n=(j+1)%3;if((X[j]<=s&&s<X[n])||(X[n]<=s&&s<X[j]))zz.push(Z[j]+(s-X[j])/(X[n]-X[j])*(Z[n]-Z[j]));}
 if(zz.length===2){if(!row){row={arr:[[],[],[]],x,y,look,small,deck};lines.set(key,row);}row.arr[q].push([Math.min(...zz),Math.max(...zz)]);}}
 }
 }}}
 for(const {arr,x,y,look,small,deck} of lines.values()){yield;const runs=intersect(intersect(unite(arr[0]),unite(arr[1])),unite(arr[2]));
 for(let [a,b] of runs){a+=.09;b-=.09;if(b-a<1.25)continue;const key=Math.floor(x/48)+'|'+Math.floor((a+b)/96);let t=chunks.get(key);if(!t)chunks.set(key,t={p:[],c:[],ix:[]});
 const emit=(poly,c)=>{let i=t.p.length/3;for(const [u,v,d] of poly){t.p.push(u,y-.003-d,v);t.c.push(c.r,c.g,c.b);}t.ix.push(i,i+1,i+2,i,i+2,i+3);report.triangles+=2;};
 for(const side of [-1,1])halfRib((p,c)=>railFaces(emit,p,c,ceilingStyles[look],side),x,side,a,b,[[a,b]],look,small);
 report.runs++;report.decks[deck]=(report.decks[deck]||0)+1;}}
 for(const {cx,cz,y,look} of mounts.values()){
 yield;
 const key=Math.floor(cx/48)+'|'+Math.floor(cz/48),W=look==='observatory'?1.84:2.45,H=look==='observatory'?1.84:1.45;
 const F=finishes[look];
 function sink(lit){let t=chunks.get(key);if(!t)chunks.set(key,t={p:[],c:[],ix:[]});
 return {ix:t.ix,poly(v,tile,color){const i=t.p.length/3;
   const col=lit?(look==='observatory'?tones.frost:tones.opal):
    color===F.dark?tones.key:color===F.metal?tones.ink:color===F.soft?tones.lavender:tones.paper;
   for(const a of v){t.p.push(...a);t.c.push(col.r,col.g,col.b);}for(let j=1;j<v.length-1;j++){t.ix.push(i,i+j,i+j+1);report.triangles++;}}};}
 emitPart({solid:sink(false),light:sink(true)},{kind:'ceiling',look,W,H,pass:2,fixtureOnly:true,mountGap:0,map:(u,v,d)=>[cx+u-W/2,y-.002-d,cz+v-H/2]});report.practicals++;}
 for(const t of chunks.values()){yield;const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(t.p,3));g.setAttribute('color',new T.Float32BufferAttribute(t.c,3));g.setIndex(t.ix);g.computeVertexNormals();g.computeBoundingSphere();const o=new T.Mesh(g,material);o.name='Guide_ceiling_C_ribs';band.add(o);}
 }return report;
}
