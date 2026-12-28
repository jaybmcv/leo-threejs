import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import * as T from 'three';
import {bandOf} from '../src/walk/collision.js';
import {colourWorks,colourWorksSteps} from '../src/walk/colour-works.js';
import {addBowGallery} from '../src/walk/ship-fixture-bow-gallery.js';
import {showInstances,stageFitting} from '../src/v2/furnishing-runs.js';
import {createFloorShadows,SHAPES,LIFT} from '../src/walk/floor-shadows.js';
import {bayAt,belowOpal,opalReach} from '../src/walk/service-light.js';
import {paint} from '../src/album.js';
import {fixtureUV} from '../src/walk/ship-fixture-atlas.js';
import {describeV2} from '../src/v2/wayfinding-data.js';

// Trimmed walk layout. The outboard hull is separate from the walking plan,
// the inboard overlap is a corridor and the next room has a different name.
function checkWindowRow(){
 const deck={number:8,name:'Neighborhood 03',y:-11.7},id='nose-commons-03',name='The Colour Works · bow café';
 const rect=(a,b,h)=>[[a,-h],[b,-h],[b,h],[a,h]];
 const cafe={id,name,kind:'cafe',y:deck.y,height:3.5,deck:8,polygon:rect(229.5,247.5,6),hullEnvelopes:[id]};
 const bay={id,kind:'room',deck:8,ownerId:id,polygon:[[238,-9],[254,-12],[256,0],[254,12],[238,9]]};
 const layout={decks:[deck],rooms:[cafe],shuttles:[],hullPrototypes:{prototypes:[bay]}};
 const place=(x,z,h=0)=>describeV2(layout,{x,y:deck.y+h,z});
 const inRoom='Deck 8 · '+name,outside='Deck 8 · '+deck.name;
 assert.equal(place(237,0),inRoom);
 assert.equal(place(241,7),outside,'Corridor inside hull chart');
 assert.equal(place(247.5,0),inRoom,'No gap at the join');
 assert.equal(place(251.18,.32),inRoom,'Walk to window');
 assert.equal(place(252.43,0,.57),inRoom,'Sit at window');
 assert.equal(place(255,10),outside,'Beyond curve');
 assert.equal(place(250,0,3.4),outside,'Above room');
 layout.fixedRooms=[{id:'next',y:deck.y,height:3.5,name:'Other room',polygon:rect(249,250.5,1)}];
 assert.equal(place(250,0),'Deck 8 · Other room','Walking plan wins');
 layout.fixedRooms=[];
 for(const change of [{ownerId:'other'},{deck:9},{id:'unlinked'},{kind:'cabin'}]){
  layout.hullPrototypes.prototypes=[{...bay,...change}];
  assert.equal(place(250,0),outside);
 }
 delete layout.hullPrototypes;
 assert.equal(place(250,0),outside);
}
checkWindowRow();
console.log('The Colour Works · place name through the bow window seats OK');

globalThis.Path2D=Path2D;
globalThis.document={createElement:()=>createCanvas(8,8)};
const room={id:'nose-commons-03',deck:8,y:-11.7,kind:'cafe',polygon:[
 [229.5,-16],[232.5,-16],[232.5,-16.5],[235.5,-16.5],[235.5,-6],[241.5,-6],
 [241.5,-6.5],[243.5,-6.5],[243.5,-17.5],[245.5,-17.5],[245.5,-10.75],[247.5,-10.75],
 [247.5,10.75],[245.5,10.75],[245.5,17.5],[243.5,17.5],[243.5,6.5],[241.5,6.5],
 [241.5,6],[237.5,6],[237.5,9.5],[235.5,9.5],[235.5,16.5],[232.5,16.5],[232.5,16.25],[229.5,16.25]
],frame:{origin:[237.5,-11.7,0],yaw:0}};
const band={},bands=new Map([[bandOf(room.y+.25),band]]);
function phone(rooms,levels,rests=[]){
 const gen=colourWorksSteps(rooms,levels,true,rests);
 let a=gen.next();
 while(!a.done)a=gen.next();
 return a.value;
}
assert.deepEqual(phone([room],new Map()),[]);
assert.deepEqual(colourWorks([{...room,id:'nose-commons-02'}],bands),[]);

// The espresso case, cabinet inserts and menu supports all share
// the baked counter. The specimen card sleeves the second P4 plate.
function limits(){
 const box=(l,r,b,t,f,s)=>new T.Box3(new T.Vector3(l,room.y+b,f),new T.Vector3(r,room.y+t,s));
 // Two native table footprints and the low rim around the edge.
 // Both studies and the insulated pot stay inside their own rim.
 const tables={};
 for(const [i,[x,z]] of [[238.5,-2.6],[241.5,2.6],[245.6,5.5],[245.6,-5.5],[232.5,-13],
  [233.9,-4.4],[231.1,4.4],[231.1,14.6],[233.9,4.4]].entries()){
  const w=i<5?.64:.415,r=i<5?.515:.34;
  tables['table'+i]=box(x-w,x+w,.01,.807,z-r,z+r);
 }
 return {
  ...tables,
  barShadow:box(229.64,235.359, .972,.974,8.841,9.959),
  westBox:box(230.32,230.88,.01,.49,-4.88,-4.32),
  eastBox:box(242.72,243.28,.01,.49,4.22,4.78),
  canopy:box(235.32,239.58,3.34,3.506,-4.64,-1.52),
  byGlass:box(229.94,230.66,.01,.495,-8.51,-7.49),
  byDoor:box(234.54,235.26,.01,.48,-9.41,-8.59),
  byMars:box(246.54,247.26,.01,.495,-9.41,-8.59),
  atBow:box(244.74,245.46,.01,.48,8.59,9.41),
  watercolour:box(240.875,242.125,.807,1.24,2.1,3.1),
  study:box(237.875,239.125,.807,1.23,-3.10,-2.10),
  press:box(231.85,233.15,.969,2.22,8.84,9.96),
  cold:box(229.64,235.36,0,.91,8.84,9.96),
  left:box(230.70,230.90,.969,2.32,8.91,9.2),
  right:box(234.10,234.30,.969,2.32,8.91,9.2),
  inboardBrace:box(230.12,230.78,1.755,2.244,9.037,9.138),
  outboardBrace:box(234.22,234.88,1.755,2.244,9.037,9.138),
  header:box(229.77,235.23,2.22,2.96,9.03,9.171),
  samples:box(227.88,233.12,2.347,3.506,4.84,4.96),
  stock:box(230.27,232.33,.929,1.81,11.10,11.64),
  wetBench:box(229.65,235.35,.006,.988,10.964,11.84),
  wash:box(232.61,234.32,.955,1.285,11.14,11.66),
  sampleTray:box(233.33,233.99,.969,1.08,9.18,9.62)
 };
}

// One diffuser, one projected pool. Walk the contour in order,
// including the two different bend radii. Check colours on the actual
// texture layer, not the names handed to the polygon builder.
function checkOpal(pages,plate){
 const at=bayAt(238.5,room.y+.006,-2.6);
 assert.equal(at.source,'mixing table opal');
 assert.equal(at.tone,'lavender');
 assert.equal(bayAt(239,room.y+.3,-2.6),undefined);
 assert.equal(bayAt(234.9,room.y+.006,-9),at,'Keep the adjoining alcove');
 assert.equal(bayAt(237,room.y+.006,-7),undefined,'No light in the approach corridor');
 const {o:{geometry:g},map}=pages[0];
 assert.equal(map,plate.map);
 const {image}=map,ctx=image.getContext('2d');
 const chips=ctx.getImageData(0,0,512,128).data;
 const points=(geo,name)=>{
  const {position:p,uv}=geo.attributes,out=[];
  for(let i=0;i<p.count;i++){
   const k=4*(Math.floor(512*uv.getX(i))+512*Math.floor(128*(1-uv.getY(i))));
   const value=chips[k]*65536+chips[k+1]*256+chips[k+2];
   if(value===parseInt(paint[name].slice(1),16))out.push(new T.Vector3().fromBufferAttribute(p,i));
  }
  return out;
 };
 // The panel nearest the mixing table can hide the right end of
 // the bar nameplate. Keep both lines of lettering in the left
 // 60 percent. Read the actual atlas at the name and at the café line.
 const board=pages[1].map.image.getContext('2d');
 const bright=(left,top,w,h)=>{
  const pixels=board.getImageData(left,top,w,h).data;
  let sum=0;
  for(let i=0;i<pixels.length;i+=4)if(pixels[i]>170&&pixels[i+1]>180)sum++;
  return sum;
 };
 assert(bright(54,30,246,30)>400,'A title to the left of the swatches');
 assert(bright(104,5,145,23)>150,'Room for the café line above');
 assert.equal(bright(302,5,26,56),0,'Leave air between the words and the bow mark');
 // Read the low board in the bow alcove from the finished page.
 // Compare in the plane of the paper. A brass tab used to cross
 // the colour trials and stick out past the binding.
 const card=tone=>points(g,tone).filter(p=>p.y-room.y>.4785&&
  Math.abs(p.x-246.9)<.3&&Math.abs(p.z+9)<.35);
 const bounds=tone=>new T.Box3().setFromPoints(card(tone));
 const binding=bounds('ocean'),paper=bounds('paper'),clamp=bounds('brass');
 assert(!clamp.isEmpty()&&!paper.isEmpty());
 for(const axis of ['x','z']){
  assert(clamp.min[axis]>binding.min[axis]&&clamp.max[axis]<binding.max[axis]);
  paper.min[axis]+=.022;
  paper.max[axis]-=.022;
 }
 for(const tone of ['gilt','clay','garnet']){
  const marks=card(tone).filter(p=>p.x>247&&p.y-room.y<.490);
  assert.equal(marks.length,4);
  for(const p of marks){
   assert(p.z>clamp.max.z+.04);
   for(const axis of ['x','z'])assert(p[axis]>paper.min[axis]&&p[axis]<paper.max[axis]);
  }
 }
 // A full ring of water fits the inner lip of each rolled edge.
 const bowl=new T.Mesh(g,new T.MeshBasicMaterial({side:T.FrontSide}));
 const sleeveRay=(x,h)=>{
  const eye=new T.Vector3(x,room.y+.93+h,11.072);
  const [hit]=new T.Raycaster(eye,new T.Vector3(0,0,1),0,.25).intersectObject(bowl);
  assert(hit,'coherent wall');
  const i=4*(Math.floor(hit.uv.x*512)+512*Math.floor(128*(1-hit.uv.y)));
  return chips.slice(i,i+3);
 };
 for(const [x,tint] of [[233.104,'ocean'],[233.58,'ripple'],[234.055,'flight']]){
  const rim=points(g,tint).filter(p=>Math.abs(p.y-room.y-1.012)<1e-5&&
   Math.abs(Math.hypot(p.x-x,p.z-11.4)-.183)<.00002);
  assert.equal(rim.length,20,'A full waterline in each rinse pan');
  const [u,w]=at.ray;
  const shade=points(g,at.tone).filter(p=>Math.abs(p.y-room.y-.953)<1e-5&&
    Math.abs(Math.hypot(p.x-x-.084*u,p.z-11.4-.084*w)-.213)<2e-5);
  assert.equal(shade.length,20,'cast beneath the rim');
  for(const [h,tone]of [[.032,'ink'],[.055,'underside'],[.07,'underside'],[.095,'ink']]){
   const [r,g,b]=sleeveRay(x,h);
   assert.equal(r*65536+g*256+b,parseInt(paint[tone].slice(1),16),'rim, glaze and foot');
  }
 }
 bowl.material.dispose();
 // Check contact with the ceramic and the fifth rail on both
 // clients. Raised ribs run along the depth of the bench.
 for(const [x,z,h,c] of [[235.003,11.184,.939,'walnut'],[234.644614,11.565017,.938,'ocean']]){
  assert(points(g,c).some(p=>Math.hypot(p.x-x,p.z-z,p.y-room.y-h)<.00002),'Brush rests on the comb');
 }
 // Each pot has its own cut of colour even on the shaded half.
 // Inspect the printed vertices and the actual stock, at the
 // waist of each jar. Only the two side strips span these heights.
 const paints=['clay','gilt','ocean','current','garnet'];
 const low=['cedar','brass','ink','weft','walnut'];
 for(const [i,t] of paints.entries()){
  const x=232.08-i*.18;
  const lid=points(g,t).filter(p=>Math.abs(p.y-room.y-1.327)<1e-5&&
   Math.hypot(p.x-x,p.z-11.355)<.043);
  assert.equal(lid.length,10,'One disc of ten vertices per lid');
  const sample=points(g,t).filter(p=>Math.abs(p.y-room.y-1.035)<1e-5&&
   Math.hypot(p.x-(233.895-i*.112),p.z-9.36)<.036);
  assert.equal(new Set(sample.map(p=>p.x+','+p.z)).size,8,'Match the sample to its lid');
  for(const c of [t,low[i]]){
   const arc=points(g,c).filter(p=>Math.hypot(p.x-x,p.z-11.355)<.072&&
    Math.abs(p.y-room.y-1.284)<1e-5);
   assert(arc.length>=4,c+' body arc');
  }
 }
 for(const x of [230.96,230.58]){
  const rim=points(g,'ink').filter(p=>Math.hypot(p.x-x,p.z-11.4)<.12&&
   Math.abs(p.y-room.y-1.127)<1e-5);
  assert(rim.length>=12,'A dark base to both brush holders');
 }
 // Brass feet enclose the holders. Inscribe the colder enamel
 // in the twelve flats of the collar. Every handle meets the cup.
 for(const [x,tone,cut] of [[230.96,'current','weft'],[230.58,'clay','cedar']]){
  const ring=points(g,'brass').filter(p=>Math.abs(p.y-room.y-1.14)<.00002&&Math.hypot(p.x-x,p.z-11.4)<.12);
  assert.equal(new Set(ring.map(p=>p.x+','+p.z)).size,12);
  const radius=.117*Math.cos(Math.PI/12);
  for(const c of [tone,cut]){
   const body=points(g,c).filter(p=>Math.abs(p.y-room.y-1.139)<.00002&&Math.hypot(p.x-x,p.z-11.4)<.13);
   assert(body.length>=4&&body.every(p=>Math.hypot(p.x-x,p.z-11.4)<radius));
  }
  const handles=points(g,'walnut').filter(p=>Math.abs(p.y-room.y-1.347)<.00002&&Math.hypot(p.x-x,p.z-11.4)<.099);
  assert.equal(new Set(handles.map(p=>p.x+','+p.z)).size,16,'Four handles enter each cup');
 }
 // Each jar touches timber. The diameter at its foot stays centred
 // below it, the far diameter has the same throw as the uprights.
 const feet=points(g,'walnut').filter(p=>p.z>11&&Math.abs(p.y-room.y-1.107)<1e-5);
 assert.equal(feet.length,5*8+2*9);
 const pots=paints.map((_,i)=>[232.08-i*.18,11.355,.071,.221,8]);
 pots.push([230.96,11.4,.118,.253,9],[230.58,11.4,.118,.253,9]);
 let offset=0;
 for(const [x,z,r,h,n] of pots){
  const base=feet.slice(offset,offset+n);
  for(const [i,j,rise] of [[0,n-1,0],[1,n-2,h]]){
   const a=base[i],b=base[j];
   assert(Math.abs(a.distanceTo(b)-2*r)<.00003);
   assert(Math.abs((a.x+b.x)*.5-x-.32*rise)<.000025);
   assert(Math.abs((a.z+b.z)*.5-z-.24*rise)<.000025);
  }
  assert(base.every(p=>Math.abs(p.x-231.3)<1.02&&Math.abs(p.z-11.4)<.21));
  offset+=n;
 }
 const lens=points(g,'opal'),ground=plate.o.geometry;
 const floor=points(ground,'warmPool'),cast=points(ground,'lavender');
 assert.equal(lens.length,56);
 const rim=points(g,'ocean').filter(p=>p.y-room.y>3.35&&p.z<0);
 assert.equal(rim.length,112);
 for(const [i,p] of rim.entries()){
  const h=i<56?3.358:3.376;
  assert(Math.abs(p.y-room.y-h)<.00001,'Rolled edge stops below the soffit step');
 }
 // The spring clips and checker are on the frame. The roller
 // follows the calibration samples as it does at the workbench.
 const sample=name=>points(g,name).filter(p=>p.y-room.y>3.34);
 const box=sample('ink').filter(p=>p.z<0&&p.y-room.y>3.37);
 assert.equal(box.length,16);
 assert(box.every(p=>p.y-room.y>3.38),'Keep mounting edges clear of the compact opal');
 const slider=sample('gilt').filter(v=>v.x>237.88);
 assert.equal(slider.length,4);
 assert(slider.every(v=>v.z> -2.01&&v.z< -1.69));
 for(let [i,name] of ['clay','gilt','ocean','current','garnet'].entries()){
  const chips=sample(name).filter(v=>Math.abs(v.y-room.y-3.346)<.00001);
  assert.equal(chips.length,4);
  for(let p of chips)assert(Math.abs(p.x-(237.44-.02-i*.232+.0975))<.098&&p.z> -1.95&&p.z< -1.73);
 }
 for(let i=0;i<4;i++){
  const radius=i<2?.54:.84;
  const x=237.44+(i===0||i===3?1:-1)*(1.913-radius);
  const z=-3.109+(i<2?1.048-radius:radius-1.227);
  const bend=lens.slice(i*14,i*14+14);
  for(let [j,a] of bend.entries()){
   assert(Math.abs(Math.hypot(a.x-x,a.z-z)-radius)<.00003);
   if(j){
    const b=bend[j-1];
    assert(radius-Math.hypot((a.x+b.x)/2-x,(a.z+b.z)/2-z)<.0016);
   }
  }
 }
 const panel=points(ground,'enamel');
 assert(plate.lining,'Only the plate seams continue on this floor');
 assert.equal(plate.platePrint,'bonded','No exposed fasteners beside the mixing bench');
 assert.equal(panel.length,room.polygon.length-4);
 const edge=points(ground,'ripple');
 const runs=[
  [235.5,-16.5,235.5,-6.102],[235.5,-6.102,243.6,-6.102],
  [245.5,-10.75,247.5,-10.75],[247.5,-10.75,247.5,10.75],[247.5,10.75,245.5,10.75],
  [243.6,6.102,237.5,6.102],[237.5,6.102,237.5,9.5],[237.5,9.5,235.5,9.5],
  [235.5,9.5,235.5,16.5],[229.5,16.25,229.5,-16]
 ];
 assert.equal(edge.length,4*runs.length,'Straight sills, three bow lengths and both sides of the bar');
 assert.equal(cast.length+floor.length+panel.length+edge.length,ground.attributes.position.count);
 const close=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)<.00003;
 for(const [i,[x,z,endX,endZ]] of runs.entries()){
  const j=4*i,[a,b,c,d]=edge.slice(j,j+4);
  assert(close(a,{x,z})&&close(d,{x:endX,z:endZ}));
  assert([a,b,c,d].every(p=>Math.abs(p.y-room.y-.012)<.00001));
  const u=d.x-a.x,v=d.z-a.z,w=Math.hypot(u,v);
  const threshold=Math.abs(z)===6.102&&z===endZ;
  for(const p of [b,c])assert(Math.abs((u*(p.z-a.z)-v*(p.x-a.x))/w-(threshold ? .122:.064))<.00004);
  if(threshold)assert(Math.abs(a.z)>5.3+1.03*.77&&Math.abs(b.z)<6,'Cover the full lamp fringe');
  if(edge[j+4]&&close(d,edge[j+4]))assert(close(c,edge[j+5]),'Return closes the adjoining edge');
 }
 // Preserve every outer corner and leave exactly two 2 m by
 // 0.5 m strips of the corridor stock beyond the straight sills.
 let area=0,cut=0;
 const field=room.polygon.filter(([x])=>x!==241.5).map(([x,z])=>[x,Math.abs(z)===6.5?Math.sign(z)*6:z]);
 assert.equal(panel.length,field.length);
 for(const [i,[x,z]] of field.entries()){
  const q=panel[i];
  assert(Math.hypot(q.x-x,q.z-z,q.y-room.y-.010)<.00003);
 }
 for(const [i,[x,z]] of room.polygon.entries()){
  const [a,b]=room.polygon[(i+1)%room.polygon.length];
  area+=x*b-z*a;
 }
 for(let i=0;i<(panel.length-2)*3;i+=3){
  const [a,b,c]=[i,i+1,i+2].map(k=>panel[ground.index.getX(k)]);
  const n=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z);
  assert(n>0,'View each plate from above');
  cut+=n;
 }
 const recesses=2*2*.5;
 assert(Math.abs((Math.abs(area)-cut)/2-recesses)<1e-5);
 assert(at.figureSpan>.86&&at.figureSpan<.92);
 const tables=6*(9*3+4*7),planters=2*(6+3*4);
 assert.equal(cast.length,tables+planters+8+14,'Three solids per high table, seven per low table, pot, contact and three leaf tips, two worktops');
 assert.equal(lens.length,floor.length);
 const [dx,dz]=at.ray;
 assert(dx>0&&dz>0);
 for(const [i,up] of lens.entries()){
  const low=floor[i],d=up.y-low.y;
  assert(up.y-room.y>3.345&&Math.abs(low.y-room.y-.013)<1e-5);
  assert(Math.hypot(low.x-up.x-dx*d,low.z-up.z-dz*d)<.00003);
 }
 assert(cast.every(p=>Math.abs(p.y-room.y-.018)<1e-5));
 for(const [i,[x,z,h,sign]] of [[230.6,-4.6,.298,1],[243,4.5,.173,-1]].entries()){
  const base=tables+i*18;
  const level=points(g,'teal').filter(v=>Math.abs(v.x-x-.274*sign)<.00003&&Math.abs(v.z-z)<.25);
  assert.equal(level.length,4);
  assert(Math.abs(Math.max(...level.map(a=>a.y))-room.y-h)<.00003);
  const foot=tables+planters+i*4;
  for(const c of cast.slice(foot,foot+4)){
   assert(Math.abs(Math.abs(c.x-x)-.307)<.00003&&Math.abs(Math.abs(c.z-z)-.307)<.00003);
  }
  assert(Math.hypot(cast[base].x-x+.264,cast[base].z-z+.264)<.00003);
  for(let j=base+6;j<base+18;j+=4){
   const root=cast[j],leaf=cast[j+2];
   assert(Math.hypot(root.x-x-dx*.462,root.z-z-dz*.462)<.00003);
   assert(leaf.x>x+.264+dx*.466||leaf.z>z+.264+dz*.466,'Tip projects clear of rim');
  }
 }
 // The two counter casts clip at the return corner. Leave the
 // public side of the jamb completely clear behind it.
 const counters=cast.slice(tables+planters+8);
 assert(counters.every(p=>p.x<235.5||p.z<9.5));
 assert(counters.some(p=>p.x>235.59&&p.z<9.5));
 assert(counters.filter(p=>Math.abs(p.x-235.496)<.00002).length===4);
 const onWood=points(g,at.tone).filter(p=>Math.abs(p.y-room.y-.973)<.00002);
 assert.equal(points(g,'walnut').filter(p=>Math.abs(p.y-room.y-.973)<.00002).length,0);
 assert.equal(onWood.length,11*6);
 for(let i=0;i<9*6;i+=6){
  const a=onWood[i+1],b=onWood[i+2];
  assert(Math.abs((b.x-a.x)*dz-(b.z-a.z)*dx)<1e-5,'Hood and posts follow the deck key');
 }
 // Check the actual lower and upper edges above each cast.
 for(const [j,sign] of [-1,1].entries()){
  const start=onWood[54+j*6],end=onWood[54+j*6+(j?5:1)];
  for(const [p,x,h] of [[start,1.724,.786],[end,2.372,1.273]]){
   const toe=new T.Vector3(232.5+sign*x,room.y+.97+h,9.041);
   assert(points(g,'ink').some(v=>v.distanceTo(toe)<.00003),'brace corner');
   assert(Math.hypot(p.x-toe.x-dx*h,p.z-toe.z-dz*h)<.00003,'cast meets its brace');
  }
  assert(start.z<9.24&&end.z>9.34);
 }
 for(let i=0;i<tables+planters;i+=i<tables?6:18){
  const a=cast[i+1],b=cast[i+2],x=b.x-a.x,z=b.z-a.z;
  assert(x>0&&z>0&&Math.abs(x*dz-z*dx)<1e-5,'Parallel throw');
 }
}

function checkCounter(parts,side){
 const deck=parts.filter(p=>p.platePrint);
 assert.equal(deck.length,1);
 checkOpal(parts,deck[0]);
 assert.equal(parts.length,4,'Share the colour stock with one deck page');
 // Look down just ahead of the brew hood. A closed head is the
 // first horizontal surface across its leading arc at every sample.
 const mesh=new T.Mesh(parts[0].o.geometry,new T.MeshBasicMaterial({side:T.FrontSide}));
 for(const [u,d] of [[-.152,.111],[.127,.124]]){
  for(const x of [-.025,0,.025])for(const v of [.049,.059,.069]){
   const ray=new T.Raycaster(new T.Vector3(232.5-u+x,room.y+1.39,9.05-d-v),new T.Vector3(0,-1,0),0,.15);
   const [hit]=ray.intersectObject(mesh);
   assert(hit&&hit.face.normal.y>.99&&Math.abs(hit.point.y-room.y-(x===0&&v<.066?1.348:1.346))<1e-5,'Seal the projecting nose');
  }
 }
 // Look through the gap beside the switch from either shoulder and
 // from directly in front. The last pair of rays checks the other
 // side of the key when leaning in towards the two-cup button.
 for(const [x,l,r] of [[231.85,.336,.343],[232.5,.318,.325],[233.15,.317,.324],[232.53,.249,.252]]){
  const eye=new T.Vector3(x,room.y+1.637,8.62);
  for(const u of [l,r])for(const h of [.49,.536,.568]){
   const v=new T.Vector3(232.5-u,room.y+.97+h,9.05-.177).sub(eye).normalize();
   const [hit]=new T.Raycaster(eye,v,0,1.25).intersectObject(mesh);
   assert(hit&&Math.abs(hit.point.z-(9.05-.157))<1e-5,'Keep enamel visible on both sides of the key');
  }
 }
 // Both sight gauges sit on the existing tank, within its ends.
 for(const hand of [-1,1]){
  const dir=new T.Vector3(hand,0,0);
  const origin=new T.Vector3(232.5-hand*.72,room.y+1.465,9.05+.358+hand*.095);
  const [mark]=new T.Raycaster(origin,dir,0,.14).intersectObject(mesh);
  assert(mark&&Math.abs(mark.distance-.085)<1e-4,'Both ends show the float');
 }
 mesh.material.dispose();
 const boxes=limits(),point=new T.Vector3(),seen=new Set();
 const a=new T.Triangle();
 let count=0;
 for(const {o:{geometry:g},map:{image},band:b,side:s,printed,doors,platePrint} of parts){
  assert.equal(b,band);
  assert.equal(s,side);
  assert.equal(printed,true);
  assert.deepEqual(doors,[]);
  assert.deepEqual([image.width,image.height],[512,128]);
  const p=g.attributes.position;
  for(let i=0;i<p.count;i++){
   point.fromBufferAttribute(p,i);
   if(platePrint)continue;
   const name=Object.keys(boxes).find(k=>boxes[k].containsPoint(point));
   assert(name,'Café object extends into walking space at '+point.toArray());
   seen.add(name);
  }
  count+=g.index.count/3;
  for(let i=0;i<g.index.count;i+=3){
   for(let j=0;j<3;j++)[a.a,a.b,a.c][j].fromBufferAttribute(p,g.index.getX(i+j));
   assert(a.getArea()>1e-6);
  }
  assert(g.attributes.uv.array.every(v=>v>=0&&v<=1));
 }
 assert.deepEqual(seen,new Set(Object.keys(boxes)));
 // The drawer blank lives just inside the back lip of the oak.
 // Count the service face separately from the previous assembly
 // and include it in the fully seated cost below.
 const body=parts[0].o.geometry,v=body.attributes.position;
 let drawers=0;
 for(let i=0;i<body.index.count;i+=3){
  const at=body.index.getX(i);
  if(v.getZ(at)>9.902&&v.getZ(at)<9.94&&v.getY(at)-room.y<.91)drawers++;
 }
 assert.equal(drawers,80);
 const staff=new T.Mesh(body,new T.MeshBasicMaterial());
 // Looking back across the staff aisle, the towel covers its
 // pull, the filter below stays open and the cabinet ends are inset.
 for(const [x,h,depth] of [[.088,.57,.883],[.209,.733,.884],[-.89,.528,.858],[-.123,.265,.861]]){
  const eye=new T.Vector3(232.5+x,room.y+h,10.54);
  const [hit]=new T.Raycaster(eye,new T.Vector3(0,0,-1),0,1).intersectObject(staff);
  assert(hit&&Math.abs(hit.point.z-9.05-depth)<.00002,'Cut the front of each drawer');
 }
 // The cut-size stamp on the flat stock can be read from
 // either end of the staff aisle. Also see the edge of the
 // cream sheets through each cut and the returned blue offcut.
 for(const [x,z] of [[230.528,10.43],[234,10.432],[232.15,10.5]]){
  const eye=new T.Vector3(x,room.y+1.637,z);
  for(const [u,h,d] of [[.146,-.308,.4252],[.384,-.306,.4252],[.272,-.321,.424],
   [.8,-.221,.412],[.082,-.537,.412],[.66,-.615,.42]]){
   const target=new T.Vector3(232.5-u,room.y+.93+h,11.4-d);
   const [hit]=new T.Raycaster(eye,target.clone().sub(eye).normalize(),0,3.6).intersectObject(staff);
   assert(hit&&hit.point.distanceTo(target)<.000025,'Sight through flat file lip at '+[x,u,h]);
  }
 }
 staff.material.dispose();
 // Keep the previous stock limit. On desktop, count the jars
 // with their old page. On the light ship the two 58-triangle
 // collars replace one 20-triangle ring on each cup.
 const phoneStock=side===T.DoubleSide;
 const carried=phoneStock?2*(58-20):3060-galleryStock;
 // Five fine rims and two broad ones. Count in the seated cost below.
 assert(count-drawers-carried-(5*6+2*7)<=(phoneStock?8545:7195));
 return parts.map(a=>a.o.geometry);
}
function countWithChairs(side){
 // Exercise the real split between 35 table chairs and seven
 // unruled window seats. Only their type affects submission count.
 // Charge both pages together. P753 had 3060 gallery and 14075
 // fitted room triangles on desktop, and 15425 in all on phone.
 const row=Array.from({length:42},(_,i)=>({
  room:room.id,point:new T.Vector3(i<35?234.1:252.3,room.y+.57,0),facing:new T.Vector3(1,0,0)
 }));
 const compact=side===T.DoubleSide;
 const pages=compact?phone([room],bands,row):colourWorks([room],bands,row);
 const count=pages.reduce((n,a)=>n+a.o.geometry.index.count/3,0);
 assert.equal(pages.length,4);
 const total=count+(compact?0:galleryStock);
 assert(total<=(compact?15425:14075+3060),'Stay within the P753 seated room cost');
}
const galleryStock=galleryCheck();
countWithChairs(T.FrontSide);
countWithChairs(T.DoubleSide);
const desktop=checkCounter(colourWorks([room],bands,[]),T.FrontSide);
const compact=checkCounter(phone([room],bands),T.DoubleSide);
// The mobile pigment bench and sample card come after the shared
// bar and tables. They cannot rewrite a single vertex or UV at the front.
for(const [i,g] of compact.entries()){
 const ref=desktop[i];
 for(const attribute of ['position','uv']){
  const a=ref.attributes[attribute].array;
  const b=g.attributes[attribute].array.subarray(0,a.length);
  assert.deepEqual(b,a,'Every shared vertex and UV, including the jar caps');
 }
 assert.deepEqual(g.index.array.subarray(0,ref.index.count),ref.index.array);
}
console.log('The Colour Works · counter, tables, menu clearances and mobile parity OK');

// Each of the two fitting recipes supplies the same stool dimensions.
// Pass a held seat from each source, plus the viewing row, and keep
// the reference seat and its pivot unchanged through print assembly.
function chairChecks(){
 const X=237.5,q=room.y+.57;
 const rests=[
  {room:room.id,point:new T.Vector3(X+1,q,-3.62),facing:new T.Vector3(0,0,1)},
  {room:room.id,point:new T.Vector3(252.43,q,0),facing:new T.Vector3(1,0,0)},
  {room:room.id,point:new T.Vector3(233.9,q,5.3),facing:new T.Vector3(0,0,-1)},
  {room:'nose-commons-04',point:new T.Vector3(0,q,0),facing:new T.Vector3(-1,0,0)}];
 const before=JSON.stringify(rests);
 const parts=colourWorks([room],bands,rests);
 assert.equal(JSON.stringify(rests),before);
 const draw=parts[0].o.geometry,p=draw.attributes.position;
 const ref=desktop[0],n=ref.attributes.position.count;
 assert.equal(parts.length,desktop.length,'Keep the same stock');
 assert.deepEqual(p.array.subarray(0,3*n),ref.attributes.position.array);
 const hit=new Set(),at=new T.Vector3();
 // This stool is on the separate unruled sheet at the glass.
 // Prove its four casts terminate on that sheet. The other two
 // chairs must add exactly the same shapes to the ruled sheet.
 for(let i=n;i<n+24;i++){
  at.fromBufferAttribute(p,i);
  const height=at.y-room.y;
  assert(Math.abs(height-.018)<1e-5&&at.x>252.08&&at.x<252.94&&Math.abs(at.z)<.58);
 }
 const rim=parts.find(a=>a.platePrint).o.geometry.attributes.position;
 assert.equal(rim.count,desktop[desktop.length-1].attributes.position.count+48);
 for(let i=n+24;i<p.count;i++){
  at.fromBufferAttribute(p,i);
  const j=rests.findIndex(({point,facing:a},j)=>{
   if(j===3)return false;
   const x=at.x-point.x,z=at.z-point.z,h=at.y-room.y;
   const u=x*a.z-z*a.x,d=x*a.x+z*a.z;
   // The back and its mounting wrap by less than 25 mm. The slot
   // is genuinely empty above both the stock and the returned cheek.
   return Math.abs(u)<.326&&d>-.376&&d<.314&&h>.01&&h<1.13&&
    !(h>=1.015&&h<=1.074&&Math.abs(u)<.151)&&
    !(h>.58&&d>-.23);
  });
  assert(j>=0,'Keep the cushion and route clear');
  hit.add(j);
 }
 assert.deepEqual([...hit],[0,1,2]);
 assert((draw.index.count-ref.index.count)/9<160);
}
chairChecks();

// Recreate just the two measured supports from the prepared gallery.
// The compact tray follows the same surfaces. The paint and timber
// keep a single sample on each physical piece, even at grazing angles.
function galleryCheck(){
 const group=new T.Group(),stats={staticDraws:0},mat=new T.MeshBasicMaterial();
 function support(part,x,y,z,w,h,d){
  const o=new T.InstancedMesh(new T.BoxGeometry(w,h,d),mat,1);
  o.name='P4_'+part;
  o.userData.ownerRuns=[{room:room.id,start:0,count:1}];
  o.setMatrixAt(0,new T.Matrix4().makeTranslation(x,room.y+y,z));
  return o;
 }
 const objects=[support('counter_top',232.5,.925,9.4,5.72,.09,1.12),
  support('kitchen_worktop',232.5,.89,11.4,5.68,.08,.86)];
 addBowGallery({layout:{rooms:[room]},bands:new Map([[Math.floor((room.y+40.7)/4),group]]),
  objects,mat,canvasFactory:()=>createCanvas(1024,512),stats});
 const craft=group.getObjectByName('Ship_bow_craft_8');
 assert(craft&&group.getObjectByName('Ship_bow_engraved_legends_8'));
 assert.equal(stats.staticDraws,2);
 const {position:p,uv}=craft.geometry.attributes;
 const plates=[0,0],sample=fixtureUV('Ocean Liner','oak',.5,.5);
 for(let i=0;i<p.count;i++){
  const height=p.getY(i)-room.y;
  const palette=p.getZ(i)<10&&Math.abs(height-1.011)<1e-5;
  const block=p.getZ(i)>11&&Math.abs(height-1.10)<1e-5;
  if(!palette&&!block)continue;
  assert(Math.hypot(uv.getX(i)-sample[0],uv.getY(i)-sample[1])<1e-6,'Use the oak sample on the workshop trays');
  plates[+block]++;
 }
 assert(plates.every(n=>n>=4),'Both tabletops have a printed tray');
 return craft.geometry.index.count/3;
}

// Only a successful late upload may retire the original compact
// stock. Exercise a different selection at each end of that upload,
// including a neighbouring room which occupies our old draw slot.
function gardenTest(){
 const id=room.id;
 const make=(name,kind=id)=>{
  const runs=[{room:'b',component:'b',start:0,count:1},
   {room:id,component:kind,start:1,count:2},{room:'c',component:'c',start:3,count:1}];
  const o=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),4);
  o.name=name;
  o.position.set(237.5,room.y,0);
  o.userData.ownerRuns=runs;
  const list=[[-48,.94,0],[-6.9,.94,-4.6],[5.5,.94,4.5],[46,.94,0]];
  list.forEach((p,i)=>o.setMatrixAt(i,new T.Matrix4().makeTranslation(...p)));
  const b={o,runs,all:o.instanceMatrix.array.slice(),selected:[2,3]};
  showInstances(b,b.selected);
  return b;
 };
 const name='P4_plant_foliage',b=make(name),other=make(name,'extra'),art=make('P4_resident_artwork');
 const all=b.all.slice(),owner=b.o.userData.ownerRuns;
 const render={stageFitting:(room,name)=>stageFitting([art,other,b],room,name)};
 const plants=colourWorksSteps([room],bands,true,[],render);
 let a=plants.next();
 while(!a.done)a=plants.next();
 assert.equal(a.value.length,compact.length,'Use existing layers');
 const page=a.value[0],draw=page.o.geometry,ref=compact[0];
 const p=draw.attributes.position;
 const top=new T.Vector3(),hits=new Set();
 for(let i=ref.attributes.position.count;i<p.count;i++){
  top.fromBufferAttribute(p,i);
  const j=top.x<237?1:2;
  hits.add(j);
  assert(Math.abs(top.x-237.5-all[16*j+12])<.361&&Math.abs(top.z-all[16*j+14])<.326);
  assert(top.y-room.y>.479&&top.y-room.y<1.421);
 }
 assert.deepEqual([...hits],[1,2]);
 assert((draw.index.count-ref.index.count)/3<=330);
 // Compact-only leaves at the window reservoir. Test the projection
 // of the actual folded edges, not a larger footprint for the pot.
 const key=bayAt(243,room.y+.006,4.5);
 const plate=a.value.find(p=>p.platePrint).o.geometry;
 const before=compact[a.value.findIndex(p=>p.platePrint)];
 assert.equal(plate.index.count-before.index.count,8*3);
 const shadow=plate.attributes.position;
 assert.equal(shadow.count-before.attributes.position.count,12);
 let reach=0;
 for(let i=before.attributes.position.count;i<shadow.count;i++){
  const [x,h,z]=new T.Vector3().fromBufferAttribute(shadow,i).toArray();
  assert(Math.abs(h-room.y-.018)<1e-5);
  let exact=false;
  for(let k=ref.attributes.position.count;k<p.count;k++){
   const lift=p.getY(k)-h;
   if(Math.hypot(p.getX(k)+lift*key.ray[0]-x,p.getZ(k)+lift*key.ray[1]-z)<.00003)exact=true;
  }
  assert(exact,'Every cast vertex has a point on the plant');
  reach=Math.max(reach,x-243-(z-4.5));
 }
 assert(reach>.72,'The outer blade clears the tank on the diagonal');
 assert.equal(b.o.count,2);
 assert.equal(b.o.instanceMatrix.array[12],all[44]);
 b.selected=[0,1,2,3];
 showInstances(b,b.selected);
 page.onPrint();
 assert.deepEqual(b.selected,[0,3]);
 assert.deepEqual([...b.o.instanceMatrix.array.slice(0,32)],[...all.slice(0,16),...all.slice(48)]);
 assert.deepEqual(b.runs.map(r=>r.component),['b','c']);
 assert.equal(b.o.userData.ownerRuns,owner);
 assert.equal(owner.length,3);
 assert.deepEqual(b.all,all);
 page.onPrint();
 assert.equal(render.stageFitting(id,name),null);
 for(const untouched of [art,other]){
  assert.equal(untouched.runs.length,3);
  assert.deepEqual(untouched.selected,[2,3]);
 }
 const shared=make(name);
 let uploaded;
 shared.o.userData.furnishingBatch=ids=>{uploaded=ids};
 stageFitting([shared],id,name).commit();
 assert.deepEqual(uploaded,[3]);
}
gardenTest();
console.log('The Colour Works · late leaf handoff and neighbouring render slots OK');

// The moving shape obeys the same short throw as the chair backs.
// Read the quad submitted to the normal contact pass.
{
 const camera=new T.PerspectiveCamera(),shadows=createFloorShadows(new T.Scene(),{most:2});
 const y=room.y+.006,at=bayAt(238,y,-2);
 camera.position.set(236,y+1.6,-1);
 camera.updateMatrixWorld();
 shadows.begin(camera,{reach:10,all:true});
 for(const shape of [SHAPES.cat,SHAPES.crouch])assert(shadows.cast({},238,y,-2,0,shape,y));
 assert.equal(shadows.end(),2);
 for(let i=0;i<2;i++){
  const v=new T.Vector3(0,0,1).applyMatrix4(new T.Matrix4().fromArray(shadows.mesh.instanceMatrix.array,i*16));
  const x=v.x-238,z=v.z+2;
  assert(x>0&&z>0&&Math.abs(x*at.cos-z*at.sin)<.00002);
  assert(Math.abs(Math.hypot(x,z)-at.figureSpan*(i ? .6:1))<.00002);
  assert(Math.abs(v.y-y-LIFT)<.00001);
 }
 shadows.dispose();
}
console.log('The Colour Works · one opal, continuous decking and a short throw OK');

// A shoe can trail the spine by 30 cm on the stride. Both feet
// must fit in the unscaled contact, including the trailing edge.
{
 const camera=new T.PerspectiveCamera();
 const y=room.y+.006,x=236.65,z=.2;
 const at=bayAt(x,y,z);
 camera.position.set(236,y+1.6,-1);
 camera.updateMatrixWorld();
 const shadows=createFloorShadows(new T.Scene(),{ground:()=>y,most:2});
 const bones=new Map();
 const key={figure:{bones}};
 const step=(foot,k)=>{
  const u=x+at.cos*.23*k+at.sin*.30*k,v=z-at.sin*.23*k+at.cos*.30*k;
  for(const part of ['foot','toe'])bones.set(part+'.'+foot,{matrixWorld:new T.Matrix4().makeTranslation(u,y,v)});
 };
 const project=(a,b,h)=>{
  shadows.begin(camera,{reach:10,all:true});
  assert(shadows.cast(key,a,y+h,b,0,SHAPES.cat,h?null:y));
  assert.equal(shadows.end(),1);
  const shadow=shadows.mesh,{shadowFeet,shadowDark}=shadow.geometry.attributes;
  return {m:[...shadow.instanceMatrix.array.slice(0,16)],pose:[...shadowFeet.data.array.slice(0,6)],ink:shadowDark.getX(0)};
 };
 step('L',1);step('R',-1);
 const first=project(x,z,0);
 const {pose,m}=first;
 for(let i=0;i<2;i++){
  const k=1-2*i;
  assert(Math.hypot(pose[2*i]-k*.23,pose[2*i+1]-k*.30)<1e-5);
  const back=Math.hypot(m[12]-m[8]-x,m[14]-m[10]-z);
  assert(back>.56,'Support both soles at full size');
 }
 assert(first.ink< -2);
 step('L',-1);step('R',1);
 for(let i=1;i<40;i++){
  const h=1.43*Math.sin(Math.PI*i/40);
  assert(belowOpal(x,y+h,z));
  assert.deepEqual(project(x,z,h),first,'Contact to takeoff through apex');
 }
 // The desktop follow camera went below 75 cm of clearance at
 // the apex. Its frustum had been tested against the shoes alone.
 camera.fov=62;
 camera.aspect=1440/810;
 camera.position.set(236.62,-8.43,-.36);
 camera.rotation.order='YXZ';
 camera.rotation.set(-Math.PI/5,Math.PI-32*Math.PI/180,0);
 camera.updateProjectionMatrix();
 camera.updateMatrixWorld();
 shadows.begin(camera,{reach:20});
 assert(shadows.cast(key,x,y+1.43,z,0,SHAPES.cat));
 assert.equal(shadows.end(),1);
 assert(!belowOpal(x,y+4,z));
 assert.notDeepEqual(project(x,z,0).pose,first.pose,'Follow the feet on landing');
 let amount=0;
 for(let i=0;i<=100;i++){
  const next=opalReach(at,237.5,-6+i*.01);
  assert(next>=amount&&next-amount<=.0151);
  amount=next;
 }
 assert.equal(amount,1);
 // The pool is painted on the deck, so it cannot select the cast.
 for(let i=0;i<51;i++){
  const next=project(240.4-i*.025,-1.58,0);
  assert.equal(next.ink,first.ink);
  assert(Math.abs(Math.hypot(...next.pose.slice(4))-2)<.000001);
 }
 shadows.dispose();
}
console.log('The Colour Works · full soles, doorway and airborne projection OK');
