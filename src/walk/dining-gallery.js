import * as T from 'three';
import {joinPlaces,leaves,leaf,windowPlaces,wing} from '../plan/dining-places.js';
import {fixtureStops} from './album-kit.js';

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
