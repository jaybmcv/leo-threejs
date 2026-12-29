import * as T from 'three';
import {S,HANDSET,sheet,cabinPage} from './cabin-page.js';

import {cabinBadge} from './ship-cabin-fittings.js';

function panels(hand,phone){
 const H=phone?HANDSET:S;
 const pos=[],uv=[],idx=[];
 function face(key,a,b,c,d){
  const v=pos.length/3;
  pos.push(...a,...b,...c,...d);
  idx.push(v,v+1,v+2,v,v+2,v+3);
  const [x,y,w,h]=sheet[key]||[1010,1010,0,0],l=x/S,r=(x+w)/S,t=1-y/H,s=1-(y+h)/H;
  uv.push(l,s,r,s,r,t,l,t);
 }
 // Mirror the hardpoints on the inward rows, never the lettering.
 function front(key,x,y,z,w,h,dir=1){
  const u=dir*hand*w/2,t=y+h/2,b=y-h/2,r=z*hand;
  face(key,[x-u,b,r],[x+u,b,r],[x+u,t,r],[x-u,t,r]);
 }
 function side(key,x,y,z,d,h,dir){
  const u=z*hand+dir*d/2,v=z*hand-dir*d/2,t=y+h/2,b=y-h/2;
  face(key,[x,b,u],[x,b,v],[x,t,v],[x,t,u]);
 }
 function cap(key,x,y,z,w,d,dir){
  const l=x-w/2,r=x+w/2,u=z*hand+dir*d/2,v=z*hand-dir*d/2;
  face(key,[l,y,u],[r,y,u],[r,y,v],[l,y,v]);
 }
 function box(key,x,y,z,w,h,d){
  const [outside,border,top,inside=outside]=Array.isArray(key)?key:[key,key,key];
  for(const dir of [-1,1]){
   front(dir>0?outside:inside,x,y,z+dir*d/2,w,h,dir);
   side(border,x+dir*w/2,y,z,d,h,dir);
   cap(dir>0?top:null,x,y+dir*h/2,z,w,d,dir);
  }
 }
 function finish(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.setIndex(idx);
  g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();
  return g;
 }
 return {pos,idx,uv,front,side,cap,box,finish};
}

// Keep the liner 80 mm inside the door and clear of both lamp rails
// at x = ±1.42. The low outboard steps in the hull start 5.5 m beyond
// the centre. The first 7.24 m share one flat roof on every row.
function canopy(hand,cap){
 const base=3.393,edge=1.411;
 const span=(key,x0,x1,v0,v1)=>cap(key,(x0+x1)/2,base,3.70-(v0+v1)/2,x1-x0,v1-v0,-1);
 span('paper',-edge,edge,.08,.595);
 span('intake',-.55,.55,.595,1.105);
 span('paper',-edge,-.55,.595,1.105);
 span('paper',.55,edge,.595,1.105);
 span('paper',-edge,edge,1.105,1.83);
 span('canopyGreen',-1.30,1.30,2.59,5.13);
 span('paper',-edge,edge,5.89,7.32);
 for(const s of [-1,1]){
  const [lo,hi,flip]=s<0?[-edge,0,'Back']:[0,edge,''];
  span((hand>0?'arch':'turn')+flip,lo,hi,1.83,2.59);
  span((hand>0?'turn':'arch')+flip,lo,hi,5.13,5.89);
  const [a,b]=s<0?[-edge,-1.30]:[1.30,edge];
  span('oak',a,b,2.59,2.64);
  span('oak',a,b,5.08,5.13);
  span('current',a,b,2.64,5.08);
 }
}

// The light ship bakes these two sets as sharp boxes in a single draw
// per stock. Some rows have already uploaded and discarded their arrays
// by the time this runs. Only use the matching G6 inventory. A new
// fitting or different mesh stays on its own finish.
function lightKit(o,twin){
 const key=/^Cabin_v2_fit_Residential_(graphite|navy_felt)_polished$/.exec(o.name)?.[1];
 if(!key||o.material.map)return null;
 // In singles the felt draw includes the curved arms of a reading
 // chair. Never approximate that draw with the twin cabin boxes.
 if(!twin&&key==='navy_felt')return null;
 const parts=o.geometry.userData.finishParts;
 if(!parts)return null;
 const n=twin?2:1;
 const wanted=key==='graphite'?{bed_base:n,bedside_controls:n,desk_leg:2,wardrobe:1,wardrobe_vent:4}
                             :{bed_cover:n,upholstered_headboard:n,desk_chair_seat:1,desk_chair_back:1};
 if(parts.length!==(key==='graphite'?7:2)+2*n)return null;
 for(const part of parts){
  const id=part.name?.replace(/^Cabin_v2_/,'');
  if(part.count!==36||!(wanted[id]>0))return null;
  wanted[id]--;
 }
 return key;
}

function bedCases(hand,twin,stock){
 const {box,finish}=panels(hand,true);
 if(stock==='graphite'){
  for(const x of twin?[-1.055,1.055]:[-1.055]){
   box(['apron','ocean','current','heel'],x,.21,-.55,.9789,.3989,2.0789);
   box('ink',x,1.38,-1.56,.19,.29,.025);
  }
  for(const z of [-2.08,-3.02])box(['paper','ocean','ink'],-1.32,.36,z,.413,.713,.048);
  box(['clay','ocean','cedar'],-1.21,1.1,2.75,.6989,2.1789,1.2789);
  for(let i=0;i<4;i++)box('ink',-.81,.24+i*.045,2.75,.008,.012,.28);
 }else{
  for(const x of twin?[-1.055,1.055]:[-1.055]){
   box(['pine','pine','mint'],x,.62,-.2,.9639,.0339,1.3439);
   box(['pine','cedar','cedar','ink'],x,1.02,-1.64,1.0348,.8848,.1048);
  }
  box(['pine','pine','seat'],-.70,.47,-2.55,.6202,.1102,.6002);
  box(['pine','back','oak'],-.41,.86,-2.55,.0873,.5373,.6073);
 }
 return finish();
}

// Portrait tiles in the lower-resolution phone page turn sideways on
// desktop. Always map u from the hinge toward the pull in local space.
function faceUV(uv,j,phone,handTile,wideTile,u,v){
 const [x,y,w,h]=phone?handTile:wideTile;
 uv[2*j/3]=(x+w*(phone?u:1-v))/S;
 uv[2*j/3+1]=1-(y+h*(phone?1-v:1-u))/(phone?HANDSET:S);
}

// Follow the original moving instance. The pivot, proximity test,
// brass handle and room collisions all belong to the prepared cabin.
// Both skins have the guard 80 mm from the free edge of this same door.
function washroom(hand,phone){
 const {pos,uv,box,finish}=panels(hand,phone);
 box(['ink','cedar','oak'],1.015,1.10,1.48,1.07,2.20,.05);
 for(let j=0;j<pos.length;j+=12){
  if(pos[j+2]!==pos[j+5]||pos[j+2]!==pos[j+8])continue;
  for(let k=j;k<j+12;k+=3){
   const u=(pos[k]-.48)/1.07,v=pos[k+1]/2.2;
   faceUV(uv,k,phone,sheet.bath,sheet.transverse,u,v);
  }
 }
 return finish();
}

function washLeaf(o){
 if(o.name!=='Cabin_v2_ensuite-door'||o.material.map)return false;
 const run=o.geometry.userData.finishParts;
 return run?.length===1&&run[0].name==='Cabin_v2_ensuite_door'&&run[0].count===36;
}

// The showerhead and riser share neither a face nor a wall attachment
// on the prepared ship. This back joins them. It ends at the tile and
// sits behind the 25 mm riser. The original shower tray stays clear.
function showerBack(phone,{front,side,cap,pos,uv}){
 const width=.49,height=1.68,mid=1.35;
 front('ink',1.1,mid,3.155,width,height,-1);
 for(let j=pos.length-12;j<pos.length;j+=3){
  const u=(pos[j]-.855)/width,v=(pos[j+1]-.51)/height;
  faceUV(uv,j,phone,sheet.feed,sheet.transverseFeed,u,v);
 }
 for(const s of [-1,1]){
  side(s<0?'pine':'ocean',1.1+width/2*s,mid,3.1875,.065,height,s);
  cap(s<0?'ink':'sky',1.1,mid+height/2*s,3.1875,width,.065,s);
 }
}

// The fitted screen already follows the near-cabin selection and is
// instanced with the desk. Rebuild its 25 mm body with the diagram on
// the room side. Put the small faces of the same circuit in that draw.
// All dimensions below are local metres, before the desktop refit.
function instruments(hand,twin,phone){
 const {pos,idx,uv,front,side,cap,box,finish}=panels(hand,phone);
 // The lightweight walk kept the hardware but omitted the desktop
 // inlays. Mount only on the fixed cases, never on the swinging door.
 if(phone){
  canopy(hand,cap);
  side('locker',-.812,1.1,2.75,1.214,2.116,1);
  front('linen',-1.21,1.1,2.104,.686,2.155,-1);
  // The three narrow stripes run along the long side of the final
  // strip below the blanket and cover. Turn them back up the wall.
  side('wet',.394,1.225,2.39,1.80,2.43,-1);
  const [x,y,w,h]=sheet.wet;
  for(let i=0;i<4;i++){
   const at=uv.length-8+i*2;
   uv[at]=(x+(i<2?w:0))/S;
   uv[at+1]=1-(y+(i===0||i===3?h:0))/HANDSET;
  }
  cap('pad',-1.32,.819,-2.55,.485,1.131,1);
 }
 showerBack(phone,{front,side,cap,pos,uv});
 side('glass',-1.5475,1.37,-2.55,.72,.42,1);
 side(null,-1.5725,1.37,-2.55,.72,.42,-1);
 for(const dir of [-1,1]){
  front(null,-1.56,1.37,-2.55+dir*.36,.025,.42,dir);
  cap(null,-1.56,1.37+dir*.21,-2.55,.025,.72,dir);
 }
 for(const x of twin?[-1.055,1.055]:[-1.055]){
  front('face',x,1.023,-1.572,.972,.80);
  // The phone kit is 104.8 mm deep. The refitted desktop shell
  // reaches 57.6 mm behind centre. Seat the pocket on the outside.
  front(x<0?'pocket':'belt',x,1.001,phone?-1.697:-1.703,.967,.73,-1);
  front(x<0?'early':'late',x,1.37,-1.53,.187,.268);
  front('task',x,1.91,-1.522,.38,.059);
  front('rail',x,1.565,-1.536,.48,.055);
  // On the light ship there is a shelf and a lamp but no connecting
  // post. The full ship already makes it with the headboard.
  if(!phone)continue;
  const sign=Math.sign(x);
  // Turn the whole pattern for opposing beds. Its facing fold and
  // the seam of the actual cover meet at the pillow.
  cap('cover',x,.643,-.2,.962*hand,1.337*hand,1);
  side(x<0?'garnet':'nocturne',sign*1.578,1.555,-.517,1.292,.552,-sign);
  box(null,x,1.707,-1.67,.105,.624,.05);
  // Both halves of each leaf share a midrib. The pot and three volumes sit
  // wholly over the shelf, with the same placement as the desktop set.
  const book=x+.245*sign,plant=x-.215*sign;
  box(null,book,1.701,-1.68,.167,.222,.139);
  front('volumes',book,1.701,-1.606,.166,.222);
  box('ceramic',plant,1.642,-1.67,.128,.104,.12);
  for(const [dx,dz,dy] of [[.13,.02,.1],[-.1,.07,.073],[-.035,-.08,.13],[.074,-.094,.09],[-.091,-.087,.075]]){
   const z=-1.67,w=.041;
   const root=[plant,1.684,z*hand],tip=[plant+dx,1.69+dy,(z+dz)*hand];
   const ridge=[plant+.515*dx,1.707+dy,(z+.515*dz)*hand];
   for(const side of [-1,1]){
    const edge=[ridge[0]-side*dz*.285,ridge[1]-w,ridge[2]+side*dx*.285];
    const i=pos.length/3;
    pos.push(...root,...edge,...tip,...ridge);
    const [u,v]=sheet[side>0?'leaf':'stem'];
    for(let k=0;k<4;k++)uv.push(u/S,1-v/HANDSET);
    idx.push(i,i+1,i+3,i+3,i+1,i+2,i+3,i+1,i,i+2,i+1,i+3);
   }
  }
 }
 // Close to the door, the fittings fill the phone screen. Follow the
 // actual die cuts, using tiny flat colour samples from this same page.
 if(phone)for(const wet of [false,true]){
  const dir=wet?-1:1,x=wet ? .386 : -.808,y=wet?1.225:1.1,z=hand*(wet?2.39:2.75);
  cabinBadge(wet,(shape,lift,depth,stock)=>{
   const start=pos.length/3,g=new T.ShapeGeometry(shape,6);
   const a=g.attributes.position,[u,v]=sheet[stock];
   for(let j=0;j<a.count;j++){
    pos.push(x+depth*dir,y+lift+a.getY(j),z-dir*a.getX(j));
    uv.push(u/S,1-v/HANDSET);
   }
   for(const n of g.index.array)idx.push(start+n);
   g.dispose();
  });
 }
 return finish();
}

// Keep the dark 85 cm braid where the beds leave room. The prepared
// refit drew every thread through the colour ramp, so its bands changed
// with the mip level. Cut the binding in the top plane instead. All
// adjacent panels meet edge to edge at the original 16 mm walking face.
function aisle(hand,phone){
 const {front,side,cap,finish}=panels(hand,phone);
 const z=-.1,y=.016;
 for(const s of [-1,1]){
  front('ink',0,.009,z+s*2.35,.85,.014,s);
  side('ink',s*.425,.009,z,4.7,.014,s);
 }
 cap('ink',0,.002,z,.85,4.7,-1);
 function band(w,d,edge,key){
  for(const s of [-1,1]){
   cap(key,s*(w-edge)/2,y,z,edge,d,1);
   cap(key,0,y,z+s*(d-edge)/2,w-2*edge,edge,1);
  }
 }
 band(.85,4.7,.035,'ink');
 band(.78,4.63,.012,'oak');
 cap('ocean',0,y,z,.756,4.606,1);
 return finish();
}

// These seats are separate from the bed kit. The hull groups by depth,
// then by material. Preserve that split and the exact bounds of the
// furniture in hull-prototypes, including the table offsets on shallow
// bays. No new mesh, seat, lamp position or collision volume.
function windowSeat(part,v,phone){
 const {box,front,finish}=panels(1,phone);
 const z=-v,tx=v<=4.35?-.88:0,tz=z-(v<=4.35?1.15:1.50);
 if(part==='navy_felt'){
  for(const x of [-1.05,1.05]){
   box(['pine','pine','seat'],x,.48,z,.70,.16,.72);
   box(['outside','current','pine','back'],x,.88,z+.394,.70,.64,.108);
   for(const s of [-1,1]){
    const a=x+s*.38;
    box(['ocean','current','ocean'],a,.653,z+.055,.09,.096,.61);
    box('ink',x+s*.35,.582,z-.19,.045,.054,.057);
    box(['tuck','cedar','oak'],a,.728,z,.09,.054,.72);
   }
   // The rear strap doubles as a pull. The left chair still has the
   // folded corner of a ticket tucked beneath it.
   if(x<0)front('paper',x-.135,.888,z+.449,.16,.118);
   box(['cedar','ink','oak'],x,.858,z+.454,.57,.072,.008);
   for(const s of [-1,1])front('tuck',x+s*.242,.86,z+.46,.018,.047);
  }
 }else if(part==='graphite'){
  for(const x of [-1.05,1.05]){
   box(['stood','ocean','ink'],x,.218,z,.64,.344,.64);
   box('ink',x,.023,z,.55,.046,.55);
  }
  box('ocean',tx,.22,tz,.08,.44,.08);
  box('ocean',1.42,.825,z+.70,.04,1.65,.04);
 }else if(part==='oak'){
  box(['cedar','cedar','writing'],tx,.48,tz,.70,.08,.55);
  box('clay',1.30,.205,z-1.10,.325,.41,.325);
  box(['cedar','cedar','ink'],1.30,.43,z-1.10,.36,.04,.36);
 }else if(part==='carpet'){
  box(['ocean','ocean','mat'],0,.018,z-.5,2.92,.012,2.35);
 }else if(part==='warm_diffuser'){
  box(['lamp','lamp','current'],1.42,1.7,z+.70,.28,.22,.28);
 }else throw new Error('Unrecognised cabin seat part');
 return finish();
}

export function fitCabinInstruments(instances,phone=false){
 for(const _ of cabinInstrumentSteps(instances,phone)){}
}

// A visitor may already be walking here when a phone reaches this
// slice. Keep the old set intact until the full sheet and all rows fit.
export function* cabinInstrumentSteps(instances,phone){
 const cache=new Map(),fitted=[];
 let material;
 for(const o of instances){
  if(!o.isInstancedMesh||!o.userData.cabins||o.userData.cabinWalls||o.material.transparent)continue;
  const t=o.userData.template;
  const kit=/^(twin|single)-(-?1)-(?:atrium|space)$/.exec(t);
  const kind=kit&&o.name==='Cabin_v2_fit_Residential_cabin_screen'&&!o.material.map;
  const door=kit&&washLeaf(o);
  const frame=phone&&kit&&lightKit(o,kit[1]==='twin');
  const binding=kit&&/^Cabin_v2_fit_Residential_carpet(?:_polished)?$/.test(o.name);
  const bay=/^(?:single|twin)-1-space\|(3\.8|4\.35|6\.35|8\.35)\|/.exec(t);
  const part=bay&&/^Cabin_v2_fit_Residential_(navy_felt|graphite|oak|carpet|warm_diffuser)(?:_polished)?$/.exec(o.name);
  if(!kind&&!frame&&!door&&(!binding&&!part||o.material.map&&o.material.name!=='Ship_fitted_furniture_and_stairs'))continue;
  if(!material){
   const map=new T.CanvasTexture(yield* cabinPage(phone));
   map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   material=new T.MeshBasicMaterial({name:'Cabin guide and lamp plates',map,toneMapped:false});
  }
  const key=door?'wash'+kit[2]
   :kind||frame?(frame||'screen')+kit[1]+kit[2]
   :binding?'binding'+kit[2]:part[1]+'|'+bay[1];
  if(!cache.has(key)){
   const g=door?washroom(+kit[2],phone)
    :kind?instruments(+kit[2],kit[1]==='twin',phone)
    :frame?bedCases(+kit[2],kit[1]==='twin',frame)
    :binding?aisle(+kit[2],phone):windowSeat(part[1],+bay[1],phone);
   cache.set(key,g);
  }
  const g=cache.get(key);
  // Phones may already have selected the closest forty rooms. Bound
  // the whole row from its fitted matrices, not just the active subset.
  const full=o.userData.near?.all;
  let row;
  if(full){
   const part=new T.Box3();row=new T.Box3();
   for(const m of full)row.union(part.copy(g.boundingBox).applyMatrix4(m));
  }
  fitted.push({o,g,row});
  yield;
 }
 for(const {o,g,row} of fitted){
  o.geometry=g;
  o.material=material;
  if(row)o.boundingBox=row;
  else o.computeBoundingBox();
  o.computeBoundingSphere();
  const box=o.boundingBox.clone().applyMatrix4(o.matrixWorld);
  o.userData.span=[box.min.y,box.max.y];
 }
}
