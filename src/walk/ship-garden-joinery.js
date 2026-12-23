import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {seed} from './arrival-botany.js';

// Local origin at the planter centre, front at -Z. The template is turned
// half a turn for the opposite gallery, including its seat and coping.
export function gardenJoinery(){
 const rng=seed(3483),sections=new Map();
 function grain(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  const g=c.getContext('2d');paint(g,w,h);
  const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;
  map.anisotropy=8;return map;
 }
 function surface(name,map,roughness=.6,metalness=0,emissive=0){
  const m=new T.MeshStandardMaterial({name:'Arboretum / '+name,map,roughness,metalness,emissive,vertexColors:true});return m;
 }
 const oakMap=grain(1024,256,(g,w,h)=>{
  g.fillStyle='#c39161';g.fillRect(0,0,w,h);
  for(let j=0;j<650;j++){const f=rng()*16,y=rng()*h,a=1+rng()*5;
   g.strokeStyle=rng()>.51?'rgba(255,232,178,.23)':'rgba(57,26,9,.24)';g.lineWidth=rng()*1.65;g.beginPath();
   for(let k=0;k<=48;k++)g.lineTo(k*w/48,y+a*Math.sin(k*.131+f)+2*Math.sin(k*.393+y*.04));g.stroke();}
 });
 const fabric=grain(512,512,(g,w,h)=>{
  g.fillStyle='#dde0d6';g.fillRect(0,0,w,h);
  for(let j=0;j<h;j+=4){g.fillStyle='rgba(78,65,54,.17)';g.fillRect(0,j,w,1.4);g.fillRect(j,0,1.4,h);}
  for(let i=0;i<22000;i++){g.fillStyle=rng()>.45?'#f6ffe340':'#39393140';g.fillRect(rng()*w,rng()*h,1,3);}
 });
 const flutes=grain(1024,256,(g,w,h)=>{
  for(let j=0;j<32;j++){const l=j*32,f=g.createLinearGradient(l,0,l+32,0);
   for(const [t,col] of [[0,'#452d20'],[.065,'#71472f'],[.16,'#d29e69'],[.23,'#c38f5e'],[.87,'#a7764b'],[.96,'#724c33'],[1,'#41291c']])f.addColorStop(t,col);
   g.fillStyle=f;g.fillRect(l,0,32,h);g.fillStyle='rgba(50,18,5,'+rng()*.14+')';g.fillRect(l,0,32,h);
   for(let k=0;k<12;k++){g.fillStyle=k%2?'#ffecca30':'#5735123b';g.fillRect(l+3+rng()*26,0,.9,h);}
  }
  const f=g.createLinearGradient(0,0,0,h);f.addColorStop(0,'#ffefbcee');f.addColorStop(.08,'#ffc664ac');f.addColorStop(.24,'#ffb64632');f.addColorStop(.6,'#60422d00');f.addColorStop(1,'#321d107a');g.fillStyle=f;g.fillRect(0,0,w,h);
 });
 const earth=grain(768,768,(g,w,h)=>{
  g.fillStyle='#30261f';g.fillRect(0,0,w,h);
  for(let i=0;i<25000;i++){let x=rng()*w,y=rng()*h,r=1+rng()**2*6;
   g.fillStyle=['#634a33','#5f4b36','#907253','#30281b','#271708','#977c51'][i%6];g.beginPath();g.ellipse(x,y,r*1.8,r*.59,rng()*3.14,0,6.29);g.fill();}
 });
 const timber=surface('European oak',oakMap),reed=surface('Reeded oak',flutes),tailored=surface('Basket weave',fabric,.94),metal=surface('Satin champagne',null,.29,.46),earthwork=surface('Mulch',earth,.99),feet=surface('Recess',null,.67,.14),led=surface('Cove',null,.5,0,0xffb456);
 const add=(mat,g,tint)=>{
  const c=new T.Color(tint),p=g.attributes.position,a=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++)c.toArray(a,3*i);g.setAttribute('color',new T.BufferAttribute(a,3));
  if(!sections.has(mat))sections.set(mat,[]);sections.get(mat).push(g);return g;
 };
 function box(mat,tint,x,y,z,w,h,d,r=0,ry=0,repeat=1){
  const g=r?new RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d).toNonIndexed();
  const uv=g.attributes.uv;
  for(let j=0;j<uv.count;j++)uv.setX(j,uv.getX(j)*repeat);
  g.rotateY(ry);g.translate(x,y,z);return add(mat,g,tint);
 }
 // Continuous coping with mitred corners. The ribs and the light are recessed
 // from the outer lip. Only the seat has its own projecting kick.
 function surround(y,h,r,t,mat,col,rep=1){
  for(let i=0;i<4;i++){
   const pos=[],uv=[],a=i*Math.PI*.5,c=Math.cos(a),s=Math.sin(a);
   const line=(d,Y,sign)=>[(sign*d*c-d*s),Y,-sign*d*s-d*c];
   const quad=(A,B,C,D,V=1)=>{pos.push(...A,...B,...C,...A,...C,...D);uv.push(0,0,rep,0,rep,V,0,0,rep,V,0,V);};
   const b=y-h*.5,u=y+h*.5;
   quad(line(r,b,1),line(r,b,-1),line(r,u,-1),line(r,u,1));
   quad(line(r,u,1),line(r,u,-1),line(r-t,u,-1),line(r-t,u,1));
   quad(line(r-t,u,1),line(r-t,u,-1),line(r-t,b,-1),line(r-t,b,1));
   quad(line(r-t,b,1),line(r-t,b,-1),line(r,b,-1),line(r,b,1));
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(mat,g,col);
  }
 }
 const gold=0xe2be87;
 surround(.055,.11,4.415,.15,feet,0x263337);
 surround(.126,.036,4.485,.20,metal,gold);
 surround(.373,.458,4.46,.21,reed,0xfffbef,6);
 surround(.608,.012,4.472,.04,led,0xffdf9e);
 surround(.634,.04,4.50,.26,metal,gold);
 surround(.698,.088,4.52,.30,timber,0xfff6ea,6);
 surround(.747,.010,4.49,.018,metal,0xeed4a1);
 box(earthwork,0x96816c,0,.668,0,8.49,.084,8.49,0,0,4);
 // The arm height, cushion top, foot and back extent match the measured bench.
 box(feet,0x22292a,0,.054,-5.1,7.90,.108,.61,.018);
 box(timber,0xf2e0c5,0,.218,-5.1,8,.22,.70,.035,0,4);
 box(metal,gold,0,.335,-5.1,7.985,.029,.695,.011);
 box(led,0xffe1a9,0,.127,-5.454,7.78,.014,.012);
 function pillow(x,y,z,w,h,d,back){
  const g=box(tailored,0x809784,x,y,z,w,h,d,.056,0,2.4);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){const u=2*(p.getX(i)-x)/w,v=back?2*(p.getY(i)-y)/h:2*(p.getZ(i)-z)/d,t=back?(z-p.getZ(i))/d:(p.getY(i)-y)/h;
   const lift=.04*Math.max(0,t)*(1-u*u)*(1-v*v);
   if(back)p.setZ(i,p.getZ(i)-lift);else p.setY(i,p.getY(i)+lift);}
  // Follow the rounded rectangle with a continuous sewn welt.
  const path=[],hw=w*.5-.046,hv=(back?h:d)*.5-.046,rad=.06;
  for(let i=0;i<4;i++){const a=i*Math.PI/2,cx=(i===0||i===3?1:-1)*(hw-rad),cy=(i<2?1:-1)*(hv-rad);
   for(let j=0;j<=4;j++){let u=cx+rad*Math.cos(a+j*Math.PI/8),v=cy+rad*Math.sin(a+j*Math.PI/8);
    path.push(back?new T.Vector3(x+u,y+v,z-d/2-.001):new T.Vector3(x+u,y+h/2+.001,z+v));}}
  const curve=new T.CurvePath();path.forEach((p,i)=>curve.add(new T.LineCurve3(p,path[(i+1)%path.length])));
  const gg=new T.TubeGeometry(curve,100,.005,5,true).toNonIndexed();add(tailored,gg,0xb7bfa6);
 }
 for(let j=0;j<4;j++){const x=-2.88+j*1.92;pillow(x,.415,-5.1,1.879,.130,.66,false);pillow(x,.74,-4.78,1.879,.64,.15,true);}
 for(const x of [-3.92,0,3.92]){
  box(metal,gold,x,.586,-5.1,.105,.466,.65,.033);
  box(timber,0xf9e7cd,x,.582,-5.1,.113,.417,.62,.036);
 }
 const group=new T.Group();
 for(const [m,gs] of sections){
  const g=mergeGeometries(gs);gs.forEach(v=>v.dispose());g.computeBoundingBox();g.computeBoundingSphere();
  const mesh=new T.Mesh(g,m);mesh.name=m.name;mesh.userData.noCollide=true;group.add(mesh);
 }
 return group;
}
