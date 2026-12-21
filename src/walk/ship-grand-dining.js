import {carryPlace,communalRow,supperCount,across} from '../plan/dining-places.js';
import * as T from 'three';
import {guard} from './dining-light.js';
import {bucket,boundsFor,finishBucket} from './ship-fixture-geometry.js';
import {parts,fanChair} from './ship-salon-joinery.js';

// Deck 16 is table service. Keep its own buffet layout, stemware, porcelain
// and silver in position. All four chairs orbit the authored table origin.
const originals=new Set(['Seat','Back','Leg','Polish_tailored_seam','Table_leg','Table_leaf','Bay_screen','Shared_table','Refined_table_linen','Refined_dining_chairs','Refined_pendant_lights','Refined_pendant_lights_glass','Refined_candle_glow']);
const skin='claret';
function buffetCards(factory){
 const c=factory?.()||document.createElement('canvas');c.width=1152;c.height=864;
 const g=c.getContext('2d');
 const cards=[['01','Garden','Citrus  /  basil  /  fennel'],['02','Bakery','Sourdough  /  rye  /  brioche'],['03','Dessert','Cacao  /  vanilla  /  cherry']];
 cards.forEach(([number,heading,ingredients],i)=>{
  g.save();g.translate(0,i*288);g.fillStyle='#152d31';g.fillRect(0,0,1152,288);
  g.lineWidth=3;g.strokeStyle='#caac76';g.strokeRect(16,16,1120,256);
  g.fillStyle='#ddb375';g.font='600 37px "Segoe UI",sans-serif';g.fillText('D I N I N G     /     '+number,58,77);
  g.fillStyle='#fff0d2';g.font='bold 97px Georgia,serif';g.fillText(heading,54,179);
  g.fillStyle='#e6dbc3';g.font='500 34px "Segoe UI",sans-serif';g.fillText(ingredients,58,235);
  g.translate(953,146);g.strokeStyle='#e7c98e';g.lineWidth=4;
  g.beginPath();g.arc(0,0,99,0,2*Math.PI);g.stroke();
  if(i===0){
   for(let j=0;j<9;j++){
    g.rotate(Math.PI*2/9);g.beginPath();g.moveTo(-5,-7);g.lineTo(-25,-68);g.quadraticCurveTo(0,-78,25,-68);g.lineTo(5,-7);g.stroke();
   }
  }else if(i===1){
   g.rotate(-.69);g.beginPath();g.ellipse(0,0,81,41,0,0,Math.PI*2);g.stroke();
   for(let a=-40;a<60;a+=27){g.beginPath();g.moveTo(a-8,-21);g.quadraticCurveTo(a-10,0,a+9,21);g.stroke();}
  }else{
   for(const s of [-1,1]){
    g.beginPath();g.arc(34*s,32,28,0,Math.PI*2);g.stroke();
    g.beginPath();g.moveTo(34*s,4);g.quadraticCurveTo(12*s,-33,7,-58);g.stroke();
   }
   g.beginPath();g.ellipse(32,-52,26,10,.4,0,Math.PI*2);g.stroke();
  }
  g.restore();
 });
 const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 return new T.MeshBasicMaterial({map,toneMapped:false});
}
// The two stiles support an open arch below the grip. The sitter's
// tail reaches past the back of the chair and moves as they settle.
// Put the pocket on the left stile so even a full slip stays clear.
function carryChair(){
 const {d,box,solid,swatch}=parts();
 // The timber swatch has a few pale grain strokes which cross the
 // enamel threshold. Take one chip for the entire steam-bent frame.
 const wood=swatch('walnut'),cloth=swatch('claret'),binding=swatch('midnight');
 const grip=(w,h)=>{
  const r=h/2,l=w/2-r,y=1.027,s=new T.Shape();
  s.moveTo(-l,y-r);s.lineTo(l,y-r);
  s.absarc(l,y,r,-Math.PI/2,Math.PI/2,false);
  s.lineTo(-l,y+r);s.absarc(-l,y,r,Math.PI/2,Math.PI*1.5,false);
  return s;
 };
 const plate=(shape,z,depth,k)=>solid(new T.ExtrudeGeometry(shape,{
  depth,curveSegments:5,bevelEnabled:false
 }).translate(0,0,z),k);
 const back=new T.Shape();
 back.moveTo(-.34,.459);back.lineTo(-.34,1.014);
 back.quadraticCurveTo(-.34,1.124,-.212,1.124);
 back.lineTo(.212,1.124);back.quadraticCurveTo(.34,1.124,.34,1.014);
 back.lineTo(.34,.459);back.lineTo(.166,.459);back.lineTo(.166,.824);
 back.bezierCurveTo(.166,.963,-.166,.963,-.166,.824);
 back.lineTo(-.166,.459);back.closePath();
 // Mortise both faces of the grip. A protruding metal skin catches
 // the light as a broken half-pixel hook from the door.
 const aperture=()=>grip(.303,.126);
 back.holes.push(aperture());plate(back,.271,.074,wood);
 const lip=aperture();lip.holes.push(grip(.235,.077));
 plate(lip,.271,.074,'brass');
 // Pressed leather, folded in at the corners and held by four buttons.
 const pouch=new T.Shape();
 pouch.moveTo(-.333,.684);pouch.lineTo(-.163,.684);
 pouch.lineTo(-.163,.909);pouch.lineTo(-.177,.909);
 pouch.quadraticCurveTo(-.2,.878,-.247,.878);
 pouch.lineTo(-.32,.878);pouch.lineTo(-.333,.909);pouch.closePath();
 plate(pouch,.377,.018,binding);
 for(const s of [-1,1]){
  box(s*.252,.759,.266,.158,.346,.104,cloth,.041);
  const u=-.248+s*.086;
  box(u,.79,.372,.023,.249,.064,'brass',.005);
  for(const y of [.699,.87]){
   solid(new T.CylinderGeometry(.009,.009,.012,8).rotateX(Math.PI/2).translate(u,y,.408),'dark');
  }
  box(s*.255,.045,-.005,.052,.064,.588,wood,.014);
  box(s*.255,.21,-.276,.053,.4,.062,binding,.013);
  box(s*.255,.284,.27,.053,.547,.062,binding,.013);
  box(s*.255,.334,.289,.062,.07,.087,'brass',.012);
  box(s*.255,.339,-.276,.062,.073,.075,'brass',.012);
 }
 box(0,.409,-.01,.66,.086,.649,wood,.031);
 box(0,.451,-.01,.639,.024,.61,'brass',.009);
 box(0,.504,-.033,.635,.1,.602,cloth,.047);
 return d;
}

function linenTable(joined=false){
 const {d,lamps,solid,box,lathe,sweep,edge,swatch}=parts();
 // The top matches the native table settings at 852 mm. Each folded corner
 // flares out slightly and hangs lower than the hem along the straight edge.
 const top=.852;
 // Keep the two supports and the leaf on the same timber chip as
 // the carry chairs. A full-width grain sample breaks into copper
 // flecks on the narrow end visible through the open chair back.
 const wood=swatch('walnut');
 for(const s of [-1,1]){
  box(s*1.289,.382,0,.143,.736,.931,wood,.023);
  box(s*1.289,.04,0,.194,.058,1.01,'brass',.013);
 }
 if(joined){
  // Square ends take the loose leaves. No dropped fabric between
  // sections. Two fixing clips lock into the near and far rails.
  box(0,.809,0,3.4,.084,1.531,wood,.009);
  for(const s of [-1,1]){
   box(0,.779,s*.76,3.4,.034,.035,'brass',.004);
   for(const k of [-1,1]){
    box(k*1.506,.764,s*.778,.235,.107,.036,'midnight',.009);
    box(k*1.531,.784,s*.8,.134,.026,.013,'brass');
   }
  }
  for(const x of [-1,1])for(const z of [-1,1])
   box(x,.851,z*.431,.792,.002,.585,'down');
 }else{
  // Box pleats. The narrow return between the turned faces tucks
  // under the longer point. Keep each panel the same colour right
  // to the seam, even on the window tables turned through 90 degrees.
  const plain=swatch('damask',.25,.25),face=swatch('damask',.75,.25);
  const tuck=swatch('damask',.25,.75),trim=swatch('damask',.75,.75);
  box(0,.799,0,3.452,.102,1.545,swatch('down'),.012);
  const corners=[];
  for(const [x,z] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
   const start=Math.atan2(z,x)-Math.PI/4;
   // Quarter turn, flare, extra drop, colour on the following panel
   const pleat=[[0,0,0,plain],[.16,.048,.057,plain],[.31,.111,.123,face],
    [.43,.14,.143,tuck],[.54,.072,.115,tuck],[.66,.128,.132,face],
    [.81,.06,.076,plain],[1,0,0,plain]];
   for(const [turn,flare,tail,colour] of pleat){
    const a=start+turn*Math.PI*.5;
    corners.push({x:1.69*x,z:.735*z,nx:Math.cos(a),nz:Math.sin(a),flare,tail,colour});
   }
  }
  corners.push(corners[0]);
  const folds=[[0,0],[.018,.026],[.026,.08],[.047,.54],[.07,.85],[.071,.884],[.08,1]]
   .map(([advance,drop])=>corners.map(({x,z,nx,nz,flare,tail})=>{
    const r=.035+advance+flare*drop;
    return new T.Vector3(x+nx*r,top-(.302+tail)*drop,z+nz*r);
   }));
  // Cut the darker facing with the cloth so it follows the full
  // lower edge without two overlapping surfaces on the corners.
  sweep(folds.slice(0,2).reverse(),swatch('down'));
  sweep(folds.slice(4,6).reverse(),trim);
  for(let i=0,j;i<corners.length-1;i=j){
   j=i+1;
   while(j<corners.length-1&&corners[j].colour===corners[i].colour)j++;
   const panel=row=>row.slice(i,j+1);
   sweep(folds.slice(1,5).reverse().map(panel),corners[i].colour);
   sweep(folds.slice(5).reverse().map(panel),corners[i].colour);
  }
 }
 box(0,.853,0,.535,.01,1.579,skin);
 for(const s of [-1,1]){
  box(.247*s,.86,0,.006,.003,1.573,'brass');
  const flap=[[.787,.857],[.798,.841],[.817,.688],[.841,.586],[.851,.549],[.851,.53]].map(([z,y])=>[new T.Vector3(-s*.267,y,s*z),new T.Vector3(s*.267,y,s*z)]);
  sweep(flap,skin);
  for(const x of [-.249,.249])edge(flap.map(r=>new T.Vector3(x,r[0].y,r[0].z+s*.003)),.0038,'brass');
 }
 lathe(0,.856,0,[[.001,0],[.11,0],[.122,.008],[.114,.025],[.057,.034],[.053,.209],[.10,.22],[.11,.24]],'brass');
 lathe(0,.856,0,[[0,.218],[.161,.218],[.159,.248],[.144,.295],[.107,.338],[.052,.36],[0,.364]],'lit');
 lathe(.088,.858,.24,[[0,0],[.05,0],[.075,.038],[.076,.096],[.031,.147],[.031,.18],[0,.18]],'brass',18);
 const stem=[new T.Vector3(.088,1.031,.24),new T.Vector3(.098,1.124,.236),new T.Vector3(.179,1.212,.233),new T.Vector3(.197,1.285,.23)];
 edge(stem,.005,'cropOuter');
 for(let j=0;j<5;j++)solid(new T.SphereGeometry(1,10,6).scale(.032,.056,.014).translate(0,.039,0).rotateZ(j*1.257).rotateY(-.6).translate(.197,1.285,.23),skin);
 solid(new T.SphereGeometry(.016,8,5).translate(.19,1.286,.24),'ochre');
 // Keep this instance about the table. The overhead set belongs to
 // the ceiling, including the glass and the stem of each pendant.
 return [d,lamps];
}
function serviceBar(){
 const {d,lamps,box}=parts();
 box(0,.49,0,38.97,.90,1.118,'claret',.056);
 box(0,.047,0,38.93,.076,1.108,'brass',.022);
 // A single fold of pressed metal. Stretching the old marble tile over
 // 39 m put sand, cream and broken brown streaks along the same lip.
 box(0,.939,0,39.112,.079,1.251,'aluminium',.022);
 for(const sign of [-1,1]){
  box(0,.84,sign*.565,38.911,.051,.034,'brass',.009);
  box(0,.131,sign*.56,38.911,.021,.037,'brass');
  // Access doors behind each pair of pans. The fittings sit below
  // the overhang. Leave the knee space at the centre clear of handles.
  for(const x of [-15,-5,5,15]){
   for(const s of [-1,1]){
    box(x+s*1.098,.48,sign*.558,.042,.662,.032,'brass');
    box(x+s*.313,.689,sign*.572,.415,.048,.043,'brass',.009);
    for(const y of [.318,.692])box(x+s*1.008,y,sign*.572,.124,.053,.049,'nickel');
   }
   box(x,.48,sign*.558,.022,.67,.028,'midnight');
  }
 }
 // Span the full serving run, with a deeper crown over the three menus.
 // Carry the first upper bracket directly on the end of the tray
 // return. A second stanchion down to the bar cut across WINDOW SEATS.
 const trayEnd=-15+guard.end;
 box(trayEnd,2.398,guard.back,.094,2*(guard.top-2.398),.101,'brass',.01);
 box(trayEnd,2.708,guard.back,.24,.083,.24,'walnut',.018);
 for(const x of [-18,-6,6,12,18]){
  box(x,1.89,.481,.083,1.854,.082,'brass',.016);
  box(x,2.59,.481,.24,.077,.24,'walnut',.018);
 }
 box(0,3.11,0,39.154,.439,1.584,'claret',.076);
 box(0,2.877,0,39.141,.246,1.576,'lit',.056);
 box(0,2.761,0,39.166,.064,1.606,'brass',.025);
 box(0,2.96,0,39.176,.052,1.611,'brass',.015);
 for(let i=-19;i<=19;i++)box(i,2.863,-.795,.035,.204,.022,'brass');
 const cards=bucket();
 for(const i of [-1,0,1]){
  const x=2.84*i;
  box(x,2.327,0,2.728,.733,.112,'walnut',.036);
  box(x,2.327,-.058,2.687,.697,.039,'brass',.013);
  for(const s of [-1,1])box(x+s*.981,2.711,0,.037,.131,.045,'brass');
  const j=cards.p.length/3;
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
   cards.p.push(x+(.5-a)*2.651,2.327+(b-.5)*.664,-.083);
   cards.n.push(0,0,-1);cards.uv.push(.004+.992*a,(1+i+.01+.98*b)/3);
  }
  cards.ix.push(j,j+1,j+2,j,j+2,j+3);
 }
 return [d,lamps,cards];
}
export function grandDining({bands,framing,mat,stats,contacts,omit,canvasFactory}){
 const rows=[],tables=[],seats=[],buffet=[];
 for(const group of bands.values())for(const mesh of group.children){
  const g=mesh.geometry;if(!g?.attributes.normal||mesh.isInstancedMesh)continue;
  for(const r of g.userData.preparedRanges||[]){
   const id=r.owner?.room||(typeof r.owner==='string'?r.owner:r.patchOwner)?.split('|')[0];
   if(id!=='d16-dining-7')continue;
   // The separate candle shafts sit above the china and silverware.
   if(originals.has(r.name)||r.name==='Refined_menu_boards'||r.name==='Service_counter'||r.name==='Countertop'||r.name==='Refined_table_settings'&&boundsFor(g,r.start*3,r.count*3).min.y>21.17)rows.push(r);
   const target={Shared_table:tables,Seat:seats,Service_counter:buffet}[r.name];
   if(target){const b=boundsFor(g,r.start*3,r.count*3);target.push({b,c:b.getCenter(new T.Vector3()),group});}
  }
 }
 const gallery=tables.length===supperCount;
 if(!gallery&&tables.length!==16||seats.length!==tables.length*4||buffet.length!==1)return;
 for(const r of rows)omit.add(r);
 const light=new T.MeshStandardMaterial({name:'Grand dining / opal',color:0xb4946b,emissive:0xffbc70,emissiveIntensity:.84,roughness:.46});
 const put=(name,b,material,positions)=>{
  const mesh=new T.InstancedMesh(finishBucket(b),material,positions.length);
  positions.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingBox();mesh.computeBoundingSphere();mesh.name='Ship_grand_dining_'+name;
  mesh.userData={shipFixtureFinish:true,noCollide:true};tables[0].group.add(mesh);
  if(name==='chairs'||name==='carry')framing?.instances(mesh);
 };
 const tt=[],trestles=[],cc=[],carry=[];
 for(const {b,c} of tables){
  const floor=b.max.y-.84;
  // The trestle side and the communal row use stackable chairs.
  // Read the plan from the position of the pass, independent of bake order.
  const dx=Math.round(c.x-buffet[0].c.x),dz=Math.round(c.z-buffet[0].c.z+15);
  const turned=b.max.z-b.min.z>b.max.x-b.min.x;
  const yaw=turned?Math.PI/2:0;
  const group=gallery&&communalRow(dx,dz)?trestles:tt;
  group.push(new T.Matrix4().makeRotationY(yaw).setPosition(c.x,floor,c.z));
  contacts.push([16,c.x,c.z,4.03,1,1]);
  for(const s of [-1,1]){
   const [u,v]=across(s*1.29,0,turned);
   contacts.push([16,c.x+u,c.z+v,1.18,.88]);
   for(const k of [-1,1]){
    const bank=carryPlace(dx,dz,k,s)?carry:cc;
    const [x,z]=across(k,s*1.25,turned);
    bank.push(new T.Matrix4().makeRotationY(yaw+(s<0?Math.PI:0)).setPosition(c.x+x,floor,c.z+z));
    contacts.push([16,c.x+x,c.z+z,.897,.69]);
   }
  }
 }
 const {c,b}=buffet[0],counter=[new T.Matrix4().makeTranslation(c.x,b.min.y,c.z)];
 for(let i=-19;i<=19;i+=2)contacts.push([16,c.x+i,c.z,3.51,.96,1],[16,c.x+i,c.z,1.83,.68]);
 for(const [key,model,positions]of [['table',linenTable(),tt],['counter',serviceBar(),counter]]){
  put(key,model[0],mat,positions);put(key+'_glass',model[1],light,positions);
  if(model[2])put('menus',model[2],buffetCards(canvasFactory),positions);
 }
 if(trestles.length){
  const [wood,lamps]=linenTable(true);
  put('trestle',wood,mat,trestles);put('trestle_glass',lamps,light,trestles);
 }
 put('chairs',fanChair(skin,true),mat,cc);
 if(carry.length)put('carry',carryChair(),mat,carry);
 stats.grandDining={tables:tables.length,chairs:cc.length+carry.length,pendants:3*tables.length};
}
