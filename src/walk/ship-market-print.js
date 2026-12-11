import * as T from 'three';
import {fruitMaterial} from './ship-fruit-colour.js';
import {plate} from './ship-botanical-plates.js';
import {dispatchOffice,loadGeometry} from './ship-market-cases.js';
import {packRoom,emptyStore} from './ship-pack-register.js';

const fruit=['Orange','Pear','Apple','Plum','Returns'];
const colours=['#c6732f','#697c3c','#a14939','#825276','#205d58'];
// All crate faces, side tabs and eight office displays share this atlas.
// Copy the fruit study itself, omitting scientific captions at small sizes.
function marketMap(make){
 const canvas=make?.()||globalThis.document?.createElement('canvas');if(!canvas)return;
 canvas.width=2048;canvas.height=1792;
 const c=canvas.getContext('2d');
 const rect=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h);};
 const type=(s,x,y,k,d)=>{c.fillStyle=k;c.font='600 '+d+'px Arial';c.fillText(s,x,y);};
 const ivory='#fff3d6',green='#123f3e',muted='#387162';
 for(const [j,k] of fruit.entries()){
  const paint=colours[j];
  if(j<4){
   c.save();c.translate(1024,0);c.beginPath();c.rect(0,0,1024,582);c.clip();plate(c,j);c.restore();
  }
  c.save();c.translate(0,j*350);rect(0,0,850,350,ivory);rect(14,14,822,322,green);rect(19,19,812,312,ivory);
  rect(27,27,18,296,paint);type('D E C K   0 3      /      L E O',75,87,muted,28);
  type(k,69,195,green,96);rect(75,221,388,4,paint);
  type(j===4?'EMPTY   /   CLEAN':'ORCHARD   /   0'+(j+1),75,285,paint,31);
  if(j<4)c.drawImage(canvas,1024+463,43,508,460,491,29,327,288);
  else for(let i=0;i<3;i++){
   rect(536,59+i*82,218,70,green);rect(549,69+i*82,192,50,ivory);
   rect(614,78+i*82,64,12,green);
  }
  rect(863,0,155,350,paint);
  c.save();c.translate(940,175);c.rotate(-Math.PI/2);type(j===4?'RTN  /  03':'LOT  /  0'+(j+1),-138,20,ivory,58);c.restore();c.restore();
  if(j===4)continue;
  c.save();c.translate(1024,592+j*300);rect(0,0,532,300,green);
  rect(14,19,6,262,paint);type('D I S T R I B U T I O N     /     03',38,44,'#abd2ba',16);
  type(k,37,99,ivory,43);type('LOT   0'+(j+1),399,96,'#e8b771',20);
  rect(38,117,449,2,muted);
  for(const [i,txt] of ['Received','Packed','Sent'].entries()){
   const y=159+46*i;
   type(txt,38,y,ivory,21);rect(160,y-15,330,15,muted);
   rect(160,y-15,(.91-(i+j%2*.31)*.27)*330,15,i===0?'#83d4bd':'#efbd7b');
  }
  c.restore();
 }
 const map=new T.CanvasTexture(canvas);map.anisotropy=8;map.colorSpace=T.SRGBColorSpace;
 return new T.MeshBasicMaterial({map,toneMapped:false});
}
export function fitPacking({objects,bands,mat,stats,canvasFactory}){
 const group=bands.get(2);if(!group)return;
 const p=[],uv=[],ix=[],v=new T.Vector3(),inv=group.matrixWorld.clone().invert(),sets=new Map(),seen={};
 const count={open:0,covered:0,returns:0,desk:0,readers:0};
 function add(o,k){o.name='Ship_packing_'+k;o.userData={shipFixtureFinish:true,noCollide:true};group.add(o);stats.staticDraws++;}
 function print(m,w,h,x,y,dx,dy){
  const n=p.length/3;
  for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
   v.set((a-.5)*w,(b-.5)*h,0).applyMatrix4(m);p.push(v.x,v.y,v.z);
   uv.push((x+dx*a)/2048,1-(y+dy*(1-b))/1792);
  }
  ix.push(n,n+1,n+2,n,n+2,n+3);
 }
 function collect(style,j,m){
  const key=style+(style==='covered'?0:j);
  if(!sets.has(key))sets.set(key,{style,j,poses:[]});
  sets.get(key).poses.push(m);count[style]++;
 }
 const move=(x,y,z)=>new T.Matrix4().makeTranslation(x,y,z),spin=a=>new T.Matrix4().makeRotationY(a);
 for(const o of objects){
  if(!['P4_supply_crate','P4_desk_top','P4_console_screen'].includes(o.name)||o.material?.map||o.instanceColor)continue;
  o.updateWorldMatrix(true,false);
  for(const run of o.userData.ownerRuns||[]){
   const id=run.room,office=id===dispatchOffice,crate=o.name==='P4_supply_crate';
   if((crate?!packRoom(id):!office)||run.component?.includes('-escape-'))continue;
   for(let i=run.start;i<run.start+run.count;i++){
    const m=new T.Matrix4();o.getMatrixAt(i,m);m.premultiply(o.matrixWorld).premultiply(inv);
    const key=id+'/'+o.name,n=seen[key]||0;seen[key]=n+1;
    const j=emptyStore(id)?4:(n+Number(id.slice(-2)))%4;
    if(office){
     if(o.name==='P4_desk_top')collect('desk',j,m.multiply(move(.592,.15,.024)));
     else{
      const pos=m.multiply(move(-.429,.049,0)).multiply(new T.Matrix4().makeRotationX(.197)).multiply(move(0,0,-.071)).multiply(spin(Math.PI));
      print(pos,1.046,.596,1026,595+j*300,526,294);count.readers++;
     }
    }else{
     for(const s of [-1,1]){
      print(m.clone().multiply(move(0,-.242,s*.68)).multiply(spin(s<0?Math.PI:0)),.603,.249,4,4+j*350,841,342);
      print(m.clone().multiply(move(s*.538,.174,0)).multiply(spin(s*Math.PI/2)).multiply(new T.Matrix4().makeRotationZ(-Math.PI/2)),.209,.432,866,4+j*350,148,342);
     }
     if(j===4)count.returns++;
     else collect(n%5===1||n%5===3?'covered':'open',j,m);
    }
   }
  }
 }
 if(!ix.length)return;
 const peel=fruitMaterial(mat);
 for(const [key,{style,j,poses}] of sets){
  const mesh=new T.InstancedMesh(loadGeometry(j,style),style==='covered'?mat:peel,poses.length);
  poses.forEach((a,i)=>mesh.setMatrixAt(i,a));mesh.computeBoundingBox();mesh.computeBoundingSphere();add(mesh,key);
 }
 const labels=marketMap(canvasFactory);
 if(labels){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();
  add(new T.Mesh(g,labels),'labels');
 }
 stats.packRooms=count;
}
