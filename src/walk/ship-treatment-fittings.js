import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {appendRange} from './ship-fixture-geometry.js';
import {cushion} from './ship-soft-furnishings.js';

export const clinicParts={
 P4_privacy_screen:'screen',P4_dental_arm:'arm',P4_dental_light:'lens',
 P4_treatment_mattress:'pad',P4_treatment_base:'plinth',P4_treatment_head:'pillow'
};
// Preserve the authored positions, including the mirrored maternity suite.
// The head cushion and the lens use their own native placement matrices.
export function clinicFitting(dst,kind,look,h,d){
 const V=(...a)=>new T.Vector3(...a),up=V(0,1,0);
 function add(g,k){
  g.computeBoundingBox();appendRange(dst,g,0,g.index?.count||g.attributes.position.count,look,k,g.boundingBox);g.dispose();
 }
 const round=(x,y,z,w,H,l,r,k,a=0)=>add(new RoundedBoxGeometry(w,H,l,2,r).rotateX(a).translate(x,y,z),k);
 function rod(a,b,r,k,n=12){
  const diff=b.clone().sub(a),m=a.clone().lerp(b,.5);
  add(new T.CylinderGeometry(r,r,diff.length(),n).applyQuaternion(new T.Quaternion().setFromUnitVectors(up,diff.normalize())).translate(...m.toArray()),k);
 }
 const dot=(x,y,z,r,k)=>add(new T.SphereGeometry(r,14,8).translate(x,y,z),k);
 if(kind==='screen'){
  const tip=d/2-.033,rail=h/2-.036,bottom=-h/2+.162,top=rail-.291,width=2*tip-.11;
  const path=[V(0,bottom,-tip),V(0,rail-.218,-tip)];
  for(const s of [-1,1]){
   for(let j=0;j<8;j++){
    const a=(s<0?j:7-j)*Math.PI/14;
    path.push(V(0,rail-.17+.17*Math.sin(a),s*(tip-.17+.17*Math.cos(a))));
   }
   if(s<0)path.push(V(0,rail,0));
   else path.push(V(0,rail-.218,tip),V(0,bottom,tip));
   rod(V(-.175,bottom,s*tip),V(.175,bottom,s*tip),.028,'stainless');
   for(const x of [-.145,.145]){
    rod(V(x,bottom,s*tip),V(x,bottom-.087,s*tip),.02,'nickel');
    rod(V(x-.021,bottom-.108,s*tip),V(x+.021,bottom-.108,s*tip),.053,'graphite');
    rod(V(x-.025,bottom-.108,s*tip),V(x+.025,bottom-.108,s*tip),.033,'stainless');
   }
  }
  add(new T.TubeGeometry(new T.CatmullRomCurve3(path),56,.028,9,false),'stainless');
  rod(V(0,bottom,-tip),V(0,bottom,tip),.023,'nickel');
  rod(V(0,top+.079,-tip),V(0,top+.079,tip),.016,'nickel');
  const count=Math.round(width/.149),N=count*8;
  for(let i=0;i<count;i++){
   const z=((i+.5)/count-.5)*width;
   add(new T.TorusGeometry(.034,.006,5,10).translate(0,top+.069,z),'stainless');
   rod(V(0,top+.044,z),V(0,top-.044,z),.010,'brass',8);
  }
  function cloth(start,end,tone){
   const p=[],ix=[];
   for(const side of [-1,1]){
    const step=N+1,k=p.length/3;
    for(const t of [start,end])for(let i=0;i<=N;i++){
     const a=i/N,b=i*Math.PI/4,ruffle=.034*Math.sin(b)+.006*Math.sin(2*b+t*1.6);
     p.push(ruffle+.0015*side,top+t*(bottom+.063-top)-.012*Math.cos(b),width*(a-.5));
     if(t===end&&i>0){
      const j=k+i;
      if(side>0)ix.push(j-1,j,j+step,j-1,j+step,j-1+step);
      else ix.push(j-1,j+step,j,j-1,j-1+step,j+step);
     }
    }
   }
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(ix);g.computeVertexNormals();add(g,tone);
  }
  cloth(0,.092,'clinicTeal');cloth(.092,.14,'down');cloth(.14,.865,'clinicTeal');cloth(.865,.914,'down');cloth(.914,1,'clinicTeal');
  return;
 }
 if(kind==='plinth'){
  round(0,-.24,0,.73,.144,1.531,.071,'nickel');
  round(0,-.192,0,.718,.145,1.524,.069,'enamel');
  round(0,-.01,-.077,.602,.42,1.091,.103,'enamel');
  round(0,.165,-.071,.538,.18,.976,.06,'aluminium');
  round(0,.246,-.052,.679,.118,1.206,.053,'enamel');
  for(const s of [-1,1]){
   round(s*.301,-.007,.004,.024,.222,.63,.012,'stainless');
   round(s*.31,-.007,.083,.024,.119,.288,.01,'petrol');
   for(let i=0;i<3;i++)round(s*.326,-.007,i*.076,.014,.046,.049,.006,'opal');
   for(const [r,tone] of [[.073,'graphite'],[.05,'nickel'],[.023,'opal']])
    rod(V(s*.303,-.007,-.173),V(s*(.344-r*.27),-.007,-.173),r,tone,20);
  }
  return;
 }
 if(kind==='pad'||kind==='chair'){
  const reclined=kind==='chair',angle=reclined?.61:.08;
  function upholstered(z0,size,angle,foot=false){
   const z=z0-size*.5*Math.cos(angle),y=size*.5*Math.sin(angle)*(foot?-1:1);
   round(0,y-.044,z,.817,.118,size-.004,.059,'enamel',angle);
   round(0,y-.015,z,.804,.101,size,.05,'stainless',angle);
   round(0,y+.044,z,.787,.145,size-.011,.072,'clinicTeal',angle);
  }
  upholstered(-.234,.911,angle);
  upholstered(.384,.608,0);
  upholstered(.392+.627*Math.cos(reclined?.26:0),.627,reclined?.26:0,true);
  if(reclined)for(const s of [-1,1]){
   const x=s*.405;
   rod(V(x,-.024,-.32),V(x,.236,-.166),.049,'enamel');
   rod(V(x-.043,.012,-.3),V(x+.043,.012,-.3),.067,'nickel');
   round(x,.233,.01,.111,.078,.55,.038,'enamel',.017);
   round(x,.267,.01,.096,.065,.519,.032,'clinicTeal',.017);
  }
  return;
 }
 if(kind==='pillow'||kind==='headrest'){
  if(kind==='headrest'){
   round(0,.405,-.12,.51,.18,.328,.083,'enamel',.61);
   cushion(dst,look,[0,.48,-.083],[.507,.193,.331],'clinicTeal',.61,24);
  }else cushion(dst,look,[0,.119,-.052],[.618,.171,.375],'down',.08,24);
  return;
 }
 if(kind==='arm'){
  const A=V(0,.585,0),B=V(-.186,.861,-.03),C=V(-.747,.98,-.125),D=V(-.875,.779,-.16);
  rod(V(0,-1.077,0),V(0,-1.011,0),.188,'nickel',22);
  rod(V(0,-1.031,0),A,.033,'stainless');
  rod(V(0,-.976,0),V(0,-.545,0),.048,'enamel');
  rod(A,B,.038,'nickel');rod(B,C,.041,'stainless');rod(C,D,.037,'nickel');
  for(const p of [A,B,C,D])dot(...p.toArray(),.060,'aluminium');
  round(-.091,-.047,0,.137,.253,.145,.052,'enamel');
  return;
 }
 if(kind==='lens'){
  const rotate=g=>g.rotateZ(-.508).translate(-.525,-.41,-.16);
  const disc=(x,y,z,r,depth,k)=>add(rotate(new T.CylinderGeometry(r,r,depth,24).translate(x,y,z)),k);
  disc(0,.033,0,.207,.078,'stainless');disc(0,.006,0,.219,.045,'enamel');disc(0,-.018,0,.195,.026,'nickel');
  for(let i=0;i<5;i++){
   const x=.113*Math.sin(i*2*Math.PI/5),z=.113*Math.cos(i*2*Math.PI/5);
   disc(x,-.035,z,.059,.018,'brass');disc(x,-.046,z,.049,.016,'opal');
  }
  for(const s of [-1,1])add(rotate(new T.TorusGeometry(.073,.011,6,14,Math.PI).rotateX(Math.PI/2).rotateY(s*Math.PI/2).translate(s*.184,0,0)),'stainless');
 }
}
