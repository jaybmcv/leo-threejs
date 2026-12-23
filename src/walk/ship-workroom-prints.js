import * as T from 'three';
import {workrooms} from './ship-workroom-plan.js';

// A print follows the native assembly, not the wall or the room origin.
// Merge the small faces by deck and atlas rather than drawing each card.
export function fixtures({objects,bands},names,accept){
 const list=[],serial=new Map(),byBand=new Map();
 for(const o of objects){
  if(!names.has(o.name)||o.instanceColor||o.material?.map)continue;
  o.updateWorldMatrix(true,false);
  for(const r of o.userData.ownerRuns||[]){
   const key=workrooms.get(r.room);
   if(!key||r.component?.includes('-escape-')||!accept(key,o.name,r.room))continue;
   const deck=Number(r.room.slice(1,3)),band=bands.get(deck-1);if(!band)continue;
   if(!byBand.has(band)){
    band.updateWorldMatrix(true,false);byBand.set(band,band.matrixWorld.clone().invert());
   }
   const ref=r.room+':'+o.name;
   for(let i=r.start;i<r.start+r.count;i++){
    const m=new T.Matrix4();o.getMatrixAt(i,m);
    m.premultiply(o.matrixWorld).premultiply(byBand.get(band));
    const n=serial.get(ref)||0;serial.set(ref,n+1);
    list.push({id:r.room,deck,key,part:o.name.slice(3),band,m,n});
   }
  }
 }
 return list;
}
export function artSheet(ctx,name,width,height){
 const canvas=ctx.canvasFactory?.()||globalThis.document?.createElement('canvas');if(!canvas)return;
 canvas.width=width;canvas.height=height;
 const g=canvas.getContext('2d'),chunks=new Map(),v=new T.Vector3();
 function print(x,y,w,h,draw){
  g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();draw(g,w,h);g.restore();
  return [x,y,w,h];
 }
 function face({band,m},[x,y,z],w,h,rect,side=-1,angle=0){
  let batch=chunks.get(band);
  if(!batch){batch={p:[],uv:[],ix:[]};chunks.set(band,batch);}
  const {p,uv,ix}=batch,k=p.length/3,[u,b,tw,th]=rect;
  for(const [s,t] of [[0,0],[1,0],[1,1],[0,1]]){
   const dy=(t-.5)*h;
   v.set(x+side*(s-.5)*w,y+dy*Math.cos(angle),z+dy*Math.sin(angle)).applyMatrix4(m);
   p.push(v.x,v.y,v.z);uv.push((u+2+s*(tw-4))/width,1-(b+2+(1-t)*(th-4))/height);
  }
  ix.push(k,k+1,k+2,k,k+2,k+3);
 }
 function finish(){
  if(!chunks.size)return;
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;map.name=name;
  const ink=new T.MeshBasicMaterial({map,toneMapped:false});
  for(const [band,{p,uv,ix}] of chunks){
   const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(ix);geo.computeBoundingSphere();
   const mesh=new T.Mesh(geo,ink);mesh.name=name;mesh.userData={shipFixtureFinish:true,noCollide:true};band.add(mesh);ctx.stats.staticDraws++;
  }
 }
 return {print,face,finish};
}
export const fonts={sans:'"Segoe UI", Arial, sans-serif',serif:'Georgia, serif',mono:'Consolas, monospace'};
export function artwork(g){
 const rect=(x,y,w,h,k)=>{g.fillStyle=k;g.fillRect(x,y,w,h);};
 const outline=(x,y,w,h,k,n=2)=>{g.strokeStyle=k;g.lineWidth=n;g.strokeRect(x,y,w,h);};
 function path(points,k,n=2,fill=false){
  g.beginPath();for(let i=0;i<points.length;i++){
   const q=points[i];if(i===0)g.moveTo(...q);else if(q.length===6)g.bezierCurveTo(...q);
   else if(q.length===4)g.quadraticCurveTo(...q);else g.lineTo(...q);
  }
  if(fill){g.fillStyle=k;g.fill();}else{g.lineWidth=n;g.strokeStyle=k;g.stroke();}
 }
 function oval(x,y,w,h,k,n=0,theta=0){
  g.beginPath();g.ellipse(x,y,w,h,theta,0,2*Math.PI);
  if(n){g.lineWidth=n;g.strokeStyle=k;g.stroke();}else{g.fillStyle=k;g.fill();}
 }
 function word(s,x,y,k,size,f='sans',bold='600',align='left',max=2000){
  g.font=bold+' '+size+'px '+fonts[f];g.textAlign=align;g.fillStyle=k;g.fillText(s,x,y,max);
 }
 return {rect,outline,path,oval,word};
}
