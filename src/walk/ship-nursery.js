import * as T from 'three';

export const nursery={
 P4_rack_back:'storage',P4_rack_post:'frame',P4_rack_shelf:'shelf',P4_supply_crate:'linen',
 P4_family_cot:'cradle',P4_cot_mattress:'cotPad',P4_cot_rail_post:'post',P4_cot_top_rail:'rail',
 P4_counter_body:'reception',P4_counter_front_strip:'band',P4_counter_top:'receptionTop'
};

const sides=[-1,1],pi=Math.PI;
// Every element is attached to the original bed or counter instance. The
// mobile is high enough to read over the standing screen from the entrance.
function mobiles(p){
 const {solid,edge,roll,link}=p;
 const V=T.Vector3;
 function felt(shape,x,y,z,k,turn=0){
  const g=new T.ExtrudeGeometry(shape,{depth:.024,bevelEnabled:true,bevelThickness:.009,bevelSize:.006,bevelSegments:2,curveSegments:14});
  solid(g.translate(0,0,-.012).rotateY(turn).translate(x,y,z),k);
 }
 function bead(x,y,z,r,k){
  solid(new T.SphereGeometry(r,10,6).translate(x,y,z),k);
 }
 function string(x,y,z,a,b,c,r=.004){
  link([x,y,z],[a,b,c],r,'brass');
 }
 function star(x,y,z,r,k,rot){
  const shape=new T.Shape();
  for(let j=0;j<10;j++){
   const a=rot+j*pi/5,w=j%2?r*.54:r;
   shape[j?'lineTo':'moveTo'](Math.sin(a)*w,Math.cos(a)*w);
  }
  shape.closePath();felt(shape,x,y,z,k,rot);
 }
 function cloud(x,y,z,size){
  const shape=new T.Shape();
  const q=(...args)=>shape.bezierCurveTo(...args.map(v=>v*size));
  shape.moveTo(-.16*size,-.055*size);
  q(-.279,-.035,-.238,.108,-.115,.082);
  q(-.062,.218,.095,.174,.116,.075);
  q(.228,.117,.277,-.038,.165,-.055);
  q(.094,-.065,-.076,-.064,-.16,-.055);
  felt(shape,x,y,z,'creamCloth',x<0?.28:-.38);
 }
 // A shallow oval hoop in two laminations, three actual suspension cables.
 const pt=t=>new V(Math.cos(t)*.93,2.341,Math.sin(t)*.441);
 const arc=Array.from({length:48},(_,i)=>pt(i*pi/24));
 roll(0,3.001,0,.134,.151,'oak','y',.159,24);
 roll(0,2.929,0,.118,.034,'brass','y',.13,24);
 roll(0,2.806,0,.023,.236,'brass');
 bead(0,2.702,0,.058,'oak');
 for(let i=0;i<3;i++)string(0,2.702,0,...pt(i*2*pi/3-.35).toArray(),.006);
 edge(arc,.028,'oak',true);
 edge(arc.map(v=>v.clone().add(new V(0,-.027,0))),.009,'brass',true);
 // The inner arc ends at the same two tips as the outer arc.
 const moon=new T.Shape();
 moon.moveTo(.108,.265);
 moon.bezierCurveTo(-.304,.295,-.346,-.195,-.052,-.25);
 moon.bezierCurveTo(.082,-.281,.189,-.195,.214,-.093);
 moon.bezierCurveTo(.001,-.208,-.146,.122,.108,.265);
 felt(moon,0,1.906,.01,'ochre',-.13);
 string(0,2.702,0,0,2.09,.01);
 bead(0,2.383,0,.061,'clay');bead(0,2.254,0,.035,'sage');
 for(let i=0;i<10;i++){
  const t=i*pi/5,{x,z}=pt(t),h=[1.725,2.014,1.587,1.947,1.664,2.05,1.628,1.977,1.65,2.073][i];
  const puff=i===0||i===3||i===6;
  const size=.078+(i%4)*.015;
  string(x,2.341,z,x,h+.016,z);
  bead(x,2.242,z,.026,i%2?'brass':'clay');
  if(h<1.9)bead(x,1.999,z,.043,i%2?'sage':'paper');
  if(puff)cloud(x,h,z,i===3?.75:1);
  else star(x,h,z,size,['clay','sage','ochre','brass'][i%4],.36*Math.sin(i*5));
 }
}

export function familyRoom(p,key){
 const {box,pad,roll,lathe,solid}=p;
 if(key==='cradle'){
  box(0,.228,0,1.102,.24,.715,'oak',.047);
  box(0,.351,0,1.11,.046,.721,'creamCloth',.022);
  box(0,.10,0,1.067,.037,.688,'sage',.017);
  box(0,-.261,0,.995,.078,.639,'oak',.032);
  for(const s of sides){
   box(s*.505,.554,0,.066,.522,.627,'oak',.031);
   box(s*.538,.581,0,.025,.377,.51,'creamCloth',.012);
   box(0,.223,.356*s,.841,.143,.021,'enamel',.009);
   box(0,.224,.376*s,.239,.025,.037,'brass',.012);
   for(const t of sides){
    roll(s*.438,-.083,t*.267,.035,.381,'aluminium');
    roll(s*.438,-.316,t*.267,.052,.058,'softblack','z');
    roll(s*.438,-.316,t*.267,.034,.066,'brass','z');
   }
   for(let i=-5;i<=5;i++)roll(i*.082,.619,.30*s,.011,.481,'oak','y',.011,7);
  }
  mobiles(p);
 }else if(key==='cotPad'){
  pad(0,0,0,.949,.078,.562,'creamCloth');
  pad(-.259,.035,0,.32,.031,.562,'sage');
  for(const t of [-.334,-.308])box(t,.051,0,.009,.006,.522,'paper');
 }else if(key==='post'){
  roll(0,0,0,.026,.463,'oak');
  roll(0,.21,0,.029,.053,'brass');
 }else if(key==='rail'){
  box(0,0,0,1.066,.057,.067,'oak',.027);
 }else if(key==='reception'){
  box(0,0,0,3.891,.875,.919,'clay',.056);
  box(0,-.382,0,3.926,.109,.934,'walnut',.024);
  box(0,-.319,0,3.939,.023,.943,'brass',.011);
  for(let i=-2;i<=2;i++){
   const x=i*.761;
   box(x,.039,0,.745,.666,.975,'oak',.033);
   box(x,-.061,-.491,.682,.381,.031,'creamCloth',.015);
   box(x,.019,-.519,.184,.029,.055,'brass',.011);
   box(x,.019,.495,.685,.572,.021,'sage',.009);
   for(let j=-3;j<=3;j++)box(x+j*.083,.021,.509,.028,.512,.016,'juniper',.008);
  }
 }else if(key==='band'){
  box(0,0,0,3.928,.117,.04,'clay',.015);
  box(0,0,-.019,3.883,.019,.011,'brass');
 }else if(key==='receptionTop'){
  box(0,-.028,0,4.115,.04,1.105,'oak',.018);
  box(0,.009,0,4.127,.063,1.115,'enamel',.029);
  box(0,.023,0,3.83,.044,.973,'alabaster',.021);
  // Folded receiving blankets in a slatted tray.
  const x=1.421;
  box(x,.073,0,.802,.042,.682,'oak',.019);
  for(const s of sides)box(x+.385*s,.127,0,.025,.117,.686,'oak',.011);
  for(let i=0;i<3;i++){
   pad(x,.152+i*.104,0,.689,.116,.534,['sage','creamCloth','clay'][i]);
   box(x,.143+i*.104,.267,.127,.043,.009,'paper');
  }
  for(const a of [-.471,.309]){
   box(a,.061,.077,.507,.032,.416,'juniper',.012);
   box(a,.084,.077,.46,.019,.38,'paper',.007);
   box(a,.097,.077,.37,.009,.334,'folio');
   roll(a-.208,.101,.009,.012,.222,'brass','z');
  }
  lathe(-1.51,.043,.012,[[0,0],[.138,0],[.165,.05],[.14,.212],[.113,.235],[0,.235]],'clay');
  for(let i=0;i<14;i++){
   const a=i*2.4;
   solid(new T.SphereGeometry(1,8,5).scale(.044,.024,.158).rotateX(-.28-(i%5)*.21).rotateY(a).translate(-1.51+.092*Math.sin(a),.34+i*.009,.012+.092*Math.cos(a)),'cropOuter');
  }
 }
}
