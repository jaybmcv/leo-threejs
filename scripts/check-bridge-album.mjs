// Offline checks for the render-only fittings. Follow with the actual
// bridge walk and the named frame views for legibility and clearance.
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createCanvas} from '@napi-rs/canvas';
import {Color,Raycaster,Vector3,Quaternion,PerspectiveCamera,Box3} from 'three';
import {FollowCamera,VIEW} from '../src/walk/camera.js';
import {bridgeFittings} from '../src/walk/bridge-fittings.js';
import {flightPane,bridgeCasings} from '../src/walk/bridge-casings.js';
import {hydrateHullLayout} from '../src/plan/envelope-data-v2.js';
import {installFields,hullCover} from '../src/v2/deck-two-fields.js';
import {bayFittings} from '../src/walk/bay-fittings.js';
import {roomKeys,wingLens,receiverLens,chartLens,optic,bankRise,canopy,suspensionX,fittings,workLamp,gantries} from '../src/walk/light-sources.js';
import {paint} from '../src/album.js';
import {plates} from '../src/walk/bridge-plates.js';

const match=process.argv.find(v=>v.startsWith('--layout='));
const layout=JSON.parse(await readFile(match?.slice(9)||'output/leo-interior-v02/layout.json','utf8'));
const room=layout.rooms.find(r=>r.id==='d20-bridge-9');
const before=JSON.stringify(room);
for(const [name,[x,y,w,h]] of Object.entries(plates)){
 assert(x>=0&&y>=0&&x+w<=2048&&y+h<=2560,name+' outside flight sheet');
 for(const [other,[a,b,c,d]] of Object.entries(plates)){
  if(name===other)continue;
  assert(x+w<=a||a+c<=x||y+h<=b||b+d<=y,name+' overlaps '+other);
 }
}
globalThis.document={createElement(tag){assert.equal(tag,'canvas');return createCanvas(1,1);}};
for(const lite of [false,true]){
 globalThis.LEO_WALK_PHONE=lite;
 const follow=new FollowCamera(new PerspectiveCamera(62,16/9,.05,100),{raycast(){return null;}});
 const mesh=bridgeFittings(layout,null,Infinity,follow.furniture),g=mesh.geometry,p=g.attributes.position;
 assert.equal(mesh.userData.noCollide,true);
 assert.equal(mesh.userData.renderOnly,true);
 assert(!Array.isArray(mesh.material)&&!g.groups.length);
 assert.equal(mesh.material.toneMapped,false);
 assert.equal(mesh.material.map.image.width,lite?1024:3072);
 for(const attr of Object.values(g.attributes)){
  assert.equal(attr.count,p.count);
  assert(attr.array.every(Number.isFinite));
 }
 // A sight moves with the viewer. A chair label and the six desk
 // identifiers stay put. Count the tiles in the actual finished batch.
 const uv=g.getAttribute('uv');
 // Unprinted vertices sample white on the same sheet. Check a border
 // as well so that bilinear filtering cannot borrow a nearby label.
 const {image:sheet}=mesh.material.map;
 const tint=g.attributes.color;
 let px,py,plain=0;
 for(let i=0;i<uv.count;i++){
  if(tint.getX(i)===1&&tint.getY(i)===1&&tint.getZ(i)===1)continue;
  const x=Math.floor(uv.getX(i)*sheet.width),y=Math.floor((1-uv.getY(i))*sheet.height);
  if(!plain++){px=x;py=y;}
  assert(x===px&&y===py,'plain enamel reached an inked tile');
 }
 assert(plain>0&&sheet.getContext('2d').getImageData(px-1,py-1,3,3).data.every(v=>v===255),
   'neutral enamel sample is tinted');
 for(const id of ['helmID','port','power','air','drive','radio','relay','data','watch','orbitCard','squelch','handover','signOut','trimCard','correction','charts','logSlip','fixTime']){
  const [u,v]=plates[id];let corners=0;
  for(let i=0;i<uv.count;i++)
   if(Math.abs(2048*uv.getX(i)-u-4)<.01&&Math.abs(2560*(1-uv.getY(i))-v-4)<.01)corners++;
  assert.equal(corners,1,id+' should identify exactly one station or chart');
 }
 // The transferred curve is one drawing across three folded leaves.
 // Check that adjacent panels share their ink as well as their edges.
 {
  const [x,y,w,h]=plates.orbitCard;
  const leaves=[];
  for(let i=0;i<uv.count;i++){
   const u=uv.getX(i)*2048-x,v=(1-uv.getY(i))*2560-y;
   if(u>0&&u<w&&v>0&&v<h&&p.getX(i)<158)
    leaves.push({u,v,pos:new Vector3().fromBufferAttribute(p,i)});
  }
  assert.equal(leaves.length,12,'missing a folded leaf at PORT');
  for(const i of [1,5])for(const [l,r] of [[i,i+3],[i+1,i+6]]){
   const a=leaves[l],b=leaves[r];
   assert(Math.hypot(a.u-b.u,a.v-b.v)<.01&&a.pos.distanceTo(b.pos)<.0001,
    'chart changes course at a crease');
  }
 }
 // Sight each walking-side card from the ordinary approach. A clip
 // can hide a corner even when the printed label is in the batch.
 const standing=[
  ['fixTime',[[155.096,-32.77],[155.5,-29.826],[150.8,-27.7]]],
  ['track',[[183,4],[183.4,5.8]]],
  ['plot',[[183,4],[183.4,5.8]]],
  ['handover',[[155.61,-25.73],[154.55,-25.45],[157.45,-26.26]]],
  ['signOut',[[155.61,-25.73],[154.55,-25.45],[157.45,-26.26]]],
  ['squelch',[[153,30],[157.13,25.56],[157.92,24.94]]],
 ];
 for(const [id,approaches] of standing){
  const [u,v,w,h]=plates[id];
  const corners=[];
  for(let i=0;i<uv.count;i++){
   const a=uv.getX(i)*2048-u,b=(1-uv.getY(i))*2560-v;
   // Track and plot also appear at the consoles behind the sill.
   if((id==='track'||id==='plot')&&p.getX(i)<=192)continue;
   if(a>=3&&a<=w-3&&b>=3&&b<=h-3)corners.push(new Vector3().fromBufferAttribute(p,i));
  }
  assert.equal(corners.length,4,id+' should identify one plaque');
  if(id==='handover'||id==='signOut'){
   // Sight lines alone cannot detect a tilted board hanging in space.
   const [x,y,z]=room.door.center;
   const [at,h]=id==='handover'?[3.938,.667]:[2.314,1.975];
   const extent=id==='handover'?.48:.06;
   assert(corners.every(v=>Math.abs(v.x-x-at)<.002&&Math.abs(v.y-y-h)<extent&&
    Math.abs(v.z-z-2.41)<.45),id+' off the watch desk');
  }
  const centre=corners.reduce((vec,c)=>vec.add(c),new Vector3()).multiplyScalar(.25);
  for(const [x,z] of approaches){
   const origin=new Vector3(x,room.y+1.62,z);
   for(const corner of corners)for(const inset of [.15,.61]){
    const target=corner.clone().lerp(centre,inset);
    const direction=target.clone().sub(origin).normalize();
    const hit=new Raycaster(origin,direction).intersectObject(mesh,false)[0];
    assert(hit&&hit.point.distanceTo(target)<.002,id+' occluded at '+target.toArray()+' from '+[x,z]);
   }
  }
 }
 // The helm legends face the pilot. From the two normal approaches
 // and from the seat, verify every bank is visible and the back
 // of its keys still clears the bottom row of the attitude display.
 {
  const [l,top,w,h]=plates.controls;
  let captions=0;
  for(const side of [-1,1]){
   const z=side*7;
   const eyes=[
    new Vector3(183.51,room.y+1.647,z-1.155),
    new Vector3(184.26,room.y+1.647,z-.651),
    new Vector3(184.79,room.y+1.315,z)
   ];
   for(let i=0;i<4;i++){
    const a=z+(i-1.5)*.398,letters=[];
    for(let j=0;j<p.count;j++){
     const x=p.getX(j),y=p.getY(j),u=2048*uv.getX(j),v=(1-uv.getY(j))*2560;
     if(x<185.87||x>185.926||Math.abs(p.getZ(j)-a)>.127)continue;
     if(u<l||u>=l+w||v<top||v>=top+h)continue;
     letters.push(new Vector3(x,y,p.getZ(j)));
    }
    assert.equal(letters.length,4,'A missing legend on channel '+i);
    const centre=new Box3().setFromPoints(letters).getCenter(new Vector3());
    for(const eye of eyes){
     const cast=t=>{
      const d=t.clone().sub(eye).normalize();
      const m=new Raycaster(eye,d,0,eye.distanceTo(t)+.004).intersectObject(mesh,false)[0];
      assert(m&&m.point.distanceTo(t)<.003,'Masked control '+t.toArray()+' from '+eye.toArray()+' at '+m?.point.toArray());
     };
     for(const corner of letters)cast(corner.clone().lerp(centre,.45));
     // Edge-on lettering would also pass the visibility check.
     const height=letters[0].clone().sub(letters[2]);
     const projected=height.cross(centre.clone().sub(eye).normalize()).length();
     assert(projected>.072,'Legend foreshortened on bank '+i);
     cast(new Vector3(186.179,room.y+1.126,z+[-.37,-.14,.154,.412][i]));
    }
    captions++;
   }
  }
  assert.equal(captions,8);
 }
 // Top-down bench for the switchback shadow from the pressure leaf.
 {
  const [x,y,z]=room.door.center;
  const [dx,dz]=roomKeys.bridge.ray;
  const ground=mesh.getObjectByName('Furniture silhouettes');
  const down=new Vector3(0,-1,0),towardDoor=new Vector3(-1,0,0);
  function inDeck(dx0,dz0,h,target){
   const v=new Vector3(x+dx0+dx*h,y+.17,z+dz0+dz*h);
   return new Raycaster(v,down,0,.174).intersectObject(target,false)[0];
  }
  // The port inlay finishes on the same jamb as the handle. The
  // mitre stays solid and the last chevron points back to the door.
  for(const [u,v] of [[1.25,2.179],[2.1,1.853],[7,1.527],[7.635,1.527],[8.345,1.527]]){
   const sample=inDeck(u,-v,0,mesh);
   assert.ok(sample&&sample.point.y>y+.007&&sample.point.y<y+roomKeys.bridge.lift,'exit guide outside deck');
   const c=new Color().fromBufferAttribute(tint,sample.face.a);
   const goal=new Color(paint.teal);
   assert(Math.hypot(c.r-goal.r,c.g-goal.g,c.b-goal.b)<.003,'gap or reversed chevron at '+u);
  }
  assert.equal(inDeck(8.46,-1.527,0,mesh),undefined,'guide leaks over the plate joint');
  // The log case and the cabinet stand on the same shoe. These
  // points used to fall in the light between the jamb and the cover.
  for(const u of [5.34,5.85,6.79]){
   const v=.874, h=(u-2.1)/dx, at=v-dz*h;
   assert(h>1.283&&h<2.125&&Math.abs(at-2.41)<.45);
   assert(inDeck(2.1,at,h,ground),'open seam in the printer shadow');
  }
  // The hanging instruction is the low edge of the lintel.
  for(const side of [-1,1]){
   for(const h of [.55,1.14,2.14]){
    const a=inDeck(.516,side*2.179,h,ground);
    assert(a,'short door return '+side+' at '+h);
   }
   for(const off of [.62,1.7,2.4]){
    assert(inDeck(.48,side*off,2.72,ground),'no lintel across passage');
    assert(inDeck(1.008,side*off,3.12,ground),'short face over exit');
   }
   // The pressed panel stays opaque above its louvre. Test the
   // clipped corner, lower rim and the slot across the door strip.
   for(const [u,h,lit] of [[.24,1.08,false],[.46,1.35,false],[1.12,.75,false],
     [.825,.843,false],[1.34,.888,false],[1.338,.96,true],[.73,.934,true],[.988,.924,true],
     [1.1,.917,true],[1.101,1.113,false],[1.02,1.638,false]]){
    const a=inDeck(.137,side*u,h,mesh);
    const source=new Vector3(x+.31,y+h,z+side*u);
    const b=new Raycaster(source,towardDoor,0,.31).intersectObject(mesh,false)[0];
    for(const [label,hit] of [['emitter',b],['floor',a]]){
     // The lowest port sampling ray crosses the enamel on the way
     // out. It sees the lamp colour as reflected from the strip.
     const strip=side<0&&Math.abs(.137+dx*h+u-dz*h-(1.774+2.179))<Math.SQRT2*.087;
     const tone=new Color(label==='floor'&&strip?paint.mint:paint.sunleaf);
     const t=hit&&new Color().fromBufferAttribute(tint,hit.face.a);
     const match=!!(t&&Math.abs(t.r-tone.r)+Math.abs(t.g-tone.g)+Math.abs(t.b-tone.b)<.003);
     assert.equal(match,lit,label+' misaligned on side '+side+' at '+[u,h]);
    }
   }
  }
 }
 // The native door below the lintel protects the walker. Isolate
 // the raised instruction at shoulder height, where the view can
 // clear the door but intersect the added housing on the way out.
 if(!lite){
  const [x,y,z]=room.door.center;
  const sign=new Box3(new Vector3(x+.926,y+2.295,z-2.82),new Vector3(x+1.094,y+3.175,z+2.82));
  const end=new Vector3();
  let checked=0;
  for(const [yaw,pitch] of [[90,-18],[84,-25],[114,-25],[90,-41]]){
   follow.yaw=yaw*Math.PI/180;
   follow.pitch=pitch*Math.PI/180;
   for(let n=0;n<=44;n++){
    const at=new Vector3(x+2+.075*n,y,z);
    follow.current=VIEW.distance;
    follow.update(1/60,at,1.75);
    if(!follow.ray.intersectBox(sign,end))continue;
    const d=follow.pivot.distanceTo(end);
    if(d>VIEW.distance)continue;
    checked++;
    assert(follow.current<d-.05,'rear lens in EXIT housing at '+[yaw,pitch,n]);
   }
  }
  assert(checked>40,'not enough rays through EXIT');
 }
 // Each end cover lies between the native Console_body and the
 // old outer face. Catch a recessed plate disappearing into the body
 // or a service part getting proud of the original walking stop.
 {
  const ray=new Raycaster();
  ray.far=.36;
  for(const station of [160,165,170])for(const bank of [-24,24]){
   let raised=false;
   for(const offset of [-.396,-.147,.09,.383])for(const y of [.207,.41,.57,.843]){
    ray.set(new Vector3(station+1.42,room.y+y,bank+offset),new Vector3(-1,0,0));
    const hit=ray.intersectObject(mesh,false)[0];
    const end=hit?.point.x-station;
    assert(end>=1.204&&end<=1.2216,'console return outside skin at '+[station,bank,y,offset]);
    if(end>1.207)raised=true;
   }
   assert(raised,'buried console hardware at '+[station,bank]);
  }
 }
 // A latch must stay inside the pressure door's original pull depth.
 // Test both halves from inside, including the cut through the seal.
 {
  const [x,,z]=room.door.center;
  for(const side of [-1,1])for(const [s,h,lo] of [
   [.009,0,.131],[.34,0,.233],[.33,.174,.227],[.45,.09,.15],[.168,.37,.15]
  ]){
   const eye=new Vector3(x+1.5,room.y+1.08+h,z+side*s);
   const hit=new Raycaster(eye,new Vector3(-1,0,0),0,1.55).intersectObject(mesh,false)[0];
   const offset=hit?.point.x-x;
   assert(offset>=lo&&offset<=.24,'bridge latch gap or proud edge at '+[side*s,h]);
  }
 }
 // Sweep across both the corners and flats of the original swivel
 // inset. Its upper surface has to catch the cast, including along
 // the small gap between the split index and the bolt circle.
 {
  for(const degrees of [0,1.875,7.5,15,45,101,174,235,282]){
   const a=degrees*Math.PI/180;
   const v=new Vector3(Math.cos(a),0,Math.sin(a));
   for(const [h,r] of [[.015,.85],[.052,.36]]){
    const start=new Vector3(182.4,room.y+h,0).add(v);
    const hit=new Raycaster(start,v.clone().negate(),0,1).intersectObject(mesh,false)[0];
    assert(hit&&1-hit.distance>=r&&1-hit.distance<r+.005,'swivel return at '+[degrees,h]);
   }
   const start=new Vector3(182.4,room.y+.1,0).addScaledVector(v,.61);
   const hit=new Raycaster(start,new Vector3(0,-1,0),0,.1).intersectObject(mesh,false)[0];
   const y=hit?.point.y-room.y;
   assert(y>.02&&y<roomKeys.bridge.lift,'seat foot outside receiver at '+degrees);
  }
 }
 // Each half of the name faces its approach, clear of the other
 // half and above the seat in the foreground. The old engraving is
 // behind the chart drawer, including its two extreme corners.
 {
  const panel=new Box3(),label=new Box3(),v=new Vector3();
  for(let i=0;i<p.count;i++){
   v.fromBufferAttribute(p,i);
   if(Math.abs(v.x-164.034)<.0001&&v.z>10.46&&v.z<12.7&&v.y>room.y+.36&&v.y<room.y+.63)panel.expandByPoint(v);
   if(Math.abs(v.z-13.997)<.0001&&Math.abs(v.x-162)<1.3&&v.y>room.y+.968&&v.y<room.y+1.21)label.expandByPoint(v);
  }
  const eye=new Vector3(175,room.y+1.63,28),dir=new Vector3();
  for(const bounds of [panel,label]){
   const size=bounds.getSize(v);
   assert(Math.max(size.x,size.z)>1.8&&size.y>.20,'missing plotter inscription');
   for(const x of [bounds.min.x,bounds.max.x])for(const z of [bounds.min.z,bounds.max.z])for(const y of [bounds.min.y,bounds.max.y]){
    const distance=dir.set(x,y,z).sub(eye).length();
    const line=new Raycaster(eye,dir.normalize(),0,distance-.002);
    assert(!line.intersectObject(mesh,false).length,'plotter inscription behind equipment');
   }
  }
  for(const x of [160.27,162,163.73])for(const h of [.30,.51]){
   const probe=new Raycaster(new Vector3(x,room.y+h,14.07),new Vector3(0,0,-1),0,.056);
   assert(probe.intersectObject(mesh,false).length,'exposed original plotter inscription');
  }
 }
 // Check the actual chord between points. A shallow arc can be
 // inside the meridians at its vertices and still cut the old globe
 // between them. Test every face plane and its outer vertices.
 {
  const origin=new Vector3(162,room.y+1.9,12),pt=new Vector3();
  const isGlobe=new Set();
  for(let j=0;j<p.count;j++){
   const r=pt.fromBufferAttribute(p,j).distanceTo(origin);
   if(Math.abs(r-1.105)<.00145){
    assert(Math.abs(r-1.105)<.0006,'outer projector silhouette '+r);
    isGlobe.add(j);
   }
  }
  assert(isGlobe.size>100,'missing navigation globe');
  let surface=0;
  const a=new Vector3(),b=new Vector3(),c=new Vector3();
  const point=(k,v)=>v.fromBufferAttribute(p,g.index.getX(k)).sub(origin);
  for(let j=0;j<g.index.count;j+=3)if(isGlobe.has(g.index.getX(j))){
   assert(isGlobe.has(g.index.getX(j+1))&&isGlobe.has(g.index.getX(j+2)));
   point(j,a);point(j+1,b);point(j+2,c);
   const d=b.sub(a).cross(c.sub(a)).normalize().dot(a);
   assert(Math.abs(d-1.105)<.0006,'plotter surface leaves its clearance '+d);
   surface++;
  }
  assert(surface>0&&surface<6500,'projector face budget');
 }
 // Check both light wells in the prepared geometry. Their open corners
 // must back-project from the floor to the emitter with the same ray
 // as a cast, even on the low lamp variant.
 const {x:wall,y:rise,half,rise:h,mitre,centres}=wingLens;
 const [du,dv]=roomKeys.bridge.ray;
 const col=g.getAttribute('color'),glass=new Color(paint.sunleaf);
 // Pick up the real lamp through the finished batch from a point on
 // the engraved scale. The aperture and its opaque fins must agree
 // with what the low window contributes to the deck print.
 for(const lens of [receiverLens,chartLens]){
  const {x,y,z,half:w,rise:h,mitre:k,blades}=lens;
  const [l,r,a,b]=roomKeys.bridge.bounds;
  const opal=new Color(paint.opal);
  let corners=0;
  for(let i=0;i<p.count;i++){
   if(Math.abs(p.getZ(i)-z)>w+.01||Math.abs(p.getX(i)-x)>.001||Math.abs(col.getZ(i)-opal.b)>.0001)continue;
   const j=p.getY(i)-room.y,u=p.getZ(i);
   const px=x+j*du,pz=u+j*dv;
   const gap=w-Math.abs(u-z),heel=h-Math.abs(j-y);
   assert(Math.min(gap,heel)>-.001&&Math.abs(gap+heel-k)<.001,'broken receiver mitre');
   assert(l<px&&px<r&&a<pz&&pz<b,'receiver light outside bridge deck');
   assert(152.6<px&&px<160&&Math.abs(pz)>18&&Math.abs(pz)<32,'lens reaches past printed opening');
   corners++;
  }
  assert.equal(corners,8,'missing receiver lens');
  if(lens===chartLens)for(const s of [-1,1]){
   const hanger=new Raycaster(new Vector3(x-1,room.y+3.057,z+s*(w+.052)),new Vector3(1,0,0),.65,1);
   assert(hanger.intersectObject(mesh,false).length,'unhung chart lens');
  }
  const ray=new Vector3(-du,1,-dv).normalize();
  for(const v of [y-.34*h,y,y+.34*h]){
   for(const [u,open] of [[0,true],...blades.flatMap(([offset,d])=>
    [[offset,false],[offset-d/2-.19,true],[offset+d/2+.19,true]])]){
    if(lens===chartLens){
     // From the gallery only the physical frames interrupt the view.
     const eye=new Vector3(x-.53,room.y+v,z+u);
     const opaque=new Raycaster(eye,new Vector3(1,0,0),0,.69).intersectObject(mesh,false);
     assert.equal(!opaque.length,open,'chart lamp blocks gallery glass at '+[v,u]);
    }
    const start=new Vector3(x+du*v,room.y,z+u+dv*v);
    // Follow the same ray after stepping clear of the floor.
    start.addScaledVector(ray,.033/ray.y);
    const hit=new Raycaster(start,ray,0,12).intersectObject(mesh,false)[0];
    assert(hit,'receiver outline fails to reach its carrier');
    const lit=Math.abs(hit.point.x-x)<.002&&Math.abs(col.getZ(hit.face.a)-opal.b)<.0001;
    assert.equal(lit,open,'receiver shutter disagrees with the light at '+[v,u]);
   }
  }
 }
 for(const centre of centres){
  let corners=0;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i)-room.y,z=p.getZ(i);
   if(Math.abs(x-wall)>.001||Math.abs(z-centre)>half+.01||Math.abs(col.getY(i)-glass.g)>.00001)continue;
   const px=x+du*y,pz=z+dv*y,back=(px-wall)/du;
   const gap=half-Math.abs(pz-back*dv-centre),heel=h-Math.abs(back-rise);
   assert(Math.min(gap,heel)>-.001&&Math.abs(gap+heel-mitre)<.001,'wing lamp and projected mitre disagree');
   corners++;
  }
  assert.equal(corners,8,'missing aft wing lamp');
 }
 // The tip and two arms of the luminous V must all be visible
 // from the flight chair, the sill, and the return past AIR.
 if(room.hullFacadeContract?.reveal){
  const centre=room.door.center[2];
  for(const [x,z] of [[186,0],[190,5],[166,-25],[176,-27.7],[190,3],[182,0],[195,0]]){
   for(const a of [0,-1.28,1.28])for(const h of [1.32,1.64]){
    const eye=new Vector3(x,room.y+h,z);
    const tip=new Vector3(wall+.283,room.y+rise-1.25+Math.abs(a)*.505,centre+a);
    const ray=tip.clone().sub(eye);
    const hit=new Raycaster(eye,ray.clone().normalize(),0,ray.length()+.01).intersectObject(mesh,false)[0];
    assert(hit&&hit.point.distanceTo(tip)<.003,'crew pilot hidden from '+[x,z]+' at '+hit?.point.toArray());
    const tint=new Color().fromBufferAttribute(col,hit.face.a);
    assert(Math.abs(tint.g-new Color(paint.frost).g)<.001,'wrong exit lens');
   }
  }
 }
 // From the return walk each pull should read between the two
 // illuminated panels. Nothing extends past the jamb or opens a way
 // through the original crew barrier.
 for(const side of [-1,1])for(const x of [153,166]){
  const door=room.door.center,from=new Vector3(x,room.y+1.62,door[2]);
  const target=new Vector3(door[0]+.137,room.y+.94,door[2]+.96*side);
  const ray=target.clone().sub(from);
  const lens=new Raycaster(from,ray.clone().normalize(),0,ray.length()+.01).intersectObject(mesh,false)[0];
  assert(lens&&target.distanceTo(lens.point)<.002,'inner door lens behind a return');
  assert(Math.abs(col.getZ(lens.face.a)-glass.b)<.001,'wrong door light');
 }
 // The bright lower track stops at the shutter. Outside it the
 // pressure joint belongs to the folded raking member alone.
 const wallFace=(y,z)=>{
  const o=new Vector3(wall+1,room.y+y,z);
  return new Raycaster(o,new Vector3(-1,0,0),0,1.85).intersectObject(mesh,false)[0]?.point.x;
 };
 const port=centres[0],trackY=rise-2.13;
 for(const z of [port-4.45,port-8.54,port-12.43])
  assert(wallFace(trackY,z)>wall+.096,'interrupted lower shutter rail');
 for(const z of [-34.64,-38.3,-40.8,-41.2])
  assert(!(wallFace(trackY,z)>wall-.066),'shutter rail projects past its stop');
 // Trace the exposed triangles under DRIVE and POWER back up to
 // solid stock on the cable shade. Stand behind the corner of the
 // raised vent so these probes test the width of the folded plate.
 for(const [x,z]of [[169.56,-24.96],[163.52,-25.85],[162.86,-26.23]]){
  const h=2.564;
  const probe=new Vector3(x-h*du,room.y+h-.15,z-h*dv);
  assert(new Raycaster(probe,new Vector3(0,1,0),0,.32)
   .intersectObject(mesh,false).length,'tray short of the desk shadow');
  const down=new Raycaster(new Vector3(x,room.y+.17,z),new Vector3(0,-1,0),0,.17);
  assert(down.intersectObject(mesh.getObjectByName('Furniture silhouettes'),false).length,'open desk shadow');
 }
 // An open cable ladder gave three steps per lamp. Test both
 // channels and their folded centre, projected between the lamps.
 const shadows=mesh.getObjectByName('Furniture silhouettes');
 for(const [side,h] of [[-1,2.625],[1,2.72]]){
  const stations=[161.94,162.91,167.55,168.21],lips=[-.52,0,.52,.85];
  if(side<0){stations.push(156.53,157.44);lips.push(1.15,1.4);}
  for(const x of stations)for(const v of lips){
   const z=24*side+v;
   const up=new Raycaster(new Vector3(x,room.y+h-.25,z),new Vector3(0,1,0),0,.32);
   assert(up.intersectObject(mesh,false).length,'open cable tray in the watch bank');
   const down=new Raycaster(new Vector3(x+h*du,room.y+.2,z+h*dv),new Vector3(0,-1,0),0,.2);
   assert(down.intersectObject(shadows,false).length,'split cast between the opals');
  }
 }
 const a=new Vector3(),b=new Vector3(),c=new Vector3();
 for(let i=0;i<g.index.count;i+=3){
  a.fromBufferAttribute(p,g.index.getX(i));
  b.fromBufferAttribute(p,g.index.getX(i+1));
  c.fromBufferAttribute(p,g.index.getX(i+2));
  assert(b.sub(a).cross(c.sub(a)).lengthSq()>1e-17,'degenerate face '+i/3);
 }
 // Sample both exposed mitres from inside the bridge. A strip on the
 // back of the wall passes bounds checks but leaves every join visible.
 for(const e of room.envelope){
  if(e.rise<.5||e.rise>8.5)continue;
  const [x,z]=e.polygon[2];
  for(const side of [-1,1]){
   const point=new Vector3(x+1,room.y+e.rise,side*(Math.abs(z)-.12));
   const ray=new Raycaster(point,new Vector3(-1,0,0),0,.99);
   assert(ray.intersectObject(mesh,false).length,'exposed rear return at '+point.toArray());
  }
 }
 if(room.hullFacadeContract?.reveal){
  // The raised grips sit outside the fore pane's useful central
  // span. Check the view from the first deck seam toward the toe,
  // allowing for the short desk under the log and the optics.
  const [foot]=room.hullFacadeContract.reveal;
  for(const side of [-1,1])for(const z of [1.93,3.12,4.64]){
   const eye=new Vector3(157,room.y+1.6275,0);
   const end=new Vector3(foot[0]-.31,foot[1]+.063,z*side).sub(eye);
   const ray=new Raycaster(eye,end.clone().normalize(),0,end.length());
   assert(!ray.intersectObject(mesh,false).length,'bearing obscured by the sill '+side*z);
  }
  // Keep the flight tape and both lamp housings clear of the true bearing.
  // The aperture in the skin is checked by the window and envelope gates.
  const towardMars=new Vector3(1800,90,0).normalize();
  const views=JSON.parse(await readFile('scripts/walk-frame-views.json','utf8'));
  for(const {name,at,yaw} of views.filter(v=>/^bridge-(door|axis|q1|mid|window)$/.test(v.name))){
   const angle=yaw*Math.PI/180;
   const point=new Vector3(at[0]+.12*Math.sin(angle),at[1]+1.75*.93,at[2]+.12*Math.cos(angle));
   const ray=new Raycaster(point,towardMars,.06,60);
   assert.equal(ray.intersectObject(mesh,false).length,0,name+' blocked at the Mars bearing');
   if(name==='bridge-axis'||name==='bridge-mid'){
    for(const rise of [.08,.1,.13,.15]){
     // Stop at the start of the head chart. This checks suspended
     // structure. The sector visible through the skin is a separate test.
     const edge=new Vector3(1,rise,0).normalize();
     const top=new Raycaster(point,edge,.06,(186.38-point.x)/edge.x);
     assert.equal(top.intersectObject(mesh,false).length,0,name+' clipped by the flight hood');
    }
   }
  }
 }
 if(!lite&&room.hullFacadeContract?.reveal){
  // The carrying tracks cap the change of headroom on both sides.
  // Look up either side of the step, including the two hoist centres.
  if(room.envelope.at(-1).rise>=8.5){
   for(const s of [-1,1]){
    const under=(x,z)=>{
     const ray=new Raycaster(new Vector3(x,room.y+8.31,z*s),new Vector3(0,1,0),.01,.69);
     assert(ray.intersectObject(mesh,false).length,'missing overhead support at '+[x,z*s]);
    };
    for(const z of [5.341,5.74])for(const x of [156.11,163,181,185.4,...canopy.map(x=>suspensionX(x))])under(x,z);
    for(const x of [suspensionX(canopy[1]),169.5,170.7,171.75])under(x,22.25);
   }
  }
  const low=bridgeFittings(layout,null,room.y+3.64);
  const [dx,dz]=roomKeys.bridge.ray,opal=new Color(paint.sunleaf);
  function read(g){
   const {position:p,seam, color:c}=g.attributes;
   let top=-Infinity,n=0;
   const index=new Vector3();
   const lens=[];
   for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i)-room.y,z=p.getZ(i);
    if(seam.getX(i)<0){top=Math.max(top,y);index.add(new Vector3(x,y+room.y,z));n++;}
    if(y>3&&Math.abs(c.getX(i)-opal.r)+Math.abs(c.getY(i)-opal.g)+Math.abs(c.getZ(i)-opal.b)<1e-6)
     lens.push(x+dx*y,z+dz*y);
   }
   assert.equal(n,24,'one collimated reference mark');
   return {top,lens,index:index.multiplyScalar(1/n)};
  }
  // Sight both halves of each opal along the throw and up from the
  // aisle. The blades must shade the low aft view, but every sampled
  // point on the other side must light the matching part of the floor.
  const [pivot,,tip]=optic.ends;
  const incline=v=>bankRise*(v-pivot)/(tip-pivot);
  // Seen from either wing there must be one readable face between
  // the upper case and its outline. Sample the return clear of both
  // feet, including the high end beyond the second bracket.
  const railColour=new Color(paint.opal);
  for(const at of [163,178])for(const s of [-1,1])for(const y of [3.447,3.502]){
   const start=new Vector3(suspensionX(at),room.y+incline(at)+y,s*6);
   const hit=new Raycaster(start,new Vector3(0,0,-s),0,.6).intersectObject(mesh,false)[0];
   assert(hit&&Math.abs(hit.point.z-s*5.4)>.13,'light return at '+[at,s,y]);
   const c=new Color().fromBufferAttribute(col,hit.face.a);
   assert(Math.abs(c.r-railColour.r)+Math.abs(c.g-railColour.g)+Math.abs(c.b-railColour.b)<.001,'exposed light return');
  }
  // A continuous glass return wraps the projected cutoffs on the two
  // long edges. A mounting shoe must never interrupt it. Sight along
  // the side normal, clear of the outer carrying rail.
  for(let i=0;i<2;i++)for(const side of [-1,1]){
   const left=optic.ends[i]+.17,span=optic.ends[i+1]-.17-left;
   for(const t of [.11,.206,.35,.499,.69,.792,.86]){
    const u=left+t*span,up=incline(u);
    const z=-(optic.height+up)*dz+side*optic.half;
    const from=new Vector3(suspensionX(u),room.y+up+optic.height-(side<0?.259:.082),z+.398*side);
    const hit=new Raycaster(from,new Vector3(0,0,-side),0,.383).intersectObject(mesh,false)[0];
    assert(hit,'open end to lamp at '+[u,side]);
    const c=new Color().fromBufferAttribute(col,hit.face.a);
    assert(Math.abs(c.r-railColour.r)+Math.abs(c.g-railColour.g)+Math.abs(c.b-railColour.b)<.001,'clamp through lens at '+[u,side]);
   }
  }
  const rise=new Vector3(-dx,1,-dz);
  const opalHit=(from,to)=>{
   const v=to.clone().sub(from);
   const hit=new Raycaster(from,v.clone().normalize(),0,v.length()+.005).intersectObject(mesh,false)[0];
   if(!hit)return false;
   const tint=new Color().fromBufferAttribute(col,hit.face.a);
   return hit.point.distanceTo(to)<.002&&Math.abs(tint.r-opal.r)+Math.abs(tint.g-opal.g)+Math.abs(tint.b-opal.b)<.0001;
  };
  for(const i of [0,1]){
   // Trace just inside the long edge of the glass. Moving the binder
   // even 25 mm lower would shade the warm stroke along the aisle.
   for(let j=2;j<=18;j++){
    const v=optic.ends[i]+(optic.ends[i+1]-optic.ends[i])*j/20;
    const h=incline(v),z=-optic.half+.293-(optic.height+h)*dz;
    const point=new Vector3(v-h*dx,room.y+optic.height+h-.006,z);
    assert(opalHit(point.clone().addScaledVector(rise,-1.6),point),'binder shadow on glass at '+v);
   }
   let masked=0;
   for(const z of [-1.43,-.63,0,1.39])for(let j=1;j<20;j++){
    const v=optic.ends[i]+(optic.ends[i+1]-optic.ends[i])*j/20;
    const h=incline(v);
    const point=new Vector3(v-h*dx,room.y+optic.height+h-.006,z-(optic.height+h)*dz);
    assert(opalHit(point.clone().addScaledVector(rise,-.55),point),'cut the projected light at '+v+', '+z);
    const from=point.clone().add(new Vector3(-1.7,-.55,0));
    if(!opalHit(from,point))masked++;
   }
   assert(masked>18&&masked<74,'need visible light and shade from the aisle, got '+masked);
  }
  // At a grazing angle the skirt and the spine used to cover almost
  // the entire lens. From the port aisle the two illuminated panels
  // should be continuous between their narrow folding clips.
  let visible=0;
  for(const i of [0,1]){
   let both=0;
   for(let n=1;n<20;n++){
    let found=0;
    for(const w of [-1.28,-.37,.41,1.48]){
     const v=optic.ends[i]+(optic.ends[i+1]-optic.ends[i])*n/20;
     const h=incline(v);
     const target=new Vector3(v-h*dx,room.y+optic.height+h-.006,w-(optic.height+h)*dz);
     if(opalHit(new Vector3(175,room.y+1.6275,27.88),target))found++;
    }
    if(found>1)both++;
    visible+=found;
   }
   assert(both>=15,'shutter slots interrupt lamp '+i+' at '+(19-both)+' of 19 stations');
  }
  assert(visible>=90,'side lip masks the glow from the outer aisle, '+visible+' of 152 clear');
  const a=read(g),b=read(low.geometry);
  // The reference slides in z along the strip with the eye. Check the
  // sightline all the way to the mark, stopping before its own face.
  for(const [m,k] of [[mesh,a],[low,b]])for(const [x,z] of [[157,0],[158,2.35],[170.3,0],[174,2]]){
   const eye=new Vector3(x+.12,room.y+1.75*.93,z);
   const toMark=k.index.clone().setZ(z).sub(eye);
   const end=toMark.length()-.036;
   const ray=new Raycaster(eye,toMark.normalize(),0,end);
   assert.equal(ray.intersectObject(m,false).length,0,'heading index hidden from x '+x);
  }
  assert(a.top>5.9&&b.top<3.64&&b.top>3,'heading tape must fit both ceilings');
  assert(a.lens.length>=32&&a.lens.length===b.lens.length,'two octagonal opals');
  for(let i=0;i<a.lens.length;i++)assert(Math.abs(a.lens[i]-b.lens[i])<.0001,'inclined opal moved its projection');
 }
 g.computeBoundingBox();
 assert(g.boundingBox.min.y>=room.y-.001&&g.boundingBox.max.y<room.y+room.height);
 assert.equal(JSON.stringify(room),before);
 console.log('Bridge sheet',mesh.material.map.image.width,'px,',g.index.count/3,'triangles, one render-only mesh');
}

const bay=layout.rooms.find(r=>r.id==='d02-hangar-9');
// A rectangular outline alone puts twelve sockets above solid
// decking near the outboard track. Reconstruct the whole liner,
// including the bow returns and service cuts used by deck-two-liner.
const skins=layout.hullPrototypes.prototypes.filter(p=>p.ownerId===bay.id&&p.kind==='room');
hydrateHullLayout({hullPrototypes:{prototypes:skins},cabins:[],rooms:[]});
const areas=[bay.envelope?.at(-1)?.polygon??bay.polygon,...skins.map(p=>hullCover(p,p.rect[3]))]
 .filter(p=>p.length>=3);
const holes=[...layout.circulation.stairs,...layout.circulation.lifts].filter(s=>s.deck===2).map(s=>s.polygon);
const ceiling=bay.height-.157,openings=[];
const sample={sink:(x,z,lit)=>({poly(){
 if(lit)openings.push([x,z]);
}})};
installFields(sample,areas,holes,bay.y+ceiling,'ceiling',{corridor:true});
assert.equal(openings.length,130,'Changed lamp fields over the transfer aprons');
for(const lite of [false,true]){
 globalThis.LEO_WALK_PHONE=lite;
 const m=bayFittings(layout),g=m.geometry,p=g.attributes.position;
 assert(m.userData.noCollide&&m.userData.renderOnly);
 assert(!Array.isArray(m.material)&&!g.groups.length);
 assert.equal(m.material.map.image.width,lite?1024:2048);
 let studs=0;
 const frames=new Set();
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),z=Math.abs(p.getZ(i)),height=p.getY(i)-bay.y;
  const cast=Math.abs(height-roomKeys.bay.lift)<.0001;
  const rim=height>7.06&&Math.abs((x+141)/8.57-Math.round((x+141)/8.57-.5)-.5)<.021;
  const joint=(Math.abs(height-ceiling+.0125)<.0001||Math.abs(height-ceiling-.0065)<.0001)
   && x>=150.30&&x<=223.31&&z<80.08;
  const slot=height>=ceiling-.145&&height<=ceiling+.01?
   openings.findIndex(([u,v])=>x>=u-1.203&&x<=u+2.134&&Math.abs(p.getZ(i)-v)<.637):-1;
  if(Math.abs(height-ceiling+.119)<.0001){
   assert(slot>=0,'Stray unlit socket at '+[x,p.getZ(i)]);
   frames.add(slot);
  }
  const arm=height>3.45&&x>=203.8&&x<207.7&&p.getZ(i)< -35.32&&z<44;
  assert(height>0&&height<bay.height&&x>148&&(joint||(x<220||slot>=0)&&z<=(arm?44:cast?roomKeys.bay.bounds[3]:rim||slot>=0?80:36)),[x,height,z].join(', '));
  if(cast){
   if(z<15)assert(Math.abs(z-8.06)>.57,'Cast crosses hazard paint');
   const c=g.attributes.color;assert(Math.abs(c.getX(i)-new Color(0xaaa3c6).r)<.001);
  }else if(Math.abs(height-.039)<.0001){
   assert(Math.min(Math.abs(z-12),Math.abs(z-34.5))<.119,'Marker off its stripe');
   studs++;
  }else if(z<15)assert(height>2.64,'A suspended fitting enters the handling lane');
 }
 // A pressed edge meets unpressed liner at each shoulder. An
 // oblique ray can slip through a 5 mm offset at either side.
 // Sight the three ends of the fore platform from both directions.
 for(const [i,j] of [[68,5.5],[75,-.5],[78,32.5],[80,.5],
    [82,3.5],[82,15.5],[83,8.5],[83,28.5],[84,30.5],[85,14.5],
    [71.5,-1],[77.5,0],[80.5,1],[83.5,2],[84.5,30],[83.5,31],[81.5,32],[70.5,33]]){
  const joint=new Vector3(-141+i*4.285,bay.y+ceiling,-75.3425106+j*4.65);
  for(const sign of [-1,1]){
   const dir=new Vector3(Number.isInteger(i)?sign:0,.62,Number.isInteger(j)?sign:0).normalize();
   const from=joint.clone().addScaledVector(dir,-.12);
   const cover=new Raycaster(from,dir,0,.12).intersectObject(m,false)[0];
   assert(cover&&Math.abs(cover.point.y-joint.y+.0125)<.0001,'open liner return '+[i,j,sign]);
  }
 }
 // Bonnet, rolled cap and drinking rim share the truck's batch.
 // Support the two small stops at their visible heights.
 for(const [x,z,h] of [[182.967,-16.631,2.3085],[182.819,-17.072,1.9595],[183.12,-16.9,1.8025]]){
  const high=new Vector3(x,bay.y+h+.1,z);
  const top=new Raycaster(high,new Vector3(0,-1,0),0,.2).intersectObject(m,false)[0];
  assert(top&&Math.abs(top.distance-.1)<.002,'bonnet surface at '+[x,h,z]);
 }
 // From the working end of the approach the full numeral, and a
 // section of the small socket drawing beside it, both face traffic.
 const eye=new Vector3(209.88,bay.y+1.63,0);
 const first=(x,h,z)=>new Raycaster(eye,new Vector3(x,bay.y+h,z).sub(eye).normalize(),0,20).intersectObject(m,false)[0].point;
 for(const z of [-7.635,-9.301])for(const h of [3.68,4.648])
  assert(Math.abs(first(197.424,h,z).x-197.424)<.001,'service clip hides 02');
 assert(Math.abs(first(197.563,3.622,-6.819).x-197.563)<.001,'socket record faces away');
 // Follow each crosshead down onto the two shoulders and the spine.
 // The arrows and the navy enamel take different ink in receiverTone.
 const floor=m.children.find(piece=>piece.material.name==='Album_floor_cast');
 const [dx,dz]=roomKeys.bay.ray;
 for(const at of gantries){
  const x=bay.x+at+6.33*dx;
  if(x<roomKeys.bay.bounds[0])continue;
  for(const z of [-6.97,-2.05,-1.1,0,1.1,2.05,6.97]){
   const mark=new Vector3(x,bay.y+.15,z);
   const ray=new Raycaster(mark,new Vector3(0,-1,0),0,.16);
   assert(ray.intersectObject(floor,false).length,'break in gantry throw '+[x,z]);
   const point=new Vector3(bay.x+at,bay.y+6.112,z-6.33*dz);
   assert(new Raycaster(point,new Vector3(0,1,0),0,.186).intersectObject(m,false).length,'no flanged beam');
  }
 }
 const axis=new Vector3(dx,-1,dz).normalize();
 for(const x of [178,212])for(const z of [-13,13]){
  for(const h of [0,.61,1.31]){
   const p=new Vector3(x+dx*h,bay.y+.14,z+dz*h);
   assert(new Raycaster(p,new Vector3(0,-1,0),0,.16).intersectObject(floor,false).length,'unlit beacon foot');
  }
 }
 // Pull five samples per flood back along the room ray. A lens at
 // either side, and an opaque separator right along the centre.
 const up=axis.clone().negate(),colours=g.attributes.color;
 const cross=new Vector3(0,0,1).applyQuaternion(
  new Quaternion().setFromUnitVectors(new Vector3(0,-1,0),axis));
 const along=cross.clone().cross(axis).normalize();
 for(const [x,z] of fittings.apron.centres){
  for(const [u,t] of [[-.5,0],[0,0],[.5,0],[.85,-.88],[-.85,.88]]){
   const pt=new Vector3(x,bay.y+workLamp.height,z).addScaledVector(axis,.33);
   pt.addScaledVector(cross,u*workLamp.half[1]).addScaledVector(along,t*workLamp.half[0]);
   const hit=new Raycaster(pt,up,0,.54).intersectObject(m,false)[0];
   assert(hit,'No opal at '+[x,z,u]);
   const c=new Color().fromBufferAttribute(colours,hit.face.a);
   assert.equal(c.getHex(),parseInt(paint[u?'opal':'key'].slice(1),16),'Aperture on '+[x,z,u]);
  }
 }
 const {centres:[[serviceX,serviceZ]],height,bar,lip}=fittings.overhaul;
 for(const [u,colour] of [[0,'opal'],[bar,'key'],[.57,'opal'],[-lip+.09,'opal'],[-lip-.09,'key']]){
  const pt=new Vector3(serviceX,bay.y+height,serviceZ);
  pt.addScaledVector(axis,.3).addScaledVector(cross,u);
  const hit=new Raycaster(pt,up,0,.56).intersectObject(m,false)[0];
  assert(hit,'Unseated inspection glass');
  assert.equal(new Color().fromBufferAttribute(colours,hit.face.a).getHex(),
   parseInt(paint[colour].slice(1),16),'Inspection shutter at '+u);
 }
 assert.equal(frames.size,openings.length,'One lock ring per working-deck light');
 assert.equal(studs,48*4,'One recessed quad per amber lens pair');
 console.log('Transfer bay',g.index.count/3,'triangles. Handling lane clear');
}

{

 // Check both generations of the aperture table. Other rooms and
 // cabins keep their existing kit.
 const old=JSON.parse(await readFile('src/brand/ship-guide-apertures.json','utf8'));
 assert.equal(old.filter(flightPane).length,19);
 const fresh=layout.windows.filter(w=>w.roomId===room.id).map(w=>[
  20,2,0,...[w.width,w.height,...w.roomWallOpening.corners.flat()].map(v=>Math.round(v*1000))]);
 assert.equal(fresh.filter(flightPane).length,19);

 // Sensor normals of the visible profile should face the player.
 // A flipped shoulder looks right only from the outside of the ship.
 let faces=0;
 bridgeCasings((g,x,y,z,colour)=>{
  if(colour!=='ocean')return;
  const {position:p,normal:n}=g.attributes;
  for(let i=0;i<p.count;i++){
   const inside=Math.abs(p.getZ(i))<20?-n.getX(i):-n.getZ(i)*Math.sign(p.getZ(i));
   assert.ok(inside>.2,'inside-out flight window');
  }
  faces++;
 });
 assert.equal(faces,19);
}
