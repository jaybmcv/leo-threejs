import * as T from 'three';
import {bandOf} from './collision.js';
import {appendRange,boundsFor,bucket,finishBucket,appendBox} from './ship-fixture-geometry.js';

// Profile rings model the padded lip, curved band and brass piping as one
// shell. The three local frames correspond to the native cushion, back
// and support instances. Positive Z is the direction the passenger faces.
export function forumUpholstery(dst,part,size){
 const M=new T.Matrix4().makeScale(...size),look='Ocean Liner';
 function profile(rings,shape){
  const p=[],ix=[],N=20;
  for(const [y,w,d,offset] of rings)for(let j=0;j<N;j++){
   const t=j*Math.PI*2/N,oval=a=>Math.sign(a)*Math.pow(Math.abs(a),shape);
   const x=oval(Math.cos(t)),z=oval(Math.sin(t));
   p.push(w*x,y,offset+d*z+(part==='back'?1.04*x*x:0));
  }
  for(let i=0;i<rings.length-1;i++)for(let j=0;j<N;j++){
   const a=i*N+j,b=i*N+(j+1)%N;ix.push(a,a+N,b,b,a+N,b+N);
  }
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingBox();
  for(let i=0;i<rings.length-1;i++)appendRange(dst,g,i*N*6,N*6,look,rings[i+1][4],g.boundingBox,null,M);
  g.dispose();
 }
 if(part==='seat'){
  profile([[-.5,0,0,0],[-.5,.398,.388,0,'graphite'],[-.415,.474,.463,0,'graphite'],[-.25,.495,.486,0,'graphite'],[-.183,.496,.489,0,'brass'],[-.10,.489,.482,0,'graphite'],[0,.478,.463,.015,'clay'],[.271,.476,.46,.015,'clay'],[.314,.47,.456,.015,'brass'],[.453,.43,.424,.015,'clay'],[.50,0,0,.015,'clay']],.51);
 }else if(part==='back'){
  profile([[-.49,0,0,0],[-.47,.424,.50,.02,'graphite'],[-.415,.488,.557,.02,'graphite'],[-.27,.50,.567,0,'graphite'],[-.25,.50,.57,0,'brass'],[-.205,.50,.57,0,'graphite'],[-.186,.50,.57,0,'brass'],[-.135,.5,.57,0,'graphite'],[-.115,.50,.57,0,'brass'],[.052,.495,.56,-.01,'graphite'],[.073,.493,.545,-.01,'brass'],[.105,.484,.499,-.01,'clay'],[.367,.45,.473,-.07,'clay'],[.483,.39,.383,-.084,'clay'],[.492,.378,.352,-.084,'brass'],[.51,0,0,-.084,'clay']],.59);
  for(const sign of[-1,1]){
   const rect=(y,z,w,h,d,skin)=>appendBox(dst,[w*size[0],h*size[1],d*size[2]],[sign*.438*size[0],y*size[1],z*size[2]],look,skin,null,Math.min(.009,size[1]*h*.24));
   rect(-.30,2.05,.105,.345,2.13,'graphite');rect(-.105,2.36,.115,.043,3.22,'brass');rect(-.032,2.36,.118,.119,3.24,'clay');
  }
 }else profile([[-.5,0,0,0],[-.5,.5,.5,0,'graphite'],[-.434,.5,.5,0,'graphite'],[-.406,.432,.432,0,'graphite'],[-.388,.27,.27,0,'brass'],[-.283,.20,.20,0,'brass'],[.285,.163,.163,0,'graphite'],[.334,.28,.28,0,'brass'],[.45,.46,.46,0,'graphite'],[.50,0,0,0,'graphite']],1);
}
export function forumSideChair(){
 const dst=bucket(),M=new T.Matrix4().makeRotationY(Math.PI);
 for(const [part,size,y,z] of [['pedestal',[.32,.42,.32],.21,0],['seat',[.64,.13,.59],.482,0],['back',[.64,.42,.09],.751,.256]]){
  const piece=bucket();forumUpholstery(piece,part,size);const g=finishBucket(piece);g.applyMatrix4(M);g.translate(0,y,z);
  const base=dst.p.length/3;
  for(const [a,n] of [['position','p'],['normal','n'],['uv','uv']])dst[n].push(...g.attributes[a].array);
  for(const i of g.index.array)dst.ix.push(base+i);g.dispose();
 }
 return finishBucket(dst);
}

// A visitor enters the Forum behind its projection. Both layers are
// non-colliding, but the prepared boxes also project a solid black back.
// Retain the audience face and its exact UVs in the original draw. Check
// both rectangles before writing, including on a simplified phone ship.
export function forumProjection(root,bands,room){
 if(room?.id!=='d16-voyage-forum-bow')return false;
 const screen=root?.getObjectByName('V2_phase4_deck_'+room.deck)?.getObjectByName('P4_e_stage_screen');
 if(screen?.userData.ownerRuns?.length!==1||screen.userData.ownerRuns[0].room!==room.id)return false;
 const band=bands.get(bandOf(room.y));
 const edit=(mesh,start,count,width,height)=>{
  const {index,attributes:{position:p}}=mesh.geometry;
  if(mesh.material?.side!==T.FrontSide||!index?.array||!p?.array||count!==12)return;
  const box=boundsFor(mesh.geometry,start*3,count*3),size=box.getSize(new T.Vector3());
  if(Math.abs(size.z-width)>.01||Math.abs(size.y-height)>.01||size.x>.13)return;
  const keep=[];
  for(let t=start*3;t<(start+count)*3;t+=3){
   if([0,1,2].every(k=>Math.abs(p.getX(index.getX(t+k))-box.max.x)<.001))keep.push(t);
  }
  if(keep.length!==2)return;
  return ()=>{
   // The menu is one deck-wide mesh. Keep its prepared offsets valid.
   for(let t=start*3;t<(start+count)*3;t+=3)if(!keep.includes(t)){
    index.setX(t+1,index.getX(t));index.setX(t+2,index.getX(t));
   }
   index.needsUpdate=true;
  };
 };
 const project=edit(screen,0,screen.geometry.index?.count/3,13,3.3);
 if(!project)return false;
 for(const mesh of band?.children||[]){
  if(!mesh.name.startsWith('Walk_merged_P4_menu_'))continue;
  for(const r of mesh.geometry?.userData.preparedRanges||[]){
   if(r.name!=='P4_menu_sign'||r.userData?.room!==room.id)continue;
   const title=edit(mesh,r.start,r.count,8,1);
   if(!title)continue;
   project();title();return true;
  }
 }
 return false;
}

export function forumFrontispiece(group,screen,canvasFactory){
 const cv=canvasFactory?.()||globalThis.document?.createElement('canvas');if(!cv)return;
 cv.width=2048;cv.height=768;const c=cv.getContext('2d');
 const bg=c.createRadialGradient(1024,330,20,1024,380,1140);bg.addColorStop(0,'#16414a');bg.addColorStop(.6,'#0d2631');bg.addColorStop(1,'#09171f');
 c.fillStyle=bg;c.fillRect(0,0,2048,768);
 const metallic=c.createLinearGradient(0,0,2048,0);for(const [t,col] of [[0,'#94703f'],[.2,'#dcb978'],[.5,'#fff2b8'],[.8,'#dcb978'],[1,'#94703f']])metallic.addColorStop(t,col);
 c.strokeStyle=metallic;c.fillStyle=metallic;
 for(let i=0;i<3;i++){const k=26+i*14;c.beginPath();c.roundRect(k,k,2048-2*k,890,277);c.lineWidth=i===0?6:2;c.stroke();}
 c.translate(1024,344);c.shadowColor='#ffba55';c.shadowBlur=22;
 for(let i=-10;i<=10;i++){
  const a=i*.143,x=Math.sin(a),y=Math.cos(a),l=194+44*(i%2===0?1:0),r=112;
  c.beginPath();c.moveTo(x*r*1.64,-y*r);c.lineTo(x*l*1.64+6*y,-y*l+5*x);c.lineTo(x*l*1.64-6*y,-y*l-5*x);c.fill();
 }
 c.beginPath();c.arc(0,0,101,Math.PI,Math.PI*2);c.fill();
 for(const side of [-1,1])for(let j=0;j<3;j++)c.fillRect(side*118,-j*11,side*(499-72*j),j===0?5:2);
 c.textAlign='center';c.font='500 144px "Segoe UI", sans-serif';c.letterSpacing='11px';c.fillText('VOYAGE FORUM',0,203,1718);
 c.shadowBlur=0;c.fillRect(-535,276,497,3);c.fillRect(38,276,497,3);c.rotate(.785398);c.fillRect(184,184,23,23);
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;
 const front=new T.Mesh(new T.PlaneGeometry(8.96,3.29),new T.MeshBasicMaterial({name:'Forum / enamel and backlit lettering',map:tex,toneMapped:false}));
 front.name='Forum / proscenium';front.rotation.y=Math.PI/2;front.position.copy(screen.c);front.position.x=screen.b.max.x+.084;
 front.userData={noCollide:true,shipFixtureFinish:true};group.add(front);
}
