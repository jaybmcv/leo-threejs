import * as T from 'three';
import {appendBox,appendRange} from './ship-fixture-geometry.js';

// Dining furniture is attached to the original tables, shade and counter
// instances. The neighbourhood bars have their own coffee service already.
export function diningType(room){
 if(/^d(?:0[1-5]-new-1|16-new-2)$/.test(room.id))return room.deck===3?'orchard':'brasserie';
 if(/^neighborhood-\d+-(dining|cafe)$/.test(room.id))return room.id.endsWith('cafe')?'coffee':'terrace';
 if(room.id==='atrium6-food')return 'foodcourt';
}
export function diningFitting(dst,kind,part,look,w,h,d){
 const ocean=look==='Ocean Liner',warm=ocean||look==='Observatory',metal=warm?'brass':'stainless',timber=warm?'walnut':'oak';
 const box=(w,h,d,x,y,z,t,r=0,rot=null)=>appendBox(dst,[w,h,d],[x,y,z],look,t,rot,r);
 const turn=(x,z,rows,n=16)=>{
  const g=new T.LatheGeometry(rows.map(([y,r])=>new T.Vector2(r,y)),n);
  g.translate(x,0,z);g.computeBoundingBox();
  for(let j=1;j<rows.length;j++)for(let i=0;i<n;i++)appendRange(dst,g,((rows.length-1)*i+j-1)*6,6,look,rows[j][2],g.boundingBox);
  g.dispose();
 };
 function herb(x,y,z,s){
  turn(x,z,[[y,0],[y,.069*s,'graphite'],[y+.011*s,.083*s,metal],[y+.113*s,.091*s,metal],[y+.118*s,.081*s,'brass'],[y+.116*s,0,'walnut']],14);
  const p=[],idx=[];
  for(let j=0;j<17;j++){
   const a=j*2.4,r=(.046+.098*(j%6)/5)*s,H=(.128+.016*(j%4))*s,k=p.length/3;
   for(const [u,v,t] of [[0,0,0],[.53,-.035,.89],[.59,0,1.11],[.53,.035,.89],[1,0,.98-.11*(j%6)]]){
    p.push(x+u*r*Math.cos(a)+v*s*Math.sin(a),y+.104*s+t*H,z+u*r*Math.sin(a)-v*s*Math.cos(a));
   }
   for(const f of [[0,1,2],[0,2,3],[1,4,2],[2,4,3]])idx.push(...f.map(i=>k+i));
  }
  for(const reverse of [false,true]){
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setIndex(reverse?idx.slice().reverse():idx);g.computeVertexNormals();g.computeBoundingBox();
   appendRange(dst,g,0,idx.length,look,reverse?'cropHeart':'cropOuter',g.boundingBox);g.dispose();
  }
 }
 function cup(x,y,z){
  turn(x,z,[[y,0],[y,.036,'graphite'],[y+.008,.043,'enamel'],[y+.096,.052,'enamel'],[y+.1,.047,'down'],[y+.084,.045,'creamCloth'],[y+.084,0,'walnut']],12);
 }
 if(part==='pendant_shade'){
  // Leave the existing diffuser and stem, frame the corners of the emitter.
  turn(0,0,[[-.056,.29],[-.055,.34,metal],[-.006,.348,metal],[.01,.32,'graphite'],[.042,.279,metal],[.049,.228,'graphite'],[.097,.163,metal],[.103,.117,'graphite'],[.124,.081,metal],[.13,.035,metal],[.18,.032,metal],[.18,0,metal]],32);
  turn(0,0,[[-.105,0],[-.104,.241,'opal'],[-.092,.273,'opal'],[-.09,.333,metal],[-.052,.341,metal]],32);
 }else if(part==='table_top'){
  box(w-.022,.063,d-.022,0,-.011,0,timber,.029);
  box(w-.007,.011,d-.007,0,.02,0,metal,.004);
  box(w,.018,d,0,.032,0,timber,.007);
  box(w-.097,.003,d-.097,0,.042,0,metal);
  box(w-.115,.003,d-.115,0,.044,0,timber);
  const coffee=kind==='coffee',formal=kind==='orchard'||kind==='terrace';
  const napkin=kind==='orchard'?'sage':ocean?'juniper':look==='Observatory'?'midnight':'ocean';
  for(const [nx,nz] of [[0,1],[0,-1],[1,0],[-1,0]]){
   const side=nx!==0,tx=nx*.404,tz=nz*.314;
   box(side?.258:.426,.004,side?.392:.241,tx,.048,tz,napkin);
   if(coffee){
    cup(tx,.051,tz);
    box(side?.176:.072,.014,side?.072:.176,tx+nz*.115,.057,tz-nx*.113,'paper',.004);
   }else{
    const x=tx-.042*nz,z=tz+.042*nx;
    turn(x,z,[[.05,0],[.05,.069,'graphite'],[.068,.112,'enamel'],[.073,.109,metal],[.074,.102,'down'],[.063,.081,'down'],[.063,0,'enamel']],16);
    box(side?.185:.062,.015,side?.062:.185,tx+nz*.141,.058,tz-nx*.141,'creamCloth',.004);
    box(side?.022:.064,.002,side?.064:.022,tx+nz*.141,.066,tz-nx*.141,metal);
    if(formal)cup(tx-nx*.137+nz*.093,.049,tz-nz*.137-nx*.093);
   }
  }
  herb(0,.046,0,coffee?.87:.96);
 }else if(part==='table_pedestal'){
  turn(0,0,[[-.35,0],[-.35,.195,'graphite'],[-.329,.21,metal],[-.298,.185,metal],[-.255,.086,'graphite'],[-.24,.071,metal],[.26,.071,metal],[.283,.096,'graphite'],[.344,.232,metal],[.348,0,'graphite']],20);
 }else if(part==='counter_body'){
  box(w-.042,h-.084,d-.032,0,.022,0,'graphite',.019);
  const steps=Math.round(w/.108);
  for(let i=0;i<steps;i++){
   const x=w*((i+.5)/steps-.5);
   box(w/steps-.009,h-.138,.046,x,.017,-d/2+.008,warm?'oak':'enamel',.011);
  }
  for(const s of [-1,1]){
   box(w-.017,.048,d,0,s*(h/2-.035),0,metal,.011);
   box(.045,h-.05,d, s*(w/2-.023),0,0,metal,.009);
  }
 }else if(part==='counter_top'){
  box(w,h*.6,d,0,-h*.2,0,timber,.021);
  box(w-.004,.012,d-.004,0,h*.13,0,metal,.004);
  box(w-.01,h*.32,d-.01,0,h*.34,0,'enamel',.01);
  const y=h/2;
  for(const sign of [-1,1]){
   const x=sign*(w/2-.56);
   for(const j of [-1,0,1])herb(x+j*.235,y,.13,j===0?1.49:1.11);
  }
  if(kind==='coffee')return;
  for(let i=0;i<3;i++)for(let k=0;k<5-i;k++){
   const yy=y+.029*k;
   turn(-1.21+i*.344,-.123,[[yy,0],[yy,.109,'graphite'],[yy+.031,.148,'enamel'],[yy+.036,.138,'down'],[yy+.031,0,'enamel']],16);
  }
  box(1.345,.053,.631,1.632,y+.029,.034,timber,.012);
  for(const j of [-1,0,1])for(const a of [-1,1]){
   const geo=new T.SphereGeometry(.137,12,7);geo.scale(1.22,.66,.817);geo.translate(1.632+j*.393,y+.117,.036+.136*a);geo.computeBoundingBox();
   appendRange(dst,geo,0,geo.index.count,look,'ochre',geo.boundingBox);geo.dispose();
  }
  for(const a of [-1,1])for(const b of [-1,1])box(.018,.387,.018,1.632+a*.645,y+.238,.034+b*.29,metal);
  box(1.368,.037,.654,1.632,y+.437,.034,metal,.006);
  box(1.302,.018,.58,1.632,y+.412,.034,'opal');
  box(.981,.109,.635,-2.296,y+.063,.034,'graphite',.021);
  box(.932,.51,.332,-2.296,y+.35,.176,'stainless',.025);
  box(.99,.20,.655,-2.296,y+.592,.042,metal,.021);
  box(.922,.122,.021,-2.296,y+.59,-.292,'graphite',.008);
  for(const j of [-1,0,1]){
   const x=-2.296+j*.284;
   box(.114,.113,.127,x,y+.455,-.136,metal,.019);
   box(.096,.025,.026,x,y+.597,-.312,'opal');
   cup(x,y+.12,-.153);cup(x,y+.696,-.142);
  }
 }
}
