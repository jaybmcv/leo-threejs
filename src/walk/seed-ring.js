import * as T from 'three';
import {paint,fonts} from '../album.js';
import {fixtureStops} from './album-kit.js';
import {roomKeys} from './light-sources.js';

const plate=[816,1863,762,146],tag=[1593,1863,387,146];
export function nurseryLabels(g){
 g.save();
 function badge(uv,id,c,sz){
  const [l,t,w,h]=uv;
  g.fillStyle=paint[c];g.fillRect(...uv);
  g.fillStyle=paint.chalk;g.font='800 '+sz+'px '+fonts.title;
  g.textAlign='center';g.textBaseline='middle';g.fillText(id,l+w*.5,t+h*.52,w-53);
 }
 badge(plate,'GERMINATION','ink',93);
 badge(tag,'TRAY 03','pine',75);
 g.restore();
}

// A travelling test rack. The baskets hang level on their trunnions.
// The empty jaw below the valve is the loading position. From the fig
// side the feed divides, leaving the side of the chain guard visible.
export function seedRing({pipe,box,label,add},cast,colliders,room){
 const X=room.x-20.615,Z=room.z-3.24,Y=1.449,R=.916;
 const [sx,sz]=roomKeys.grow.ray;
 const at=(x,y,z)=>[X+x,y,Z+z];
 const vec=Math.PI/2;
 const beam=(p,q,r,c)=>pipe(at(...p),at(...q),r,c);
 const face=(x,y,z,...args)=>box(...at(x,y,z),...args);
 const fit=(x,y,z,w,h,d,t,b=0)=>face(x,y,z,w,h,d,t,b,true);
 const point=(a,r)=>[Y+Math.sin(a)*r,Math.cos(a)*r];
 const shadow=([u,y,v])=>[X+u+sx*y,Z+v+sz*y];
 const ring=(x,ri,ro,t,c,n=44)=>{
  const shape=[[ri,-t/2],[ro,-t/2],[ro,t/2],[ri,t/2],[ri,-t/2]];
  add(new T.LatheGeometry(shape.map(p=>new T.Vector2(...p)),n).rotateZ(vec),X+x,Y,Z,c);
 };
 const stamp=(theta,r,x)=>shadow([x,...point(theta,r)]);
 // Floor shoes and the removable bath, with a lip over the drain.
 fit(0,.095,0,1.047,.174,2.258,'ink',.059);
 fit(.031,.277,0,.891,.294,2.124,'pine',.044);
 fit(0,.425,0,1.012,.095,2.17,'ocean',.034);
 for(const d of [-1,1]){
  fit(0,.279,d*.784,.966,.218,.422,'ink',.019);
  beam([-.457,.279,d*.784],[-.494,.279,d*.784],.059,'teal');
  face(-.498,.287,d*.784,.015,.077,.018,'chalk');
  fit(.323,1.007,d*.232,.158,1.224,.139,'key',.023);
  cast.block(X+.323,Z+d*.232,.158,.139,1.627);
 }
 label(plate,...at(-.42,.272,.041),.941,.185,-vec);
 cast.block(X,Z,1.042,2.222,.448);

 // One mechanical rail with six pins, a keeper and a loading gate.
 ring(.109,.791,1.022,.163,'ink');
 ring(-.002,.844,.976,.088,'ocean');
 ring(.197,.839,.921,.023,'sky');
 ring(-.052,.982,1.013,.034,'teal');
 const station=(i,r)=>point((i+.5)*(Math.PI/3),r);
 for(let i=0;i<36;i++){
  const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
  cast.print([stamp(a,.791,.14),stamp(a,1.023,.14),stamp(b,1.023,.14),stamp(b,.791,.14)]);
 }
 for(let i=0;i<3;i++){
  const a=i*(Math.PI*2/3)+.156;
  const rotation=new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),-a);
  face(.148,...point(a,.461),.137,.106,.865,'key',.016,true,rotation);
  const tip=point(a,.877);
  beam([.024,...tip],[.28,...tip],.068,'oak');
  const strip=(r,h)=>shadow([.148,Y+Math.sin(a)*r+Math.cos(a)*h,Math.cos(a)*r-Math.sin(a)*h]);
  cast.print([strip(.1,-.05),strip(.881,-.05),strip(.881,.05),strip(.1,.05)]);
 }
 beam([-.192,Y,0],[.462,Y,0],.22,'key');
 beam([-.196,Y,0],[-.246,Y,0],.183,'teal');
 beam([-.248,Y,0],[-.263,Y,0],.113,'ink');
 // Folding crank latched against the face of the axle.
 fit(-.277,Y,.042,.043,.072,.259,'sky',.016,true);
 beam([-.257,Y,.149],[-.329,Y,.149],.048,'ink');
 beam([-.322,Y,.149],[-.416,Y,.149],.034,'orange');
 beam([-.416,Y,.149],[-.432,Y,.149],.037,'clay');
 cast.block(X+.123,Z,.693,.391,Y+.204,Y-.202);
 // A quick-disconnect on the rear leg feeds the bath from above.
 const pipeY=2.984;
 beam([.406,1.431,0],[.406,pipeY,0],.068,'pine');
 beam([-.06,pipeY,0],[.42,pipeY,0],.069,'pine');
 for(const h of [1.743,2.399,2.927])beam([.406,h,0],[.406,h+.112,0],.102,'ink');
 cast.block(X+.406,Z,.132,.132,pipeY,Y);

 // Narrow to broad. The cotyledons face up. The larger leaves fold
 // outward over the cup, with a pale vein along one side of the fold.
 const plant=(y,z,stage)=>{
  const sizes=[.141,.204,.262,.324,.398];
  const pairs=[['shoot','leaf'],['leaf','mint'],['shoot','mint']];
  // Direction, reach, lift and twist vary by tray. Lower leaves
  // droop over the rim, while the upper fans open to the lamp.
  const h=sizes[stage],x=-.295;
  for(let j=0;j<stage+2;j++){
   const side=(j%2)*2-1;
   const scale=[.96,.88,1,.79,.93,.68][j];
   const length=h*scale,tilt=[1.37,1.02,.768,.412,.18,.742][j]+(stage===3?.16:0);
   const twist=.032*(2-j)+.074*side;
   const dz=side*length*Math.sin(tilt),dy=length*Math.cos(tilt)+.061;
   const center=[x+twist*.5,y+dy*.52+length*.255,z+dz*.496];
   const span=length*(.101+.021*stage);
   const geometry=new T.BufferGeometry();
   const verts=[];
   for(const [a,k] of [[0,0],[.36,.87],[.6,1],[.81,.681],[1,0]]){
    const u=x+twist*a,v=y+dy*a+length*1.07*a*(1-a);
    const spread=dz*a+dy*a*(1-a)*side*.23;
    for(const side of [-1,0,1]){
     verts.push(u+Math.abs(side)*k*span*.56,v-dz*k*side*span/length,z+spread+dy*k*side*span/length);
    }
   }
   geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
   for(const s of [0,1]){
    const indices=[];
    for(let a=s;a<=s+9;a+=3)indices.push(a,a+1,a+3,a+1,a+4,a+3,a+3,a+1,a,a+3,a+4,a+1);
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    add(geometry,X,0,Z,s?pairs[Math.floor(j/2)][(j+stage)%2]:(stage>1?'pine':'leaf'));
   }
   // One shape per blade at the actual tip and root of this cutting.
   const mid=shadow(center);
   cast.print([shadow([x,y,z]),[mid[0]+span,mid[1]],shadow([x+twist,y+dy,z+dz]),[mid[0]-span,mid[1]]]);
  }
 };

 const basket=(i,stage)=>{
  const [y,z]=station(i,R);
  const x=-.297;
  beam([.066,y,z],[-.218,y,z],.049,'key');
  beam([-.081,y,z],[-.114,y,z],.112,'oak');
  fit(-.188,y,z,.114,.229,.071,'ocean',.024);
  if(stage===null){
   // Just a bent spring on the open peg by the valve.
   fit(-.259,y-.081,z,.157,.063,.156,'ochre',.018);
   beam([-.339,y-.088,z],[-.339,y+.018,z],.032,'ink');
   cast.block(X-.183,Z+z,.338,.132,y+.082,y-.128);
   return;
  }
  const height=i===4?.093:.201;
  const collar=(r,b,h,c)=>add(new T.CylinderGeometry(r,b,h,12),...at(x,y+h/2,z),c);
  add(new T.CylinderGeometry(.164,.123,height,12),...at(x,y-height/2+.059,z),stage===2?'oak':'chalk');
  // A detachable dark shoe sits below the ceramic cup.
  add(new T.CylinderGeometry(.135,.115,.032,12),...at(x,y-height+.059,z),'ocean');
  collar(.186,.179,.064,'pine');
  collar(.147,.131,.071,'ink');
  beam([x-.174,y+.012,z],[x-.202,y+.012,z],.035,'ocean');
  if(stage===2){
   fit(x-.195,y-.069,z,.038,.112,.282,'pine',.013);
   label(tag,...at(x-.218,y-.069,z),.275,.106,-vec);
  }
  plant(y+.061,z,stage);
  cast.block(X+x,Z+z,.358,.357,y+.064,y-height+.057);
 };
 basket(1,null);
 for(const [i,stage] of [[0,3],[2,4],[3,1],[4,0],[5,2]])basket(i,stage);
 fixtureStops(colliders,'Seed_bath',[[X,room.y,Z]]);
 fixtureStops(colliders,'Seed_hub',[[X-.063,room.y+.461,Z]]);
 fixtureStops(colliders,'Seed_crown',[[X+.009,room.y+2.059,Z]]);
 fixtureStops(colliders,'Seed_takeoff',[[X+.407,room.y+2.466,Z]]);
}
