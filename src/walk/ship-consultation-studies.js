import * as T from 'three';

// Sculptural teaching models on weighted turntables. All dimensions are local
// to the desktop. The brass supports meet the hidden side of each cutaway.
const V=T.Vector3,pi=Math.PI;

function globe(p,x,y,z,rx,ry,rz,key,a=0){
 p.solid(new T.SphereGeometry(1,16,10).scale(rx,ry,rz).rotateZ(a).translate(x,y,z),key);
}
function eye(p,x){
 const {roll,solid,link}=p;
 link([x,.1,.02],[x,.362,.02],.023,'brass');
 globe(p,x,.412,.01,.235,.235,.235,'alabaster');
 roll(x,.412,-.202,.121,.032,'deepTeal','z',.128,28);
 roll(x,.412,-.223,.107,.016,'cobalt','z',.107,28);
 for(let j=0;j<20;j++){
  const a=pi*.1*j;
  link([x+Math.cos(a)*.062,.412+Math.sin(a)*.062,-.232],[x+Math.cos(a)*.102,.412+Math.sin(a)*.102,-.232],.004,'sage',5);
 }
 globe(p,x,.412,-.237,.063,.063,.013,'blackglass');
 globe(p,x+.031,.447,-.249,.011,.011,.005,'opal');
 solid(new T.TorusGeometry(.127,.008,6,28).translate(x,.412,-.215),'petrol');
 for(let i=0;i<3;i++){
  const a=(i-1)*.26;
  p.edge([new V(x-.18,.524+a*.29,-.06),new V(x-.171,.484+a*.317,-.145),
   new V(x-.127,.457+a*.339,-.186)],.004,'clay');
 }
}
function heart(p,x){
 const {link,edge}=p;
 link([x,.107,.025],[x,.422,.025],.021,'brass');
 globe(p,x-.052,.363,.022,.156,.233,.148,'red',-.44);
 globe(p,x+.033,.372,-.033,.124,.196,.121,'claret',-.41);
 globe(p,x-.111,.467,-.042,.096,.088,.107,'clay');
 const vein=(pts,r,mat)=>edge(pts.map(([a,y,z])=>new V(x+a,y,z)),r,mat);
 vein([[-.026,.435,.014],[.015,.624,.006],[-.116,.684,0],[-.16,.489,.015]],.045,'red');
 for(let j=0;j<3;j++){
  const tip=[x-.106+j*.048,.75-Math.abs(j-1)*.011,0];
  link([tip[0]+.02,.642,0],tip,.018,'clay');
  p.roll(tip[0],tip[1],0,.013,.003,'claret');
 }
 vein([[.144,.615,-.03],[.137,.501,-.04],[.039,.459,-.136],[-.045,.421,-.154]],.032,'cobalt');
 vein([[-.183,.594,-.053],[-.14,.544,-.069],[-.049,.529,-.107],[.006,.437,-.159]],.026,'ocean');
 vein([[.025,.464,-.15],[.011,.388,-.156],[.026,.298,-.145],[.09,.216,-.112]],.009,'brass');
 vein([[.008,.427,-.155],[-.098,.412,-.147],[-.158,.367,-.12]],.009,'brass');
 vein([[-.033,.418,-.156],[-.055,.377,-.146],[-.039,.312,-.126]],.005,'ochre');
}
function ear(p,x){
 const {link,edge}=p;
 link([x,.11,.047],[x,.372,.047],.022,'brass');
 globe(p,x,.396,.046,.143,.211,.057,'clay',-.21);
 const fold=(pts,r,k)=>edge(pts.map(([a,y,z=0])=>new V(x+a,y,z)),r,k);
 fold([[.081,.268],[.127,.453],[.101,.592],[-.042,.64],[-.138,.568],[-.135,.437],[-.063,.302],[.004,.189],[.079,.228]],.046,'alabaster');
 fold([[-.026,.25,-.045],[-.086,.389,-.058],[-.035,.453,-.046],[-.079,.548,-.035]],.026,'ochre');
 fold([[-.029,.465,-.042],[.032,.543,-.036],[.082,.498,-.04]],.021,'creamCloth');
 globe(p,x+.031,.395,-.017,.057,.063,.018,'walnut');
 globe(p,x+.078,.35,-.043,.047,.061,.044,'alabaster');
}
function kinetic(p,x,key){
 const {box,roll,lathe,link,solid}=p;
 if(key==='weigh'){
  // Counterpoised scales with shallow spun pans.
  lathe(x,.113,0,[[.075,0],[.051,.047],[.022,.073],[.018,.427],[.043,.475],[0,.512]],'brass',12);
  link([x-.311,.536,0],[x+.311,.536,0],.018,'brass');
  for(const s of [-1,1]){
   const u=x+s*.233;
   for(let j=0;j<3;j++)link([u,.536,0],[u+.123*Math.sin(j*2.094),.281,.123*Math.cos(j*2.094)],.005,'brass',5);
   lathe(u,.235,0,[[0,0],[.078,.009],[.13,.043],[.126,.054],[.067,.021],[0,.019]],'aluminium',16);
  }
 }else if(key==='inventory'||key==='ledger'){
  const parts=key==='inventory';
  box(x,.132,.011,.635,.057,.46,'graphite',.018);
  for(let j=0;j<3;j++){
   const xx=x+.194*(j-1),c=['amber','cobalt','aluminium'][j];
   if(parts){
    roll(xx,.284,.029,.083,.247,c,'y',.083,12);
    for(const h of [.201,.369])roll(xx,h,.029,.089,.023,'nickel','y',.089,12);
    roll(xx,.415,.029,.069,.022,'graphite');
    roll(xx,.439,.029,.032,.032,'brass');
   }else{
    box(xx,.352,.015,.17,.381,.304,c,.016);
    box(xx,.352,-.14,.106,.212,.014,'manifest');
    roll(xx,.231,-.14,.023,.016,'graphite','z');
    box(xx,.54,.02,.146,.011,.269,'folio');
   }
  }
 }else{
  // An armillary desk ornament, and a turned archive stamp.
  roll(x,.198,0,.038,.186,'brass');globe(p,x,.384,0,.133,.133,.133,key==='rounds'?'petrol':'indigo');
  for(let i=0;i<3;i++)solid(new T.TorusGeometry(.181+i*.024,.009,6,32).rotateX(.89*i).rotateZ(.3+i*.32).translate(x,.384,0),i===1?'stainless':'brass');
 }
}
export function study(p,x,key){
 const {roll,box}=p;
 if(['heart','ear','eye'].includes(key)){
  roll(x,.084,0,.264,.052,'graphite','y',.257,24);
  roll(x,.112,0,.257,.014,'brass','y',.246,24);
  roll(x,.127,0,.226,.019,'deepTeal','y',.217,24);
  ({heart,ear,eye})[key](p,x);
 }else{
  box(x,.079,0,.723,.047,.53,'walnut',.02);
  box(x,.107,0,.685,.013,.505,'brass',.006);
  kinetic(p,x,key);
 }
}
