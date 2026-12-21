import {carryPlace,coatPlace,joinPlaces,windowPlaces,leaves,wing,leaf,across} from '../plan/dining-places.js';
import {crop,castSheet} from './cast-sheet.js';
import {galley,galleyEnd,dinnerX,dinnerZ,roomKeys} from './light-sources.js';

// The serving glass, its two-part bracket and their projections all
// meet the rear rebate. Only the tray return carries the taller post.
export const guard={end:1.886,back:.496,y:1.997,h:.072,foot:.9635,lip:2.0965,top:2.807};

// All points in deck metres. The louvres above the tables aim along
// the same rays as the aft/starboard sun. Project each characteristic
// face once and merge it into the enamel draw. No shadow render pass.
const fall=roomKeys.dining.ray;
const project=([x,y,z])=>[x+fall[0]*y,z+fall[1]*y];
export function aperturePrint(w,y){
 // Intersect the outside pane and inside reveal in projection space.
 const cast=c=>c.map(([x,h,z])=>project([x,h-y,z]));
 let p=cast(w.corners);
 const q=cast(w.roomWallOpening.corners);
 const cross=([x,z],[u,v],[a,b])=>(u-x)*(b-z)-(v-z)*(a-x);
 const side=Math.sign(cross(...q));
 for(let i=0;i<4;i++)p=crop(p,a=>side*cross(q[i],q[(i+1)%4],a));
 return p;
}

// The legs, grip and open arch are separate silhouettes on the boards.
// The carry grip lets light through on the communal row. The backs of
// the side chairs narrow towards the rail.
function backShadow(sheet,at,carry,coat,turned){
 // On the turned booths the far wing folds behind the near one.
 // Use their common chord to avoid a crossing contour at the crown.
 const face=(u,h,d=.31)=>project(at(u,turned?.286:d,h));
 if(carry){
  const outline=[[-.364,.43],[-.364,1.014],[-.346,1.08],[-.303,1.114],[-.211,1.124],
   [.214,1.124],[.3,1.114],[.346,1.08],[.364,1.014],[.364,.43],
   [.137,.43],[.137,.822],[.086,.898],[0,.917],[-.086,.898],[-.137,.822],[-.137,.43]];
  // The two lips leave only the centre open at this angle.
  const slot=[[-.098,1.027],[-.074,1.003],[.074,1.003],[.098,1.027],[.074,1.051],[-.074,1.051]];
  sheet.perforated(outline.map(([u,h])=>face(u,h,.34)),[slot.map(([u,h])=>face(u,h))]);
 }else{
  // The welt turns down over the wings of the fan. Outline the
  // shoulders and the curved rail, leaving the passage for the tail.
  const rim=a=>face(.401*Math.sin(a),.798+.307*Math.cos(a)**.66,.025+.401*Math.cos(a));
  const along=[-1.4,-1,-.6,-.3,0,.3,.6,1,1.4];
  sheet.print([face(-.34,.41,.052),...along.map(rim),face(.34,.41,.052),
   face(.239,.45,.169),face(.211,.839,.262),face(.117,.922,.311),
   face(0,.955,.36),face(-.117,.922,.311),face(-.211,.839,.262),face(-.239,.45,.169)]);
 }
 if(coat)sheet.print([face(-.094,1.217,.241),face(.108,1.199,.352),face(.339,1.135,.404),
  face(.5,.77,.41),face(.481,.57,.47),face(.402,.393,.435),
  face(.184,.462,.39),face(.177,.692,.39),face(-.07,.834,.411),face(0,.996,.437),face(-.025,1.166,.415)]);
}

export function diningCasts(layout,room,kit,gallery=false){
 const {box}=kit;
 const [cx,,cz]=room.center;
 const sheet=castSheet(roomKeys.dining,kit);
 const {print,top,block,oval}=sheet;
 // Only the strip between each pair of projected apertures is
 // occluded by a pier. White and shadow can't be painted on top of
 // each other in the MIN draw. Leave the boards visible in the light.
 const panes=layout.windows.filter(w=>w.roomId===room.id)
  .map(w=>aperturePrint(w,room.y)).filter(q=>q.length===4);
 if(gallery){
  panes.sort((a,b)=>a[1][0]-b[1][0]);
  for(let i=1;i<panes.length;i++){
   const a=panes[i-1],b=panes[i];
   print([a[0],a[3],b[2],b[1]]);
  }
 }else{
  print([[-1,60],[51,60],[51,68],[-1,68]],'lavender',.009);
  for(const q of panes)print(q,'chalk',.011);
 }
 block(cx,cz+15,39,1.18,.98);
 top(cx,cz+15,39.26,1.81,2.74);
 for(const u of [-15,-8,8,15]){
  top(cx+u,cz+15,4.08,1.11,guard.y+guard.h/2);
  for(const t of [-1,1]){
   const height=u===-15&&t===1?guard.top:guard.lip;
   block(cx+u+t*guard.end,cz+15+guard.back,.09,.098,height,guard.foot);
  }
 }
 function supper(dx,dz,turned=false){
  const x=cx+dx,z=cz+dz;
  const place=(u,v)=>{const [a,b]=across(u,v,turned);return [x+a,z+b];};
  const size=(w,d)=>turned?[d,w]:[w,d];
  top(x,z,...size(3.52,1.67),.842);
  for(const k of [-1,1]){
   block(...place(k*1.29,0),...size(.18,1.19),.79);
   for(const s of [-1,1]){
    const [u,v]=place(k,s*1.25);
    top(u,v,...size(.64,.62),.5);
    if(gallery){
     const carry=carryPlace(dx,dz,k,s);
     const coat=s<0&&coatPlace(dinnerZ.indexOf(dz)*dinnerX.length+dinnerX.indexOf(dx))===k;
     backShadow(sheet,(a,b,h)=>{
      const [i,j]=place(k+s*a,s*(1.25+b));
      return [i,h,j];
     },carry,coat,turned);
    }else block(...place(k,s*1.534),...size(.707,.124),1.04,.43);
    for(const h of [-1,1])for(const j of [-1,1])block(u+h*.23,v+j*.22,.058,.058,.5);
   }
  }
 }
 for(const dx of dinnerX)for(const dz of dinnerZ)supper(dx,dz);
 if(gallery){
  for(const [dx,dz] of joinPlaces)supper(dx,dz);
  for(const [dx,dz] of leaves)top(cx+dx,cz+dz,leaf.width,leaf.depth,.852);
  for(const [dx,dz] of windowPlaces){
   supper(dx,dz,true);
   for(const s of [-1,1])block(cx+dx+s*wing.offset,cz+dz,wing.width,wing.depth,wing.height);
  }
 }
 // Continuous light boxes just above the opal rods. Their return fins
 // follow the keyed throw. Keep breaks between the light runs.
 for(const dx of [-21,-11,7,18]){
  const x=cx+dx;
  box(x,3.378,cz+2,1.02,.209,30,'ink',.031);
  box(x,3.272,cz+2,.78,.037,29.7,'chalk');
  for(let j=-12;j<=16;j+=2)box(x,3.243,cz+j,1.04,.112,.072,'walnut');

 }
 // Two runs of porcelain warming lamps, each fed from a single
 // spine. Clip the shades at the long axis with three retaining hoops.
 for(const x of galley.x){
  box(x,3.235,cz-2.98,.137,.113,22.59,'walnut',.018);
  // The pass end has a flush lens between the last table lamps.
  // It must leave the side cards and the room name visible together.
  const {z:end,height:h}=galleyEnd;
  box(x,h+.092,end,.804,.139,2.821,'walnut',.041,true);
  box(x,h+.045,end,.743,.062,2.687,'ochre',.016);
  box(x,h+.029,end,.641,.057,2.53,'opal',.026);
  for(const d of [-.91,0,.91])box(x,h+.023,end+d,.661,.065,.048,'cedar');
  for(const z of galley.z){
   const h=galley.height;
   for(const t of [-1,1]){
    box(x,3.311,z+t*1.25,.099,.357,.115,'key');
    box(x,3.094,z+t*1.12,.253,.332,.121,'cedar',.023);
    box(x+t*.34,h+.115,z,.047,.184,2.53,'claret',.017);
    box(x,h+.071,z+t*1.31,.77,.269,.182,'walnut',.056,true);
    box(x,h+.079,z+t*1.41,.34,.077,.023,'ochre');
   }
   box(x,h+.168,z,.653,.119,2.45,'clay',.031);
   box(x,h+.044,z,.668,.124,2.51,'opal',.049);
   for(const t of [-.91,0,.91])box(x,h+.028,z+t,.699,.158,.042,'cedar',.022);
  }
 }
 return {block,top,oval};
}
