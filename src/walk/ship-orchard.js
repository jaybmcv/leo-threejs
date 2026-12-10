import * as T from 'three';
import {kit} from './ship-maker-rooms.js';
import {finishBucket,bevelBox} from './ship-fixture-geometry.js';
import {alcoveModel} from './ship-alcove-chairs.js';
import {tintFruit,colourGeometry,fruitMaterial} from './ship-fruit-colour.js';
import {botanicalMap} from './ship-botanical-plates.js';

const classes=new Set(['d03-launch-d-13','d03-launch-d-24']);
const roles={P4_desk_top:'desk',P4_desk_cabinet:'drawers',P4_console_screen:'reader',
 P4_seat_pedestal:'foot',P4_seat_cushion:'seat',P4_seat_back:'back'};
const sides=[-1,1],pi=Math.PI,V=T.Vector3;
const tilt=.197;
export const orchardRecipe=(id,name)=>classes.has(id)&&roles[name];

function table(p){
 const {box,roll,link}=p;
 box(0,-.021,0,2.393,.081,.842,'walnut',.036);
 box(0,.022,0,2.432,.049,.873,'oak',.021);
 box(0,.047,.013,2.276,.018,.748,'blotter',.009);
 box(0,-.012,-.429,2.278,.014,.012,'brass');
 box(.989,-.728,0,.231,.091,.822,'juniper',.042);
 for(const s of sides){
  link([.986,-.696,s*.31],[.962,-.043,s*.24],.045,'oak',10);
  roll(.986,-.656,s*.304,.055,.058,'brass');
 }
 box(0,-.254,.344,2.086,.387,.078,'petrol',.033);
 for(let i=0;i<13;i++)box(.152+i*.066,-.249,.392,.026,.293,.019,'oak',.009);
 box(-.419,-.251,.394,.804,.231,.041,'cargoJade',.018);
 for(const s of sides)box(-.419,-.249+s*.021,.419,.361,.009,.013,'brass');
 box(-.429,.068,.239,.684,.038,.261,'oak',.019);
 for(const s of sides)link([-.429+s*.219,.076,.214],[-.429+s*.219,.318,.329],.027,'brass');
 // A bound sketchbook, pencil, loupe and specimen plinth.
 box(-.561,.071,-.179,.69,.031,.313,'walnut',.008);
 for(const s of sides){
  box(-.563+s*.162,.092,-.179,.309,.029,.288,'paper',.012);
  for(let i=0;i<5;i++)box(-.58+s*.162,.109,-.087-i*.037,.223-(i%2)*.043,.004,.004,i===0?'brass':'tape');
 }
 roll(-.104,.069,-.174,.011,.293,'ochre','z',.011,7);
 roll(-.104,.069,-.317,.012,.025,'nickel','z',.012,7);
 roll(-.104,.069,-.016,.012,.024,'graphite','z',.003,7);
 roll(-1.013,.104,.212,.081,.088,'enamel');
 for(let i=-1;i<=1;i++)link([-1.013+i*.022,.126,.212],[-1.013+i*.046,.299-i*.025,.213+i*.018],.011,i===0?'clay':'ochre');
 roll(.592,.075,.024,.371,.036,'oak','y',.371,32);
 roll(.592,.101,.024,.349,.026,'brass','y',.349,32);
 roll(.592,.13,.024,.33,.036,'juniper','y',.323,32);
 for(let j=0;j<24;j++){
  const a=j*pi/12;roll(.592+.305*Math.sin(a),.149,.024+.305*Math.cos(a),j%6?.005:.009,.006,'brass','y',undefined,6);
 }
 p.solid(new T.TorusGeometry(.087,.011,6,25).rotateX(pi/2).translate(1.012,.071,-.184),'brass');
 link([1.01,.071,-.104],[1.022,.07,.119],.021,'walnut');
}
export function orchardModel(part,size,look){
 if(['foot','seat','back'].includes(part))return alcoveModel('shore/'+part,size,look);
 const p=kit(look),{box,solid}=p;
 if(part==='desk')table(p);
 if(part==='drawers'){
  box(0,.008,0,.554,.708,.693,'oak',.041);
  box(0,-.34,0,.523,.096,.674,'juniper',.025);
  for(let i=0;i<3;i++){
   const y=.225-i*.209;
   box(0,y,-.357,.483,.195,.044,'petrol',.017);
   box(0,y+.034,-.392,.213,.039,.051,'brass',.016);
   box(0,y-.041,-.382,.133,.059,.012,'alabaster');
  }
 }
 if(part==='reader'){
  const part=(w,h,d,z,r,k)=>solid(bevelBox(w,h,d,r).translate(0,0,z).rotateX(tilt).translate(-.429,.049,0),k);
  part(1.142,.693,.083,0,.038,'walnut');
  part(1.096,.642,.032,-.04,.015,'brass');
  part(1.068,.618,.018,-.057,.009,'petrol');
  part(.973,.532,.022,.048,.01,'oak');
  part(.857,.051,.016,.067,.007,'brass');
 }
 return finishBucket(p.d);
}
function model(j){
 const p=kit('White Refit'),{edge,solid,roll}=p;

 const shapes=[
  [[0,.012],[.081,0],[.146,.042],[.181,.116],[.187,.198],[.159,.264],[.106,.313],[.043,.339],[0,.325]],
  [[0,.016],[.069,.004],[.14,.039],[.161,.109],[.145,.187],[.092,.261],[.074,.359],[.042,.408],[0,.404]],
  [[0,.026],[.089,.005],[.134,.036],[.173,.128],[.182,.217],[.154,.284],[.078,.316],[.041,.294],[0,.269]],
  [[0,.007],[.064,.019],[.114,.072],[.142,.139],[.133,.234],[.091,.304],[.059,.326],[0,.307]]
 ];
 const shape=shapes[j],top=shape.at(-1)[1];
 tintFruit(p,new T.LatheGeometry(shape.map(([r,h])=>new T.Vector2(r,h)),32),j,j+2);
 edge([new V(0,top-.018,0),new V(-.01,top+.069,.012),new V(.036,top+.133,.026)],.012,'walnut');
 if(j===3)edge(shape.slice(1,-1).map(([r,y])=>new V(.48*r,y,-.878*r)),.003,'claret');
 for(const side of sides){
  const a=side===1?.27:2.87,dist=j===0?.212:.179;
  const row=[0,.18,.51,.81,1].map(t=>[-1,0,1].map(u=>{
   const width=(.004+Math.sin(pi*t)*.058)*u;
   return new V(Math.cos(a)*dist*t-Math.sin(a)*width,top+.084+.045*Math.sin(pi*t)+.039*side*t-Math.abs(width)*.47,Math.sin(a)*dist*t+Math.cos(a)*width+.012);
  }));
  p.sweep(row,'cropOuter');p.sweep([...row].reverse(),'juniper');
  edge(row.map(r=>r[1]),.002,'cropHeart');
 }
 // A detachable blossom on a porcelain dish beside the teaching model.
 roll(-.186,.006,-.148,.081,.012,'enamel');
 for(let n=0;n<5;n++){
  const a=1.257*n;
  solid(new T.SphereGeometry(1,8,4).scale(.023,.009,.037).rotateX(-.14).rotateY(a)
   .translate(-.186+.031*Math.sin(a),.024,-.148+.031*Math.cos(a)),'paper');
 }
 roll(-.186,.037,-.148,.019,.017,'ochre');
 return colourGeometry(finishBucket(p.d),p);
}

function wallFrame(){
 const p=kit('White Refit'),{box,roll}=p;
 box(0,0,.021,3.647,2.151,.149,'walnut',.069);
 box(0,0,.106,3.578,2.077,.049,'brass',.021);
 box(0,0,.132,3.517,2.017,.031,'petrol',.014);
 for(const s of sides){
  box(s*1.351,1.054,.135,.041,.22,.183,'brass',.018);
  box(s*1.382,-1.064,.065,.171,.131,.129,'oak',.032);
 }
 box(0,1.162,.241,2.946,.098,.166,'juniper',.038);
 box(0,1.104,.234,2.781,.021,.126,'opal');
 for(const s of sides)roll(s*1.479,1.162,.239,.063,.049,'brass','x');
 return finishBucket(p.d);
}

export function fitOrchard({objects,bands,roomIndex,mat,stats,canvasFactory}){
 const group=bands.get(2);if(!group)return;
 const rows=[],readers=[],frames=[],pos=[],ix=[],uv=[],v=new T.Vector3(),inverse=group.matrixWorld.clone().invert();
 for(const o of objects){
  if(!['P4_desk_top','P4_console_screen'].includes(o.name)||o.material?.map||o.instanceColor)continue;
  o.updateWorldMatrix(true,false);
  for(const run of o.userData.ownerRuns||[]){
   if(!classes.has(run.room)||run.component?.includes('-escape-'))continue;
   for(let i=run.start;i<run.start+run.count;i++){
    const m=new T.Matrix4();o.getMatrixAt(i,m);m.premultiply(o.matrixWorld).premultiply(inverse);
    (o.name==='P4_desk_top'?rows:readers).push({id:run.room,m});
   }
  }
 }
 if(!rows.length)return;
 const map=botanicalMap(canvasFactory);if(!map)return;
 function print(m,j,w,h){
  const n=pos.length/3;
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
   v.set((a-.5)*w,(b-.5)*h,0).applyMatrix4(m);pos.push(v.x,v.y,v.z);
   uv.push(((j%2)+.003+a*.994)/2,1-((j>>1)+.993-b*.986)/2);
  }
  ix.push(n,n+1,n+2,n,n+2,n+3);
 }
 function add(o,k){
  o.name='Ship_orchard_'+k;o.userData={noCollide:true,shipFixtureFinish:true};group.add(o);stats.staticDraws++;
 }
 const peel=fruitMaterial(mat);
 function set(geometry,poses,k){
  const m=new T.InstancedMesh(geometry,geometry.attributes.color?peel:mat,poses.length);
  poses.forEach((q,j)=>m.setMatrixAt(j,q));m.computeBoundingBox();m.computeBoundingSphere();add(m,k);
 }
 const groups=[[],[],[],[]];
 for(const id of classes){
  const room=roomIndex.get(id),lessons=rows.filter(t=>t.id===id);
  if(!room||!lessons.length)continue;
  const wallX=Math.max(...room.polygon.map(q=>q[0]))-.15;
  const z0=Math.min(...lessons.map(t=>t.m.elements[14]));
  const setOfRows=new Set();
  for(const {m} of lessons){
   const z=m.elements[14],j=Math.round((z-z0)/5.8);
   if(j<0||j>3)continue;
   const display=readers.find(q=>q.id===id&&Math.abs(q.m.elements[12]-m.elements[12])<.05&&Math.abs(q.m.elements[14]-z-.26)<.06);
   if(!display)continue;
   const a=display.m.clone().multiply(new T.Matrix4().makeTranslation(-.429,.049,0));
   a.multiply(new T.Matrix4().makeRotationX(tilt)).multiply(new T.Matrix4().makeTranslation(0,0,-.071)).multiply(new T.Matrix4().makeRotationY(pi));
   print(a,j,1.045,.594);
   groups[j].push(m.clone().multiply(new T.Matrix4().makeTranslation(.592,.15,.024)));
   if(setOfRows.has(j))continue;setOfRows.add(j);
   const wall=new T.Matrix4().makeRotationY(-pi/2).setPosition(wallX,room.y+1.638,z);
   frames.push(wall);print(wall.clone().multiply(new T.Matrix4().makeTranslation(0,0,.154)),j,3.463,1.969);
  }
 }
 groups.forEach((poses,j)=>{if(poses.length)set(model(j),poses,'specimen_'+j);});
 if(frames.length)set(wallFrame(),frames,'frames');
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
 add(new T.Mesh(g,map),'prints');stats.orchard={models:groups.map(q=>q.length),frames:frames.length,prints:ix.length/6};
}
