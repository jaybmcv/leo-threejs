import * as T from 'three';
import {bucket,boundsFor,finishBucket} from './ship-fixture-geometry.js';
import {parts,fanChair} from './ship-salon-joinery.js';

// Deck 16 is table service. Keep its own buffet layout, stemware, porcelain
// and silver in position. All four chairs orbit the authored table origin.
const originals=new Set(['Seat','Back','Leg','Polish_tailored_seam','Table_leg','Shared_table','Refined_table_linen','Refined_dining_chairs','Refined_pendant_lights','Refined_pendant_lights_glass','Refined_candle_glow']);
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
function linenTable(){
 const {d,lamps,solid,box,lathe,sweep,edge}=parts();
 // The top matches the native table settings at 852 mm. Each folded corner
 // flares out slightly and hangs lower than the hem along the straight edge.
 const top=.852;
 box(0,.799,0,3.452,.102,1.545,'down',.012);
 for(const s of [-1,1]){
  box(s*1.289,.382,0,.143,.736,.931,'walnut',.023);
  box(s*1.289,.04,0,.194,.058,1.01,'brass',.013);
 }
 const corners=[];
 for(const [x,z] of [[1,1],[-1,1],[-1,-1],[1,-1]]){
  const start=Math.atan2(z,x)-Math.PI/4;
  for(let i=0;i<=12;i++){
   const t=i/12,a=start+t*Math.PI*.5;
   corners.push([1.69*x,.735*z,Math.cos(a),Math.sin(a),Math.sin(t*Math.PI),Math.cos(6*t*Math.PI)]);
  }
 }
 corners.push(corners[0]);
 function fold(advance,drop){
  return corners.map(([x,z,nx,nz,corner,wave])=>{
   const r=.031+advance+corner*(.114+.041*wave)*drop;
   return new T.Vector3(x+r*nx,top-.302*drop-corner*.131*drop,nz*r+z);
  });
 }
 const folds=[[0,0],[.018,.018],[.027,.069],[.047,.54],[.07,.853],[.071,.88],[.08,1]].map(p=>fold(...p));
 sweep(folds.slice(0,5).reverse(),'down');sweep(folds.slice(4,6).reverse(),'brass');sweep(folds.slice(5).reverse(),'down');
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
 box(0,3.288,0,1.983,.095,.196,'walnut',.026);box(0,3.242,0,1.952,.017,.171,'brass',.007);
 for(const x of [-.77,0,.77]){
  const y=x?2.823:2.761;
  lathe(x,y,0,[[0,-.255],[.046,-.247],[.095,-.215],[.108,-.171],[.096,-.159],[.156,-.148],[.17,-.104],[.164,-.07],[.142,-.031],[.107,-.014],[.081,0],[0,0]],'lit');
  lathe(x,y,0,[[.121,-.174],[.125,-.157],[.115,-.147]],'brass');
  lathe(x,y,0,[[0,-.012],[.116,-.012],[.114,.017],[.068,.041],[.047,.087],[.017,.091],[.014,3.245-y]],'brass',16);
 }
 return [d,lamps];
}
function serviceBar(){
 const {d,lamps,box}=parts();
 box(0,.49,0,38.97,.90,1.118,'walnut',.056);
 box(0,.047,0,38.93,.076,1.108,'brass',.022);
 box(0,.939,0,39.112,.079,1.251,'alabaster',.022);
 for(const sign of [-1,1]){
  box(0,.84,sign*.565,38.911,.051,.034,'brass',.009);
  box(0,.131,sign*.56,38.911,.021,.037,'brass');
  for(let j=-64;j<=64;j++)box(j*.301,.488,sign*.553,.069,.654,.051,'walnut',.018);
 }
 // Span the full serving run, with a deeper crown over the three menus.
 for(const x of [-18,-12,-6,6,12,18]){
  box(x,1.89,.481,.083,1.854,.082,'brass',.016);
  box(x,2.59,.481,.24,.077,.24,'walnut',.018);
 }
 box(0,3.11,0,39.154,.439,1.584,'walnut',.076);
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
 if(tables.length!==16||seats.length!==tables.length*4||buffet.length!==1)return;
 for(const r of rows)omit.add(r);
 const light=new T.MeshStandardMaterial({name:'Grand dining / opal',color:0xb4946b,emissive:0xffbc70,emissiveIntensity:.84,roughness:.46});
 const put=(name,b,material,positions)=>{
  const mesh=new T.InstancedMesh(finishBucket(b),material,positions.length);
  positions.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.computeBoundingBox();mesh.computeBoundingSphere();mesh.name='Ship_grand_dining_'+name;
  mesh.userData={shipFixtureFinish:true,noCollide:true};tables[0].group.add(mesh);
  if(name==='chairs')framing?.instances(mesh);
 };
 const tt=[],cc=[];
 for(const {b,c} of tables){
  const floor=b.max.y-.84;
  tt.push(new T.Matrix4().makeTranslation(c.x,floor,c.z));
  contacts.push([16,c.x,c.z,4.03,1,1]);
  for(const s of [-1,1]){
   contacts.push([16,c.x+s*1.29,c.z,1.18,.88]);
   for(const k of [-1,1]){
    cc.push(new T.Matrix4().makeRotationY(s<0?Math.PI:0).setPosition(c.x+k,floor,c.z+s*1.25));
    contacts.push([16,c.x+k,c.z+s*1.25,.897,.69]);
   }
  }
 }
 const {c,b}=buffet[0],counter=[new T.Matrix4().makeTranslation(c.x,b.min.y,c.z)];
 for(let i=-19;i<=19;i+=2)contacts.push([16,c.x+i,c.z,3.51,.96,1],[16,c.x+i,c.z,1.83,.68]);
 for(const [key,model,positions]of [['table',linenTable(),tt],['counter',serviceBar(),counter]]){
  put(key,model[0],mat,positions);put(key+'_glass',model[1],light,positions);
  if(model[2])put('menus',model[2],buffetCards(canvasFactory),positions);
 }
 put('chairs',fanChair(skin),mat,cc);
 stats.grandDining={tables:tt.length,chairs:cc.length,pendants:3*tt.length};
}
