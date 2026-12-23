import * as T from 'three';
import {Kit,base as kitBase} from './liner-kit/bridge/surface-kit.mjs';
import {windowHeadTile,windowHeadFace,linerMullion} from './liner-kit/bridge/liner-panel-kit.mjs';
import {guideMaterials,installBridgeFields} from './arrival-bridge-fields.js';
import {chartPoint,worldPoint} from '../plan/hull-skin-v2.js';
import {openingRadius,outlinePoints} from '../plan/window-outline-v2.js';
import {glass} from './geometry.js';
import {patchDepth} from './patch-sampler.js';

export const ARRIVAL_ROOM='d02-arrival-1';
export const arrivalGlass=glass.clone();
arrivalGlass.name='Arrival_Liner_clear_glass';
arrivalGlass.color.setHex(0xc4d7d4);
arrivalGlass.opacity=.115;
arrivalGlass.roughness=.20;
arrivalGlass.forceSinglePass=true;

// Ocean Liner kit dimensions in metres, measured from the installed skin.
const ivory=0xfff0d7,returnIvory=0xeadcc5,champagne=0xc6a77a,gasket=0x5a4d41;
const roofIvory=0xf7f0df,roofFlank=0xded2bb,roofBead=0xba9b68;
const palette=new Map();
const trimMaterial=new T.MeshStandardMaterial({
 name:'Arrival_Liner_architectural_trim',vertexColors:true,roughness:.56,metalness:.13,
});
const mix=(a,b,t)=>a+(b-a)*t;

// Each assembly is a small static mesh under the same source or shell owner as
// the parts it dresses. Vertex colours keep the profiles in one material.
class Trim {
 positions=[];
 colours=[];
 quad([a,b,c,d],hex,facing){
  if(!palette.has(hex))palette.set(hex,new T.Color(hex).toArray());
  const rgb=palette.get(hex);
  for(const tri of [[a,b,c],[a,c,d]]){
   const ab=new T.Vector3().fromArray(tri[1]).sub(new T.Vector3().fromArray(tri[0]));
   const ac=new T.Vector3().fromArray(tri[2]).sub(new T.Vector3().fromArray(tri[0]));
   const n=ab.cross(ac);
   if(n.lengthSq()<1e-12)continue;
   if(n.dot(facing)<0)tri.reverse();
   this.positions.push(...tri.flat());
   this.colours.push(...rgb,...rgb,...rgb);
  }
 }
 attach(owner,name,material=trimMaterial){
  if(!this.positions.length)return 0;
  owner.updateWorldMatrix(true,false);
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(this.positions,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(this.colours,3));
  geometry.applyMatrix4(owner.matrixWorld.clone().invert());
  geometry.computeVertexNormals();
  const mesh=new T.Mesh(geometry,material);
  mesh.name=name;
  mesh.userData={room:owner.userData.room??ARRIVAL_ROOM,noCollide:true};
  owner.add(mesh);
  return this.positions.length/9;
 }
}
const down=new T.Vector3(0,-1,0);
const warmDiffuser=new T.MeshStandardMaterial({
 name:'Arrival_Liner_opal_diffuser',color:0xffeac4,emissive:0xffd59d,emissiveIntensity:.80,roughness:.63,
});

function frameWindow(trim,p,opening){
 const [left,right,sill,head]=opening,radius=openingRadius(opening);
 const outward=p.chart.v;
 const inside=new T.Vector3(-outward[0],0,-outward[2]);
 const point=(u,y,depth)=>worldPoint(p.chart,[u,y,patchDepth(p.inner,u,y)-depth]);
 const ring=(offset,depth)=>{
  const bounds=[left-offset,right+offset,sill-offset,head+offset];
  let edge;
  if(radius)edge=outlinePoints([...bounds,radius+offset]);
  else{
   // Chamfer the build-up while leaving all four corners of the native clear
   // rectangle intact, including on the gasket row.
   const [u,U,y,Y]=bounds,k=offset*.72;
   edge=[[u+k,y],[U-k,y],[U,y+k],[U,Y-k],[U-k,Y],[u+k,Y],[u,Y-k],[u,y+k]];
  }
  const horizontal=Math.ceil((right-left+.252)/.80),vertical=Math.ceil((head-sill+.252)/.80);
  return edge.flatMap((a,i)=>{
   const b=edge[(i+1)%edge.length];
   const n=Math.abs(a[1]-b[1])<1e-7?horizontal:Math.abs(a[0]-b[0])<1e-7?vertical:1;
   return Array.from({length:n},(_,j)=>point(mix(a[0],b[0],j/n),mix(a[1],b[1],j/n),depth));
  });
 };
 const rows=[
  [.003,.01,gasket],[.017,.033,gasket],[.035,.079,champagne],
  [.064,.139,returnIvory],[.079,.160,ivory],[.093,.156,champagne],
  [.110,.128,ivory],[.126,.005,returnIvory],
 ];
 let previous=ring(...rows[0]);
 for(const row of rows.slice(1)){
  const next=ring(...row);
  for(let i=0;i<next.length;i++){
   const j=(i+1)%next.length;
   trim.quad([previous[i],previous[j],next[j],next[i]],row[2],inside);
  }
  previous=next;
 }

 // Curved, rolled sill below the aperture, tied back to the wall skin.
 const sillRows=[
  [sill-.127,.062,ivory],[sill-.142,.151,ivory],[sill-.157,.180,ivory],
  [sill-.188,.171,returnIvory],[sill-.208,.121,champagne],[sill-.213,.005,returnIvory],
 ];
 const n=Math.ceil((right-left)/.80);
 for(let i=0;i<n;i++){
  const u=mix(left-.105,right+.105,i/n),v=mix(left-.105,right+.105,(i+1)/n);
  for(let j=1;j<sillRows.length;j++){
   const [y,d]=sillRows[j-1],[Y,D,c]=sillRows[j];
   const facing=j<=2?new T.Vector3(inside.x,1,inside.z):inside;
   trim.quad([point(u,y,d),point(v,y,d),point(v,Y,D),point(u,Y,D)],c,facing);
  }
 }
 for(const [u,sign] of [[left-.105,-1],[right+.105,1]]){
  const normal=new T.Vector3(p.chart.u[0]*sign,0,p.chart.u[2]*sign);
  const back=point(u,sill-.182,.004);
  for(let j=1;j<sillRows.length;j++){
   const [y,d]=sillRows[j-1],[Y,D,c]=sillRows[j];
   trim.quad([back,point(u,y,d),point(u,Y,D),back],c,normal);
  }
 }
}

function fitLowerWindowPanel(trim,p,[left,low,right,high]){
 const N=new T.Vector3(-p.chart.v[0],0,-p.chart.v[2]);
 const at=(u,y,d)=>worldPoint(p.chart,[u,y,patchDepth(p.inner,u,y)-d]);
 const corner=Math.min(.095,(right-left)*.09,(high-low)*.22);
 const outline=(inset)=>{
  const l=left+inset,r=right-inset,b=low+inset,t=high-inset,k=Math.max(.012,corner-inset*.6);
  return [[l+k,b],[r-k,b],[r,b+k],[r,t-k],[r-k,t],[l+k,t],[l,t-k],[l,b+k]];
 };
 const sweep=(a,b,c,d,A,B,col)=>{
  const count=Math.max(1,Math.ceil(Math.max(Math.abs(b[0]-a[0]),Math.abs(c[0]-d[0]))/.64));
  const point=(a,b,t,h)=>at(mix(a[0],b[0],t),mix(a[1],b[1],t),h);
  for(let i=0;i<count;i++){
   const x=i/count,X=(i+1)/count;
   trim.quad([point(a,b,x,A),point(a,b,X,A),point(d,c,X,B),point(d,c,x,B)],col,N);
  }
 };
 const profile=[
  [0,.006,returnIvory],[.012,.035,returnIvory],[.024,.067,ivory],
  [.035,.065,champagne],[.046,.041,returnIvory],
 ];
 for(let k=1;k<profile.length;k++){
  const [a,h]=profile[k-1],[b,H,col]=profile[k],A=outline(a),B=outline(b);
  for(let i=0;i<8;i++){
   const j=(i+1)%8;
   sweep(A[i],A[j],B[j],B[i],h,H,col);
  }
 }
 const field=outline(profile.at(-1)[0]),d=profile.at(-1)[1];
 sweep(field[0],field[1],field[2],field[7],d,d,ivory);
 sweep(field[7],field[2],field[3],field[6],d,d,ivory);
 sweep(field[6],field[3],field[4],field[5],d,d,ivory);
 const mid=(left+right)/2,y=(low+high)/2;
 const box=(a,b,c,e,col)=>sweep([a,b],[c,b],[c,e],[a,e],d+.004,d+.004,col);
  for(const sign of [-1,1]){
   const u=mid+sign*(right-left)*.39;
   box(u-.026,y-.018,u+.026,y+.018,champagne);
  }
}

export function fitArrivalWindows(shell,prototypes,ownerId=ARRIVAL_ROOM){
 const trim=new Trim(),lower=new Trim(),panels=new Kit(T);
 const sink={poly(P,t,c,n,uv){panels.poly(P.map(([x,y,z])=>[x,y-kitBase,z]),t,c,n,uv);}};
 const surface=(p,u,h,d)=>worldPoint(p.chart,[u,h,patchDepth(p.inner,u,h)-d]);
 const inward=p=>p.chart.v.map(v=>-v);
 let count=0,panelCount=0;
 for(const p of prototypes){
  if(p.kind!=='room'||p.ownerId!==ownerId)continue;
  const openings=p.openings??(p.window?[p.window.rect]:[]);
  for(const [i,opening] of openings.entries()){
   const [l,r,sill,head]=opening,top=p.rect[3]-.045;
   frameWindow(trim,p,opening);
   const lo=head+.143;
   windowHeadFace(sink,Math.max(1,Math.ceil((top-lo)/.26)),
    (u,v)=>surface(p,mix(l-.095,r+.095,u),mix(lo,ownerId===ARRIVAL_ROOM?top:Math.min(top,lo+.62),v),.032),()=>inward(p),
    windowHeadTile(i),i%2?0xf6f6f1:0xffffff);
   fitLowerWindowPanel(lower,p,[l-.095,.031,r+.095,sill-.228]);
   panelCount+=2;
   count++;
  }
  const last=openings.at(-1);
  if(ownerId===ARRIVAL_ROOM&&last&&p.rect[1]-last[1]>.70){
   const mid=(last[1]+.187+p.rect[1]-.105)/2;
   // Shift the bridge mullion seat to the hall's local hull datum.
   linerMullion(sink,p,mid,(p,u,h,d)=>surface(p,u,h,d-.396),inward(p));
   panelCount++;
  }
 }
 const lowerTriangles=lower.attach(shell,'Arrival_Liner_lower_panel_fittings');
 shell.updateWorldMatrix(true,false);
 const face=panels.obj(guideMaterials().metal,'Arrival_Liner_window_panel_fittings');
 face.geometry.applyMatrix4(shell.matrixWorld.clone().invert());
 face.userData={room:ownerId,noCollide:true};shell.add(face);
 return {count,panels:panelCount,triangles:trim.attach(shell,'Arrival_Liner_window_fittings'),
  panelTriangles:lowerTriangles+face.geometry.index.count/3};
}

// One closed, bevelled section straddles the glass centreline. Separate
// face strips on opposite sides leave a line of daylight at oblique angles.
function partitionBar(trim,point,axis,A,B,lo,hi,w,d){
 const c=Math.min(.007,w/3,d/3);
 const shape=[[-w+c,-d],[w-c,-d],[w,-d+c],[w,d-c],[w-c,d],[-w+c,d],[-w,d-c],[-w,-d+c]];
 const colours=[ivory,champagne,returnIvory,champagne,ivory,champagne,returnIvory,champagne];
 const end=(s)=>shape.map(([v,h])=>point(s,v,h)),a=end(lo),b=end(hi);
 for(let i=0;i<8;i++){
  const j=(i+1)%8,n=A.clone().multiplyScalar(shape[j][1]-shape[i][1])
   .addScaledVector(B,shape[i][0]-shape[j][0]);
  trim.quad([a[i],a[j],b[j],b[i]],colours[i],n);
 }
 for(const [face,n] of [[a,axis.clone().negate()],[b,axis]]){
  for(let i=1;i<7;i+=2)trim.quad([face[0],face[i],face[i+1],face[i+2]],returnIvory,n);
 }
}

// Reuse the shell's already door-split spans. The pressure structure takes
// over at its own chart, so only the retained interior wall receives tracks.
export function fitArrivalPartitions(shell,room,spans,facade){
 const trim=new Trim();
 const standard=room.id===ARRIVAL_ROOM,lo=room.y+.007,hi=room.y+(room.height>4?room.height-.138:3.32);
 for(let [a,b,bottom=lo] of spans){
  if(facade){
   const depth=q=>chartPoint(facade.chart,[q[0],room.y,q[1]])[2];
   const border=facade.fixedV-.121,av=depth(a),bv=depth(b);
   if(av>=border&&bv>=border)continue;
   if(av>=border)a=a.map((v,i)=>mix(v,b[i],(border-av)/(bv-av)));
   if(bv>=border)b=b.map((v,i)=>mix(v,a[i],(border-bv)/(av-bv)));
  }
  const dx=b[0]-a[0],dz=b[1]-a[1],length=Math.hypot(dx,dz);
  if(length<.01)continue;
  const ux=dx/length,uz=dz/length;
  const U=new T.Vector3(ux,0,uz),N=new T.Vector3(-uz,0,ux),Y=new T.Vector3(0,1,0);
  const point=(u,y,d)=>[a[0]+ux*u+N.x*d,y,a[1]+uz*u+N.z*d];
  const railHalf=Math.min(standard?.05:.024,(hi-bottom)/4);
  if(railHalf<=0)continue;
  for(const y of [bottom+railHalf,hi-railHalf])
   partitionBar(trim,(u,h,d)=>point(u,y+h,d),U,Y,N,0,length,railHalf,.042);
  if(bottom>lo||length<.48)continue;
  const count=Math.max(1,Math.ceil(length/3.25)),edge=.054;
  for(let i=0;i<=count;i++){
   const u=mix(edge,length-edge,i/count);
   partitionBar(trim,(y,v,d)=>point(u+v,y,d),Y,U,N,
    bottom+2*railHalf-.001,hi-2*railHalf+.001,edge,.032);
  }
  // A two-sided safety mark on the central pane. Offsets are sub-millimetre.
  for(let i=0;i<count;i++){
   const u=mix(edge,length-edge,(i+.5)/count),y=lo+1.24;
   for(const side of [-1,1]){
    const d=side*.0006;
    trim.quad([point(u-.019,y,d),point(u+.019,y,d),point(u+.019,y+.055,d),
     point(u-.019,y+.055,d)],roofIvory,N.clone().multiplyScalar(side));
   }
  }
 }
 return trim.attach(shell,'Arrival_Liner_partition_fittings');
}

function fitCollar(hall,opening,ceilingY){
 const old=hall.getObjectByName('Atrium_ceiling'),rim=hall.getObjectByName('Atrium_rim');
 if(!old||!rim)return 0;
 const bounds=new T.Box3().setFromObject(rim,true);
 const center=bounds.getCenter(new T.Vector3());
 const a=bounds.max.x-center.x,b=bounds.max.z-center.z;
 const A=Math.max(...opening.map(q=>Math.abs(q[0]-center.x)));
 const B=Math.max(...opening.map(q=>Math.abs(q[1]-center.z)));
 const angles=Array.from({length:96},(_,i)=>i*Math.PI/48);
 for(const x of [-A,A])for(const z of [-B,B])angles.push((Math.atan2(z/b,x/a)+2*Math.PI)%(2*Math.PI));
 angles.sort((u,v)=>u-v);
 const trim=new Trim();
 const point=(angle,f,y)=>{
  const x=a*Math.cos(angle),z=b*Math.sin(angle);
  const square=Math.min((A+.018)/Math.max(Math.abs(x),1e-8),(B+.018)/Math.max(Math.abs(z),1e-8));
  const scale=mix(square,1,f);
  return [center.x+x*scale,y,center.z+z*scale];
 };
 const lower=Math.min(ceilingY-.035,bounds.min.y-.014);
 const rows=[
  [0,ceilingY-.002,roofIvory],[.075,ceilingY-.020,roofFlank],
  [.18,ceilingY-.030,roofIvory],[.86,lower-.016,roofIvory],
  [.965,lower-.027,returnIvory],[.982,lower-.023,champagne],
  [1,lower-.020,ivory],[1,bounds.min.y+.025,ivory],
 ];
 for(let k=1;k<rows.length;k++){
  const [f,y]=rows[k-1],[g,Y,c]=rows[k];
  for(let i=0;i<angles.length;i++){
   const p=angles[i],q=angles[(i+1)%angles.length];
   const inner=new T.Vector3(-Math.cos(p),0,-Math.sin(p));
   trim.quad([point(p,f,y),point(q,f,y),point(q,g,Y),point(p,g,Y)],c,f===g?inner:down);
  }
 }
 old.visible=false;
 // Keep the original opaque stops in collision and sight queries after hiding
 // their rendered faces. collisionOnly is reserved for see-through proxies.
 old.userData.baked=true;
 return trim.attach(hall,'Arrival_Liner_garden_ceiling_return');
}


// The original slabs remain the collision and sight authority. The field's
// highest recessed detail clears the underside of the curved hull extension.
export function fitArrivalCeiling(hall,shell,opening,room,facade){
 const base=shell.getObjectByName('V2_room_ceiling');if(!base||!opening)return null;
 base.visible=false;base.userData.baked=true;
 const y=room.y+room.height-.18,kit=installBridgeFields(shell,room,opening,y,facade);
 return {ribs:kit.ribs.length,covers:kit.covers.length,diffuserTriangles:kit.diffuserTriangles,kit,collarTriangles:fitCollar(hall,opening,y)};
}
