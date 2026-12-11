import * as T from 'three';
import {Kit,K,base,section} from './liner-kit/bridge/surface-kit.mjs';
import {linerPanelEmitter} from './liner-kit/bridge/panel.mjs';
import {foldedRib,ribSize} from './liner-kit/bridge/ceiling-ribs.mjs';
import {nativePart,stamp} from './arrival-native-panels.js';
import {buildArrivalDeck} from './arrival-parquet.js';
import {sourceSHA} from './liner-kit/arrival-masters.js';
import {plates} from './liner-kit/arrival-finish-hd.mjs';
import {patchDepth} from './patch-sampler.js';
import {chartPoint,worldPoint} from '../plan/hull-skin-v2.js';

let shared;
const fields={};
export function guideMaterials(){
 if(shared)return shared;
 for(const [key,url] of Object.entries(plates)){
  const t=new T.Texture();t.name='Arrival bridge '+key;t.flipY=false;t.anisotropy=16;
  if(key==='map')t.colorSpace=T.SRGBColorSpace;
  if(typeof Image!=='undefined'){const im=new Image();t.image=im;im.onload=()=>{t.needsUpdate=true};im.src=url;}
  // Preserve the guide's original encoded bytes even during synchronous
  // authoring or prepared serialization before the browser has decoded them.
  t.source.toJSON=function(meta){const record={uuid:this.uuid,url};if(meta?.images)meta.images[this.uuid]=record;return record;};
  fields[key]=t;
 }
 const metal=new T.MeshStandardMaterial({name:'Arrival_Liner_bridge_finish',...fields,normalScale:new T.Vector2(.59,.59),roughness:.91,metalness:.18,vertexColors:true,envMapIntensity:.64});
 const lens=new T.MeshBasicMaterial({name:'Arrival_Liner_bridge_lens',map:fields.map,color:0xfff4db,vertexColors:true,toneMapped:false});
 return shared={metal,lens};
}
const unique=v=>[...new Set(v)].sort((a,b)=>a-b),mix=(a,b,t)=>a+(b-a)*t;
const edges=(a,b,first,step)=>unique([a,b,...Array.from({length:Math.ceil((b-a)/step)+3},(_,i)=>first+(Math.floor((a-first)/step)+i)*step).filter(v=>v>a+.001&&v<b-.001)]);
function footprint(poly){
 const X=unique(poly.map(p=>p[0])),Z=Math.max(...poly.map(p=>p[1]));
 const hull=X.map(x=>Math.min(...poly.filter(p=>p[0]===x).map(p=>p[1])));
 const low=x=>{let j=1;while(j<X.length-1&&X[j]<x)j++;return mix(hull[j-1],hull[j],(x-X[j-1])/(X[j]-X[j-1]));};
 return {X,Z,low,min:Math.min(...hull)};
}
function hullSection(facade,legacy,h){
 if(!facade)return legacy;
 const points=legacy.X.map(x=>{const P=chartPoint(facade.chart,[x,h,legacy.low(x)]),v=patchDepth(facade.inner,P[0],P[1]);
 return [x,worldPoint(facade.chart,[P[0],P[1],v])[2]-.008]});
 return footprint([...points,[legacy.X[0],legacy.Z],[legacy.X.at(-1),legacy.Z]]);
}
function stripHole(poly,h){
 if(!h)return [poly];let inside=poly;const outside=[];
 for(const side of [q=>q[0]-h[0],q=>h[2]-q[0],q=>q[2]-h[1],q=>h[3]-q[2]]){
  if(!inside.length)break;if(inside.every(q=>side(q)<=0)){outside.push(inside);break}
  const e=section(inside,q=>-side(q));if(e.length>=3)outside.push(e);inside=section(inside,side);
 }return outside;
}
function shape(sink,points,uv,t,color,n,foot,h){
 const P=points.map((q,i)=>[...q,...uv[i]]),l=Math.min(...P.map(q=>q[0])),r=Math.max(...P.map(q=>q[0])),z=Math.min(...P.map(q=>q[2]));
 const xs=foot.X.filter(v=>v>l+.00001&&v<r-.00001),bounds=[l,...xs,r];
 const emit=q=>{for(const p of stripHole(q,h)){if(p.length<3)continue;sink.poly(p.map(([x,y,z])=>[x,y-base,z]),t,color,n,p.map(q=>q.slice(3,5)));}};
 if(z>=Math.max(...bounds.map(foot.low))-.00001){emit(P);return;}
 for(let i=1;i<bounds.length;i++){const a=bounds[i-1],b=bounds[i];if(b-a<.00001)continue;
  let q=section(section(P,v=>v[0]-a),v=>b-v[0]);q=section(q,v=>v[2]-mix(foot.low(a),foot.low(b),(v[0]-a)/(b-a)));if(q.length>=3)emit(q);
 }
}
const square=[[0,0],[1,0],[1,1],[0,1]],down=[0,-1,0];
export function installBridgeFields(shell,room,opening,y,facade){
 const F=guideMaterials(),legacyTop=footprint(room.envelope?.at(-1)?.polygon??room.polygon),legacyFloor=footprint(room.polygon),top=hullSection(facade,legacyTop,y),floor=hullSection(facade,legacyFloor,room.y+.025),[left,right]=[top.X[0],top.X.at(-1)];
 const hole=[Math.min(...opening.map(q=>q[0])),Math.min(...opening.map(q=>q[1])),Math.max(...opening.map(q=>q[0])),Math.max(...opening.map(q=>q[1]))];
 const roof=new Kit(T),fold=new Kit(T),light=new Kit(T),deck=new Kit(T),receipt={field:0,fixtures:[],covers:[],ribs:[],bays:[],floors:0};
 // Bridge wing bays are 4.285 by 4.65 m. Register the two staggered light routes
 // to the hall's longitudinal passenger aisles. Preserve the dimensions at edges.
 const U=edges(left,right,left,4.285),anchor=room.door.center[2]-6.55-3.5*4.65,V=unique([top.min,...edges(legacyTop.min,top.Z,anchor,4.65)]);
 const stations=U.slice(1,-1).filter((v,i)=>i%2===0&&right-v>1),margin=x=>stations.includes(x)?ribSize('liner').width/2:0;
 const tile=linerPanelEmitter(roof,light,receipt);receipt.sourceSHA=sourceSHA;receipt.whole=0;receipt.cut=0;
 const wrap=(a,b)=>(a%b+b)%b;
 for(let i=1;i<U.length;i++)for(let j=1;j<V.length;j++){
  const x0=U[i-1],x1=U[i],l=V[j-1],r=V[j],a=x0+margin(x0),b=x1-margin(x1),W=b-a,D=r-l,mx=(x0+x1)/2,mz=(l+r)/2;
  if(W<.02||D<.02||r<=Math.min(top.low(x0),top.low(x1))||x0>=hole[0]&&x1<=hole[2]&&l>=hole[1]&&r<=hole[3])continue;
  const full=Math.abs(x1-x0-4.285)<.001&&Math.abs(D-4.65)<.001&&l>=Math.max(...[x0,x1,...top.X.filter(x=>x>x0&&x<x1)].map(top.low))&&!(x0<hole[2]&&x1>hole[0]&&l<hole[3]&&r>hole[1]);
  const si=3+wrap(i-1,4),sj=2+wrap(Math.round((mz-anchor)/4.65+.5)-2,6);
  let id='wing-'+si+'-'+sj+'-p';if((i===2||i===6||i===10)&&j===9+Number(top.min<legacyTop.min))id='wing-6-4-p';if(!nativePart(id))id='wing-'+si+'-2-p';
  const emit=(P,Y,t,col,sink=roof)=>shape(sink,P.map(([u,v],k)=>[mix(a,b,u),y+(Array.isArray(Y)?Y[k]:Y),mix(l,r,v)]),P,t,col,down,top,hole);
  const large=full&&((i===2||i===11)&&Math.abs(mz-room.door.center[2]+1.9)<.3 || (i===4||i===8)&&Math.abs(mz-room.door.center[2]+11.2)<.3 || (i===8||i===11)&&Math.abs(mz-room.door.center[2]-7.4)<.3);
  if(large){tile(emit,W,D,{kind:'opal',w:3.47,h:1.29,cx:(mx-a)/W,cz:.5},K.plain,[mx,y,mz]);receipt.bays.push({i,j,source:'bridge helm / linerPanelEmitter',extent:[a,l,b,r],center:[mx,mz],field:K.plain,feature:'opal',size:'helm'});continue}
  if(full){const p=nativePart(id),dx=x0-p.station[0],dz=l-p.station[2];stamp(p,[roof,light],dx,y-41.055,dz);receipt.whole++;receipt.field++;
   if(p.fixture){const [L,B,R,H]=p.fixture,at=[(L+R)/2+dx,y,(B+H)/2+dz];(p.feature==='opal'?receipt.fixtures:receipt.covers).push({at,width:p.feature==='opal'?1.9:.74,depth:p.feature==='opal'?.40:.34,recess:p.feature==='opal'?.046:.010})}
   receipt.bays.push({i,j,source:id,extent:[a,l,b,r],center:[mx,mz],field:p.face,feature:p.feature});continue}
  tile(emit,W,D,null,K.plain,[mx,y,mz],false,0);receipt.cut++;receipt.bays.push({i,j,extent:[a,l,b,r],center:[mx,mz],field:K.plain,feature:null});
 }
 for(const x of stations){const across=x>=hole[0]-.15&&x<=hole[2]+.15;
  const runs=across?[[q=>top.low(q),()=>hole[1]],[()=>hole[3],()=>top.Z]]:[[q=>top.low(q),()=>top.Z]];
  for(const [lo,hi]of runs){if(hi(x)-lo(x)<2.4)continue;foldedRib({poly:(P,t,c,n,uv)=>fold.poly(P.map(([x,v,z])=>[x,v-base,z]),t,c,n,uv)},'liner',x,false,1,lo,hi,()=>y,receipt.ribs);}
 }
 // Finish the vertical cheeks where the fitted floor and ceiling return to the window bank.
 receipt.hull={samples:floor.X.length,floorExtension:floor.X.map(x=>legacyFloor.low(x)-floor.low(x)),ceilingExtension:top.X.map(x=>legacyTop.low(x)-top.low(x)),floor:floor.X.map(x=>[x,floor.low(x)]),ceiling:top.X.map(x=>[x,top.low(x)])};
 if(facade)for(const [x,inward] of [[left,.012],[right,-.012]]){const levels=[room.y+.025,room.y+.29,room.y+1.4,room.y+2.52,y];for(let i=1;i<levels.length;i++){const p=(h,out)=>{const t=(h-room.y-.025)/(y-room.y-.025);return [x+inward,h-base,out?hullSection(facade,legacyFloor,h).low(x):mix(legacyFloor.low(x),legacyTop.low(x),t)+.015]};roof.poly([p(levels[i-1],false),p(levels[i-1],true),p(levels[i],true),p(levels[i],false)],i===1?K.plain:K.quiet,0xf4ecda,[Math.sign(inward),0,0])}}
 const wood=new Kit(T),border=new Kit(T);buildArrivalDeck({deck,wood,border},room,floor,receipt);
 function attach(kit,mat,name){const m=kit.obj(mat,name);m.geometry.applyMatrix4(shell.matrixWorld.clone().invert());m.userData={room:room.id,noCollide:true};shell.add(m);return m.geometry.index.count/3;}
 receipt.roofTriangles=attach(roof,F.metal,'Arrival_Liner_ceiling_skin');
 receipt.ribTriangles=attach(fold,F.metal,'Arrival_Liner_ceiling_fittings');
 receipt.diffuserTriangles=attach(light,F.lens,'Arrival_Liner_ceiling_diffusers');
 receipt.deckTriangles=attach(deck,F.metal,'Arrival_Liner_guide_deck');
 receipt.woodTriangles=attach(wood,F.metal,'Arrival_Liner_parquet');
 receipt.borderTriangles=attach(border,F.metal,'Arrival_Liner_border');
 return receipt;
}
