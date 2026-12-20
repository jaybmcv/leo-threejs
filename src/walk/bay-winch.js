import * as T from 'three';
import {fixtureStops} from './album-kit.js';
import {roomKeys,gantries} from './light-sources.js';

// Parked winch on the lower flange just inboard of the 4 m light.
// Positive X runs along the clear lane. Travelling wheels run across it.
export const winch={x:184+gantries[0]+5,z:-2.54};
export function sheaves({box,pipe,add},cast,colliders,deck){
 const {x,z}=winch;
 const forward=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,0,1),Math.PI/2);
 const lay=(x0,h,z0)=>[x+x0,h,z+z0];
 const plate=(a,b,c,w,h,d,col,r=0,line=false)=>box(...lay(a,b,c),w,h,d,col,r,line);
 const disc=(a,b,c,r,d,colour,n=24)=>add(new T.CylinderGeometry(r,r,d,n),...lay(a,b,c),colour,false,forward);
 const roller=184+gantries[0],next=roller+10;
 const travel=next-roller,mid=(roller+next)*.5;
 // The beam anchors one end. Jack plates on the deck above carry
 // the outboard stop, immediately before the high-voltage service pit.
 const feet=[];
 for(const s of [-1,1]){
  const v=z+s*.496;
  box(mid,6.486,v,travel,.354,.154,'ocean');
  box(mid,6.316,v,travel,.119,.244,'key',.026);
  box(mid,6.658,v,travel,.066,.227,'sky');
  cast.top(mid,v,travel,.221,6.34);
  box(next-.716,6.92,v,.214,.612,.219,'ocean');
  box(next-.716,7.223,v,.568,.138,.422,'sky');
  feet.push([mid,deck+6.25,v]);
  for(const a of [roller+.716,next-.716]){
   box(a,6.422,v,.305,.558,.355,'key',.033,true);
   box(a,6.26,v,.329,.111,.373,'ochre');
   cast.block(a,v,.305,.37,6.7,6.15);
  }
 }
 fixtureStops(colliders,'Bay_runner',feet);
 const radius=.633;
 // Carrier cheek plates, axle ends and the open slot for the cable.
 for(const s of [-1,1]){
  plate(s*.658,6.114,0,.174,.682,2.074,'ocean',.069,true);
  plate(s*.747,6.044,0,.033,.093,1.992,'sky');
  for(const t of [-1,1]){
   disc(s*.765,6.23,t*.716,.165,.092,'key',12);
   disc(s*.818,6.23,t*.716,.098,.032,'ochre',12);
   plate(s*.548,5.62,t*.625,.183,.664,.272,'key',.031);
  }
 }
 // The two big end bells bracket an exposed ribbed drum. A recessed
 // hexagonal boss and three retained bolts make the direction readable.
 disc(0,5.43,0,.48,.937,'sky');
 for(let j=-3;j<=3;j++)disc(j*.119,5.43,0,.519,.083,j===2?'teal':'key',16);
 for(const s of [-1,1]){
  disc(s*.612,5.43,0,radius,.332,'key');
  disc(s*.79,5.43,0,.578,.071,'ocean');
  disc(s*.836,5.43,0,.466,.041,'ochre');
  disc(s*.86,5.43,0,.362,.039,'key');
  disc(s*.905,5.43,0,.233,.096,'sky',6);
  disc(s*.954,5.43,0,.145,.037,'ink',6);
  for(let j=0;j<3;j++){
   const a=j*Math.PI*2/3;
   disc(s*.897,5.43+.298*Math.cos(a),.298*Math.sin(a),.039,.086,'paper',6);
  }
  plate(s*.35,5.505,.729,.137,1.102,.193,'ink',.036,true);
 }
 plate(0,5.33,-.839,1.436,.634,.549,'key',.062,true);
 plate(0,5.394,-1.124,1.155,.223,.064,'sky',.015);
 for(let j=-2;j<=2;j++)plate(j*.185,5.39,-1.17,.074,.197,.052,'key');
 // A twin fall and a short return hook with a shut keeper. Both
 // cross plates are supported by the falls, not hung in free air.
 for(const s of [-1,1]){
  pipe(lay(0,5.416,.446*s),lay(0,4.437,.235*s),.044,'ink');
  plate(0,4.576,.262*s,.315,.302,.167,'ocean',.039);
 }
 plate(0,4.363,0,.525,.411,.823,'key',.063,true);
 plate(-.269,4.386,0,.025,.256,.76,'ochre',0,true);
 plate(-.294,4.388,0,.029,.186,.212,'key');
 plate(.269,4.38,0,.025,.135,.751,'teal');
 pipe(lay(0,4.22,0),lay(0,4.03,0),.121,'sky');
 const path=new T.CatmullRomCurve3([[4.145,0],[3.943,0],[3.79,.166],[3.636,.149],[3.537,.008],[3.61,-.18],[3.782,-.219]]
  .map(([h,d])=>new T.Vector3(0,h,d)));
 add(new T.TubeGeometry(path,16,.081,8,false),x,0,z,'key');
 pipe(lay(0,3.792,-.223),lay(0,3.96,-.017),.043,'orange');
 // Silhouette projected from the same high lamps as the other gantries.
 const [dx,dz]=roomKeys.bay.ray;
 const section=a=>Array.from({length:24},(_,j)=>{
  const f=j*Math.PI/12,y=5.43+radius*Math.sin(f);
  return [x+a+dx*y,z+radius*Math.cos(f)+dz*y];
 });
 cast.block(x,z,1.49,2.08,6.281,5.822);
 cast.block(x,z-.845,1.43,.557,5.69,5.02);
 cast.block(x,z,1.23,1.023,5.92,4.96);
 for(const s of [-1,1])cast.print(section(s*.699));
 cast.block(x,z,.525,.823,4.55,4.15);
 cast.block(x,z,.142,.21,4.15,3.56);
 fixtureStops(colliders,'Bay_windlass',[[x,deck+4.765,z-.14]]);
 fixtureStops(colliders,'Bay_hoist',[[x,deck+3.453,z]]);
}
