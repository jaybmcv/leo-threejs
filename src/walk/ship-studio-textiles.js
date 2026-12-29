import * as T from 'three';
import {boundsFor,bucket,finishBucket} from './ship-fixture-geometry.js';

// Broad woven borders read well from the door. Smaller alignment details
// are stitched into the mat itself, so nothing can flicker over its surface.
function woven(factory){
 const canvas=factory?.()||document.createElement('canvas');
 canvas.width=1024;canvas.height=512;
 const g=canvas.getContext('2d'),sand='#d7b980',teal='#608e88',mist='#93c1b0';
 g.fillStyle='#183743';g.fillRect(0,0,1024,512);
 // Keep the cloth between the bindings quiet. The alternating one-pixel
 // threads used to beat against the belt tally on a grazing approach.
 for(const [i,k,w] of [[11,teal,14],[28,sand,2],[47,teal,2]]){
  g.strokeStyle=k;g.lineWidth=w;g.beginPath();g.roundRect(i,i,1024-2*i,512-2*i,25);g.stroke();
 }
 g.save();g.translate(512,256);
 const line=(x,y,u,v,k,w)=>{g.beginPath();g.moveTo(x,y);g.lineTo(u,v);g.strokeStyle=k;g.lineWidth=w;g.stroke();};
 for(const s of [1,-1]){
  line(89*s,0,384*s,0,teal,2);
  for(let j=0;j<8;j++){const x=s*(106+39*j),y=j%3?4:10;line(x,-y,x,y,mist,2);}
  for(const f of [1,-1]){
   const x=307*s,y=98*f;
   line(x,y,x-40*s,y+40*f,mist,4);line(x+12*s,y+12*f,x-28*s,y+52*f,teal,3);
  }
 }
 for(const r of [57,68]){g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.strokeStyle=teal;g.lineWidth=2;g.stroke();}
 for(let j=-5;j<=5;j++){
  const a=j*.21;line(10*Math.sin(a),27-10*Math.cos(a),60*Math.sin(a),27-60*Math.cos(a),sand,3);
 }
 line(-25,31,25,31,sand,3);g.restore();
 return new T.CanvasTexture(canvas);
}
function rug(d,b,tile){
 const play=tile!==null,c=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3());
 // The third pair in the exercise studio straddled the timber walkway.
 // Leave a margin on both sides of the inlay. Keep play objects in place.
 if(!play){size.x=5.2;if(Math.abs(c.x-28)<.01)c.x=30.56;}
 const w=size.x/2,h=size.z/2,r=play?.169:.103,inset=play?4/512:.002;
 const col=play?tile%3:0,row=play?1-Math.floor(tile/3):0;
 const vertex=(x,y,z,nx,ny,nz)=>{
  const i=d.p.length/3;
  d.p.push(x+c.x,y,z+c.z);d.n.push(nx,ny,nz);
  d.uv.push((col+.5-x/size.x*(1-inset*2))/(play?3:1),(row+.5+z/size.z*(1-inset*2))/(play?2:1));
  return i;
 };
 const centre=vertex(0,b.max.y,0,0,1,0),rim=[];
 for(let q=0;q<4;q++)for(let i=0;i<=5;i++){
  const a=(q+i/5)*Math.PI*.5,nx=Math.cos(a),nz=Math.sin(a);
  const x=(q===0||q===3?w-r:r-w)+r*nx,z=(q<2?h-r:r-h)+r*nz;
  rim.push([vertex(x,b.max.y,z,0,1,0),vertex(x,b.max.y-.002,z,nx,0,nz),vertex(x,b.min.y,z,nx,0,nz)]);
 }
 for(let j=0;j<rim.length;j++){
  const [a,b,c]=rim[j],[x,y,z]=rim[(j+1)%rim.length];
  d.ix.push(centre,x,a,b,y,c,c,y,z,b,a,y,y,a,x);
 }
}
export function studioTextiles({bands,canvasFactory,stats,omit}){
 const url=typeof __ART_URLS__!=='undefined'&&__ART_URLS__['ship-playroom.webp'];
 const materials=[];
 for(const band of bands.values()){
  const batch=[bucket(),bucket()];
  for(const o of band.children){
   if(o.isInstancedMesh||!o.geometry?.attributes.normal)continue;
   for(const r of o.geometry.userData.preparedRanges||[]){
    const play=r.name==='Play_rug';
    if(play?!url:r.name!=='Stretching_mat')continue;
    const room=r.owner?.room||(typeof r.owner==='string'?r.owner:r.patchOwner)?.split('|')[0];
    if(room!==(play?'d16-childcare-6':'d16-gym-3'))continue;
    const b=boundsFor(o.geometry,r.start*3,r.count*3),p=b.getCenter(new T.Vector3());
    const tile=play?Math.round((-35-p.x)/13)+(p.z>44?3:0):null;
    if(tile!==null&&(tile<0||tile>5))continue;
    const dst=batch[+play],start=dst.ix.length/3;
    rug(dst,b,tile);omit.add(r);
    dst.ranges.push({...r,name:play?'Explorers_rug':'Studio_mat',start,count:dst.ix.length/3-start});
   }
  }
  for(const [i,d] of batch.entries()){
   if(!d.ix.length)continue;
   const name=i?'Playroom / explorers':'Studio / woven mat';
   if(!materials[i]){
    const map=i?new T.TextureLoader().load(url):woven(canvasFactory);
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
    materials[i]=new T.MeshStandardMaterial({name,map,roughness:1});
   }
   const mesh=new T.Mesh(finishBucket(d),materials[i]);mesh.name=name;
   mesh.userData.shipFixtureFinish=true;band.add(mesh);
   const key=i?'playRugs':'exerciseMats';
   stats[key]=(stats[key]||0)+d.ranges.length;
  }
 }
}
