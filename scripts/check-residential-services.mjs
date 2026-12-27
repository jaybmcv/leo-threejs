// Hardware prints share one set of maps and stay behind the existing
// collision face. The phone layout has no fitted cabinet to stop at.
import * as T from 'three';
import assert from 'node:assert/strict';
import {createCanvas,Path2D} from '@napi-rs/canvas';
import {paint} from '../src/album.js';
import {dressServiceRooms} from '../src/walk/ship-room-craft.js';
import {phoneServiceSteps,serviceEnamel,serviceSteps} from '../src/walk/residential-services.js';
import {bayAt,sortingLamp,washLamp,linenLamp,wingLamp,serviceSlot,serviceFootprint,cabinetCast} from '../src/walk/service-light.js';
import {transitMount} from '../src/walk/transit-sign-mounts.js';
import {mergeWayfindingSigns} from '../src/walk/sign-array.js';
import {ROOM_ENTRY_HEIGHT} from '../src/v2/room-entries.js';
import {bandOf,BODY} from '../src/walk/collision.js';

globalThis.Path2D=Path2D;
globalThis.document={createElement:()=>createCanvas(8,8)};
// Enter a bay and hold forward at either lateral wall. The body
// stops outside the wall. The eye advances a further 120 mm, so
// leave 200 mm for the linear near plane and a little for pitch.
// At the 4 degree wall stop, the upper edge of the 70 degree
// phone frustum projects a little farther than its centre.
const pitch=4*Math.PI/180,nearReach=.20*(Math.cos(pitch)+Math.sin(pitch)*Math.tan(35*Math.PI/180));
function wallClearance(depth){
 const toLens=BODY.radius+.05-.12-depth;
 assert.ok(depth>.05&&toLens>nearReach+.001,'print enters a held first-person view at '+depth);
}

// A closed service-room lining keeps the long joins, but cannot
// acquire an unrelated numbered hatch from the corridor underneath it.
// Read the coordinates on the actual folded wall faces. The gap
// between the loose thread and the clip must survive the projection
// onto both clients' shallow wall.
function proveStitches(pages,band){
 const strips=[[],[]];
 for(const {o,band:b} of pages){
  if(b.userData.band!==band)continue;
  const {position:a,uv}=o.geometry.attributes;
  for(let i=0;i<a.count;i++){
   const across=-9.58-a.getZ(i),dir=Math.sign(across);
   if(Math.abs(across)<1.8)continue;
   const u=dir*(a.getX(i)+149-3.65),height=a.getY(i)+19.7-4*(band-5);
   const d=Math.round((2-Math.abs(across)-.051)/.18*1000+50);
   strips[dir>0?1:0].push({u,height,d,s:512*uv.getX(i),t:128*uv.getY(i)});
  }
 }
 const [line,kit]=strips,on=(wall,d)=>wall.filter(p=>p.d===d);
 const title=on(kit,102),rim=on(kit,73);
 assert.equal(title.length,4);
 assert.ok(Math.min(...title.map(p=>p.height))-Math.max(...rim.map(p=>p.height))>.02,'clear the frame');
 const thread=on(kit,122).filter(p=>p.u<-.15),card=on(kit,108);
 assert.equal(thread.length,8);
 assert.equal(card.length,4);
 assert.ok(Math.max(...thread.map(p=>p.u))+.015<Math.min(...card.map(p=>p.u)),'expose the end of the thread');
 assert.equal(on(kit,113).filter(p=>p.u>.3).length,16,'four stud faces');
 const tip=on(kit,117).filter(p=>p.u>-.11),eyelet=on(kit,121);
 assert.equal(tip.length,1);
 assert.equal(eyelet.length,3);
 // The five punched holes have a common 86 mm pitch. The
 // two outside turns and both crossings are one continuous line.
 const loops=on(kit,115).filter(p=>p.height<1.55&&Math.abs(p.u)<.2);
 const holes=on(kit,116).slice(0,45);
 assert.equal(loops.length,8);
 for(let i=1;i<=3;i++){
  assert.ok(Math.abs(loops[2*i-1].u-loops[2*i].u)<1e-6,'thread meets across each turn');
 }
 assert.equal(holes.length,45);
 for(let i=0;i<5;i++){
  const punch=holes.slice(9*i,9*i+9).reduce((a,p)=>a+p.u,0)/9;
  assert.ok(Math.abs(punch-(-.2+.4*(21+i*108)/504+(.016-.114*26/68)*.052))<1e-5);
 }
 const dot=241;
 assert.ok(Math.abs(tip[0].u-(-.2+.4*(dot-4)/504+(.016-.114*26/68)*.052))<1e-5,
  'needle lands in the third stitch');
 const word=on(kit,115).filter(p=>p.height>1.64&&Math.abs(p.u)<.2);
 // Full-width words for the straight-on view. MENDING lives in
 // the colour bank, BACKSTITCH and AIR DRY on full-width pages.
 for(const [label,width,height,metres] of [
  [title,376.5,88,1.2],[word,392,80,.357],
  [on(line,114).filter(p=>p.u<-.65),245,80,.467]
 ]){
  assert.equal(label.length,4);
  const span=dim=>Math.max(...label.map(v=>v[dim]))-Math.min(...label.map(v=>v[dim]));
  assert(Math.abs(span('s')-width)<.001&&span('t')===height,'keep the full-width letter cell');
  const w=span('u');
  assert(w>=metres-.0001&&w<=metres+.004,'keep the width of the plate, allowing for the tilt on the card');
 }
 const tail=on(kit,116).slice(45).concat(on(kit,118),eyelet);
 // Unroll the card's slight tilt before checking the unprinted strip.
 const onCard=p=>p.height+.032*p.u;
 assert.equal(tail.length,16);
 const shoulder=on(kit,118);
 assert(shoulder.length===3&&shoulder.every(p=>onCard(p)>1.61&&p.u<.15),
  'eye and shoulders on the card above the sewn row');
 const length=Math.max(...shoulder.map(p=>Math.hypot(p.u-tip[0].u,p.height-tip[0].height)));
 assert(length>.157&&length<.159,'full length of the needle');
 // Interpolate down each edge, in card coordinates, at every point
 // on the next hole. Keep a strip of paper between the two.
 for(const edge of shoulder)for(const hole of holes.slice(27,36)){
  const t=(hole.u-tip[0].u)/(edge.u-tip[0].u);
  assert(t>0&&t<1&&onCard(tip[0])*(1-t)+onCard(edge)*t>onCard(hole)+.01,
   '10 mm clear of the next punch');
 }
 assert(Math.min(...word.map(onCard))-Math.max(...tail.map(onCard))>.021,'separate needle and type');
 const cord=on(line,99),eye=on(line,112).filter(p=>p.u<-.65);
 assert.ok(cord.length===4&&eye.length===4);
 for(const p of cord)assert.ok(p.height>eye[0].height&&p.height<eye[2].height,'cord meets the guide');
 const flanges=on(line,103).filter(p=>p.u<-.74);
 assert.equal(flanges.length,12,'wound reel and both flanges');
 const width=j=>flanges[j+1].u-flanges[j].u;
 assert.ok(width(0)>width(4)+.09&&width(10)>width(6)+.09);
 const pin=on(line,125).filter(p=>Math.abs(p.height-1.898)<.0001);
 assert.equal(pin.length,8,'four clothes pegs');
 // Each peg holds a local peak. The cloth and both turns at
 // the hem droop between them, leaving the reel legend clear.
 const cloth=on(line,115).filter(p=>p.height>1.87).sort((a,b)=>a.u-b.u);
 const peaks=cloth.filter(p=>p.height>1.94);
 assert.equal(peaks.length,4,'both adjoining faces touch the peg');
 for(const p of peaks)assert.ok(pin.some(q=>Math.abs(q.u-p.u)<.031),'peg catches the cloth');
 const [l,mid,r]=cloth.filter(p=>p.height<1.94);
 assert.ok(l.u<peaks[0].u&&mid.u>peaks[0].u&&mid.u<peaks[3].u&&r.u>peaks[3].u);
 assert.ok(peaks[0].height-mid.height>.04&&peaks[3].height-mid.height>.04);
 const hem=on(line,118).find(p=>p.height<1.20);
 assert.ok(hem&&on(line,132).some(p=>p.height>hem.height+.04)
  &&on(line,135).some(p=>p.height>hem.height+.03&&p.height<1.3),'turns in the hem');
 // The smaller blue towel is held at the other two pegs.
 const upper=on(line,108).filter(p=>p.u>.37&&p.height>1.87);
 assert.equal(upper.length,5);
 const high=upper.filter(p=>p.height>1.94);
 assert.equal(high.length,4,'both edges of the tuck and the other corner');
 for(const point of upper)assert.ok(point.u>=.53&&point.u<=.82,'no loose upper corner outside the clips');
 const tuck=high.filter(p=>p.u<.6).map(p=>p.u);
 assert(Math.max(...tuck)-Math.min(...tuck)<.03,'one jaw holds both folds');
 for(const p of high)assert.ok(pin.some(q=>Math.abs(p.u-q.u)<.035),'blue cloth beneath a peg');
 const dip=upper.find(p=>p.u>.62&&p.height<1.93);
 const crest=on(line,142).find(p=>p.u>.45&&p.height<1.45);
 const low=on(line,117).find(p=>p.u>.6&&p.height<1.35);
 assert.ok(dip&&crest&&low&&crest.height-low.height>.06,'carry the tuck through the hem');
 const free=[97,126].map(d=>on(line,d).find(p=>p.u>.45&&p.height>1.32&&p.height<1.4));
 const spread=pts=>Math.max(...pts.map(p=>p.u))-Math.min(...pts.map(p=>p.u));
 assert(free.every(Boolean)&&spread(free)<spread(high)+.04,'weight stays under the pegs');
 assert(Math.abs(crest.u-Math.max(...tuck))<.01,'keep the tuck below its jaw');
 assert(Math.abs(low.u-dip.u)<.025,'lowest corner beneath the dip');
 const legend=on(line,114).filter(p=>p.u<-.65);
 assert.equal(legend.length,4);
 assert.ok(Math.max(...legend.map(p=>p.u))+.08<l.u);
 const fold=on(line,135).find(p=>p.height<1.3&&p.u>0);
 const patch=line.filter(p=>[135,139,143].includes(p.d)&&p.height>1.4);
 assert.equal(patch.length,8);
 for(const p of patch)assert.ok(p.u+.014<fold.u,'keep the repair on the flat');
 const seam=on(line,139).filter(p=>p.height>1.4);
 assert.equal(seam.length,4);
 assert.deepEqual(seam.slice(0,2).map(v=>v.u),seam.slice(2).reverse().map(v=>v.u));
}


// Late packing must yield the same bytes as ten decks of independent
// world sheets. Include both wings, a native sign and a skipped band.
function provePhonePacking(sites){
 const floors=new Map(Array.from(bands.keys(),n=>{
  const g=new T.Group();
  g.userData.band=n;
  g.visible=n!==8;
  return [n,g];
 }));
 const collect=steps=>{
  for(;;){
   const s=steps.next();
   if(s.done)return s.value;
  }
 };
 const local=collect(phoneServiceSteps(sites,floors));
 const world=collect(serviceSteps(sites,floors,true));
 assert.equal(local.length,world.length);
 const distinct=new Set(local.map(e=>e.o.geometry));
 const size=g=>g.attributes.position.array.byteLength;
 const bytes=[...distinct].reduce((sum,g)=>sum+size(g),0);
 const expanded=world.reduce((sum,e)=>sum+size(e.o.geometry),0);
 assert.ok(bytes<expanded/16,'only one local position set per template');
 assert.ok(local.every(e=>e.printOrigin&&e.o.matrixWorld.equals(new T.Matrix4())));
 const pack=pages=>{
  const b=new T.Group();b.userData.band=7;
  for(let j=0;j<2;j++){
   const map=new T.CanvasTexture(createCanvas(256,64));
   const mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({side:T.DoubleSide,map}));
   mesh.name='V2_wayfinding_title';b.add(mesh);
  }
  const signs=mergeWayfindingSigns([b],{latePrint:true});
  collect(signs.addPrint(pages));
  assert.equal(signs.root.children.length,1);
  const g=signs.root.children[0].geometry;
  assert(g.groups.length>1,'hidden band splits the packed draw');
  return g;
 };
 const a=pack(world),b=pack(local);
 assert.deepEqual(a.groups,b.groups);
 assert.ok(a.boundingBox.equals(b.boundingBox));
 assert.ok(a.boundingSphere.equals(b.boundingSphere));
 assert.deepEqual(a.index.array,b.index.array);
 for(const key of ['position','uv','signLayer'])
  assert.deepEqual(a.attributes[key].array,b.attributes[key].array,key);
 console.log('Phone position bytes before packing',expanded,'to',bytes);
}

function proveLining(pages,phone){
 const b=new T.Group();b.userData.band=7;
 const side=pages[0].side;
 for(let j=0;j<2;j++){
  const map=new T.CanvasTexture(createCanvas(phone?256:512,phone?64:128));
  const mesh=new T.Mesh(new T.PlaneGeometry(),new T.MeshBasicMaterial({side,map}));
  mesh.name='V2_wayfinding_title';b.add(mesh);
 }
 const prints=pages.filter(p=>p.band.userData.band===7).map(p=>({...p,band:b}));
 const signs=mergeWayfindingSigns([b],{cases:phone?[]:prints,latePrint:phone});
 if(phone){
  const add=signs.addPrint(prints);
  const mesh=signs.root.children[0],original=mesh.geometry;
  const n=prints.reduce((k,p)=>k+p.o.geometry.index.count,0);
  let turns=0;
  while(!add.next().done){
   assert.equal(signs.proof.layers,2);
   assert.equal(mesh.geometry,original,'partial phone rooms must stay off screen');
   turns++;
  }
  const g=mesh.geometry,position=g.attributes.position;
  // Include small sheets in the budget. The case of ten closets on
  // one deck has no single sheet large enough to yield on its own.
  const vertices=Math.ceil(position.count/4096),packing=Math.floor(n/4096);
  assert.ok(turns>=Math.floor(prints.length/5)+vertices+packing);
  const box=new T.Box3().setFromBufferAttribute(position);
  assert.ok(box.equals(g.boundingBox));
  assert.ok(box.getBoundingSphere(new T.Sphere()).equals(g.boundingSphere));
 }
 const root=signs.root;
 assert.equal(root.children.length,1);
 const mesh=root.children[0],g=mesh.geometry;
 assert.equal(g.groups.length,1);
 let lining=0;
 const tag=g.attributes.signLayer;
 for(let i=0;i<tag.count;i++){
  const value=tag.getX(i);
  if(value-Math.floor(value)!==.875)continue;
  assert.equal(value<0,phone);
  assert.ok(Math.abs(g.attributes.position.getY(i)+11.686)<.006);
  lining++;
 }
 assert.equal(lining,prints.filter(p=>p.lining).reduce((n,p)=>n+p.o.geometry.attributes.position.count,0));
 assert(lining>0);
}

// Follow the shape to the actual mesh. This covers height
// changes and shifts between the room cell and the band as well as
// the independent geometry of the aperture and its print.
function proveLampPair(pages,lamp,room){
 const deck=bandOf(room.y+.25),p=pages.filter(g=>g.band.userData.band===deck);
 const compact=p[0].side===T.DoubleSide;
 const xs=room.polygon.map(v=>v[0]),zs=room.polygon.map(v=>v[1]);
 const x=Math.min(...xs),z=(Math.min(...zs)+Math.max(...zs))/2;
 function hasCorner(plate,u,d,h){
  return p.some(({platePrint,o})=>{
   if(!!platePrint!==plate)return false;
   const a=o.geometry.attributes.position;
   for(let j=0;j<a.count;j++)if(Math.abs(a.getX(j)-x-d)<1e-5&&
    Math.abs(a.getY(j)-room.y-h)<1e-5&&Math.abs(a.getZ(j)-z+u)<1e-5)return true;
   return false;
  });
 }
 // All three cover joints meet the pan, just inside the finished
 // walls. Their last 5 mm are the gap to the perimeter upstand.
 for(const d of [1.28,4.96,6.68])for(const u of [-1.945,1.945])
  assert(hasCorner(false,u,d,3.369),'joint must end before the wall');
 if(lamp===linenLamp){
  for(const [a,b] of lamp.ribs)assert.ok(Math.abs(a+b)<.3);
  for(const [a,b] of serviceFootprint(lamp))assert.ok(Math.abs(a+b)<.002,'off-centre pool');
  // The first ray can reach the front of the work surface. Part
  // of the varnished runner falls in its shadow at the counter.
  const [,,lip,,h]=lamp.casts[1];
  assert(lamp.ribs[0][2]<lip-lamp.ray[0]*(lamp.height-h));
  // Pressed corners leave a chase at the right, with four access
  // covers. The aisle continues the bay's two 750 mm deck cells.
  for(const start of [.073,1.355,5.035,6.755])
   assert(hasCorner(false,-1.778,start,3.37),'missing linen cover');
  for(const end of [.025,7.988])for(const sign of [-1,1]){
   for(const side of [.71,.75])assert(hasCorner(true,sign*side,end,.010),'edge of the runner');
  }
  for(const [l,r,d] of serviceFootprint(lamp))assert.ok(l>-.71&&r<.71&&d<7.1,'light spills past the blue strip');
  const join=!compact&&room.deck>=7&&room.deck<=12;
  for(const sign of [-1,1]){
   assert(hasCorner(true,sign*.71,7.948,.010),'mat binding before post');
   for(const end of [7.988,9.876]){
    assert.equal(hasCorner(true,sign*1.5,end,.011),join,'street connects only on blue landings');
    assert.equal(hasCorner(true,sign*1.5,end,.0045),!compact&&room.deck>=13,'back only the lower sand joints');
   }
  }
 }
 const head=ROOM_ENTRY_HEIGHT;
 const face=8-(.051+.18*(.131-.05));
 // On the return the writing faces back into the room.
 for(const u of [-.402,.452]){
  assert(hasCorner(false,u,face,head+.022),'hall word over opening');
  assert(hasCorner(false,u,face,head+.251),'height over the lintel');
 }
 // The raised shadow only contains the swept solids. The three
 // shallow clips belong on the diffuser, never as loose floor strips.
 if(lamp===sortingLamp){
  const phone=p[0].side===T.DoubleSide;
  const depth=d=>phone ? .05+.085*d : d;
  // The steel shoe stops at 387 mm. At seal height the fixed
  // jamb is 187 mm wide. The corner bead is on the outside.
  const casing=room.door.width*.5+.006+.187,corner=1.85;
  let seal=0;
  for(const page of p){
   const a=page.o.geometry.attributes.position;
   for(let i=0;i<a.count;i++){
    const v=a.getY(i)-room.y,u=a.getZ(i)-z;
    if(a.getX(i)-x>7.9&&v>1.48&&v<1.78){
     seal++;
     assert(Math.abs(u)>casing+.04&&Math.abs(u)<corner-.04,'leave wall clear on both sides');
    }
   }
  }
  // Backing, folded label and residue, plus a five-corner inset,
  // two stem quads and the inner and outer seven-point bowls.
  assert.equal(seal,23+5+8+14);
  for(const s of [-1,1])for(const z of [.025,7.988]){
   for(const u of [1.096,1.156])assert(hasCorner(true,s*u,z,.010),'edge by a packing ledge');
   assert(hasCorner(true,s*1.986,z,.010),'full width of floor');
  }
  for(const [l,r,d] of serviceFootprint(lamp))
   assert(l> -1.09&&r<1.09&&d<4.6,'keep the projection clear of the side beds');
  for(const [u] of cabinetCast(lamp,compact))
   assert.ok(Math.abs(u)<1.06,'the parcel cast ends clear of the blue binding');
  const [l,r,d,,h]=sortingLamp.casts[1];
  for(const u of [l,r])assert.ok(hasCorner(false,u,depth(d),h),'head of case must cast from its rim');
  for(const sign of [-1,1]){
   assert.ok(hasCorner(false,sign*.514,depth(.437),1.61),'shelf post in front of boxes');
  }
  // Seat the actual three cartons. The tied one comes forward
  // of both neighbours but is still inside the stop at .437.
  // Track the wrapper under the stamp as well as the silhouette.
  // Its seam meets the folded face at each end. In particular, the
  // right-hand carton must enclose the 287.5 mm packet underneath.
  const cartons=[[-.334,.147,1.906,.383],[-.005,.157,1.918,.423],[.334,.148,1.964,.392]];
  for(const [i,[c,w,top,d]] of cartons.entries()){
   const centre=(i-1)*.29*1.15;
   assert(Math.abs(c-centre)+.25*1.15/2<w);
   for(const s of [-1,1]){
    const u=c+s*w;
    assert(Math.abs(u)<.514&&d>=.378&&d+.002<.435);
    for(const v of [.173,d])assert(hasCorner(false,u,depth(v),1.674),'shelf contact');
    // Find the actual printed face and use its vertices for the
    // mapping from a point on the side to the colour in the sheet.
    const edge=p.find(({o,map,platePrint})=>{
     if(platePrint)return false;
     const {position:a,uv}=o.geometry.attributes;
     const corner=(j,h,v)=>Math.abs(a.getY(j)-room.y-h)<1e-5&&
      Math.abs(a.getZ(j)-z+u)<1e-5&&Math.abs(a.getX(j)-x-depth(v))<1e-5;
     for(let j=0;j+3<a.count;j++){
      const front=d+.002;
      if(!corner(j,s>0?1.674:top,front)||!corner(j+1,s>0?1.674:top,.173)||
       !corner(j+2,s>0?top:1.674,.173)||!corner(j+3,s>0?top:1.674,front))continue;
      const ctx=map.image.getContext('2d');
      const b=s>0?j:j+3,t=s>0?j+3:j,step=s>0?1:-1;
      const X=512*uv.getX(j);
      for(let z=1;z<4;z++)assert.equal(512*uv.getX(j+z),X,'no crosswise mip gradient');
      function sample(r,h){
       const k=(h-1.674)/(top-1.674);
       const height=(a,b)=>uv.getY(a)*(1-k)+uv.getY(b)*k;
       const Y=128*(1-height(b,t)*(1-r)-height(b+step,t-step)*r);
       return [...ctx.getImageData(Math.floor(X),Math.floor(Y),1,1).data];
      }
      const stock=[paint.biscuit,paint.sand,paint.ochre][i];
      const rgb=color=>color.slice(1).match(/../g).map(x=>parseInt(x,16));
      const side=sample(.04,top-.07),face=rgb(stock),shade=rgb(paint.walnut);
      assert.equal(side[3],255);
      for(let k=0;k<3;k++){
       assert(side[k]<face[k],'end stays darker than the front');
       assert(Math.abs(side[k]-(.64*face[k]+.36*shade[k]))<2,'shade of its own paper');
      }
      if(i===1){
       for(const r of [0,.125,.5,.75,1]){
        const h=1.916-((s<0?69.647:54.252)*(1-r)+61*r)*.239/122;
        assert(sample(r,h)[0]>220,'twine');
        for(const sign of [-1,1])assert(sample(r,h+sign*2.55*.239/122)[0]<160,'ink beside twine');
       }
      }
      return true;
     }
    });
    assert(edge,'missing folded wrapper');
   }
  }
  if(!phone)for(const u of [-1.033,1.033]){
   assert(hasCorner(false,u,.893,1.618));
   assert(hasCorner(false,u,.834,1.629));
  }
  const face=phone ? .712:.892;
  for(let j=0;j<4;j++){
   const v=1.44-.38*j;
   // The bevel must leave the plate and the two colours
   // on the catch at 02 inside a continuous dark key line.
   for(const u of [-.264,-.074])for(const h of [.035,.141])
    assert(hasCorner(false,u,depth(face+.0015),v+h),'number plate');
   if(!j)for(const u of [.219,.301])for(const h of [.059,.127])
    assert(hasCorner(false,u,depth(face+.0015),v+h),'catch seat');
  }
  for(const u of [.229,.291])for(const [h,t] of [[.069,.007],[.117,.006]])
   assert(hasCorner(false,u,depth(face+t),1.44+h),'tag inset on 02');
  const top=1.44+(phone ? -.016:0);
  assert(hasCorner(false,-.042,depth(face+.010),top+.143),'ticket clears seal by 32 mm');
  assert(hasCorner(false,.203,depth(face+.004),top+.058),'cast edge stops before the window');
  if(phone){
   // Check the actual front lip and ticket on every deck. The top
   // corners of both paper and paint must be below the forward fold.
   const lip=1.606,tip=1.586;
   for(const sign of [-1,1])
    assert(hasCorner(false,sign*1.031,depth(.906),lip),'drawer head fold');
   assert(hasCorner(false,.18,depth(.722),tip),'high edge of RE-TIED');
   for(const u of [-.69-.18,-.156,.69-.18])
    assert(hasCorner(false,u,depth(.715),1.569),'top drawer plate');
   assert(lip-tip>=.019&&lip-1.569>=.035);
  }
  // Read the two edges of the blade, its bearing on the right fork,
  // and the unprinted gap between the handling marks from the mesh.
  const guide=(u,v,d)=>assert(hasCorner(false,-2+.051+.18*(d-.05),3.65-u,v),'cutting rail');
  for(const u of [-.833,.8])for(const h of [1.649,1.739])guide(u,h,.11);
  guide(.8,2.018,.081);
  guide(.79,1.731,.118);
  for(const u of [.416,.622])for(const h of [1.624,1.764])guide(u,h,.101);
  // Physical drawer pull centres in ship-fixture-service. Test every
  // drawer, not just the one in the detail photograph.
  for(const u of [-.69,0,.69])for(let i=0;i<4;i++){
   const grip=.3+.38*i-.022,D=depth(phone ? .911 : .9165);
   const back=phone?depth(.715):D;
   assert.ok(hasCorner(false,u-.076,D,grip-.0085)&&hasCorner(false,u+.076,back,grip+.0085));
   if(phone)assert.ok(D-back>.016&&D-back<.017);
  }
 }
 if(lamp===washLamp){
  const phone=p[0].side===T.DoubleSide;
  const depth=d=>phone ? .05+.085*d : d;
  for(const end of [.025,7.988])for(const s of [-1,1]){
   assert(hasCorner(true,1.204*s,end,.010),'width of laundry apron');
   assert(hasCorner(true,1.986*s,end,.010),'return up to wall');
  }
  for(const [l,r] of serviceFootprint(lamp))assert(l>-1.204&&r<1.204,'keep light on the apron');
  for(const sign of [-1,1]){
   for(const end of [.025,7.988]){
    for(const u of [1.164,1.248])assert(hasCorner(true,sign*u,end,.012),'full length channel');
    for(const u of [1.186,1.218])assert(hasCorner(true,sign*u,end,.013),'both sides of the seam');
   }
   for(const cross of [1.1,6.9])for(const delta of [-.088,.088])
    assert(hasCorner(true,sign*1.175,cross+delta,.015),'two returns over the cross seams');
  }
  const [left,right,face,,high]=washLamp.casts[1];
  for(const u of [left,right])assert.ok(hasCorner(false,u,depth(face),high),'header and cast must change together');
  for(const u of [-.898,.898])assert.ok(hasCorner(false,u,depth(.443),2.009),'unbroken light spans the beam');
  // A cut through the turned edge of the folding ledge. The light
  // follows the bevel the builder left, a continuous piece end to end.
  const [l,r,d,,h]=washLamp.casts[0];
  for(const x of [l,r]){
   assert.ok(hasCorner(false,x,depth(d),h),'front fold casts');
   assert.ok(hasCorner(false,x,depth(.9065),1.159),'top of bevel');
   const shoulder=x-Math.sign(x)*.021;
   for(const H of [1.1018,1.1371])
    assert.ok(hasCorner(false,shoulder,depth(.9235),H),'flat of the bevel');
   const u=x-Math.sign(x)*.018;
   for(const [D,H] of [[.922,1.144],[.9135,1.153]]){
    assert.ok(hasCorner(false,u,depth(D),H),'uninterrupted inset');
    assert.ok(D+H>.925+1.1375,'opal clears bevel');
   }
  }
  // At the 1.245 m cabinet stop the lens is another .12 m forward.
  // The whole lip needs to clear a horizontal 20 cm plane, including
  // the centre where a dark divider used to break the light.
  for(const {o:{geometry}} of p){
   const pos=geometry.attributes.position;
   for(let k=0;k<pos.count;k++){
    const H=pos.getY(k)-room.y;
    if(H<=1.079||H>=1.16)continue;
    const D=pos.getX(k)-x;
    if(D<1.05&&Math.abs(pos.getZ(k)-z)<1.09)
     assert.ok(D<=depth(.924),'crouched lens loses ledge');
   }
  }
  // At the exact clip distance the front face can drop out on a
  // horizontal gaze. Four vertices of the backing should match the
  // prepared web, including its tone. The strip covers both drums.
  let nWeb=0;
  for(const {o:{geometry},map} of p){
   const {position:v,uv}=geometry.attributes;
   for(let i=0;i<v.count;i++){
    if(Math.abs(v.getX(i)-x-depth(.9235))>1e-5)continue;
    const H=v.getY(i)-room.y;
    if(H<1.1017||H>1.1372)continue;
    const rgba=map.image.getContext('2d').getImageData(uv.getX(i)*512,(1-uv.getY(i))*128,1,1);
    assert.deepEqual([...rgba.data],[170,163,198,255],'match the original lavender');
    nWeb++;
   }
  }
  assert.equal(nWeb,4);
  // The preparation uses a 342 mm torus with a 25 mm section.
  // Both edges, the front and the return, enclose even the outer lip.
  assert.ok(.371*Math.cos(Math.PI/52)>.342+.025);
  for(const u of [-.53,.53]){
   for(let j=0;j<52;j++){
    const a=j*Math.PI/26;
    for(const d of [.897,.975])
     assert.ok(hasCorner(false,u+.371*Math.cos(a),depth(d),.56+.371*Math.sin(a)),room.id+' broken rim');
   }
   for(const s of [-1,1]){
    // Enclose the existing aluminium fixture (.99 + .034 / 2)
    // while leaving space under the last row of DOSE.
    for(const d of phone?[depth(.934)]:[.935,.921]){
     assert(hasCorner(false,u+.338+s*.111,d,phone?1.012:1.009),'return over pull');
     assert(hasCorner(false,u+.338+s*.111,d,.942),'do not dip below the strip');
    }
    assert(hasCorner(false,u+.338+s*.105,depth(.939),.9935),'grip below the name');
   }
   // Both groups of slots sit clear of the lip. The old vent
    // reaches .906 at its front and spans .133 to .187.
    for(const w of [-.4765,.4765])for(const v of [.112,.194])
     assert.ok(hasCorner(false,u+w,depth(.908),v),'seal the original intake');
    assert.ok(Math.hypot(.381-.079,.56-.172)>.371+.11);
    for(const a of [-.381,.381])for(const w of [-.079,.079])for(const v of [.125,.172])
     assert.ok(hasCorner(false,u+a+w,depth(.911),v),'open intake beside the rim');
    for(const h of [.1085,1.0715])assert.ok(hasCorner(false,u-.508,depth(.901),h),'unbroken enamel');
  }
  // Each quad must bridge both planes. Checking the vertices alone
  // wouldn't catch a loose ring or a missing last segment.
  const walls=[0,0];
  for(const {o:{geometry}} of p){
   const pos=geometry.attributes.position,idx=geometry.index.array;
   for(let k=0;k<idx.length;k+=3){
    let near=0,far=0;
    for(let j=k;j<k+3;j++){
     const d=pos.getX(idx[j])-x;
     if(Math.abs(d-depth(.897))<1e-5)near++;
     if(Math.abs(d-depth(.975))<1e-5)far++;
    }
    if(near&&far&&near+far===3)walls[pos.getZ(idx[k])<z?1:0]++;
   }
  }
  assert.deepEqual(walls,[104,104]);
  // The stock bottle in dressServiceRooms has diameter 130 mm at
  // d=.26. Its white sticker reaches .3305 and its cap stops at .30.
  const jars=phone ? [[.085,1.275],[.268,1.275],[.068,1.675],[.227,1.675]] :
   [[.092,1.275],[.322,1.275],[.092,1.675],[.322,1.675]];
  for(const [u,foot] of jars){
   assert.ok(u-.066>-.026&&u+.066<.512);
   for(const v of [foot,foot+.222])for(const s of [-1,1]){
    assert.ok(hasCorner(false,u+s*.048,depth(.333),v),'word on the bottle flat');
    assert.ok(hasCorner(false,u+s*.066,depth(.285),v),'label returns over both shoulders');
   }
   for(const side of [-.039,.039]){
    assert.ok(hasCorner(false,u+side,depth(.302),foot+.274),'cap meets the neck');
   }
  }
 }
 const {map,o}=p.find(q=>q.platePrint);
 const a=o.geometry.attributes,ctx=map.image.getContext('2d');
 const level=mm=>Array.from({length:a.position.count},(_,i)=>i)
  .filter(i=>Math.round((a.position.getY(i)-room.y)*1000)===mm);
 const edge=cabinetCast(lamp,compact);
 assert.equal(level(18).length,edge.length,'one connected cabinet silhouette');
 for(const [u,v] of edge)assert.ok(hasCorner(true,u,-v,.018),'shadow is registered on the plate');
 function sample(mm){
  const i=level(mm)[0];
  return [...ctx.getImageData(512*a.uv.getX(i),128*(1-a.uv.getY(i)),1,1).data].slice(0,3);
 }
 const stock=sample(10),lit=sample(14);
 assert.ok(lit.every((v,k)=>v-stock[k]>8&&v-stock[k]<21),'floor must survive the wash');
 for(const [l,r,d] of serviceSlot(lamp)){
  for(const u of [l,r])assert.ok(hasCorner(false,u,d,lamp.height),room.id+' missing diffuser corner');
 }
 for(const [l,r,d] of serviceFootprint(lamp)){
  for(const u of [l,r])assert.ok(hasCorner(true,u,d,.014),room.id+' missing pool corner');
 }
}

const rooms=[],bands=new Map(),items=[];
for(let i=0;i<10;i++){
 const y=-19.7+i*4,band=bandOf(y+.25),x=-149,z=9.58;
 bands.set(band,{userData:{band}});
 rooms.push({id:'neighborhood-'+(i+1)+'-parcels',name:'Parcels',kind:'service',deck:i+6,y,
  frame:{origin:[x+4,y,6],yaw:0},door:{outward:[1,0],center:[x+8,y,z],width:8/3},
  polygon:[[x,z-2],[x,z+2],[x+8,z+2],[x+8,z-2]]});
 items.push({matrix:new T.Matrix4().makeTranslation(x+.55,y,z)});
}
// The phone's landing trim shares the sign draw. Check all its
// vertices independently, then exercise the original room checks on
// the unchanged case and ceiling layers below.
function separateFront(pages,rooms,phone){
 const trim=pages.filter(({o,platePrint})=>{
  const a=o.geometry.attributes.position;
  for(let i=0;i<a.count;i++)if(a.getX(i)>-141){
   if(!platePrint)return true;
   assert(rooms.every(r=>r.id.endsWith('-linen')),'only Linen has a carpet insert');
  }
  return false;
 });
 assert.equal(trim.length,phone?rooms.length:0);
 if(!phone)return pages;
 assert.equal(new Set(trim.map(p=>p.map)).size,1);
 for(const r of rooms){
  const item=trim.find(t=>t.band.userData.band===bandOf(r.y+.25));
  assert.equal(item.side,T.DoubleSide);
  assert.equal(item.doors.length,0);
  assert.equal(item.map.image.width,512);
  const {position,uv}=item.o.geometry.attributes;
  // Two folds of six vertices meet each outside corner. Check
  // those separately from the existing 246-vertex front limit.
  let returns=0,feet=0;
  // A mitre is at the intersection of two wall stops. Its distance
  // to the player is bounded along the bisector. Keep the entire
  // near rectangle clear, including its wide phone corners.
  const cornerClearance=(depth,across)=>{
   wallClearance(Math.min(depth,across));
   const toBody=(2*(BODY.radius+.05)-depth-across)/Math.SQRT2;
   const edge=.2*Math.tan(35*Math.PI/180)*844/390;
   assert.ok(toBody>Math.hypot(.12+nearReach,edge)+.001);
  };
  const layer=item.map.image.getContext('2d');
  for(const [centre,stock] of [[32,'enamel'],[224,'flight']]){
   for(let x=-13;x<13;x++){
    const col=layer.getImageData(centre+x,112,1,1).data;
    const ink=x< -10||x>=10||x>=-2&&x<2;
    assert.equal('#'+Buffer.from(col).subarray(0,3).toString('hex'),paint[ink?'ink':stock].toLowerCase());
   }
  }
  // Follow the return from the long rail round each corner.
  // At its top the vertical joint runs to the underside of the
  // cornice, including the stretch above the door lintel. The rail
  // turns below the mitre with no line through its face.
  for(const end of [0,8])for(const side of [-1,1]){
   const corner=new Set(),rail=new Set();
   for(let i=0;i<position.count;i++){
    const x=Math.abs(position.getX(i)+149-end);
    const z=side*(position.getZ(i)-r.door.center[2]),h=position.getY(i)-r.y;
    const t=Math.round(128*(1-uv.getY(i))),u=Math.round(512*uv.getX(i));
    if(z>1.91&&x<.09&&t===112&&[25,39,217,231].includes(u)){
     cornerClearance(x,2-z);
     assert.equal(u,(h<.99?224:32)+(x<2-z?-7:7));
     if(h<.99)feet++;
     corner.add([x,z].map(k=>Math.round(1e4*k)).join('/')+'/'+Math.round(h*1e3));
    }
    if(Math.abs(x-.057)<1e-5&&Math.abs(z-1.943)<1e-4&&t===76)
     rail.add(u+'/'+Math.round(h*1e3));
   }
   assert.deepEqual(corner,new Set([
    '526/19194/995','526/19194/3186','806/19474/995','806/19474/3186',
    '570/19150/225','570/19150/850','850/19430/225','850/19430/850'
   ]));
   assert.deepEqual(rail,new Set(['246/22','5/995']),'continuous trolley rail');
  }
  for(const z of [-1.948,1.948])for(const y of [ROOM_ENTRY_HEIGHT+.003,3.372]){
   let corner=false;
   for(let i=0;i<position.count;i++)if(Math.abs(position.getX(i)+141+.0534)<1e-5&&
    Math.abs(position.getY(i)-r.y-y)<1e-5&&
    Math.abs(position.getZ(i)-r.door.center[2]-z)<1e-5)corner=true;
   assert(corner,'return behind the hall light');
  }
  // The two strips covering the deep existing trims are outside
  // the vertical reach of the near plane at a standing wall stop.
  // Reject any triangle connecting those strips to eye height.
  const far=new Map(),within=(a,b)=>Math.abs(a-b)<1e-5;
  const covers=new Set();
  let text=0,right=0,left=0,post=0,rim=0,pad=0,symbol=Infinity;
  for(let i=0;i<position.count;i++){
   const d=position.getX(i)+149,u=r.door.center[2]-position.getZ(i),h=position.getY(i)-r.y;
   const v=uv.getY(i),w=uv.getX(i);
   assert.ok(v>=0&&v<=1&&w>=0&&w<=1);
   assert.ok(h>.01&&h<3.38);
   if(Math.abs(u)>=1.95){
    // Only the two short mitres lie outside the inside lining.
    // Check the actual projected corners against both original
    // outside faces, including clearance on the diagonal approach.
    const x=d-8,z=Math.abs(u)-2;
    const outer=Math.max(x,z);
    assert(within(Math.min(x,z),-.007),'both edges behind the original wall');
    assert(Math.abs(u)>r.door.width*.5);
    if(within(outer,.0515)){
     wallClearance(Math.hypot(x,z));
     assert([.015,.20,3.2075,3.372].some(y=>within(h,y)));
     if(within(h,.015)||within(h,3.372)){
      covers.add([Math.sign(u),x>0,h>1].join('/'));
      assert.equal(w*512,x>0?34:62,'seam on the street side');
     }else{
      returns++;
      assert.equal(w*512,h<1?16:96,'top of the shoe or underside of the light');
     }
    }else{
     // As with the inside shoe and cornice, the two deep returns
     // must stay outside the eye in every triangle, on both sides.
     const low=within(outer,.084);
     assert(low||within(outer,.1395),'mitre inside existing trim');
     assert(low?within(h,.015)||within(h,.20):within(h,3.2075)||within(h,3.35));
     returns++;
     assert.equal(w*512,low?16:128,'skirt or crown outside the panel');
     far.set(i,low?'skirt':'head');
    }
    continue;
   }
   if(d>8){
    wallClearance(d-8);
    if(h<ROOM_ENTRY_HEIGHT)assert.ok(Math.abs(u)>r.door.width*.5);
    // A clean pictogram at both arm's length and hall distance.
    // Check the order of the four surfaces on the left post.
    if(u<0){
     if(h<.025)post=Math.max(post,d);
     if(Math.abs(h-1.282)<.001)rim=d;
     if(Math.abs(h-1.30)<.001)pad=d;
     if(h>1.31&&h<1.58)symbol=Math.min(symbol,d);
    }
    // The new word fits below the original location line.
    if(v>.52) {
     assert.ok(h>2.58&&h<2.92);
     if(w>.5)assert.ok(u>1);
     else assert.ok(u< -1);
     text++;
    }
   }else if(h<=.205&&(within(d,.087)||within(d,7.913)||within(Math.abs(u),1.913))){
    if(d>7.9)assert.ok(Math.abs(u)>r.door.width*.5);
    if(within(Math.abs(u),1.913)){if(u<0)left++;else right++;}
    far.set(i,'shoe');
   }else if(h>=3.19&&within(Math.abs(u),1.857)){
    if(u<0)left++;else right++;
    far.set(i,'crown');
   }else if(within(Math.abs(u),1.943)&&(within(d,.085)||within(8-d,.085))||
    within(Math.abs(u),1.9474)&&(within(d,.0806)||within(8-d,.0806))){
    cornerClearance(Math.min(d,8-d),2-Math.abs(u));
   }else if(d>7.94){
    wallClearance(8-d);
    if(h<ROOM_ENTRY_HEIGHT)assert.ok(Math.abs(u)>r.door.width*.5);
   }else if(d<.06)wallClearance(d);
   else {
    wallClearance(2-Math.abs(u));
    if(u<0)left++;
    else right++;
   }
  }
  assert.equal(covers.size,8,'both mitres from foot to cornice');
  assert.equal(returns,24);
  assert.equal(feet,4*4,'one strip under each rail turn');
  assert.ok(position.count-returns-feet<=246);
  for(const end of ['skirt','head'])assert.equal([...far.values()].filter(k=>k===end).length,8);
  assert.equal([...far.values()].filter(k=>k==='shoe').length,24);
  assert.equal([...far.values()].filter(k=>k==='crown').length,24);
  const ix=item.o.geometry.index;
  for(let j=0;j<ix.count;j+=3){
   const a=[0,1,2].map(i=>ix.getX(j+i)),key=a.map(i=>far.get(i)).find(Boolean);
   if(!key)continue;
   const h=a.map(i=>position.getY(i)-r.y);
   if(key==='shoe'||key==='skirt')assert(Math.max(...h)<.226,'kick plate beyond the eye');
   else assert(Math.min(...h)>3.18,'soffit beyond the eye');
  }
  assert.ok(post>8&&post<rim&&rim<pad&&pad<symbol&&symbol<8.07);
  // Two joins and clamps, a steel shoe and a cornice on each side.
  assert.equal(left,32);
  assert.equal(right,32);
  assert.equal(text,4);
 }
 return pages.filter(p=>!trim.includes(p));
}

const cabinets=items=>({groups:[{name:'ship-finish-service-parcels',items}]});
for(const phone of [false,true]){
 let pages;
 if(phone){
  const art=serviceSteps(rooms,bands,true);
  let next,count=0;
  do{next=art.next();count++}while(!next.done);
  assert.ok(count>=10);
  pages=next.value;
 }else pages=serviceEnamel(rooms,bands,cabinets(items));
 proveLining(pages,phone);
 pages=separateFront(pages,rooms,phone);
 for(const r of rooms)proveLampPair(pages,sortingLamp,r);
 const layers=new Set(pages.map(p=>p.map));
 assert.ok(layers.size>=2&&layers.size<=10);
 assert.equal(pages.length,10*(layers.size+1));
 assert.equal(pages.filter(p=>p.platePrint&&p.lining).length,10);
 let verts=0,left=0,right=0,returns=0;
 for(const {o,printed,doors,side,band,map,platePrint} of pages){
  assert.ok(printed&&o.matrixWorld.equals(new T.Matrix4()));
  assert.equal(doors.length,0);
  assert.equal(side,phone?T.DoubleSide:T.FrontSide);
  const {position,uv}=o.geometry.attributes;
  verts+=position.count;
  assert.equal(map.image.width,512);
  for(let i=0;i<position.count;i++){
   const x=position.getX(i)+149,z=position.getZ(i)-9.58;
   const y=position.getY(i)+19.7-4*(band.userData.band-5);
   if(platePrint)assert.ok(x>0&&x<8&&Math.abs(z)<2&&y>.006&&y<.021);
   else if(y>3)assert.ok(x>0&&x<8&&Math.abs(z)<2&&y>3.19&&y<3.4);
   else if(x>7.8){
    assert.ok(x<7.95&&x>=7.86&&Math.abs(z)<1.95&&y>.008);
    if(y<ROOM_ENTRY_HEIGHT)assert.ok(Math.abs(z)>4/3);
    wallClearance(8-x);
    returns++;
   }
   else if(Math.abs(z)>1.8){
    // The finished wall is 50 mm inside the room boundary. Keep
    // the deepest fold visible at the wall stop on both clients.
    assert.ok(Math.abs(z)>1.85&&Math.abs(z)<1.95&&x>2.69&&x<4.61&&y>1.14&&y<2.09);
    wallClearance(2-Math.abs(z));
    if(z<0)right++;else left++;
   }
   else assert.ok(x>(phone ? .05 : 0)&&x<(phone ? .13 : .917)&&Math.abs(z)<=1.04);
   // The liner above 3 m stays grouped with its own room.
   assert.equal(band.userData.band,bandOf(position.getY(i)-(y>3?1:0)));
   assert.ok(uv.getX(i)>=0&&uv.getY(i)>=0&&uv.getX(i)<=1&&uv.getY(i)<=1);
  }
 }
 assert.ok(left>900&&right>900);
 const emblem=10*(5+8+14);
 assert.ok(returns-emblem>=1400&&returns-emblem<=1500);
 assert.ok(verts<12420,'share the printed detail');
 console.log(phone?'Inset':'Case',layers.size,'layers,',verts,'vertices across ten placements');
}
assert.equal(serviceEnamel(rooms,bands,cabinets([])).length,0);
assert.equal(serviceEnamel(rooms,bands,cabinets(items.slice(4))).length,66);

// Follow the walker, the lens and every clip back to one fitting.
function proveSlot(lamp,z){
 const ribs=serviceSlot(lamp),foot=serviceFootprint(lamp);
 for(const [l,r] of serviceSlot(lamp,.125))
  assert.ok(l> -1.90&&r<1.5,'leave the wall and the service rail clear');
 const deck=bayAt(-146,-11.694,z);
 assert.equal(deck.source,lamp.name);
 assert.equal(deck.tone,'lavender');
 const magnitude=Math.hypot(...deck.ray);
 assert(magnitude>.01);
 assert(Math.abs(deck.sin*magnitude-deck.ray[0])<1e-7);
 assert(Math.abs(deck.cos*magnitude-deck.ray[1])<1e-7);
 assert.equal(bayAt(-146,-11.69,6),undefined);
 assert.equal(bayAt(-140.99,-11.694,z),undefined);
 assert.equal(bayAt(-146,-11.54,z),undefined);
 const spread=lamp.height-.014;
 for(const compact of [false,true]){
  const edge=cabinetCast(lamp,compact),corners=[];
  const trim=d=>compact ? .05+.085*d:d;
  for(const [l,r,d,rear,h] of lamp.casts)for(const u of [l,r])for(const v of [rear,d])for(const t of [0,h-.018])
   corners.push([u-deck.ray[1]*t,-trim(v)-deck.ray[0]*t]);
  assert.ok(edge.length>=5&&edge.length<lamp.casts.length*6);
  for(let i=0;i<edge.length;i++){
   const [x,y,z]=edge[i],[u,v]=edge[(i+1)%edge.length];
   assert.equal(z,.018);
   assert.ok(corners.some(([s,t])=>Math.hypot(x-s,y-t)<1e-7),'no ungrounded point');
   for(const [s,t] of corners)assert.ok((u-x)*(t-y)>=(v-y)*(s-x)-1e-7,'all cabinet corners inside the outline');
  }
 }
 for(let i=0;i<ribs.length;i++){
  const [l,r,d]=ribs[i],[a,b,z]=foot[i];
  assert.ok(l<r&&a> -1.986&&b<1.986&&z>.01&&z<7.96);
  for(const offset of [l-a,r-b])assert.ok(Math.abs(offset-deck.ray[1]*spread)<1e-7);
  assert.ok(Math.abs(z-d-deck.ray[0]*spread)<1e-7);
  if(i)assert.ok(ribs[i-1][2]<d);
 }
 for(const [left,right,a,b] of lamp.dogs){
  const i=ribs.findIndex(([,,h])=>h>=b);
  assert.ok(i>0&&a>ribs[i-1][2]);
  const [l,r]=ribs[i];
  assert.deepEqual(ribs[i-1].slice(0,2),[l,r]);
  assert.ok(Math.min(right,r)-Math.max(left,l)>.08&&((left<l)!==(right>r)));
  assert.ok(left>l-.11&&right<r+.11,'a spring extends past the outer lip');
 }
 // No shoulder may bite into either half of a service lamp.
 // Every intermediate section has the same clear aperture.
 if(lamp!==wingLamp){
  assert.equal(ribs.length,5);
  for(const cross of ribs.slice(1,-1))assert.deepEqual(cross.slice(0,2),ribs[1].slice(0,2));
  for(const [l,r] of foot)assert.ok(Math.abs(l+r)<.004,'centre over its working lane');
 }
 const flat=ribs.map(([l,r],i)=>i&&l===ribs[i-1][0]&&r===ribs[i-1][1]?i:-1).filter(i=>i>0);
 assert.ok(flat.length===2&&flat[0]===2,'two straight runs carry the spring pair');
 for(const i of flat){
  assert.ok(lamp.dogs.some(([,,l,r])=>l>=ribs[i-1][2]&&r<=ribs[i][2]),'rib meets a spring on the rim');
  assert.ok(ribs[i][1]-ribs[i][0]>.4,'leave light between the two ribs');
 }
 for(const [l,r,d,back,top] of lamp.casts){
  assert.ok(l<r&&back<d&&d<1&&top>0&&top<lamp.height);
  assert.ok(r-deck.ray[1]*(top-.018)<1.986);
 }
}
proveSlot(sortingLamp,9.58);

// Laundry has two real housings rather than a bank of drawers. Match
// each dial, opening and catch to the existing axes on all ten decks.
const laundry=rooms.map(r=>({...r,name:'Laundry',id:r.id.replace('parcels','laundry'),
 door:{...r.door,center:[-141,r.y,-9.58]},
 polygon:r.polygon.map(([x,z])=>[x,z-19.16])}));
const laundryGroup={name:'ship-finish-service-laundry',
 items:items.map(({matrix})=>({matrix:matrix.clone().setPosition(-148.45,matrix.elements[13],-9.58)}))};
const pair={groups:[laundryGroup]};
assert.equal(serviceEnamel(laundry,bands,cabinets(items)).length,0);
for(const phone of [false,true]){
 const gen=serviceSteps(laundry,bands,phone,pair);
 let step;do{step=gen.next()}while(!step.done);
 const pages=separateFront(step.value,laundry,phone);
 assert.equal(new Set(pages.map(p=>p.map)).size,12);
 assert.equal(pages.length,130);
 proveLining(pages,phone);
 for(const r of laundry){
  proveLampPair(pages,washLamp,r);
  proveStitches(pages,bandOf(r.y+.25));
 }
 let vertices=0,shelf=0,clips=0,liner=0,exit=0,mend=0,line=0;
 const collars=[0,0],lenses=new Set(),plies=new Map(),blueFolds=new Set(),slips=new Set();
 const attachments=[0,0,0,0,0];
 const doors=new Map(),paperTents=new Set();
 for(const {o,band,platePrint,map} of pages){
  const pos=o.geometry.attributes.position,level=band.userData.band;
  if(!doors.has(level))doors.set(level,[0,0]);
  for(let i=0;i<pos.count;i++){
   vertices++;
   const x=pos.getX(i)+149, y=pos.getY(i)+19.7-4*(level-5), u=-9.58-pos.getZ(i);
   if(platePrint||y>3){
    assert.ok(x>.021&&x<8&&Math.abs(u)<1.99);
    assert.ok(platePrint ? y>.008&&y<.021 : y>3.17&&y<3.4);
    liner++;
    continue;
   }
   if(x>7.8){
    assert.ok(x<7.95&&x>=7.86&&Math.abs(u)<1.95&&y>.008);
    if(y<ROOM_ENTRY_HEIGHT)assert.ok(Math.abs(u)>4/3);
    wallClearance(8-x);
    exit++;
    continue;
   }
   if(Math.abs(u)>1.8){
    assert.ok(Math.abs(u)>1.85&&Math.abs(u)<1.95&&x>2.5&&x<4.8&&y>1.12&&y<2.17);
    wallClearance(2-Math.abs(u));
    if(u>0)mend++;else line++;
    continue;
   }
   // Keep the rack over the existing cabinet, including the peg
   // and the note. A phone has no freestanding collision at the wall.
   const counterFoot=Math.abs(y-1.159)<1e-4&&u>.397&&u<1.023&&
    x>(phone ? .094:.527)&&x<(phone ? .1113:.72);
   if(counterFoot||y>1.1595||x<(phone ? .05+.17*.085:.17)){
    const plane=t=>Math.abs(x-(phone ? .05+.085*t:t))<.000012;
    // The tent stands on the 1.159 m top, in front of the .441 m lip.
    // Its two feet and ridge never rise as high as the sock toe.
    if(x>(phone ? .09:.47)){
     assert(x<(phone ? .1113:.72)&&x>(phone ? .094:.527)&&u>.397&&u<1.078);
     assert((Math.abs(y-1.159)<.002||Math.abs(y-1.367)<.0001)&&y<1.494-.12);
     if(plane(.718)&&Math.abs(u-.412)<1e-4&&Math.abs(y-1.159)<1e-4){
      attachments[1]++;
      if(o.geometry.attributes.uv.getX(i)===1/512){
       // A continuous strip of paper must separate the drawn hook
       // from the ruler beside 02, even at the outside of the bend.
       const face=map.image.getContext('2d');
       const px=face.getImageData(340,21,9,85).data;
       for(let r=0;r<85;r++)for(let x=0;x<9;x++){
        const k=(r*9+x)*4;
        assert.equal('#'+Buffer.from(px.slice(k,k+3)).toString('hex'),
         (x===8?paint.clay:paint.opal).toLowerCase());
       }
       // A matching strip keeps the R clear of the open hook.
       const gap=face.getImageData(276,33,8,16).data;
       for(let k=0;k<gap.length;k+=4)
        assert.equal('#'+Buffer.from(gap.slice(k,k+3)).toString('hex'),paint.opal.toLowerCase());
       paperTents.add(level);
      }
     }
     if(plane(.528)&&Math.abs(u-1.008)<1e-4&&Math.abs(y-1.159)<1e-4)attachments[2]++;
     if(plane(.604)&&Math.abs(u-1.016)<1e-4&&Math.abs(y-1.367)<1e-4)attachments[3]++;
    }else{
     assert.ok(Math.abs(u)<.974&&y>1.154&&y<2.536);
     assert.ok(x>(phone ? .055:.07)&&x<(phone ? .09:.462));
     // The one remaining peg crosses the cuff at the upper rail.
     if(plane(.457)&&y>1.95&&u>.69&&u<.73)attachments[4]++;
     assert(!(u>.601&&y<1.493),'strap under the sock');
    }
    if(plane(.303)&&y>1.47&&Math.abs(u)<.37)attachments[0]++;
    if(plane(.406)&&Math.abs(u+.265)<.0001&&Math.abs(y-1.483)<.0001){
     const {uv}=o.geometry.attributes;
     // The handwritten count and the underline move with the paper.
     const ticket=[[140,104],[140,126],[164,126],[164,104]];
     for(const [j,[a,b]] of ticket.entries()){
      assert.equal(512*uv.getX(i+j),a);
      assert.equal(128*(1-uv.getY(i+j)),b);
     }
     slips.add(level);
    }
    // Both rows use the margins of the wall cards. Each coloured
    // band belongs to the face only. The end grain takes a narrow
    // run from the unmarked part of that same sheet.
    if(u<0&&y>1.27&&y<1.93&&o.geometry.attributes.uv.getY(i)<.31&&[.394,.398,.401,.405].some(plane)){
     const row=y>1.6?1:0,blue=plane(.401)||plane(.405);
     const uv=o.geometry.attributes.uv;
     const pixel=uv.getX(i)*512,width=blue?328:396;
     assert(pixel>=3&&pixel<width-3);
     const v=128-uv.getY(i)*128;
     assert(v===90.5||v===125.5);
     assert(u<=-.0319&&u>=-.519,'leave daylight before WASH');
     assert(y<1.504+.4*row,'leave the top clear of the next shelf');
     const id=level*2+row;
     if(!plies.has(id))plies.set(id,[0,0]);
     plies.get(id)[+blue]++;
     if(plane(.405)&&v===90.5&&pixel>.29*width&&pixel<.68*width){
      blueFolds.add(id);
      const rgb=map.image.getContext('2d').getImageData(pixel,98,1,1).data;
      assert.deepEqual([...rgb.slice(0,3)],paint.sky.slice(1).match(/../g).map(x=>parseInt(x,16)));
     }
    }
    shelf++;
    if(u>.64&&y>1.5&&y<2.104&&x>(phone ? .0865:.43))clips++;
    continue;
   }
   assert.ok(Math.abs(u)<1.082&&y>=.023&&y<1.16);
   assert.ok(x>(phone ? .05:.17)&&x<(phone ? .134:.982));
   // Look for both returns at the original pitch, the stamped line
   // on the blue wall, and the same section all the way round the lens.
   const depth=a=>phone?.05+.085*a:a;
   const film=o.geometry.attributes.uv;
   if(Math.abs(x-depth(.897))<1e-5||Math.abs(x-depth(.975))<1e-5){
    const web=Math.abs((1-film.getY(i))*128-7)<.001;
    const back=Math.abs(x-depth(.897))<1e-5;
    assert.ok(Math.abs(Math.hypot(Math.abs(u)-.53,y-.56)-.371)<1e-5,'steel face and return');
    if(web){
     assert.ok(Math.abs(film.getX(i)*512-(back?8:42))<1e-4);
     collars[back?0:1]++;
     continue;
    }
    assert(!back);
    if(!lenses.has(map)){
     lenses.add(map);
     const ctx=map.image.getContext('2d');
     const ink=(u,v)=>'#'+Buffer.from(ctx.getImageData(u,v,1,1).data.slice(0,3)).toString('hex');
     assert.equal(ink(9,7),paint.ink.toLowerCase());
     assert.equal(ink(40,7),paint.sky.toLowerCase());
     // The 14 or 18 mm front stroke, the 9 mm gasket and the bore
     // occupy separate parts of both halves of the same sheet.
     for(const [x,y,dir] of [[123,4,1],[369,123,-1]]){
      const sample=r=>ink(x,y+dir*Math.floor(120*(1-r/.371)));
      // A blue annulus between the lip and the steel turns into a
      // second, pale contour on the phone. Keep one ink edge.
      for(const r of [.369,.362,.359])assert.equal(sample(r),paint.ink.toLowerCase());
      if(phone)assert.equal(sample(.356),paint.ink.toLowerCase());
      else assert.equal(sample(.354),paint.flight.toLowerCase());
      assert.equal(sample(.349),paint.flight.toLowerCase());
      assert.equal(sample(.299),paint.flight.toLowerCase());
      assert.equal(sample(.2905),paint.ink.toLowerCase());
      assert.notEqual(sample(.282),paint.ink.toLowerCase());
     }
    }
    doors.get(level)[u>0?1:0]++;
   }
  }
 }
 assert.deepEqual(collars,[52*20,52*20]);
 assert.equal(lenses.size,2);
 assert.deepEqual(attachments,[160,20,20,30,20]);
 assert.equal(doors.size,10);
 assert.equal(paperTents.size,10);
 for(const counts of doors.values())assert.deepEqual(counts,[54,54]);
 assert.equal(plies.size,20);
 assert.equal(blueFolds.size,20);
 for(const count of plies.values())assert.deepEqual(count,[28,14]);
 // Each pile has shed 15 vertices, from 80 to 65 excluding the loose end.
 assert.equal(slips.size,10);
 assert.equal(shelf,10*(603-2*15-4));
 assert.ok(clips>=360);
 // The pan, housing walls, lenses and two catches. The deck
 // below has eleven faces plus the opening and one cast outline.
 const pan=48+8*washLamp.ribs.length+20+12*washLamp.dogs.length;
 const folded=pan+8*washLamp.ribs.length+44;
 const edge=cabinetCast(washLamp,phone);
 assert.equal(liner,10*(folded+edge.length),'ten covers and wet aprons');
 assert.ok(exit>=1100&&exit<=1200);
 assert.ok(mend>1300&&line>1100);
 assert.ok(vertices-liner-exit-line-mend<12500&&vertices<20300);
 console.log(phone?'Inset':'Housing',vertices,'vertices across ten pairs with service racks');
}
proveSlot(washLamp,-9.58);

// Ten stock counters. In desktop coordinates the drawer front is
// 350 mm forward of the case origin. The handle is 66 mm above its
// centre and the lower rail is at 1.05 m. Check the six positions
// on both clients and all placements before checking the sheet limit.
const linenBays=rooms.map(r=>({...r,id:r.id.replace('parcels','linen'),name:'Linen',
 door:{...r.door,center:[-141,r.y,0]},polygon:[[-149,-2],[-149,2],[-141,2],[-141,-2]]}));
// Exercise the original desktop stock as well as its drawn faces.
// Their jar feet belong above the table and the next blade must
// clear the tallest seal. Neighbouring wash racks stay where built.
function shelfSection(name,heights){
 const band=new T.Group(),baked={bands:new Map([[7,band]])};
 const r={...linenBays[2],deck:8,name,center:[-145,linenBays[2].y,0]};
 const stats=dressServiceRooms(baked,{rooms:[r]},[]);
 assert.equal(stats.serviceRooms,1);
 const stock=band.children.find(o=>o.material.vertexColors);
 const p=stock.geometry.attributes.position,seen=new Set();
 for(let i=0;i<p.count;i++){
  const h=p.getY(i)-r.y;
  if(name==='Linen')assert(h>=1.3949,'rack enters the worktop');
  seen.add(Math.round(h*10000));
 }
 for(const [i,h] of heights.entries()){
  for(const edge of [-.0215,.0215])assert(seen.has(Math.round(10000*(h+edge))));
  if(i===2)continue;
  for(const edge of [.045,.29])assert(seen.has(Math.round(10000*(h+edge))));
 }
}
shelfSection('Linen',[1.51,1.85,2.19]);
shelfSection('Laundry',[1.25,1.65,2.05]);
const linenGroup={name:'ship-finish-service-linen',
 items:linenBays.map(({y})=>({matrix:new T.Matrix4().makeTranslation(-148.45,y,0)}))};
assert.equal(serviceEnamel(linenBays,bands,cabinets([])).length,0);
for(const phone of [false,true]){
 // Mix in a narrow door on the second floor. Only the first
 // cover can pass through a threshold, regardless of order.
 const wide=linenBays[2],narrow={...linenBays[1],door:{...linenBays[1].door,width:1.6}};
 for(const bays of [[wide,narrow],[narrow,wide]]){
  const trial=serviceSteps(bays,bands,phone,{groups:[linenGroup]});
  let done;
  do done=trial.next();while(!done.done);
  const inserts=done.value.filter(p=>p.platePrint&&p.o.geometry.attributes.position.array
   .some((x,i)=>i%3===0&&x>-141));
  assert.equal(inserts.length,phone?0:1);
  if(!phone){
   assert.equal(inserts[0].band,bands.get(bandOf(wide.y+.25)));
   assert.equal(inserts[0].platePrint,'landing');
  }
 }
 const task=serviceSteps(linenBays,bands,phone,{groups:[linenGroup]});
 let step;do{step=task.next()}while(!step.done);
 const parts=separateFront(step.value,linenBays,phone);
 for(const r of linenBays)proveLampPair(parts,linenLamp,r);
 const n=new Set(parts.map(p=>p.map)).size;
 assert.equal(n,8);
 const joins=parts.filter(p=>p.platePrint==='landing');
 assert.equal(joins.length,phone?0:6);
 const liners=parts.filter(p=>p.platePrint==='underlay');
 assert.equal(liners.length,phone?0:3);
 assert.equal(parts.length,10*(n+1)+joins.length+liners.length);
 for(const part of joins.concat(liners)){
  const mat=parts.find(e=>e.band===part.band&&e.platePrint===true);
  assert.equal(part.map,mat.map,'same enamel sheet');
  assert.equal(part.o.geometry.attributes.position.count,4,'straight edges at the post feet');
 }
 // Each drawer and its matching dispenser code share a sheet. The latter
 // has to reach the corresponding compartment across the room.
 for(const r of linenBays){
  const rows=parts.filter(({band})=>band.userData.band===bandOf(r.y+.25));
  const caps=[];
  let common=0,ends=0,upper=0,straps=0,edges=0,headers=0,cases=0;
  for(const {o,map} of rows){
   const {position:p,uv}=o.geometry.attributes;
   const at=(i,x,y)=>Math.abs(uv.getX(i)-x/512)<.00001&&
     Math.abs(uv.getY(i)-(1-y/128))<.00001;
   const near=(i,x,y,h)=>at(i,x,y)&&Math.abs(p.getY(i)-r.y-h)<.0001;
   let here=0,there=0,noun=0;
   for(let i=0;i<p.count;i++){
    // Both long words get a whole line on phones. Check the top left
    // and bottom right corners, including the shared colour page.
    if(near(i,3,phone?4:2,2.141))headers|=1;
    if(near(i,508,phone?124:62,1.808))headers|=2;
    if(near(i,phone?130.25:3,phone?2:65,2.149))headers|=4;
    if(near(i,phone?509:508,phone?122:125,1.816))headers|=8;
    if(at(i,6,85))caps.push(Math.round(1000*(p.getY(i)-r.y)));
    if(near(i,2,2,.545))here++;
    if(near(i,122,2,.247))noun++;
    if(near(i,144,2,.247)){
     assert(near(i-2,336,56,.138),'both corners on the dark drawer');
     // The 16 px gutters still carry the drawer stock at the side
     // and bottom of its name. The top reaches the page border.
     const g=map.image.getContext('2d');
     const key=parseInt(paint.key.slice(1),16);
     for(const area of [[128,0,16,72],[336,0,16,72],[144,56,192,16]]){
      const pixels=g.getImageData(...area).data;
      for(let j=0;j<pixels.length;j+=4)
       assert.equal((pixels[j]<<16)|(pixels[j+1]<<8)|pixels[j+2],key);
     }
     cases++;noun++;
    }
    if(near(i,2,2,1.731))there++;
    if(near(i,2,2,.862)||near(i,2,2,1.192))straps++;
    if(at(i,phone?37:3,84)){
     assert(at(i-1,phone?42:66,84)&&p.getY(i)-r.y<1.4);ends++;
    }
    if(at(i,phone?94:71,84)){
     assert(at(i-1,phone?98:115,84)&&p.getY(i)-r.y>1.4);upper++;
    }
    if(at(i,122,127)){
     // No alternating mirror, the crease always faces the same way.
     assert(uv.getX(i+2)>uv.getX(i));
     assert(p.getZ(i+2)<p.getZ(i));
     edges++;
    }
   }
   if(here||there||noun){
    assert.equal(here,1);assert.equal(there,1);assert.equal(noun,1);common++;
   }
  }
  assert.equal(common,3);
  assert.equal(cases,1);
  assert.equal(headers,15);
  assert.equal(straps,5);
  assert.equal(ends,12);
  assert.equal(upper,4);
  assert.equal(edges,24);
  assert.deepEqual(caps.sort(),[1812,1812,2152,2152]);
 }
 const active=new Map();
 const grips=new Set(),depth=phone ? .05+.945*.085:.945;
 let count=0,chutes=0,ties=0;
 const tieTips=[0,0,0],notes=new Set();
 for(const {o,band,platePrint} of parts){
  const {position:p,uv}=o.geometry.attributes;
  const index=band.userData.band-5;
  for(let i=0;i<p.count;i++){
   const h=p.getY(i)-linenBays[index].y,d=149+p.getX(i),u=-p.getZ(i);
   assert.ok(uv.getX(i)>=0&&uv.getX(i)<=1&&uv.getY(i)>=0&&uv.getY(i)<=1);
   count++;
   if(d>=8){
    assert(d<=9.877,'sill ends at cross hall');
    if(platePrint==='underlay'){
     assert(!phone&&index>=7&&index<=9,'only decks with open joints');
     assert(Math.abs(h-.0045)<1e-5,'keep the sand finish above the joint');
    }else{
     assert(!phone&&index>=1&&index<=6,'no blue insert on tiles or sand');
     assert(platePrint==='landing'&&Math.abs(h-.011)<1e-5,'only enamel under the arrow');
    }
    assert.equal(Math.abs(u),1.5,'no steps along the street edge');
    continue;
   }
   assert.ok(d>0&&Math.abs(u)<2&&h>0&&h<3.4);
   if(platePrint||h>3.185)continue;
   if(!active.has(index))active.set(index,new Map());
   const points=active.get(index);
   const vertex=[u,h,phone?(d-.05)/.085:d].map(x=>Math.round(x*1000)).join('/');
   points.set(vertex,(points.get(vertex)||0)+1);
   if(d>7.8){
    if(h<ROOM_ENTRY_HEIGHT)assert.ok(Math.abs(u)>4/3);
    wallClearance(8-d);continue;
   }
   if(Math.abs(u)>1.8){
    const line=u>0?d-3.65:3.65-d;
    if(u<0&&Math.abs(h-1.6)<.12){
     // Measure from the right edge of the printed flap to the left
     // edge of the reminder. Check the outer corners of the paper
     // too, so both drawings fit in one view at the wall stop.
     const px=uv.getX(i)*512;
     const left=phone?-.261:-.213;
     if(Math.abs(px-509)<.001&&Math.abs(line+.102)<.0001)notes.add(index+':drop');
     if(Math.abs(px-377)<.001&&Math.abs(line-left)<.0001){
      if(Math.abs(h-(phone?1.677:1.65))<.0001)notes.add(index+':crest');
      if(Math.abs(h-(phone?1.501:1.525))<.0001)notes.add(index+':tip');
     }
     if(Math.abs(px-122)<.001&&Math.abs(line)<.14){
      assert(line>-.054&&line<-.048);
      notes.add(index+':type');
     }
     if(Math.abs(line+.063536)<.0001)notes.add(index+':left');
     if(Math.abs(line-.165096)<.0001)notes.add(index+':right');
    }
    if(u>0)for(const [k,y] of [1.447,1.354,1.145].entries()){
     const length=k===0?.048:.072,corner=(k-1)*.512-.102+length/3;
     if(Math.abs(line-corner)<.0001&&Math.abs(h-y+length)<.0001)tieTips[k]++;
    }
    const last=u>0&&line>.43&&line<.62&&h>1.07&&h<1.14;
    assert.ok((last||h>1.14)&&d>2.75&&d<4.55);
    if(h>=2.05){
     // Only the two raised headers and their backings, on the
     // rear 90 mm of the plate. Keep the mouths at waist height.
     const end=u<0?.806:.852;
     assert(h<2.181&&2-Math.abs(u)<.091&&Math.abs(d-3.65)<end);
    }
    wallClearance(2-Math.abs(u));
    if(u<0)chutes++;else ties++;
    continue;
   }
   assert.ok(Math.abs(u)<1.071&&d<depth+1e-5&&h<2.791);
   // The two shelf highlights used to run through the room name.
   // Neither standard may extend up into the lit fascia.
   if(Math.abs(Math.abs(u)-.54)<.023&&h>2.23)assert.fail('post breaks Linen header');
   if(Math.abs(d-depth)<1e-5&&u>.7*Math.round(u/.7))
    grips.add([index,Math.round(u*1000),Math.round(h*1000)].join('/'));
  }
 }
 assert.equal(grips.size,120);
 for(let i=0;i<10;i++)for(const u of [-700,0,700])for(const y of [311,601])
  for(const lip of [-2,8])assert(grips.has([i,u+99,y+lip].join('/')));
 assert.equal(active.size,10);
 for(const pts of active.values()){
  // Two feet on each standard, five fixed tags and the sixth, still on
  // the ledge. A label in the old frame can miss the new fitting.
  const mark=(u,h,d)=>assert.ok(pts.has([u,h,d].map(x=>Math.round(x*1000)).join('/')),'stock alignment');
  for(const x of [-.99,.99])mark(x-.022,.74,.774);
  for(const s of [-1,1]){
   // A continuous back replaces the open gap between the two feet.
   for(const y of [.74,1.38])for(const d of [.256,.304])mark(s*1.012,y,d);
  }
  for(const [u,h] of [[-.805,.74],[.088,.74],[.529,.74],[-.74,1.07],[.127,1.07]])
   mark(u-.061,h+.062,.713);
  // The top tag has 20 mm of steel between it and the pull.
  // Keep both lower label edges inset, on a face ahead of the
  // original stock tag. The drawer handle starts at .921.
  for(const x of [-.7,0,.7]){
   mark(x-.124,.545,.923);
   mark(x+.124,.421,.923);
   mark(x-.339,.125,.919);
   mark(x+.339,.379,.919);
   mark(x-.297,.247,.925);
   mark(x+.297,.138,.925);
   mark(x-.12,.275,.921);
   mark(x-.12,.565,.921);
  }
  const rise=d=>phone?.14*(.795-d):0;
  mark(.247,1.214,.838);
  mark(.413,1.214,.838);
  mark(.268,1.384+rise(.553),.553);
  mark(.237,1.386,.797);
  mark(.431,1.386,.797);
  mark(.281,1.388+rise(.607),.607);
  // Under each band the cloth is drawn in at the waist. A fold to
  // either side swells above the compressed edge of the upper towel.
  for(const [i,x] of [-.805,.088,.529,-.74,.127,.614].entries()){
   const y=i<3?.74:1.07,u=(i%3-1)*.70;
   mark(x,y+.171,.70);
   const end=x<u?u+.229:u-(i%2?.241:.238);
   mark(end,y+.202,.70);
  }
  // Both arms reach the underside. Leave room for the ticket
  // to hang left of the metalwork. The top of the bar is 1.178 m.
  for(const x of [.526,.966])mark(x,1.321,.77);
  for(const x of [.533,.96])mark(x,1.138,.825);
  for(const x of [.56,.932])mark(x,1.178,.822);
  // The folded end behind the rail, the crest on its top edge and
  // the forward return. The crossbar sits at 1.178 m on all ten decks.
  for(const x of [.615,.869]){
   mark(x,1.175,.807);
   mark(x,1.185,.822);
   mark(x,1.181,.836);
   mark(x,1.167,.845);
  }
  mark(.615,1.094,.796);
  mark(.869,1.103,.796);
  // Both sides bend in at the shelf. The stripe follows the
  // lower edge with two copies of each seam, one per colour.
  mark(.647,1.053,.855);
  mark(.847,1.066,.864);
  mark(.627,.961,.846);
  mark(.643,.95,.855);
  mark(.678,.955,.865);
  mark(.717,.949,.871);
  mark(.749,.938,.848);
  mark(.785,.925,.872);
  mark(.82,.929,.887);
  mark(.851,.954,.882);
  for(const t of [0,.16,.29]){
   const seam=[.843+(.84-.843)*t,.958+.108*t,.882-.018*t];
   assert.equal(pts.get(seam.map(a=>Math.round(a*1000)).join('/')),2,'edge shared by both colours');
  }
  mark(-.103,1.385+rise(.556),.556);
  mark(.18,1.413+rise(.64468),.64468);
  mark(-1.04,1.38,.795);
  mark(1.04,1.38+rise(.24),.24);
  if(phone){
   mark(.139,1.38+rise(.644),.644);
   mark(.161,1.415+rise(.608),.608);
  }
  const foot=phone?1.47:1.413;
  mark(.519,foot,.244);
  assert(foot>1.38+rise(.24),'support runs through ticket desk');
  // Both top corners feed the same silhouette as the shelf lip.
  const [l,r,d,,h]=linenLamp.casts[2];
  for(const u of [l,r])mark(u,h,d);
  for(const [i,h] of [1.51,1.85,2.19].entries()){
   if(i===1){
    mark(.002,h-.023,.437);
    mark(.421,h+.024,.437);
   }
   mark(-.58,h-.023,.434);
   mark(.58,h+.024,.434);
   if(!i)assert.ok(h-.023>1.413+rise(.556),'bottom blade hits the pencil');
   else assert.ok(h-.023>1.51+(i-1)*.34+.028+.274,'blade hits a lid');
   if(i<2)for(const u of [.092,.322]){
    mark(u-.048,h+.028,.333);
    mark(u-.039,h+.302,.302);
   }
  }
 }
 assert.equal(notes.size,60);
 assert.deepEqual(tieTips,[10,10,10]);
 assert(chutes>=990&&ties>=1290);
 assert(count-chutes-ties<16900&&count<19580);
 console.log(phone?'Inset':'Linen',n,'sheets,',count,'vertices in ten service bays');
}
proveSlot(linenLamp,0);

// The two rows in each residential wing have opposite door offsets
// on desktop. They share a centred counter, even when the door moves.
// Exercise both rows, all five stations and the control with one
// original cabinet missing. The phone has no such cabinet.
for(const phone of [false,true]){
 const list=[],fitted=[],span=phone?6:4.51,run=phone?6.8:5.31,width=phone?2.2666667:1.64161;
 for(let deck=6;deck<=15;deck++)for(const side of [-1,1])for(const station of [-104,-58,-12,34,80]){
  const y=-19.7+4*(deck-6),x=station-8.4,z=side*(63-(deck-6)*1.25);
  const doorZ=z+(phone?0:side*.43247),left=z-span/2,right=z+span/2;
  list.push({id:'d'+deck+'-housekeeping-'+station+'-'+side,name:'Wing housekeeping',
   kind:'service',deck,y,center:[x+run/2,y,z],door:{center:[x+run,y,doorZ],width,outward:[1,0]},
   polygon:[[x,left],[x+run,left],[x+run,right],[x,right]]});
  fitted.push({matrix:new T.Matrix4().makeTranslation(x+.55,y,z)});
 }
 if(!phone){
  const plan={rooms:list,decks:Array.from({length:15},(_,i)=>({y:(i-10)*4+.3}))};
  for(const r of list){
   const wing=Math.round(r.polygon[0][0]+8.4),side=Math.sign(r.center[2]);
   const {at,label}=transitMount(plan,{wing,side,polygon:r.polygon,deck:r.deck});
   assert.equal(label,'WING '+(side<0?'PORT':'STARBOARD')+'  /  DECKS 06\u201315');
   assert.ok(Math.abs(at[2]-r.door.center[2]+side*1.92)<1e-6);
  }
 }
 if(phone)provePhonePacking([...rooms,...linenBays,...laundry,...list]);
 const atBack=items=>({groups:[{name:'ship-finish-service-housekeeping',items}]});
 if(!phone)assert.equal(serviceEnamel([list[0]],bands,atBack(fitted.slice(1))).length,0);
 const wrong=structuredClone(list[0]);
 wrong.door.center[2]+=.02;
 const miss=serviceSteps([wrong],bands,phone,atBack(fitted));
 assert.deepEqual(miss.next(),{value:[],done:true});
 const runThrough=serviceSteps(list,bands,phone,atBack(fitted));
 let g;do g=runThrough.next();while(!g.done);
 const pages=g.value,perBay=pages.length/list.length;
 assert.ok(Number.isInteger(perBay)&&perBay>0);
 proveLining(pages,phone);
 const entryMaps=new Set(),entries=pages.filter(v=>v.atDoor);
 for(const {map} of entries)entryMaps.add(map);
 assert.equal(entryMaps.size,3);
 assert.equal(entries.length,list.length*3);
 const entryCount=entries.reduce((n,v)=>n+v.o.geometry.attributes.position.count,0);
 assert.ok(entryCount<=(phone?40000:27000));
 const cases=new Set(),maps=new Set(),uvs=new Set(),indices=new Set();
 const slots=new Set();
 let total=0,tools=0,pump=0;
 for(const [i,r] of list.entries()){
  const x=r.polygon[0][0],y=r.y,z=r.center[2];
  const key=bayAt(x+run/2,y+.006,z);
  assert.equal(key?.source,wingLamp.name,r.id);
  assert.equal(key.tone,'lavender');
  assert.equal(bayAt(x+run+.02,y+.006,z),undefined);
  // The rail at -2.1995 straddles a millimetre rounding step.
  // Compare distances instead of rounded keys, within 0.02 mm.
  const points=[];
  // Long labels run away from the eye. Keep all the vertical
  // sampling rows for each, even beside the narrow paper slip.
  const boards=new Map(),underGauge=[];
  let ticketArrows=0;
  const group=pages.slice(i*perBay,(i+1)*perBay);
  proveWingEntry(group.filter(v=>v.atDoor),r,phone);
  for(const {o,map,band,platePrint} of group.filter(v=>!v.atDoor)){
   const geo=o.geometry,{position:v,uv}=geo.attributes;
   assert.equal(band,bands.get(bandOf(y+.25)));
   assert.ok(!cases.has(v));
   cases.add(v);maps.add(map);uvs.add(uv);indices.add(geo.index);total+=v.count;
   for(let j=0;j<v.count;j++){
    const u=z-v.getZ(j),h=v.getY(j)-y,d=v.getX(j)-x;
    assert.ok(Math.abs(u)<span/2&&d>0&&d<run+.072&&h>0&&h<3.4);
    if(platePrint){
     assert(h<=.01801);
     if(Math.abs(h-.010)<1e-5&&u>span/2-.67){
      const data=map.image.getContext('2d').getImageData(512*uv.getX(j),128*(1-uv.getY(j)),1,1).data;
      underGauge.push('#'+Buffer.from(data.slice(0,3)).toString('hex'));
     }
    }
    else if(h>3.1)assert(h>=3.17);
    else if(Math.abs(u)>span/2-.12){
     const recess=span/2-Math.abs(u);
     wallClearance(recess);
     if(phone)assert(recess>.0535,'blades, pipe and shade must clear the lining');
     const blade=u<0;
     if(Math.abs(recess-(.051+.18*((blade ? .104 : .096)-.05)))<1e-5&&
        (!blade||uv.getX(j)<.5)&&
        (blade?[1.871,2.092]:[1.935,2.167]).some(t=>Math.abs(h-t)<1e-5)){
      if(!boards.has(blade))boards.set(blade,[]);
      boards.get(blade).push([uv.getX(j)*512,uv.getY(j)*128]);
     }
     assert.ok(h>1.12&&h<2.2);
     if(u<0){
      assert.ok(d>1.99&&d<4.04);
      tools++;
     }else{
      assert.ok(d>1.29&&d<3.22);
      pump++;
     }
    }
    else if(h>.025&&d<1.3&&Math.abs(u)<=1.10)
     assert.ok(d<(phone ? .14 : .95),'frame projects through cabinet');
    points.push([u,h,d]);
    if(i===0&&Math.abs(512*uv.getX(j)-274)<.001&&Math.abs(128*(1-uv.getY(j))-2)<.001){
     // On the lower half of the ticket the clay point sits to the
     // right of 02, toward the dispenser. The old point is paper.
     const face=map.image.getContext('2d');
     const chip=x=>'#'+Buffer.from(face.getImageData(x,74,1,1).data.slice(0,3)).toString('hex');
     assert.equal(chip(490),paint.clay.toLowerCase());
     assert.equal(chip(294),paint.chalk.toLowerCase());
     ticketArrows++;
    }
    if(i===0&&Math.abs(h-.249)<1e-4&&Math.abs(uv.getX(j)-2/512)<1e-6){
     // Read the actual three rows on the stock sheet. A rule next
     // to the number used to count as an extra bar on every drawer.
     const row=Math.round(u/.70)+1;
     assert.ok(Math.abs(uv.getY(j)-(1-(42*row+2)/128))<1e-6);
     const buf=map.image.getContext('2d').getImageData(65,42*row+21,62,1).data;
     let marks=0,bar=false;
     for(let k=0;k<buf.length;k+=4){
      const ink=buf[k]<64;
      if(ink&&!bar)marks++;
      bar=ink;
     }
     assert.equal(marks,row+1,'count the bars without the separator');
     slots.add(row);
    }
   }
  }
  if(i===0)assert.equal(ticketArrows,1);
  assert.deepEqual(underGauge,Array(2).fill(paint[phone?wingLamp.deck:'flight'].toLowerCase()),
   'carry the floor up to the skirting under the gauge');
  assert.equal(boards.size,2);
  for(const [blade,corners] of boards){
   assert.equal(corners.length,4);
   const range=axis=>{
    const a=corners.map(v=>v[axis]);
    return Math.max(...a)-Math.min(...a);
   };
   assert.equal(range(0),blade?251:235.5);
   assert.equal(range(1),124);
  }
  const marker=(u,h,d)=>assert.ok(points.some(([a,b,c])=>
   Math.abs(a-u)<.00002&&Math.abs(b-h)<.00002&&Math.abs(c-d)<.00002),r.id+' missing '+[u,h,d]);
  const front=(u,h,d)=>marker(u,h,phone ? .05+.085*d : d);
  for(const u of [-.70,0,.70])for(const h of [.28,.64])front(u+.101,h+.076,.946);
  for(const u of [-.61,0,.61]){
   // Both ends of the new handle must cover the original strip.
   for(const s of [-1,1]){
    front(u+s*.061,.997,.713);
    front(u+s*.061,1.021,.713);
   }
   front(u+.254,.985,.707);
   front(u-.254,.889,.707);
  }
  if(phone)for(const s of [-1,1]){
   for(const h of [.877,1.517])front(s*1.014,h,.171);
   for(const h of [1.169,1.479])front(s*1.004,h,.179);
  }
  // Three tops clear the prepared .8785 / 1.2075 / 1.5175 m
  // ledges and the shoulder of each bottle still meets its neck.
  for(const [h,w,near,far] of [[.879,1.074,.903,.194],[1.208,1.044,.795,.238],[1.520,1.044,.795,.238]])
   for(const u of [-w,w])for(const d of [near,far])front(u,h,d);
  for(const u of [-.84,-.64,-.43]){
   front(u-.056,1.215,.585);
   for(const a of [-1,1]){
    front(u+a*.044,1.404,.582);
    front(u+a*.030,1.401,.553);
   }
  }
  for(const u of [.092,.322])for(const h of [1.278,1.678])front(u-.048,h,.333);
  // The lowest point hangs in front of the bin. Mark the separate
  // pleat and follow the woven stripe into the recess at the lip.
  front(.706,1.104,.866);
  front(.638,1.148,.805);
  front(.706,1.113,.866);
  for(const t of [.113,.167]){
   front(.638+t*.057,1.157+t*.165,.805);
   front(.706-t*.011,1.113+t*.209,.866-t*.061);
  }
  front(.591,1.135,.837);
  front(.86,1.356,.421);
  // The glass blade stands on the top sheet. Neither rubber nor
  // the three ridges go through the ledge, even on the shallow cart.
  for(const x of [.614,1.009])front(x,1.52,.72);
  const [along,across]=wingLamp.ray;
  for(const u of [.614,1.009]){
   const z=.72-.06*1.168-.034;
   marker(u-.06*across,1.522,(phone ? .05+.085*z : z)+.06*along);
  }
  front(.70,1.883,.278);
  const blade=(u,h,depth)=>front(u,h,.72-(h-1.52)*1.168+depth);
  blade(.67,1.926,.009);
  blade(.596,1.91,-.018);
  for(const h of [1.73,1.77,1.81])blade(.70-(h-1.73)*.445,h,.012);
  assert(Math.abs(.72-(1.883-1.52)*1.168-.018-.278)<.0001,'handle rests on the clip');
  const clip=phone?-.045:.143;
  // Both lines, the overlap and the ink frame must clear the
  // tray. The metal clip still overlaps the top of the card.
  function ticket(u,h,d){
   const y=1.6635+h*.875-u*.028;
   assert(y>1.534);
   front(clip+u+h*.0245,y,d-.1*h);
  }
  for(const u of [-.084,.197])for(const h of [-.136,-.059,.018])ticket(u,h,.454);
  for(const u of [-.09,.203])for(const h of [-.141,.022])ticket(u,h,.451);
  front(clip+.026,1.671,.467);
  front(clip+.033,1.676,.470);
  // Below 75 mm the phone wall has an extra layer of enamel.
  const wall=(u,h,d)=>marker(-span/2+(phone&&d<.075 ? .0535+.08*(d-.05):.051+.18*(d-.05)),h,3-u);
  wall(.129,1.562,.109);
  // Both ends of BLADES have the same 174 mm setback from
  // their cap. Keep a strip of the top lip above the lettering.
  wall(-.978,2.112,.075);
  wall(.99,2.112,.075);
  wall(-.804,1.871,.104);
  wall(-.098,2.092,.104);
  wall(.816,2.092,.104);
  // Both sides of the empty blade outline, under the ticket.
  wall(-.186,1.371,.069);
  wall(.178,1.433,.069);
  wall(-.173,1.383,.073);
  wall(.165,1.421,.073);
  wall(-.031,1.419,.064);
  wall(.019,1.798,.068);
  wall(-.129,1.657,.109);
  const refill=(u,h,d)=>marker(span/2-.051-.18*(d-.05),h,3+u);
  refill(-1.611,1.645,.108);
  refill(-.04,1.747,.095);
  refill(-1.072,1.935,.096);
  refill(-.282,2.167,.096);
  // A tapered cup, filled below mark one. Check both banks and
  // the line between the two colours against the pressed liner.
  for(const h of [1.48,1.509,1.541]){
   const t=(h-1.48)/(1.708-1.48);
   refill(-.101*(1-t)-.132*t,h,.12);
   refill(.048*(1-t)+.078*t,h,.12);
  }
  for(const h of [1.582,1.662]){
   refill(-.106,h-.034,.118);
   refill(-.033,h+.034,.118);
   refill(-.026,h-.004,.118);
   refill(.052,h+.004,.118);
  }
  refill(-.012,1.62,.118);
  // Both lines at the edge of the tray must stay below the
  // deck rib (3.4 m minus 3 mm of clearance and a 25 mm drop).
  const half=span/2;
  marker(.011-half,3.354,.03);
  marker(half-.011,3.354,run-.008);
  marker(half-.49,3.342,.035);
  marker(half-.308,3.331,.035);
  for(const d of [1.28,run-1.14])marker(.055-half,3.35,d);
  for(const [l,t,d] of serviceSlot(wingLamp))for(const u of [l,t])marker(u,wingLamp.height,d);
  for(const [l,t,d] of serviceFootprint(wingLamp))for(const u of [l,t])marker(u,.014,d);
  for(const u of [.092,.322])for(const h of [1.278,1.678])front(u+.119,h,.251);
  const [a,b]=wingLamp.ray;
  assert(a<0&&b<0,'cast away from the blade side, towards the back wall');
  for(const [u,v,h] of cabinetCast(wingLamp,phone)){
   marker(u,h,-v);
   assert(-v>=.05399&&-v<=.903,'the floor cast cannot run behind or out from the cabinet');
  }
  const edge=cabinetCast(wingLamp,phone).filter(([,v])=>Math.abs(v+.054)<1e-6);
  const reach=phone?(.05+.085*.903-.054)/-a:1.52-.018;
  assert.ok(edge.some(([u])=>Math.abs(u-((phone ? 1.074 : 1.044)-b*reach))<1e-5));
  marker((phone ? 1.074 : 1.044)-b*reach,.018,phone ? .058 : .054);
  const lift=d=>phone ? .05+.085*d : d;
  for(const [u,h,d] of [[-.942,2.642,.063],[.942,2.084,.249]]){
   const t=(lift(d)-.054)/-a;
   marker(u-t*b,h-t,.054);
  }
  const foot=serviceFootprint(wingLamp);
  assert(foot[0][2]>.3&&foot.at(-1)[2]<run-.6);
  for(const [l,r,d] of foot)assert(Math.abs(l+r)<.004&&r<span/2-.75);
  if(phone){
   // The contact is the front edge of the same single contour.
   // Leave at least 80 mm of clear floor to the first lamp cut.
   const toe=.05+.085*.886+.117,shape=cabinetCast(wingLamp,true);
   assert.ok(foot[0][2]-toe>.080);
   assert.deepEqual(shape.filter(([,v])=>-v>.127).map(([u,v])=>[u,-v]),[[-1.025,toe],[1.025,toe]]);
   marker(-span/2+.0535+.08*.011,2.083,1.991);
  }
  else wall(1.009,2.083,.061);
 }
 // A second hand must not cost another set of textures or index buffers.
 assert.equal(slots.size,3);
 assert.equal(maps.size,7);
 assert.equal(uvs.size,perBay-3);
 assert.equal(indices.size,perBay-3);
 assert.ok(total-tools-pump<123000);
 assert.ok(tools>21000&&tools<25000);
 assert.ok(pump>17500&&pump<21000);
 console.log(phone?'Phone wings':'Desktop wings',total-tools-pump,'vertices on 100 cases plus',entryCount,'on 100 doorways,',tools,'on the racks and',pump,'on the pumps');
}

// The sign is on the face with the landing. The inside HALL label
// and the outside name share the door offset, never the cabinet offset.
// Check each triangle under the clear height. Testing vertices alone
// would admit a bar with endpoints outside the passage on both sides.
function proveWingEntry(pages,r,phone){
 const [x,y,z]=r.door.center,edge=r.door.width/2;
 const length=x-r.polygon[0][0];
 const marks=[];
 const stock={enamel:0,returnFace:0};
 for(const {o,map,platePrint} of pages){
  assert.ok(!platePrint);
  const {attributes:{position:p},index}=o.geometry;
  const pts=Array.from({length:p.count},(_,i)=>[z-p.getZ(i),p.getY(i)-y,p.getX(i)-x]);
  marks.push(...pts);
  // Four sides, with a break for the door. Look up the printed
  // colour on the actual door sheet, before packing the room.
  if(phone){
   const {uv}=o.geometry.attributes;
   for(let i=0;i<p.count;i++){
    const u=512*uv.getX(i);
    if(128-128*uv.getY(i)!==90||(u!==120&&u!==207))continue;
    const name=u===120?'enamel':'returnFace';
    if(!stock[name]){
     const rgb=map.image.getContext('2d').getImageData(u,90,1,1).data;
     assert.deepEqual([...rgb.slice(0,3)],paint[name].slice(1).match(/../g).map(x=>parseInt(x,16)));
    }
    stock[name]++;
   }
  }
  for(const [u,h,d] of pts){
   assert.ok(d<=(phone?.0661:.0541)&&d>=-length+.05&&h>0&&h<=3.38);
   if(d>0&&h>=1.25&&h<1.96&&Math.abs(u)>edge+.16)
    assert.ok(Math.abs(u)<edge+.97,'overhang');
  }
  for(let j=0;j<index.count;j+=3){
   const v=[0,1,2].map(n=>pts[index.getX(j+n)]);
   assert.ok(v.every(a=>a[1]>ROOM_ENTRY_HEIGHT)||
    v.every(a=>a[2]<-.09)||v.every(a=>a[0]<-edge)||v.every(a=>a[0]>edge),
    r.id+' opening at '+JSON.stringify(v));
  }
 }
 const anchor=(u,h,d)=>assert.ok(marks.some(([a,b,c])=>
  Math.abs(a-u)<1e-5&&Math.abs(b-h)<1e-5&&Math.abs(c-d)<1e-5),
  r.id+' jamb at '+[u,h,d]);
 for(const s of [-1,1]){
  anchor(s*(edge+.002),.015,phone?.065:.05312);
  anchor(s*(edge+.157),.018,phone?.062:.0512);
  anchor(s*(edge+.111),1.413,phone?.0645:.0528);
  anchor(s*(edge+.006),.018,-.05406);
  if(phone)anchor(s*(3-.0528),.991,-.053);
 }
 anchor(-edge-.921,1.718,phone?.066:.05376);
 const slots=marks.filter(([,h,d])=>d>0&&Math.abs(h-1.544)<1e-5);
 assert.equal(slots.length,12);
 for(const i of [0,1,2]){
  const centre=-edge-.953+.463+.11*i+.099/2;
  for(let j=0;j<=i;j++)for(const s of [-1,1])
   anchor(centre+(j-i/2)*.025+s*.006,1.544,phone?.066:.05376);
 }
 for(const u of [-.402,.452]){
  anchor(u,ROOM_ENTRY_HEIGHT+.022,-.06558);
  anchor(u,ROOM_ENTRY_HEIGHT+.251,-.06558);
 }
 assert.equal(stock.enamel,phone?12:0);
 assert.equal(stock.returnFace,phone?12:0);
 if(phone){
  anchor(-.241,ROOM_ENTRY_HEIGHT+.465,-.0558);
  anchor(-1.128,ROOM_ENTRY_HEIGHT+.619,-.0558);
  for(const s of [-1,1])anchor(s*2.948,3.372,-.0534);
 }
}
