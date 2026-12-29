import {Ray,Vector3} from 'three';
import {line} from './liner-type.js';

// Native cooking islands in the equipment frame. The narrow end
// facing the aisle names the job, the long side explains the hardware.
const rows=[
 [-9,['BAKE','SOUP','SAUCE','TEA']],
 [9,['LOAVES','BOWLS','PLATES','CUPS']]
];

export function* fitRanges(shop,room,colliders){
 const [ox,oy,oz]=room.frame.origin;
 const ray=new Ray(new Vector3(),new Vector3(0,-1,0));
 // A moved, missing or replaced counter must not leave a row of doors
 // hanging in its place. Look for the two corners and the native hob.
 function present(x,z){
  return [[-3.25,.48,.98],[3.25,-.48,.98],[0,0,1.06]].every(([u,v,h])=>{
   ray.origin.set(ox+x+u,oy+1.49,oz+z+v);
   const hit=colliders.raycast(ray,.55);
   return hit&&hit.normal.y>.999&&Math.abs(hit.distance-(1.49-h))<.006;
  });
 }
 const up=new Ray(new Vector3(),new Vector3(0,1,0));
 const islands=[];
 let page;
 for(const [z,jobs] of rows){
  for(const slot of jobs.keys()){
   const x=slot*11-17;
   if(!present(x,z))continue;
   page??=shop.sheet(g=>{
    for(const [i,job] of rows.flatMap(row=>row[1]).entries()){
     line(g,job,128+i%2*256,16+Math.floor(i/2)*32,211,26,{display:true,track:.026});
    }
   });
   const label=page(7+slot%2*256,1+(Math.floor(slot/2)+(z<0?0:2))*32,242,30);
   const bench={x,z,slot,label,base:['clay','pine','ripple','walnut'][slot],
    face:['biscuit','celadon','flight','paper'][slot],light:['oak','mint','frost','gilt'][slot]};
   // Check both the heated shelf and its worktop. The same result
   // controls the footprint on the deck and the hardware up here.
   const atTop=(v,h)=>{
    ray.origin.set(ox+x,oy+h+.12,oz+z+3.65+v);
    const hit=colliders.raycast(ray,.14);
    return hit?.normal.y>.999&&Math.abs(hit.distance-.12)<.012;
   };
   bench.pass=atTop(-.17,1.829)&&atTop(.34,1.019);
   islands.push(bench);
   if(bench.pass)hotShelf(shop,bench);
   else if((z<0)===(slot<2)&&Math.abs(serviceHeight(room,colliders,x-3.01,z)-.98)<.006){
    keepHot(shop,bench,x-3.01,z,true,slot);
   }
   apron(shop,bench);
   induction(shop,bench);
   up.origin.set(ox+x-.5,oy+2,oz+z);
   const lid=colliders.raycast(up,1.42);
   if(lid&&lid.normal.y<-.999&&Math.abs(lid.distance-1.4)<.005)steamIntake(shop,bench);
   const height=serviceHeight(room,colliders,x+2.45,z),fitted=z<0?1.033:1.093;
   if(Math.abs(height-.98)<.006||Math.abs(height-fitted)<.006){
    const ready=z<0?board:serve;
    ready(shop,x+2.45,z,slot,height>1);
   }
   yield;
  }
 }
 return islands;
}

function apron(shop,{x,z,slot,base,face,light,label}){
 // Drawers under the prep end, vented housing below the stock pots.
 // Front and rear carry different hardware. Leave the end reaches clear.
 for(let h of [-1,1]){
  const {rect,polygon,pressing}=shop.upright(z+h*.55,-x,h,0);
  const inside=z*h<0;
  const panel=(c,l,b,r,t,d)=>rect(c,h===1?l:-r,b,h===1?r:-l,t,d);
  rect('ink',-3.496,.013,3.496,.899,.012);
  rect('current',-3.417,.059,3.414,.133,.014);
  rect(face,-3.442,.153,3.442,.873,.016);
  rect('lavender',-3.439,.823,3.439,.88,.018);
  // Rail ends and kick strip. No part projects past the worktop.
  for(let s of [-1,1]){
   const a=s*3.34;
   rect(base,a-.057,.073,a+.057,.859,.022);
   rect('paper',a-.026,.641,a+.028,.782,.023);
  }
  for(const a of [-1.29,1.39,2.28])panel('ink',a,.167,a+.033,.862,.021);
  panel('ink',-3.157,.239,-1.449,.748,.022);
  panel(base,-3.121,.28,-1.487,.704,.024);
  if(!inside){
   for(let j=0;j<3;j++){
    const y=.326+j*.106;
    panel('ink',-2.926,y,-1.669,y+.061,.026);
    panel('flight',-2.927,y+.05,-1.671,y+.079,.03);
   }
  }else{
   panel('weft',-3.055,.319,-1.559,.661,.026);
   panel(light,-2.87,.484,-1.746,.539,.029);
   panel('paper',-2.88,.518,-1.998,.543,.031);
  }
  panel('ink',1.39,.448,3.289,.476,.022);
  for(const u of [1.86,2.773])for(const y of [.36,.712]){
   panel('lavender',u-.254,y-.106,u+.292,y-.036,.023);
   panel('weft',u-.283,y-.074,u+.275,y+.006,.036);
   panel('paper',u-.211,y-.036,u+.195,y-.004,.038);
  }
  if(inside){
   // Insulated doors and a skewed reflection in the dark glass.
   rect('ink',-1.174,.238,1.174,.775,.026);
   rect('weft',-1.13,.295,1.13,.691,.029);
   polygon('current',[[-.97,.328,.031],[.122,.328,.031],[.476,.66,.031],[-.58,.66,.031]]);
   rect('ink',-.042,.251,.042,.69,.034);
   for(const u of [-.56,.56]){
    pressing('ink',[[u-.439,.628,.061],[u+.439,.628,.061],[u+.439,.724,.061],[u-.439,.724,.061]],.029);
    rect('flight',u-.369,.672,u+.369,.701,.062);
   }
  }else{
   const mid=slot%2 ? .45:-.45;
   rect('ink',-1.178,.253,1.18,.779,.026);
   rect(base,-1.126,.296,1.12,.744,.028);
   rect(label,mid-.617,.436,mid+.617,.615,.029);
   // The two bakelite knobs have different heat settings.
   for(let i=0;i<2;i++){
    const u=mid>0?-.857+.391*i:.43+.391*i;
    for(let [r,d,fill] of [[.174,.035,'ink'],[.123,.039,'paper']]){
     const ring=Array.from({length:12},(_,j)=>{
      const a=(j+.5)*Math.PI/6;
      return [u+r*Math.cos(a),.521+r*Math.sin(a),d];
     });
     polygon(fill,ring);
    }
    const v=i===slot%2?-.062:.064;
    polygon('weft',[[u-.028,.495,.041],[u+.029,.495,.041],[u+v+.025,.617,.041],[u+v-.029,.617,.041]]);
   }
  }
  // The native 8 cm timber edge is still visible between two lips.
  const lip=shop.upright(z+h*.625,-x,h,0);
  lip.rect('ink',-3.548,.898,3.548,.923,.004);
  lip.rect('oak',-3.548,.924,3.548,.968,.004);
  lip.rect('paper',-3.548,.968,3.548,.978,.004);
  const end=shop.upright(z,-x-h*3.50,0,-h);
  end.rect('ink',-.55,.018,.55,.897,.006);
  end.rect(base,-.511,.151,.511,.859,.011);
  end.rect(label,-.464,.529,.464,.692,.016);
  end.rect(light,-.253,.43,.241,.47,.018);
  for(let i=0;i<4;i++){
   const a=-.283+.157*i;
   end.rect('ink',a,.246,a+.093,.337,.017);
  }
 }
}

// The pan bottoms sit at 1.03 m, five centimetres off the worktop.
// A three-zone induction plate picks up both outboard pans as well as
// the one over the original hob. Keep the board end of the bench free.
function induction(shop,{x,z,light,slot}){
 const {polygon,pressing,rect}=shop.face((u,v,y)=>shop.point(z-v,y,-x-u));
 const deck=[[-2.39,-.464],[1.393,-.464],[1.46,-.39],[1.46,.412],[1.383,.476],[-2.397,.476],[-2.493,.391],[-2.493,-.36]];
 pressing('weft',deck.map(([a,b])=>[a,b,1.065]),.976);
 polygon('ink',deck.map(([a,b])=>[(a+.5)*.983-.5,b*.94,1.067]));
 for(const v of [-.42,.395]){
  rect(light,-2.13,v,-1.667,v+.012,1.068);
  rect('teal',-.676,v,-.31,v+.012,1.068);
 }
 // A low bar across the empty patch of glass controls the hotplate.
 rect('current',-.098,-.377,.502,.377,1.069);
 rect('ink',-.067,-.349,.478,.338,1.071);
 for(let n=0;n<5;n++){
  const u=-.025+.093*n;
  rect(n<=slot?'teal':'current',u,-.144,u+.061,.14,1.073);
 }
 for(const v of [-.276,.225])rect('flight',.086,v,.304,v+.032,1.074);
 // Three different lids. A snug handle lets each pan clear the rails.
 for(let i=0;i<3;i++){
  const a=-2+1.5*i;
  const ring=(r,y)=>Array.from({length:16},(_,j)=>{
   const t=j*Math.PI/8;return [a+r*Math.cos(t),r*Math.sin(t),y];
  });
  polygon('ripple',ring(.378,1.074));
  polygon('ink',ring(.343,1.076));
  pressing('ink',ring(.326,1.337),1.298);
  if(z<0&&(slot===1&&i===1||slot===2&&i===0)){
   broth(shop,x+a,z,slot===1);
   continue;
  }
  polygon(i===2?'flight':'paper',ring(.283,1.34));
  const handle=shop.face((u,v,y)=>i===1?shop.point(z-u,y,-x-a+v):shop.point(z-v,y,-x-a-u));
  // Folded bar rests on the two tabs, leaving room to get fingers under it.
  for(const u of [-.108,.108]){
   handle.pressing('weft',[[u-.021,-.045,1.409],[u+.021,-.045,1.409],[u+.021,.045,1.409],[u-.021,.045,1.409]],1.338);
  }
  handle.pressing('ink',[[-.156,-.057,1.447],[.156,-.057,1.447],[.156,.057,1.447],[-.156,.057,1.447]],1.404);
  handle.rect(i===1?light:'ripple',-.121,-.032,.121,.032,1.449);
  for(let u of [-.052,0,.052])handle.rect('ink',u-.015,.147,u+.015,.18,1.343);
 }
}

// The ladle sits in the open pot with its stem against the rim.
// Sauces get a swirl of cream, the green soup a sprig and croutons.
function broth(shop,x,z,pea){
 const top=shop.face((u,v,y)=>shop.point(z-v,y,-x-u));
 function patch(c,y,pts){top.polygon(c,pts.map(([u,v])=>[u,v,y]));}
 const rim=r=>Array.from({length:16},(_,i)=>[r*Math.cos(i*Math.PI/8),r*Math.sin(i*Math.PI/8)]);
 patch('flight',1.34,rim(.291));
 patch(pea?'pine':'cedar',1.343,rim(.265));
 patch(pea?'shoot':'clay',1.346,rim(.245).map(([u,v])=>[u-.008,v-.014]));
 if(pea){
  patch('pine',1.349,[[-.04,-.02],[-.145,-.021],[-.196,-.071],[-.1,-.087]]);
  patch('teal',1.349,[[-.063,-.038],[-.04,-.129],[.01,-.172],[.016,-.087]]);
  patch('mint',1.352,[[-.054,-.041],[-.151,-.061],[-.108,-.059]]);
  for(const [u,v] of [[.124,.003],[-.11,.113],[-.006,.131]]){
   patch('cedar',1.349,[[u-.036,v-.043],[u+.041,v-.018],[u+.029,v+.036],[u-.04,v+.024]]);
   patch('oak',1.351,[[u-.029,v-.03],[u+.036,v-.01],[u+.029,v+.027],[u-.038,v+.02]]);
  }
 }else{
  const spiral=[],ix=[];
  for(let i=0;i<15;i++){
   const a=i*.497+2.39,r=.21-i*.012;
   for(let l of [r+.014,r-.014])spiral.push([Math.cos(a)*l,Math.sin(a)*l,1.349]);
   const k=i*2;
   if(i)ix.push(k-2,k,k-1,k-1,k,k+1);
  }
  top.polygon('chalk',spiral,ix);
 }
 patch('weft',1.355,[[.027,.048],[.08,-.05],[.178,-.078],[.173,.006],[.098,.074]]);
 const ladle=[[.068,1.348],[.122,1.348],[.386,1.61],[.381,1.656],[.343,1.663]];
 shop.upright(z,-x,1,0).pressing('ink',ladle.map(([u,v])=>[u,v,.031]),-.031);
 shop.upright(z,-x,-1,0).polygon('ink',ladle.map(([u,v])=>[-u,v,.031]).reverse());
 for(let h of [-1,1]){
  const {polygon}=shop.upright(z,-x,h,0);
  const pts=[[.157,1.436],[.181,1.426],[.355,1.608],[.331,1.628]].map(([u,v])=>[h*u,v,.032]);
  polygon('oak',h<0?pts.reverse():pts);
 }
}

// The full ship supplies cutting boards and plates. A bare counter
// is the same height, but has no board to receive these details.
// Ask the surface under the work, independent of the client profile.
function serviceHeight(room,colliders,x,z){
 const [ox,oy,oz]=room.frame.origin;
 const ray=new Ray(new Vector3(ox+x,oy+1.36,oz+z),new Vector3(0,-1,0));
 const hit=colliders.raycast(ray,.4);
 return hit&&hit.normal.y>.999?1.36-hit.distance:null;
}
function board(shop,x,z,slot,native){
 const {polygon,pressing,rect}=shop.face((u,v,h)=>shop.point(z-v,h,-x-u));
 const edge=(l,b,r,t,d,a)=>[[l+a,b,d],[r-a,b,d],[r,b+a,d],[r,t-a,d],[r-a,t,d],[l+a,t,d],[l,t-a,d],[l,b+a,d]];
 // Draw one routed groove around the cutting surface. The tiny steel
 // sliver on the extension is the hook for a stowed board.
 pressing('walnut',edge(-.588,-.348,.588,.348,1.032,.013),.979);
 polygon('oak',edge(-.555,-.316,.555,.316,1.033,.033));
 polygon('cedar',edge(-.526,-.289,.523,.29,1.034,.04));
 polygon(slot===1?'celadon':'biscuit',edge(-.512,-.275,.509,.276,1.035,.034));
 rect('ink',-.533,-.103,-.397,.085,1.036);
 rect('flight',-.522,-.083,-.421,.068,1.037);
 rect('walnut',-.487,-.066,-.452,.055,1.038);
 // Same heading and heel as the native knife. A pinned handle and
 // one sharp highlight along the blade separate it from the board.
 function blade(c,h,pts,back){
  const line=pts.map(([a,b])=>[.17+.943*a+.334*b,-.09-.334*a+.943*b,h]);
  if(back)pressing(c,line,back);
  else polygon(c,line);
 }
 blade('ink',1.05,[[-.194,.035],[-.12,-.046],[.162,-.046],[.17,.036]],1.034);
 blade('flight',1.052,[[-.166,.026],[-.11,-.036],[.132,-.036],[.139,.026]]);
 blade('paper',1.053,[[-.166,.026],[-.11,-.036],[.132,-.036],[.132,-.022],[-.104,-.022]]);
 blade('ink',1.061,[[.114,-.035],[.289,-.037],[.313,-.022],[.3,.026],[.115,.035]],1.034);
 blade('walnut',1.063,[[.13,-.026],[.28,-.026],[.298,-.019],[.284,.019],[.134,.021]]);
 for(let p of [.164,.251])blade('paper',1.064,[[p-.009,-.012],[p+.009,-.012],[p+.009,.006],[p-.009,.006]]);
 const ring=(x,y,r,d)=>Array.from({length:12},(_,i)=>[x+r*Math.cos(i*Math.PI/6),y+r*Math.sin(i*Math.PI/6),d]);
 // Salt and pepper. Mark the caps with one and three holes.
 for(const u of [.17,.37]){
  if(!native)pressing('paper',ring(u,.16,.078,1.228),1.035);
  pressing('ink',ring(u,.16,.085,1.266),1.214);
  polygon(u<.3?'paper':'oak',ring(u,.16,.07,1.268));
  for(const [a,b] of (u<.3?[[0,0]]:[[-.027,.019],[.027,.019],[0,-.027]]))
   rect('ink',u+a-.012,.148+b,u+a+.012,.172+b,1.269);
 }
 // The little row of fruit follows the cuts on the board, including
 // the missing sixth piece. Keep the five native forms if present.
 for(let j=0;j<5;j++){
  const a=-.30+j%3*.112,b=.12-Math.floor(j/3)*.18;
  if(!native){
   const shoulder=ring(a,b,.063,1.099),cap=ring(a,b,.032,1.141);
   pressing('walnut',shoulder,1.035);
   polygon('walnut',cap);
   for(let i=0;i<12;i++){
    const k=(i+1)%12;
    polygon(i===4||i===5?'clay':'walnut',[shoulder[i],shoulder[k],cap[k],cap[i]]);
   }
  }
  // Short waxy stems, individually turned.
  const t=j*2.5,c=Math.cos(t),s=Math.sin(t);
  function leaf(fill,sign){
   polygon(fill,[[-.028,0],[-.009,-.019],[.003,-.004],[-.011,.01]].map(([u,v])=>
    [a+sign*(u*c-v*s),b+sign*(u*s+v*c),1.142]));
  }
  leaf('pine',1);leaf('shoot',-1);
 }
 if(slot===1){
  // A sprig to strip into the open soup before service.
  polygon('pine',[[-.034,.024,1.037],[.008,.045,1.037],[.055,.244,1.037],[.008,.173,1.037]]);
  polygon('shoot',[[.007,.102,1.038],[-.012,.21,1.038],[-.071,.237,1.038],[-.047,.158,1.038]]);
  polygon('teal',[[.002,.092,1.039],[.034,.067,1.039],[.088,.091,1.039],[.047,.134,1.039]]);
 }
}

// Stack clean dishes over the folded dry cloth. The handles of
// two teaspoons and a wider serving spoon stand in the steel cup.
function serve(shop,x,z,slot,native){
 const plane=shop.face((u,v,h)=>shop.point(z-v,h,-x-u));
 const {polygon,pressing,rect}=plane;
 const rim=(u,v,r,h,n=16)=>Array.from({length:n},(_,i)=>{
  const a=i*2*Math.PI/n;
  return [u+Math.cos(a)*r,v+Math.sin(a)*r,h];
 });
 const cloth=['clay','pine','ripple','walnut'][slot];
 const clothEdge=[[-.627,-.28],[-.537,-.317],[.597,-.317],[.619,-.29],[.623,.281],[.566,.324],[-.572,.301],[-.616,.256]];
 pressing('ink',clothEdge.map(([a,b])=>[a,b,.991]),.977);
 polygon(cloth,clothEdge.map(([a,b])=>[a*.967,b*.94,.993]));
 for(let i=0;i<2;i++){
  const v=.196+.039*i;
  rect('biscuit',-.535,v,.301,v+.014,.995);
 }
 // A face at the mouth and a folded cuff sit over the native holder.
 const metal=(c,l,b,r,t,h,back)=>pressing(c,[[l,b,h],[r,b,h],[r,t,h],[l,t,h]],back);
 if(!native)metal('weft',.375,.07,.545,.25,1.242,.993);
 metal('flight',.37,.062,.55,.259,1.085,1.029);
 metal('ink',.36,.051,.558,.26,1.267,1.23);
 rect('ripple',.378,.07,.541,.242,1.269);
 for(let i=0;i<3;i++){
  const a=.398+.053*i,h=1.413+(i%2)*.05;
  metal('ripple',a-.015,.145,a+.016,.176,h+.004,1.264);
  const spoon=shop.upright(z-.16,-x-a,1,0);
  const size=i===1?.036:.029;
  const back=shop.upright(z-.16,-x-a,-1,0);
  const offset=v=>(i-1)*(v-h+.034)*.33;
  for(const face of [spoon,back])face.rect('flight',-.007,1.28,.006,h-.026,.017);
  const edge=[[-.018,h-.033],[.019,h-.033],[size,h],[size*.78,h+.035],[0,h+.05],[-size*.83,h+.036],[-size,h]];
  spoon.pressing('weft',edge.map(([u,v])=>[u+offset(v),v,.019]),-.019);
  back.polygon('weft',edge.map(([u,v])=>[-u-offset(v),v,.019]).reverse());
  const bowl=edge.map(([u,v])=>[u*.74+offset(h+(v-h)*.74),h+(v-h)*.74,.02]);
  spoon.polygon('flight',bowl);
  back.polygon('flight',bowl.map(([u,v,d])=>[-u,v,d]).reverse());
 }
 // One fewer plate under the sample. Pick up the native 32 mm pitch.
 for(let i=0;i<2;i++){
  const a=i===0?-.32:.21,h=1.092+i*.032;
  polygon('ink',rim(a,-.045,.204,.995));
  if(!native){
   pressing('lavender',rim(a,-.045,.176,h-.01),.993);
  }
  // The thin blue-green edge on each dish reads even when the
  // ceramic sides are all facing the light.
  for(let j=0;j<2+i;j++){
   const d=1.024+j*.032;
   if(!native)pressing('paper',rim(a,-.045,.178,d),d-.023);
   // Clear the 178 mm porcelain even at the middle of a chord.
   const r=.1835;
   const strip=rim(a,-.045,r,d-.019);
   const wall=strip.concat(rim(a,-.045,r,d-.01)),indices=[];
   for(let k=0;k<16;k++){
    const n=(k+1)%16;
    indices.push(k,n,n+16,k,n+16,k+16);
   }
   polygon('ripple',wall,indices);
  }
  pressing('ink',rim(a,-.045,.185,h),h-.016);
  polygon('paper',rim(a,-.045,.169,h+.002));
  polygon(i?'flight':'biscuit',rim(a,-.045,.142,h+.003));
  polygon('paper',rim(a,-.045,.131,h+.004));
 }
 plateUp(plane,slot,rim);
}

// One example left at each pass. The colour and garnish follow
// the pots and the serving case on the opposite side of the room.
function plateUp({pressing,polygon,rect},slot,rim){
 const at=(r,h)=>rim(-.32,-.045,r,h);
 if(slot===1||slot===3){
  const tea=slot===3;
  if(tea){
   // The cup handle is a standing loop staggered against the rim.
   const loop=[[.087,1.225],[.117,1.225],[.146,1.206],[.146,1.167],
    [.114,1.135],[.08,1.135],[.08,1.153],[.106,1.153],[.127,1.173],
    [.127,1.196],[.11,1.205],[.087,1.205]];
   const side=(u,h,d)=>[-.32+u,-.045-d,h],ix=[];
   const pts=loop.map(([u,h])=>side(u,h,.013));
   for(let j=0;j<12;j++){
    const k=(j+1)%12;
    ix.push(j,k,k+12,j,k+12,j+12);
    if(j<5){
     const a=11-j,b=11-k;
     ix.push(j,a,k,a,b,k,j+12,k+12,a+12,a+12,k+12,b+12);
    }
   }
   polygon('weft',pts.concat(loop.map(([u,h])=>side(u,h,-.013))),ix);
  }
  const h=tea?1.242:1.187,r=tea?.09:.14;
  pressing(tea?'weft':'pine',at(r,h),1.095);
  polygon('paper',at(r-.01,h+.002));
  polygon(tea?'walnut':'shoot',at(r-.02,h+.004));
  if(tea){
   // A twist of peel and its rind.
   polygon('gilt',[[-.382,-.06,1.248],[-.342,-.09,1.248],[-.282,-.076,1.248],[-.31,-.043,1.248]]);
   rect('paper',-.358,-.081,-.332,-.07,1.25);
  }else{
   polygon('pine',[[-.37,-.097,1.193],[-.33,-.08,1.193],[-.327,-.048,1.193],[-.36,-.052,1.193]]);
   polygon('teal',[[-.33,-.04,1.193],[-.286,-.06,1.193],[-.262,-.05,1.193],[-.296,-.028,1.193]]);
   rect('oak',-.37,-.021,-.331,.016,1.193);
  }
 }else if(slot===0){
  for(let j=0;j<2;j++){
   const h=1.134+j*.036;
   const toast=[[-.417,-.128],[-.245,-.105],[-.249,.012],[-.272,.044],[-.344,.052],[-.415,.018]];
   const slice=(scale,d)=>toast.map(([u,v])=>[-.32+(u+.32)*scale+.032*j,-.045+(v+.045)*scale-.032*j,d]);
   pressing('cedar',slice(1,h),j===0?1.095:h-.036);
   polygon('oak',slice(.77,h+.002));
  }
  rect('chalk',-.313,-.074,-.26,-.026,1.174);
 }else{
  // Cloth between two diagonal folds, only one of them tucked in.
  const fold=[[-.448,.012],[-.303,-.193],[-.174,-.041]];
  pressing('weft',fold.map(p=>[...p,1.112]),1.095);
  polygon('celadon',[[-.415,.001,1.114],[-.283,-.164,1.114],[-.19,-.049,1.114]]);
  polygon('pine',[[-.391,-.002,1.116],[-.254,-.119,1.116],[-.204,-.05,1.116]]);
  polygon('mint',[[-.384,.022,1.118],[-.289,-.15,1.118],[-.259,.071,1.118]]);
 }
}

// Take steam from each bank of three pans. The short filters come
// out along the side facing the working aisle. Their folded lips
// stay within the counter plan and 18 cm of the 3.4 m ceiling.
function steamIntake(shop,{x,z,base,face,light,slot}){
 const mid=x-.5;
 const {pressing,polygon,rect}=shop.face((u,v,h)=>shop.point(z+v,h,-mid-u));
 const folded=(w,r,h,k)=>[
  [-w+k,-r,h],[w-k,-r,h],[w,k-r,h],[w,r-k,h],
  [w-k,r,h],[k-w,r,h],[-w,r-k,h],[-w,k-r,h]
 ];
 // Ceiling seal, brushed fascia, narrow turned lip.
 pressing('ink',folded(2.322,.599,3.349,.137),3.397);
 pressing('flight',folded(2.238,.566,3.25,.133),3.352);
 pressing('ink',folded(2.235,.564,3.236,.134),3.255);
 polygon('paper',folded(2.193,.523,3.234,.123));
 const side=z<0?1:-1;
 for(const sign of [1,-1]){
  const {rect}=shop.upright(z+sign*.566,-mid,sign,0);
  rect('current',-2.038,3.257,2.039,3.342,.002);
  rect(face,-2.003,3.295,1.669,3.327,.004);
  for(let i=0;i<3;i++){
   const a=1.739+i*.094;
   rect(i<=slot%3?light:'ripple',a,3.273,a+.051,3.324,.004);
  }
 }
 for(let i=-1;i<=1;i++){
  const a=i*1.413;
  rect('ink',a-.659,-.415,a+.659,.415,3.232);
  rect('ripple',a-.605,-.369,a+.605,.368,3.23);
  // Each slat has a single light edge. Leave solid margins
  // between the vanes and the catches on the enamel.
  for(let t=-1;t<=1;t++){
   const b=t*.192;
   rect('ink',a-.544,b-.07,a+.542,b+.048,3.228);
   rect('flight',a-.546,b+.048,a+.542,b+.076,3.226);
  }
  const b=.432*side;
  pressing(base,[[a-.189,b-.066,3.223],[a+.189,b-.066,3.223],
   [a+.189,b+.066,3.223],[a-.189,b+.066,3.223]],3.236);
  rect(light,a-.122,b-.024,a+.122,b+.024,3.221);
 }
}

// A folded metal cover fits over each supplied hotel pan. On a ship
// without hot shelves, one shorter tin sits on the clear end next to
// the hob. Both use the same rolled edge and steam slide.
function keepHot(shop,bench,a,b,packed,n){
 const {slot,face,light,base}=bench;
 const h=packed ? 1.117:1.162;
 const {rect,polygon,pressing}=shop.face((u,v,y)=>shop.point(b-v,y,-a-u));
 const rim=(w,d,t,r)=>[[-w,-d+r,t],[r-w,-d,t],[w-r,-d,t],[w,-d+r,t],
  [w,d-r,t],[w-r,d,t],[r-w,d,t],[-w,d-r,t]];
 if(packed){
  polygon('lavender',rim(.329,.39,.983,.065).map(([x,z,y])=>[x+.034,z-.061,y]));
  pressing('ink',rim(.293,.348,1.092,.038),.979);
  pressing('ripple',rim(.294,.35,1.085,.04),1.008);
 }
 // Pick up both corners and leave the well and its seal distinct.
 const tray=[[-.277,-.307,h],[.277,-.307,h],[.277,.307,h],[-.277,.307,h]];
 pressing('ink',tray,packed?1.079:1.087);
 polygon('flight',rim(.257,.283,h+.002,.033));
 polygon('weft',rim(.23,.26,h+.004,.044));
 polygon(face,rim(.215,.245,h+.006,.044));
 // A slide indexed in three places, the vent in the last lid shut.
 const v=n===0?-.011:n===3?.119:.056;
 rect('ink',-.094,.134,.091,.188,h+.008);
 for(let i=-1;i<=1;i++){
  const x=.057*i;
  rect('paper',x-.012,.146,x+.01,.176,h+.01);
 }
 rect(base,-.109+v,.123,.002+v,.2,h+.012);
 rect('ink',v-.037,.119,v-.013,.202,h+.014);
 // A projection of the bent grip, then its two short mounting tabs.
 // The original steel tongue is enclosed by the folded return.
 rect('lavender',-.105,-.112,.171,-.047,h+.008);
 pressing('weft',[[-.13,-.045,h+.036],[.13,-.045,h+.036],[.13,.045,h+.036],[-.13,.045,h+.036]],h+.005);
 for(let u of [-.104,.104]){
  pressing('weft',[[u-.023,-.042,h+.081],[u+.023,-.042,h+.081],[u+.023,.043,h+.081],[u-.023,.043,h+.081]],h+.035);
 }
 pressing('ink',rim(.147,.06,h+.115,.025),h+.079);
 rect(n===slot?'lit':light,-.105,-.026,.105,.029,h+.117);
 // One labelled pan per rail, aligned with the ticket above.
 // The three empty clips still have brass tabs numbered in order.
 if(n===slot){
  rect(bench.label,-.161,-.212,.161,-.151,h+.009);
  for(let i=0;i<4;i++){
   const u=i*.075-.134;
   rect(i===n?base:'ripple',u,-.139,u+.046,-.119,h+.009);
  }
 }else{
  const tag=[[-.091,-.199],[.079,-.199],[.095,-.183],[.095,-.126],[-.091,-.126]];
  const at=(y,s)=>tag.map(([x,v])=>[x*s,(v+.163)*s-.163,h+y]);
  polygon('weft',at(.009,1));
  polygon('gilt',at(.011,.86));
  // Stamped Roman numerals, centre the shorter runs.
  const stroke=u=>rect('ink',u-.006,-.182,u+.006,-.143,h+.013);
  if(n<3)for(let k=0;k<=n;k++)stroke((k-n*.5)*.03);
  else{
   stroke(-.037);
   polygon('ink',[[-.014,-.143,h+.013],[.001,-.143,h+.013],[.021,-.182,h+.013],[.006,-.182,h+.013]].reverse());
   polygon('ink',[[.006,-.182,h+.013],[.021,-.182,h+.013],[.043,-.143,h+.013],[.028,-.143,h+.013]]);
  }
 }
}

// Warm plates are collected on the side with the bare edge of the
// shelf. Each of the four catches lines up with the tin below it.
function hotShelf(shop,bench){
 const {x,z,face,base,light,slot,label}=bench,b=z+3.65;
 const top=shop.face((u,v,h)=>shop.point(b-v,h,-x-u));
 top.rect('flight',-1.571,-.559,1.571,.559,1.028);
 for(const side of [1,-1]){
  const edge=shop.upright(b+side*.565,-x,side,0);
  edge.rect('ink',-1.574,.914,1.574,1.026,.003);
  edge.rect('flight',-1.553,.936,1.553,1.009,.005);
  edge.rect(base,-1.272,.945,1.273,.982,.007);
  // Retain the original heated tube and both of its brackets.
  const lip=shop.upright(b-.18+side*.29,-x,side,0);
  lip.pressing('ink',[[-1.478,1.732,.014],[1.479,1.732,.014],[1.479,1.823,.014],[-1.478,1.823,.014]],-.012);
  lip.rect(base,-1.431,1.756,1.434,1.806,.016);
  lip.rect('paper',-1.393,1.786,1.388,1.802,.018);
  // Rolled end, collar at the foot, folded return on both posts.
  const u=side*1.39;
  for(const v of [1.027,1.599]){
   top.pressing('ink',[[u-.056,.376,v+.125],[u+.056,.376,v+.125],
    [u+.056,.488,v+.125],[u-.056,.488,v+.125]],v);
   const leg=shop.upright(b-.376,-x,1,0);
   leg.rect(light,u-.044,v+.04,u+.044,v+.097,.003);
  }
  const end=shop.upright(b,-x-side*1.575,0,-side);
  end.rect('ink',-.561,.914,.561,1.026,.003);
  end.rect(face,-.538,.933,.538,1.009,.006);
  for(let j=-1;j<=1;j++){
   const a=j*.082;
   end.rect(base,a-.024,.948,a+.026,.994,.007);
  }
 }
 const lamp=shop.face((u,v,h)=>shop.point(b+v,h,-x-u));
 lamp.rect('ink',-1.375,-.163,1.374,.051,1.728);
 lamp.rect('opal',-1.338,-.135,1.339,.021,1.725);
 for(let j=0;j<4;j++){
  const u=-1.08+.70*j;
  const ticket=shop.upright(b+.11,-x-u,1,0);
  if(j===slot){
   ticket.pressing('ink',[[-.202,1.678,.033],[.199,1.678,.033],[.199,1.822,.033],[-.202,1.822,.033]],.011);
   ticket.rect(light,-.183,1.692,.181,1.806,.034);
   ticket.rect(label,-.164,1.706,.161,1.79,.035);
  }else{
   ticket.rect('ink',-.065,1.737,.066,1.82,.019);
   ticket.rect('teal',-.043,1.754,.044,1.803,.021);
  }
  top.rect('lavender',u-.278,-.456,u+.336,.292,1.03);
  keepHot(shop,bench,x+u,b+.01,false,j);
 }
}
