import * as T from 'three';
import {seed} from './arrival-botany.js';
import {gardenJoinery} from './ship-garden-joinery.js';
import {boundsFor} from './ship-fixture-geometry.js';

const TAU=2*Math.PI;
// Neighbourhood colours, paired across the two beds of each garden.
// The circular beds in Hydro-Nip and the cherry garden have their own schemes.
const colours=['#e59c28','#df543c','#bc53ac','#4b60e0','#3697cb','#cf497d'];
function racemes(){
 const cv=document.createElement('canvas');cv.width=2048;cv.height=1024;
 const c=cv.getContext('2d'),rand=seed(2215);
 function petal(x,y,r,a,col){
  c.save();c.translate(x,y);c.rotate(a);c.beginPath();c.ellipse(0,-r*.55,r*.37,r*.65,0,0,TAU);
  const g=c.createLinearGradient(0,0,0,-r*1.1);g.addColorStop(0,'#7a462e');g.addColorStop(.32,col);g.addColorStop(.78,col);g.addColorStop(1,'#fff8db');
  c.fillStyle=g;c.fill();c.restore();
 }
 for(let i=0;i<8;i++){
  c.save();c.translate(i%4*512+256,Math.floor(i/4)*512+503);c.beginPath();c.rect(-252,-501,504,505);c.clip();
  const blossom=(x,y,r,n,col)=>{
   const phase=rand()*6;for(let j=0;j<n;j++)petal(x,y,r,phase+TAU*j/n,col);
   c.fillStyle='#f7b64f';c.beginPath();c.arc(x,y,r*.25,0,TAU);c.fill();
  };
  function wand(x,y,r){
   const bend=Math.sin(x)*27;c.beginPath();c.moveTo(0,0);c.quadraticCurveTo(x+bend,y*.52,x,y);
   c.strokeStyle='#64743a';c.lineWidth=3.7;c.stroke();
   for(let j=1;j<7;j++){const t=.105*j,u=2*t*(1-t)*(x+bend)+t*t*x;
    c.beginPath();c.ellipse(u+(j%2?-1:1)*17,t*y+4,10,34,j%2?-.8:.8,0,TAU);c.fillStyle=j%2?'#558035':'#99a858';c.fill();}
   if(i>=6){blossom(x,y,r,i===6?8:6,i===6?'#fffada':'#fff4bb');return;}
   for(let k=0;k<18;k++){
    const t=k/17,h=y*(.58+.42*t),size=r*(1-.55*t);
    blossom(x+(1-t)*(bend*.3+Math.sin(k*2.4)*20),h,size,5,colours[i]);
   }
  }
  const n=i<6?5:10;for(let j=0;j<n;j++)wand((j/(n-1)-.5)*375+(rand()-.5)*43,-314-rand()*135,(i<6?16:24)+rand()*10);
  c.restore();
 }
 const map=new T.CanvasTexture(cv);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 return new T.MeshBasicMaterial({name:'Arboretum / blossom sprays',map,side:T.DoubleSide,alphaTest:.34,alphaToCoverage:true,vertexColors:true});
}
function border(group,plant,petals,key,index){
 const f=plant(group,'Arboretum / woodland margins',key),r=f.r,P=[],C=[],U=[],I=[],accent=[0,1,2,3,4,5,1,0][index];
 function flowers(k,x,z,h,w,angle){
  const start=P.length/3,c=Math.cos(angle),s=Math.sin(angle),dx=(r()-.5)*.24,dz=(r()-.5)*.24;
  for(let j=0;j<=2;j++){let t=j*.5;for(let d of [-1,1]){
   P.push(x+c*d*w*.5+dx*t*t,.702+t*h,z+s*d*w*.5+dz*t*t);
   C.push(.4+.81*t,.54+.62*t,.37+.91*t);U.push(((k%4)+(d>0?.996:.004))/4,1-(Math.floor(k/4)+.996-t*.992)/2);}
   if(j){let n=start+j*2;I.push(n-2,n-1,n,n-1,n+1,n);}}
 }
 // Two staggered waves of planting in the gap between the native tree ring
 // and the coping. Cluster by drift, keeping the lower species at the edge.
 for(let side=0;side<4;side++){
  const angle=side*TAU/4,a=Math.cos(angle),b=Math.sin(angle);
  for(let row=0;row<2;row++)for(let j=0;j<18;j++){
   const u=-3.93+(j+r()*.65)*.441,v=3.87-row*.56+(r()-.5)*.22,x=u*a-v*b,z=u*b+v*a;
   const drift=Math.sin((side*18+j)*.89+index*2.86+row*.68)+Math.sin(j*.39)*.2;
   const h=(.36+.19*r()+row*.20),kind=row&&drift<-.27?4:drift<.35?0:2;
   f.bush(x,.69,z,h,kind,kind===0?8:6);
   if(drift>.46||(!row&&drift<-.65)){
    const k=drift>.46?accent:6+index%2,hh=(k<6?.62+row*.23:.26)+r()*.12;
    for(let i=0;i<3;i++)flowers(k,x,z,hh*(.88+.22*r()),k<6?.5:.42,angle+i*1.0472+r()*.19);
   }
  }
 }
 for(let j=0;j<48;j++){
  const angle=j*2.4,dist=.85+Math.sqrt(r())*2.57,x=dist*Math.sin(angle),z=dist*Math.cos(angle);
  f.bush(x,.7,z,.36+r()*.46,j%3?0:4,7);
 }
 f.finish();
 const g=new T.BufferGeometry();for(let [k,v,n] of [['position',P,3],['uv',U,2],['color',C,3]])g.setAttribute(k,new T.Float32BufferAttribute(v,n));
 g.setIndex(I);g.computeBoundingSphere();const mesh=new T.Mesh(g,petals);mesh.name='Garden / flower drifts';mesh.userData.noCollide=true;group.add(mesh);
}
function riverStones(){
 const g=new T.IcosahedronGeometry(1,1),r=seed(4749),m=new T.Matrix4(),q=new T.Quaternion(),p=new T.Vector3(),s=new T.Vector3();
 const rock=new T.InstancedMesh(g,new T.MeshStandardMaterial({name:'Arboretum / granite',roughness:.76}),88);
 rock.name='Arboretum / root collar';rock.userData.noCollide=true;
 for(let j=0;j<rock.count;j++){
  const a=j*2.4,d=.46+r()*.73,width=.076+r()*.13;
  p.set(Math.sin(a)*d,.71+r()*.048,Math.cos(a)*d);s.set(width,width*(.46+r()*.29),width*(.64+r()*.48));
  q.setFromEuler(new T.Euler(r()*.29,a,r()*.35));rock.setMatrixAt(j,m.compose(p,q,s));
  rock.setColorAt(j,new T.Color([0x787167,0x695646,0xbeb39c,0x655f59,0x9b8d79][j%5]));
 }
 rock.computeBoundingSphere();return rock;
}
const retire=/^(?:Garden_planter|Planting_bed|Garden_bench(?:_cushion|_back|_arm)?|Planter_edge_cap|Planter_seat_glow)$/;
export function installGardenBorders({scene,all,plant,gardenRooms,inRoom,isolatedIndex,report}){
 const frames=[],retiring=[];
 for(const o of all){const g=o.geometry,rs=g?.userData.preparedRanges;if(!rs?.length||o.isInstancedMesh)continue;
  for(const q of rs){if(!retire.test(q.name))continue;
   o.updateWorldMatrix(true,false);const b=boundsFor(g,3*q.start,3*q.count).applyMatrix4(o.matrixWorld),c=b.getCenter(new T.Vector3()),size=b.getSize(new T.Vector3());
   const room=gardenRooms.find(v=>inRoom(c.x,c.z,v));if(!room||Math.abs(c.y-room.y) > 1.2)continue;
   if(q.name==='Planting_bed'&&Math.abs(size.x-8.50)<.02&&Math.abs(size.z-8.50)<.02&&!frames.some(v=>v.c.distanceTo(c)<.1))frames.push({room,c});
   retiring.push({o,q,c});
  }
 }
 report.gardenBeds=frames.length;if(!frames.length)return [];
 const kit=gardenJoinery(),petals=racemes(),rocks=riverStones(),groups=[];
 for(const {room,c} of frames){
  const group=kit.clone(),index=Number(room.id.split('-')[1])-2;
  group.add(rocks.clone());group.name='Sky garden / '+room.id;group.userData.noCollide=true;
  border(group,plant,petals,Math.round((c.x+202)*75+c.z),index);
  group.position.set(c.x,room.y,c.z);if(c.z<0)group.rotation.y=Math.PI;
  scene.add(group);groups.push({root:group,box:new T.Box3().setFromObject(group),neighborhood:true});
 }
 // Disarm only complete render ranges belonging to the measured installations.
 // Keep the authored indices for physics, ownership, rests and scene picking.
 for(const {o,q,c} of retiring){
  if(!frames.some(v=>Math.abs(c.x-v.c.x)<4.61&&Math.abs(c.z-v.c.z)<5.55))continue;
  const ix=isolatedIndex(o);for(let i=q.start*3;i<(q.start+q.count)*3;i+=3)ix[i+1]=ix[i+2]=ix[i];
 }
 return groups;
}
