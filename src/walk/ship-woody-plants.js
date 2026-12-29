import {paint} from '../album.js';
import * as T from 'three';
import {seed} from './arrival-botany.js';

const TAU=Math.PI*2,V=(x,y,z)=>new T.Vector3(x,y,z);
let sprites,bark;
// Four twig sprays in one cutout atlas. Petals, buds, leaf veins and twig forks
// have transparent air between them, including in the downsampled texture.
function foliage(){
 if(sprites)return sprites;
 const cv=document.createElement('canvas');cv.width=cv.height=1536;
 const ctx=cv.getContext('2d'),r=seed(57512);ctx.scale(1.5,1.5);
 const stroke=(x,y,x1,y1,w,col)=>{ctx.strokeStyle=col;ctx.lineWidth=w;ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x1,y1);ctx.stroke();};
 const leaf=(x,y,angle,len,width,pine)=>{
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  ctx.fillStyle=r()>.55?paint.shoot:paint.leaf;
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-width,-len*.45,0,-len);
  ctx.quadraticCurveTo(width*.95,-len*.62,0,0);ctx.fill();
  ctx.strokeStyle=paint.ink;ctx.lineWidth=pine?2:3.2;ctx.stroke();
  ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(-width,-len*.45,0,-len);
  ctx.lineTo(-width*.06,-len*.31);ctx.fillStyle=paint.pine;ctx.fill();ctx.restore();
 };
 const blossom=(x,y,size,angle)=>{
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);const lit=r();const pal=lit>.69?['#fff5f5','#f9dae5','#e593af']:lit>.27?['#ffe6ec','#f2b4cb','#d6769f']:['#f1b7cc','#db8eae','#bd628c'];
  for(let i=0;i<5;i++){ctx.rotate(TAU/5);const grad=ctx.createLinearGradient(0,0,0,-size);grad.addColorStop(0,pal[2]);grad.addColorStop(.53,pal[1]);grad.addColorStop(1,pal[0]);ctx.fillStyle=grad;ctx.beginPath();ctx.moveTo(0,1);ctx.bezierCurveTo(-.68*size,-.54*size,-.5*size,-1.12*size,-.12*size,-.98*size);ctx.lineTo(0,-.86*size);ctx.bezierCurveTo(.41*size,-1.22*size,.63*size,-.53*size,0,1);ctx.fill();}
  ctx.fillStyle='#dea75e';ctx.beginPath();ctx.arc(0,0,size*.16,0,TAU);ctx.fill();ctx.restore();
 };
 for(let slot=0;slot<4;slot++){
  ctx.save();ctx.translate((slot%2)*512+256,(slot>>1)*512+499);const pink=slot===1,pine=slot===2;
  let ax=0,ay=0;
  for(let j=0;j<(pink?9:3);j++){
   const f=(j+1)/(pink?10:4),bx=Math.sin(f*3.7)*18,by=-450*f;
   stroke(ax,ay,bx,by,6*(1-f)+1.5,pink?'#826155':pine?'#74624c':'#698053');ax=bx;ay=by;
   for(const side of [-1,1]){
    const reach=(.56+.46*Math.sin(f*Math.PI))*(1-f*.65)*(147+r()*52),dx=side*reach,dy=-35-r()*57;
    stroke(bx,by,bx+dx,by+dy,Math.max(1.5,4.1*(1-f)),pink?'#8f655c':'#6d7951');
    const count=pink?6:pine?5:2;
    for(let i=1;i<=count;i++){
     const q=i/count,px=bx+dx*q,py=by+dy*q;
     if(pink){for(let k=0;k<3;k++){const sx=px+(r()-.5)*35,sy=py-r()*32;stroke(px,py,sx,sy,1.5,'#93735c');if(k===2&&r()>.45)leaf(sx,sy,side*(.6+r()),13+r()*18,7,false);else blossom(sx,sy,7+r()*10,r()*TAU);}}
     else{for(const d of [-1,1])leaf(px,py,side*(d>0?.3+r()*.6:1.2+r()*.8),(pine?52:110)+r()*(pine?20:40),pine?14:88+r()*29,pine);}
    }
   }
  }
  ctx.restore();
 }
 const tex=new T.CanvasTexture(cv);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
 return sprites=new T.MeshBasicMaterial({name:'Ship / twig and blossom atlas',map:tex,vertexColors:true,alphaTest:.29,alphaToCoverage:true,toneMapped:false,side:T.DoubleSide});
}
function woodMaterial(){
 if(bark)return bark;
 const c=document.createElement('canvas');c.width=128;c.height=8;
 const ctx=c.getContext('2d');ctx.fillStyle=paint.cedar;ctx.fillRect(0,0,128,8);
 ctx.fillStyle=paint.walnut;ctx.fillRect(26,0,57,8);
 ctx.fillStyle=paint.ink;ctx.fillRect(82,0,2,8);
 const t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;
 return bark=new T.MeshBasicMaterial({name:'Ship / branching bark',map:t,vertexColors:true,toneMapped:false});
}
const builder=()=>({p:[],uv:[],c:[],ix:[]});
function finish(a,mat,name){
 const g=new T.BufferGeometry();g.setIndex(a.ix);for(const [k,sz,arr] of [['position',3,a.p],['color',3,a.c],['uv',2,a.uv]])g.setAttribute(k,new T.Float32BufferAttribute(arr,sz));g.computeVertexNormals();g.computeBoundingSphere();g.computeBoundingBox();
 a.p.length=a.c.length=a.uv.length=a.ix.length=0;
 const m=new T.Mesh(g,mat);m.name=name;m.userData.noCollide=true;return m;
}
// One bark and one leaf draw per tree (or merged spatial group). The parent
// curve supplies the exact centre of each graft. Radii vary along the curves.
export function treeBuilder(id=1,avenue=false){
 const w=builder(),l=builder(),r=seed(id);
 function limb(points,radii,n,s){
  const curve=new T.CatmullRomCurve3(points);const frames=curve.computeFrenetFrames(n,false),start=w.p.length/3,len=curve.getLength();
  for(let j=0;j<=n;j++){const t=j/n,p=curve.getPointAt(t),u=curve.getUtoTmapping(t)*(radii.length-1),k=Math.min(radii.length-2,Math.floor(u)),radius=T.MathUtils.lerp(radii[k],radii[k+1],u-k);
   for(let i=0;i<=s;i++){const a=i/s*TAU,N=frames.normals[j].clone().multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[j],Math.sin(a));
    const rr=radius*(1+.075*Math.sin(a*5+t*3)),c=1;
    w.p.push(p.x+rr*N.x,p.y+rr*N.y,p.z+rr*N.z);w.c.push(c,c*.97,c*.93);w.uv.push(i/s,len*t/1.3);
    if(i<s&&j<n){const v=start+j*(s+1)+i;w.ix.push(v,v+1,v+s+1,v+s+1,v+1,v+s+2);}
   }
  }return curve;
 }
 function spray(p,a,size,k,brightness,lean){
  const start=l.p.length/3,c=Math.cos(a),s=Math.sin(a),roll=(r()-.5)*.89;
  if(avenue){
   // The full-size evergreen sprays are wider than the fine twig cards.
   size*=1.32;lean=lean*1.34+.21;
   k=lean>.78?2:lean<-.08?1:k;
  }
  for(let j=0;j<3;j++){const t=j/2;
   for(let i=0;i<2;i++){const d=(i-.5)*size*(avenue?1.15:.96); l.p.push(p.x+c*size*t*.91-d*s,p.y+size*(t*lean+Math.sin(t*Math.PI)*.13)+roll*d,p.z+s*size*t*.91+d*c);
    l.uv.push((k%2+.008+i*.984)/2,1-((k>>1)+.992-t*.984)/2);const b=k===1?brightness:1;l.c.push(b,b,b);}
   if(j){const h=start+j*2;l.ix.push(h-2,h-1,h,h,h-1,h+1);}
  }
 }
 function tree(base,h,spread,{pink=false,pine=false,low=false,twist=r()*TAU}={}){
  const V0=(x,y,z)=>V(base.x+x,base.y+y,base.z+z),R=h*(pink?.083:pine?.055:.045),bend=spread*(pink?.24:.095);
  const D=(a,d,y)=>V(Math.cos(a)*d,y,Math.sin(a)*d);
  const trunk=limb([V0(0,-.015,0),V0(bend*.64,h*.20,bend*.40),V0(-bend*.63,h*.43,-bend*.29),V0(-bend*.28,h*.62,bend*.39),V0(bend*.1,h*.80,0),V0(bend*.47,h*.93,bend*.23)],[R*1.45,R*.93,R*.74,R*.57,R*.34,R*.045],low?10:17,low?6:9);
  if(!low)for(let k=0;k<6;k++){const a=k*2.4+twist,x=Math.cos(a),z=Math.sin(a);limb([V0(0,h*.115,0),V0(R*x*.95,h*.046,R*z*.95),V0(R*x*2.1,.055,R*z*2.1),V0(R*x*2.85,0,R*z*2.85)],[R*.46,R*.51,R*.22,.014],5,5);}
  const n=pine?7:pink?9:10;
  const tuft=(point,angle,sz,shade)=>{const num=low?5:8;for(let k=0;k<num;k++){const t=k/num;
   // The wider illustrated sprays fill the crown in half as many layers.
   // Consume the same roll, brightness, length and bearing for later grafts.
   if(avenue&&k%2){r();r();r();r();continue;}
   spray(point,angle+(t-.5)*5.7+(r()-.5)*.45,sz*(.73+r()*.37),pink?1:pine?2:k%3===0?3:0,shade*(.84+r()*.24),.74-t*1.19);}};
  for(let i=0;i<n;i++){
   const f=(i+.3)/n,a=twist+i*2.39996+(r()-.5)*.40,origin=trunk.getPointAt(.29+f*.58);
   const reach=spread*(.74+.16*Math.sin(f*Math.PI))*(1-.62*f*f),sweep=(r()-.5)*.45,rise=h*(pink?.12:pine?.07:.22)*(1-.6*f);
   const main=limb([origin,origin.clone().add(D(a+.22,reach*.27,rise*.50)),origin.clone().add(D(a+sweep,reach*.64,rise*.68)),origin.clone().add(D(a+sweep*.7,reach,rise*.99))],[R*(.42-.22*f),R*(.27-.10*f),R*.12,R*.018],low?4:7,low?4:6);
   const size=spread*(pink?.36:pine?.46:.44)*(1-f*.35);tuft(main.getPointAt(1),a,size,.96);
   for(let j=0;j<(low?2:4);j++){const t=.38+.13*j,p=main.getPointAt(t),aa=a+(j%2?1:-1)*(.48+r()*.52),q=reach*(.20+r()*.21),up=h*(pink?.063:.091)*(1-f*.4);
    const fork=limb([p,p.clone().add(D(aa+.12,q*.53,up*.3)),p.clone().add(D(aa,q,up))],[R*.14,R*.071,R*.012],low?3:4,4);
    tuft(fork.getPointAt(1),aa,size*(.69+r()*.25),.81+.23*t);
   }
  }
  tuft(trunk.getPointAt(1),twist,spread*.31,1.12);
 }
 return {tree,finish(name,leaves=foliage()){return [finish(w,woodMaterial(),name+' bark'),finish(l,leaves,name+' canopy')];}};
}
