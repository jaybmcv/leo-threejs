import * as T from 'three';
import {joinPlaces,leaves,leaf,windowPlaces,wing} from '../plan/dining-places.js';
import {fixtureStops} from './album-kit.js';
import {lateOrder} from './dining-light.js';
import {roomKeys,tureen} from './light-sources.js';

export const lateTag=[1816,19,216,202];

// The rolled copper lip follows the profile of the plates at the
// serving counter. On the underside the two sides of the cradle
// meet on the porcelain and the frosted lens stays visible between.
export const cradle=[
 // x offset, z offset, bottom, contact width, height, depth
 ['Dining_bowl',0,0,tureen.height-.049,2.166,.688,1.714],
 ['Dining_lugs',0,1.151,2.571,1.674,.547,.615],
 ['Dining_ears',0,1.755,2.729,.726,.423,.599]
];
export function servingBowl({add,box},colliders,framing,floor){
 const {centres:[[x,z]],half:[w,d],height:h,strap:r}=tureen;
 const print=(g,tone)=>{
  // The pressed handles and strap arrive as triangle soup, while
  // the rolled skins already have indices for the enamel batch.
  if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
  add(g,x,0,z,tone,'flat');
 };
 function rim(tone,points,segments=48){
  const profile=points.map(([a,b])=>new T.Vector2(a,h+b));
  print(new T.LatheGeometry(profile,segments).scale(w,1,d),tone);
 }
 // On a lathe, winding from the pilot at the bottom to the lip
 // keeps the glass facing down. The upper return turns in under
 // the brass collars at both ends of the track.
 const face=[[0,0],[.307,.008],[.64,.047],[.862,.104],[1,.173]];
 rim('opal',face);
 rim('ink',[[1,.173],[1.028,.176],[1.036,.216]]);
 rim('ochre',[[1.036,.216],[1.054,.273]]);
 rim('claret',[[1.054,.273],[1.08,.415]]);
 rim('cedar',[[1.08,.415],[1.101,.465]]);
 rim('ink',[[1.101,.465],[1.101,.477],[1.023,.485]]);
 rim('chalk',[[1.023,.485],[.884,.557],[.402,.57]]);
 rim('ink',[[.402,.57],[0,.57]],24);
 // A continuous forged band. It masks the same width of opal on
 // both flanks of the diffuser, right through the crown of the lens.
 const band=[[-1.041,.263],...face.slice(1).reverse().map(([a,b])=>[-a,b]),...face,[1.041,.263]];
 for(const [tone,wide,drop] of [['ink',r,.036],['oak',r*.56,.042]]){
  const path=band.map(([a,b])=>[w*a,h+b-drop]);
  path.push(...band.slice().reverse().map(([a,b])=>[w*a,h+b+.017]));
  const strip=new T.Shape(path.map(q=>new T.Vector2(...q)));
  print(new T.ExtrudeGeometry(strip,{depth:2*wide,bevelEnabled:false}).translate(0,0,-wide),tone);
 }
 // An open handle at each end, pressed out as one curved piece.
 // A brass pivot sits between the returns of the dark carrier.
 for(const sign of [-1,1]){
  const ear=new T.Shape();
  ear.moveTo(1.232,.189);ear.lineTo(1.768,.189);
  ear.bezierCurveTo(2.109,.189,2.158,.581,1.948,.596);
  ear.lineTo(1.141,.596);ear.closePath();
  const gap=new T.Path();
  gap.moveTo(1.412,.486);gap.lineTo(1.916,.486);
  gap.bezierCurveTo(1.963,.474,1.891,.281,1.765,.281);
  gap.lineTo(1.465,.281);gap.closePath();
  ear.holes.push(gap);
  const g=new T.ExtrudeGeometry(ear,{depth:.172,bevelEnabled:false,curveSegments:12});
  print(g.translate(0,h,-.086).rotateY(-sign*Math.PI/2),'ink');
  const v=z+sign*1.854;
  box(x,h+.549,v-.158*sign,.218,.071,.529,'ochre',.016);
  const b=z+sign*1.316;
  box(x,3.146,b,.176,.281,.117,'ocean',0,true);
  box(x+.69,3.172,b,1.427,.126,.126,'ink');
  box(x+.709,3.145,b,1.342,.05,.141,'pewter');
  box(14,3.241,b,.39,.178,.26,'walnut');
  box(14,3.215,b,.255,.139,.287,'oak');
 }
 // Cast metal over the feed, with unpainted flats under the pins.
 function disc(s,a,b,radius,deep,tone,n=24){
  const g=new T.CylinderGeometry(radius,radius,deep,n).rotateZ(Math.PI*.5);
  // The rear face of each smaller collar is buried in the previous
  // one. Leave the large end cap so the eye can pass either end.
  if(a>1.12){
   const {start,count}=g.groups[s>0?1:2];
   g.setIndex(Array.from(g.index.array).filter((_,i)=>i<start||i>=start+count));
  }
  print(g.translate(a*s,h+b,0),tone);
 }
 for(const sign of [-1,1]){
  box(x+1.07*sign,h+.331,z,.061,.298,.141,'ink',.017);
  disc(sign,1.118,.34,.171,.114,'ink');
  disc(sign,1.178,.34,.138,.027,'oak');
  disc(sign,1.196,.34,.107,.019,'walnut');
  disc(sign,1.217,.34,.064,.048,'ochre',6);
  disc(sign,1.243,.34,.032,.011,'ink',16);
  box(x+1.25*sign,h+.34,z,.009,.011,.046,'pewter');
 }
 const boxes=[];
 for(const [id,u,v,y,a,b,c] of cradle){
  const keys=v?[z-v,z+v]:[z];
  fixtureStops(colliders,id,keys.map(k=>[x+u,floor+y,k]));
  for(const k of keys)boxes.push(new T.Box3().setFromCenterAndSize(
    new T.Vector3(x+u,floor+y+b*.5,k),new T.Vector3(a,b,c)));
 }
 framing?.row(boxes);
}

// Folded carrier hung over the back. Local u follows the seat rail,
// depth points out towards the empty aisle. The front is a single
// sheet of kraft with two side gussets and a worn blue bottom fold.
function lateBag({add,box,label},colliders,backs,x,y,z,ticket){
 const [u,v]=lateOrder.centre(x,z);
 const {lower,size}=lateOrder;
 const panel=(path,d,t)=>{
  const shape=new T.Shape(path.map(([a,b])=>new T.Vector2(a,b)));
  add(new T.ShapeGeometry(shape).rotateY(-Math.PI/2),x-d,0,v,t,'flat');
 };
 const rotate=r=>new T.Quaternion().setFromAxisAngle(new T.Vector3(1,0,0),r);
 // The key falls past the far fold onto the upholstery. Keep the
 // shadow in its leather, clear of the edge trim and the foot rail.
 const shadow=[[.301,1.242],[-.311,1.247],[-.311,.71],[.298,.71]].map(([a,b])=>{
  const r=(.189-.082)/roomKeys.dining.ray[0];
  return [a+r*roomKeys.dining.ray[1],b-r];
 });
 panel([...shadow,[.27,.72],[.3,1.19]],.083,'weft');
 for(const t of [-1,1]){
  const at=v+t*.207;
  box(x,1.393,at,.245,.047,.054,'ink',.011);
  box(x+.097,1.339,at,.049,.145,.054,'ink',.011);
  box(x-.1,1.311,at,.045,.199,.054,'ink',.009);
  box(x-.094,1.395,at,.034,.048,.056,'oak',.006);
 }
 // Dark interior and the paper back. Keep the rolls clear of the rail.
 box(u,1.13,v,.109,.058,.602,'walnut',.012);
 box(x-.095,.998,v,.017,.488,.633,'oak',.006,true);
 box(u,.748,v,.101,.056,.591,'sky',.013);
 for(const t of [-1,1]){
  box(u,.97,v+t*.301,.094,.463,.041,'tuck',.012,true);
  box(u,1.19,v+t*.305,.094,.071,.033,'biscuit',.009);
 }
 box(x-.18,.951,v,.015,.449,.654,'oak',.006,true);
 box(x-.176,1.173,v,.027,.074,.662,'sunleaf',.011,true);
 panel([[-.314,.761],[.31,.761],[.31,.823],[.192,.823],[-.248,.816]],.1885,'ocean');
 panel([[-.304,.837],[-.263,.862],[-.216,1.051],[-.284,.937]],.189,'tuck');
 panel([[.322,.765],[.24,.84],[.28,1.03]],.189,'tuck');
 panel([[-.31,1.134],[-.1,1.117],[.312,1.129],[.315,1.071],[-.287,1.087]],.189,'clay');
 label(ticket,x-.191,.979,v+.051,.365,.315,-Math.PI/2,-.073);
 box(x-.193,1.132,v+.113,.009,.046,.094,'pine',.003,false,rotate(.091));
 // Split the two loaves lengthwise to fit the shallow pocket.
 // Score the crust on its own radius. The cuts have a dark
 // underside with a little flat of flour showing above.
 function roll(a,turn,long){
  const R=long?.092:.107;
  const p=long?[[.055,0],[R,.07],[R,.339],[.081,.38],[.058,.405],[.028,.417],[0,.419]]:
   [[.076,0],[R,.084],[R,.19],[.097,.226],[.067,.253],[.042,.261],[0,.266]];
  const base=[u+.001,1.122,v+a],q=rotate(turn);
  const bread=(g,colour)=>add(g.scale(.39,1,1),...base,colour,'flat',q);
  const arc=Math.PI/4;
  const profile=p.map(([r,h])=>new T.Vector2(r,h));
  bread(new T.LatheGeometry(profile,16,-3*arc,4*arc),long?'ochre':'sand');
  bread(new T.LatheGeometry(profile,16,arc,4*arc),'clay');
  for(const h of long?[.118,.199,.278]:[.141]){
   for(const [shift,scale,colour] of [[.002,.023,'walnut'],[.004,.012,'sunleaf']]){
    const path=new T.PlaneGeometry(.234,1,10,1),points=path.attributes.position;
    for(let i=0;i<points.count;i++){
     const t=points.getX(i)/.117,k=t*.99,height=h-.043*t;
     const y=height+(points.getY(i)+.5)*scale*(1-t*t);
     points.setXYZ(i,-(R+shift)*Math.cos(k),y,(R+shift)*Math.sin(k));
    }
    bread(path,colour);
   }
  }
 }
 roll(-.08,-.453,true);roll(.127,.217,false);
 const foot=y+lower;
 backs.push(new T.Box3().setFromCenterAndSize(new T.Vector3(u,foot+size[1]/2,v),new T.Vector3(...size)));
 fixtureStops(colliders,'Dining_order',[[u,foot,v]]);
}

// A separate section of the same dining mesh. The prepared room has
// real table leaves, partitions, seats and settings. Replace only its
// woodwork and lights here and keep the native collision and seat IDs.
export function fitDiningGallery({box,pipe,label,add},colliders,framing,room,placard){
 const [cx,y,cz]=room.center,backs=[],shades=[],spans=[];
 const front=Math.PI;
 for(const [dx,dz] of leaves){
  const x=cx+dx,z=cz+dz;
  box(x,.852-leaf.height/2,z,leaf.width,leaf.height,leaf.depth,'cedar',.005,true);
  for(const k of [-1,1]){
   box(x,.758,z+k*.773,leaf.width+.08,.069,.039,'ink',.007);
   box(x,.779,z+k*.799,leaf.width+.035,.035,.018,'ochre');
   box(x+k*.106,.853,z,.012,.004,1.48,'sand');
  }
 }
 // A common supply bridges the two original ceiling saddles. The new
 // sections are square ended so no doubled cornice crosses the join.
 const mid=cx+(joinPlaces[0][0]+joinPlaces[1][0])*.5;
 box(mid,3.366,cz+5,7.03,.184,.313,'claret',0,true);
 box(mid,3.279,cz+5,7.276,.068,.372,'linen');
 for(const s of [-1,1])box(mid+s*.073,3.324,cz+5,.054,.212,.389,'walnut');
 function bulbs(x,z,across){
  spans.push([x,y+3.243,z,0,across?Math.PI/2:0]);
  for(const d of [-.77,0,.77]){
   // The window bay can hang low. Lift the two shared-table
   // clusters clear of the view across the booth backs to the pass.
   const a=x+(across?0:d),b=z+(across?d:0),h=(d?2.823:2.761)+(across?0:.318);
   shades.push([a,y+h-.234,b]);
   box(a,(h+3.301)/2,b,.046,3.217-h,.046,'ocean');
   // Three enamel drums on the native lamps, recessed opal below.
   const r=d?.215:.272;
   add(new T.CylinderGeometry(.061,r,.085,24),a,h+.038,b,'walnut');
   add(new T.CylinderGeometry(r,r,.16,24,1,true),a,h-.081,b,'pine');
   add(new T.CylinderGeometry(r+.004,r+.004,.032,24,1,true),a,h-.141,b,'pewter');
   add(new T.CylinderGeometry(r-.021,r-.021,.049,24),a,h-.184,b,'opal','flat');
  }
 }
 let id=16;
 for(const [dx,dz] of joinPlaces){
  const x=cx+dx,z=cz+dz;
  bulbs(x,z,false);
  // Number on the front lip instead of a third tent card on the food.
  // Clip the holder to the *outside* of the folded hem. The
  // lowest fold projects to 851 mm, well past the timber lip.
  box(x,.792,z-.82,.103,.054,.112,'ochre',.008);
  box(x,.666,z-.878,.263,.238,.047,'ink',.018);
  label(placard(id++),x,.666,z-.9025,.211,.21,front);
 }
 // At this row the outer ceiling steps up by 100 mm. Seat the four
 // saddles against both skins. The plated feed covers the joint in
 // between, at the height of the upper part of the shade support.
 const sill=cz+19.935;
 const ends=[-21.3,...windowPlaces.map(([u])=>u),21.3];
 for(let j=1;j<ends.length;j++){
  const xa=ends[j-1]+(j>1?.156:0),xb=ends[j]-(j<ends.length-1?.156:0);
  const x=cx+(xa+xb)/2;
  box(x,3.431,sill,xb-xa,.163,.211,'walnut');
  box(x,3.345,sill,xb-xa,.027,.124,'pewter');
 }
 for(const [i,[dx,dz]] of windowPlaces.entries()){
  const x=cx+dx,z=cz+dz;
  bulbs(x,z,true);
  box(x,3.391,z,.313,.234,3.97,'claret',0,true);
  box(x,3.279,z,.372,.068,3.706,'linen');
  for(const k of [-1,1]){
   const u=x+k*wing.offset;
   if(i===1&&k<0)lateBag({add,box,label},colliders,backs,u,y,z,lateTag);
   const c=i===1||i===2?'pine':'claret';
   // The leather is recessed between shaped stiles. A shadow gap
   // separates the upholstered section from the solid kick plate.
   box(u,.155,z,.134,.31,wing.depth-.044,'walnut',.027);
   box(u,.758,z,.124,1.174,wing.depth-.024,'ink',.045,true);
   for(const s of [-1,1]){
    const a=u+s*.058;
    box(a,.824,z,.047,.932,3.256,c,.022,true);
    box(a,.322,z,.048,.028,3.273,'ochre');
    for(const offset of [-1.353,-.208,1.271]){
     box(a+s*.021,.817,z+offset,.016,.812,.021,'ink');
     for(const h of [.508,1.142])
      pipe([a,h,z+offset],[a+s*.033,h,z+offset],.025,'sand');
    }
    const end=z+s*1.654;
    box(u,.713,end,wing.width,1.319,.102,'walnut',.033);
    box(u,.284,end,.172,.092,.106,'ochre',.012);
   }
   box(u,1.335,z,.164,.078,3.392,'cedar',.034);
   box(u,1.289,z,.171,.024,3.306,'ochre');
   if(k<0){
    box(u,1.137,z-1.7,.163,.209,.055,'ink',.012);
    label(placard(id),u,1.137,z-1.73,.153,.169,front);
   }
   backs.push(new T.Box3().setFromCenterAndSize(new T.Vector3(u,y+wing.height/2,z),
    new T.Vector3(wing.width,wing.height,wing.depth)));
  }
  id++;
 }
 framing?.row(backs);
 fixtureStops(colliders,'Dining_hood',shades);
 fixtureStops(colliders,'Dining_yoke',spans);
}
