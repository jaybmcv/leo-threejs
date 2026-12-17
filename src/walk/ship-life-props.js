import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Hand props are in metres, in the cat's forward (+Z) frame. One coloured
// mesh per rigid object, including the page edges and the brass end caps.
const cream=0xffedca,gold=0xe5a65d,ink=0x163949,sea=0x25878a;
function build(draw){
 const parts=[];
 function part(source,color,x,y,z,rx=0,ry=0,rz=0){
  const g=source.toNonIndexed();
  source.dispose();g.deleteAttribute('uv');g.clearGroups();
  g.rotateX(rx);g.rotateY(ry);g.rotateZ(rz);g.translate(x,y,z);
  const c=new T.Color(color),rgb=new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
  for(let i=0;i<rgb.count;i++)rgb.setXYZ(i,c.r,c.g,c.b);
  g.setAttribute('color',rgb);parts.push(g);
 }
 const box=(color,w,h,d,...pose)=>part(new T.BoxGeometry(w,h,d),color,...pose);
 const cylinder=(color,r,h,...pose)=>part(new T.CylinderGeometry(r,r,h,16),color,...pose);
 draw({part,box,cylinder});
 const mesh=new T.Mesh(mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.58}));
 for(const g of parts)g.dispose();
 return mesh;
}

export function makeProp(kind){
 if(kind==='coffee')return build(({part,cylinder})=>{
  part(new T.CylinderGeometry(.055,.038,.125,20),sea,0,0,0);
  cylinder(cream,.057,.013,0,.061,0);cylinder(0x522a17,.049,.002,0,.068,0);
  cylinder(gold,.048,.013,0,-.004,0);
 });
 if(kind==='roll')return build(({part})=>{
  for(let i=-2;i<=2;i++)part(new T.SphereGeometry(.054-.006*Math.abs(i),10,8).scale(.68,.84,1.1),
   i%2?0xcf722d:0xf6a841,i*.032,-.005*i*i,-.011*i*i,0,i*.27,-i*.21);
 });
 if(kind==='baton')return build(({cylinder})=>{
  cylinder(ink,.024,.16,0,0,0);
  cylinder(gold,.033,.025,0,.081,0);
  cylinder(0xff5a1c,.026,.255,0,.221,0);
  cylinder(cream,.026,.024,0,.337,0);
 });
 if(kind==='weight')return build(({cylinder})=>{
  cylinder(gold,.017,.265,0,0,0,0,0,Math.PI/2);
  for(const s of [-1,1]){
   cylinder(ink,.069,.053,s*.099,0,0,0,0,Math.PI/2);
   cylinder(sea,.052,.007,s*.127,0,0,0,0,Math.PI/2);
  }
 });
 if(kind==='book'){
  const book=build(({box})=>{
  for(const s of [-1,1]){
   const tilt=s*.24;
   box(0x9b4832,.157,.016,.226,s*.078,.003,0,0,0,tilt);
   box(cream,.146,.028,.215,s*.069,.025,0,0,0,tilt);
   box(gold,.087,.003,.016,s*.065,.043,.072,0,0,tilt);
   for(let i=0;i<7;i++)box(ink,i===6?.069:.109,.002,.003,s*.065,.043,.046-i*.018,0,0,tilt);
  }
  box(0x81391f,.024,.043,.228,0,0,0);
  box(gold,.014,.004,.14,-.016,.032,-.065,0,.12);
 });
  const page=build(({box})=>{
   box(cream,.145,.001,.204,-.073,0,0);
   for(const s of [-1,1])for(let i=0;i<7;i++)box(ink,i===6?.073:.108,.0006,.003,-.07,s*.0008,.046-i*.018);
  });
  page.name='Turning leaf';page.position.y=.03;book.add(page);return book;
 }
 return build(({box})=>{
  box(ink,.328,.031,.208,0,0,0);
  box(gold,.308,.006,.188,0,.016,0);
  box(sea,.055,.005,.007,0,-.0165,0);
  for(const s of [-1,1])box(gold,.029,.005,.007,0,-.0165,s*.013);
 });
}

// The tablet is a local equipment cycle, never a count of online visitors.
// Only its operator has a screen and the small atlas changes four times a second.
export function fitDisplay(tablet){
 const canvas=document.createElement('canvas');canvas.width=384;canvas.height=216;
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const face=new T.Mesh(new T.PlaneGeometry(.297,.178),new T.MeshBasicMaterial({map,toneMapped:false}));
 face.rotation.set(-Math.PI/2,Math.PI,0,'YXZ');face.position.y=.020;
 tablet.add(face);
 let last=-1;
 return (t,bay)=>{
  const frame=Math.floor(t*4)%48,key=frame+(bay?48:0);
  if(last===key)return;last=key;
  c.fillStyle='#092433';c.fillRect(0,0,384,216);
  c.fillStyle='#ffd496';c.font='bold 24px sans-serif';
  c.fillText(bay?'SHUTTLE   /   PRE-FLIGHT':'SYSTEMS   /   INSPECTION',17,34);
  c.font='bold 19px sans-serif';
  const items=bay?['HATCHES','POWER','LINK']:['AIRFLOW','PRESSURE','COOLANT'];
  items.forEach((text,i)=>{
   const y=72+i*43;
   c.fillStyle='#e3fffc';c.fillText(text,17,y+6);
   c.fillStyle='#21495b';c.fillRect(150,y-8,209,15);
   c.fillStyle=i*14>frame?'#44657a':'#51ecd1';
   c.fillRect(150,y-8,209*T.MathUtils.clamp((frame-i*14)/12,0,1),15);
  });
  c.fillStyle='#ecab62';c.fillRect(17,194,350*(frame+1)/48,5);map.needsUpdate=true;
 };
}

// The dispatch counter in terminal-fittings.js sits at the port bay. Use
// the same 12-second check sequence as the flight operator's handheld.
export function dispatchBoard(){
 const stand=build(({box,cylinder})=>{
  box(ink,3.26,1.12,.13,0,.772,0);
  box(gold,3.20,1.065,.033,0,.772,.059);
  for(const side of [-1,1]){
   box(ink,.481,.046,.44,side*1.2,.023,0);
   cylinder(gold,.047,.19,side*1.2,.132,0);
  }
 });
 stand.name='Shuttle dispatch / systems board';
 const canvas=document.createElement('canvas');canvas.width=960;canvas.height=304;
 const ctx=canvas.getContext('2d'),map=new T.CanvasTexture(canvas);
 map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const screen=new T.Mesh(new T.PlaneGeometry(3.15,1.012),new T.MeshBasicMaterial({map,toneMapped:false}));
 screen.position.set(0,.772,.078);stand.add(screen);
 let last=-1;
 function update(time){
  const tick=Math.floor(time*4)%48;if(last===tick)return;
  last=tick;
  ctx.fillStyle='#0b2935';ctx.fillRect(0,0,960,304);
  ctx.fillStyle='#ffc784';ctx.font='bold 22px sans-serif';ctx.fillText('LEO     /     DECK 02',32,40);
  ctx.fillStyle='#f5ead3';ctx.font='bold 46px Georgia';ctx.fillText('Shuttle dispatch',29,94);
  ctx.font='bold 23px sans-serif';ctx.fillStyle='#93efd3';
  ctx.fillText('PRE-FLIGHT CHECKS',682,86);
  ctx.fillStyle='#42626a';ctx.fillRect(30,113,900,2);
  const names=['Hatches','Power','Link'];
  names.forEach((name,i)=>{
   const x=32+i*307,progress=T.MathUtils.clamp((tick-i*14)/12,0,1);
   ctx.font='bold 33px sans-serif';ctx.fillStyle='#fff3da';ctx.fillText(name,x,174);
   for(let j=0;j<24;j++){
    ctx.fillStyle=j<24*progress?'#82e0c7':'#32505d';
    ctx.fillRect(x+j*11,198,8,19);
   }
   ctx.font='bold 19px sans-serif';ctx.fillStyle=progress===1?'#93efd3':'#ffc784';
   ctx.fillText(progress===1?'COMPLETE':progress?'CHECKING':'STANDBY',x,262);
  });
  map.needsUpdate=true;
 }
 return {stand,update,dispose(){
  stand.removeFromParent();map.dispose();
  for(const m of [stand,screen]){m.geometry.dispose();m.material.dispose();}
 }};
}
