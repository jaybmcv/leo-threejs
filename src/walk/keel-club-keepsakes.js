// Small traces fastened to the existing fittings, all in the
// club's two normal stock batches. Keep the rest planes clear.
import * as T from 'three';
import {paint as ink} from '../album.js';
import {KEEL_KEY} from './keel-club-lantern.js';
import {clubFace} from './keel-club-print.js';

export function clubRoutine({parts,signs,rows,stock:C,paint,grid,box}){
 // The short track comes out of the wave wash. Heel and forefoot
 // press separately. Left and right approach at different angles.
 function wetReturn(x,y,z){
  const contour=(cx,cz,angle,flip,colour,banks)=>{
   const cs=Math.cos(angle),sn=Math.sin(angle);
   const g=grid(banks.length,2,(i,v)=>{
    const [a,lo,hi]=banks[i],b=flip*(v?hi:lo);
    return [x+cx+a*cs+b*sn,y+(colour===ink.chalk ? .04 : .035),z+cz+b*cs-a*sn];
   });
   parts.push(paint(g,colour));
  };
  // The first soles are still wet. The last two miss the heel
  // and the next prints vanish in the deeper, loose sand.
  [
   [ .00,-.11,.21],[ -.44,.205,.61],[-.991,.29,.19],
   [-1.42,.695,.68],[-1.946,.74,.064],[-2.464,1.034,.49],
   [-2.96,.972,-.24],[-3.433,1.185,.38]
  ].forEach(([a,b,angle],i)=>{
   const one=(d,c)=>contour(a,b,angle,i%2?-1:1,c,d);
   const pigment=i>=6 ? ink.oak : i<3 ? ink.tuck : ink.clay;
   one([[-.172,-.016,.032],[-.142,-.073,.058],[-.075,-.086,.081],[-.04,-.068,.074],[.008,-.015,.058],[.036,.017,.051]],pigment);
   if(i<6)one([[.043,-.008,.049],[.096,-.044,.066],[.14,-.038,.049],[.155,-.018,.017]],pigment);
   if(i===1||i===2||i===4)one([[-.055,-.041,.074],[-.039,-.028,.063]],ink.chalk);
  });
  // A sun mat left to dry. The last fold lifts, but the whole
  // cloth remains below the step height. Trim follows that fold.
  const fold=(x,z)=>{
   const seams=[
    [-.79,.016,.005,C.cushion],[-.66,.004,0,C.cushion],[-.56,0,0,C.line],
    [-.527,.002,0,C.cushion],[-.432,.004,.001,C.line],[-.393,.004,.002,C.cushion],
    [.43,.012,-.026,C.bar],[.632,.034,-.033,C.cushion],
    [.681,.072,-.061,C.line],[.716,.063,-.069,C.line],[.82,0,-.076,C.cushion]
   ];
   const p=([i,h,k],v)=>[x+i+.18*v,y+.052+h,z+v+k-.18*i];
   for(let i=1;i<seams.length;i++){
    const a=seams[i-1],b=seams[i],g=grid(2,2,(j,k)=>p(j?b:a,k ? .36 : -.36));
    // Keep the cloth coordinates with the folds. The rest of the
    // stock uses colours in [0,1]. Blue over one identifies a
    // selvedge panel for the club finish, without an extra UV set.
    const h=paint(g,a[3]),edge=h.attributes.color;
    const dye=a[3]===C.cushion ? 2 : a[3]===C.bar ? 3 : 4;
    for(const [j,u,v] of [[0,a,0],[1,b,0],[2,b,1],[3,a,0],[4,b,1],[5,a,1]])
     edge.setXYZ(j,(u[0]+.79)/1.61,v,dye);
    parts.push(h);
   }
  };
  fold(-10.645,-14.34);
 }

 function lastCabana(x,y,z){
   const rails=[ // x beyond centre, drop, drift and fold amplitude
    [.86,.491,0,.003],[.945,.495,0,.006],[.986,.466,0,.01],
    [1.012,.281,.034,.018],[1.014,.199,.058,.024],
    [1.021,.173,.071,.032],[1.022,.15,.069,.037],
    [1.026,.117,.072,.033],[1.022,.084,.069,.037]
   ];
   for(let k=0;k<rails.length-1;k++){
    const g=grid(2,7,(i,j)=>{
     const [u,h,t,r]=rails[i+k],v=j/6;
     const flutter=[.075,-.18,.48,.23,-.32,.41,.014][j];
     return [x+u+r*flutter,y+h-v*t*.75+r*.41*flutter,z-.262+.453*v+t];
    });
    parts.push(paint(g,k===4||k===6?C.line:k===5?C.frame:C.teal));
   }
  }

 // The paperback is left part-way through on the bar. The spine
 // faces upwards and one page corner sticks out under the fore edge.
 function almanac(x,y,z){
  const yaw=-.163,cs=Math.cos(yaw),sn=Math.sin(yaw);
  const map=([a,h,b])=>[x+a*cs+b*sn,y+h,z-a*sn+b*cs];
  const deck=(a,h,b)=>new T.Vector3(...map([a,h,b]));
  const slab=(g,t)=>parts.push(paint(g.rotateY(yaw).translate(x,y,z),t));
  const pitch=.65,w=.218,d=.282,h=w*Math.sin(pitch);
  for(const side of [-1,1]){
   const leaf=(a,b,l,r,t0,t1,color)=>{
    const g=box(side*a,side*b,l,r,t0,t1);
    slab(g.rotateZ(-side*pitch).translate(0,h,0),color);
   };
   leaf(.007,w-.007,-.001,.022,-.138,.138,C.line);
   leaf(0,w,.022,.027,-d/2,d/2,C.frame);
   if(side>0)leaf(.061,.174,.009,.012,.132,.203,C.orange);
  }
  slab(box(-.018,.018,h-.004,h+.029,-d/2,d/2),C.teal);
  const a=deck(.019,h+.021,d/2);
  const b=deck(.019+.195*Math.cos(pitch),h+.021-.195*Math.sin(pitch),d/2);
  const c=deck(.019,h+.021,-d/2);
  clubFace(signs,rows,rows-1,a.toArray(),b.sub(a).toArray(),c.sub(a).toArray(),458,105);
  const {dx,dz}=KEEL_KEY;
  for(const side of [-1,1]){
   const shadow=grid(2,2,(i,j)=>{
    const [u,,v]=map([i?side*w*Math.cos(pitch):0,0,j?d/2:-d/2]);
    const rise=i?.004:h+.029;
    return [u+rise*dx,y+.003,v+rise*dz];
   });
   parts.push(paint(shadow,ink.lavender));
  }
 }
 // The tally was chalked on the run-off. Keep the key, the 3-point
 // line, both gateways and the full official playing surface clear.
 function tally(x,y,z){
  const line=(u,v,q,t,w=.018,colour=C.core)=>{
   const a=q-u,b=t-v,s=w*.584/Math.hypot(a,b);
   // The scrawl fills two hand spans beside the boundary.
   // Leave the chalk at its actual stroke width.
   const g=grid(2,2,(i,j)=>[x+.733*(v+i*b)+(2*j-1)*s*a,y+.006,z+.733*(u+i*a)-(2*j-1)*s*b]);
   parts.push(paint(g,colour));
  };
  line(-.593,.169,-.508,.339,.022,C.climb);
  line(-.502,.155,-.598,.331,.022,C.climb);
  for(const [i,a] of [[0,-.369],[1,-.262],[2,-.154],[3,-.032],[4,.155],[5,.261]]){
   line(a,.15+.016*Math.sin(4*i),a+.027,.317+.025*Math.sin(i));
  }
  line(-.41,.151,.039,.354,.024);
  line(-.681,.075,.553,.028,.011,C.teal);
  for(let i=0;i<10;i++){
   const a=.17+i*.628,b=a+.66;
   line(-.536+.063*Math.cos(a),-.106+.093*Math.sin(a),-.536+.063*Math.cos(b),-.106+.093*Math.sin(b),.017,C.climb);
  }
  for(const t of [-.35,-.22,-.101,.025,.194,.298,.387]){
   line(t,-.218+.012*Math.cos(t*16),t+.018,-.024+.014*Math.sin(t*24));
  }
  line(-.393,-.194,.096,-.052,.024);
 }
 // A regulation ball tucked up against the padded foot. The seams
 // follow arcs on the actual skin. No extra stop on the baseline.
 function ball(x,y,z){
  const set=(g,t)=>parts.push(paint(g.rotateY(.48).rotateX(.52).translate(x,y+.124,z),t));
  set(new T.SphereGeometry(.124,18,10),C.orange);
  const equator=new T.CylinderGeometry(.1255,.1255,.008,26,1,true);
  set(equator.clone(),C.frame);
  set(equator.clone().rotateZ(.5*Math.PI),C.frame);
  for(const side of [-1,1]){
   const g=grid(27,2,(i,j)=>{
    const a=2*Math.PI*i/26;
    const b=side*(.66+.274*Math.cos(2*a))+(.032*(2*j-1));
    return [.1255*Math.sin(b),.1255*Math.cos(a)*Math.cos(b),.1255*Math.sin(a)*Math.cos(b)];
   });
   set(g,C.frame);
  }
 }
 // A wire bucket with the last few balls above the rim. The open
 // mesh is one silhouette with broad ribs and two rolled lips.
 function practice(x,y,z){
  const put=(g,col)=>parts.push(paint(g.translate(x,y,z),col));
  const tin=(a,b,h,low,t)=>put(new T.CylinderGeometry(b,a,h,12,1,true).translate(0,low+.5*h,0),t);
  const lid=(a,h,t)=>put(new T.CircleGeometry(a,16).rotateX(-Math.PI/2).translate(0,h,0),t);
  const delta=KEEL_KEY;
  const circle=(x,z,r,h)=>put(new T.CircleGeometry(r,14).rotateX(-Math.PI/2).translate(x+h*delta.dx,.003,z+h*delta.dz),ink.lavender);
  circle(0,0,.104,.045);circle(0,0,.119,.142);
  tin(.088,.125,.184,.004,C.teal);
  tin(.096,.096,.027,.001,C.frame);
  tin(.13,.131,.021,.174,C.frame);
  for(let i=0;i<12;i++){
   put(box(-.008,.008,-.09,.09,.106,.114).rotateX(.2).translate(0,.119,0).rotateY((i+.5)*Math.PI/6),C.brass);
  }
  lid(.126,.19,C.frame);
  for(let pass=0;pass<2;pass++){
   const count=pass?5:12,r=pass?.045:.092;
   for(let i=0;i<count;i++){
    const t=i*6.283/count+pass;
    put(new T.SphereGeometry(.023,7,5).translate(Math.cos(t)*r,pass?.227:.197,Math.sin(t)*r),pass&&i===3?C.slide:C.line);
   }
  }
  put(new T.SphereGeometry(.023,7,5).translate(0,.241,0),C.line);
  put(box(-.012,.012,.145,.169,-.14,.14),C.frame);
  put(new T.TorusGeometry(.136,.007,4,12,Math.PI).rotateY(Math.PI/2).translate(0,.159,0),C.frame);
  put(new T.CylinderGeometry(.014,.014,.098,6).rotateX(Math.PI/2).translate(0,.295,0),C.brass);

  // Rubber backer, pencil and stub. Board tilts up over the
  // rolled far edge where a visitor can read it standing.
  const board=(a,h,b)=>[a,h+.064+a*.45,b+.458];
  const stamp=(a,b,c)=>board(a,b,c).map((k,i)=>k+[x,y,z][i]);
  const paper=(a,b,l,r,low,high,col)=>{
   const g=box(a,b,low,high,l,r),p=g.attributes.position;
   for(let i=0;i<p.count;i++)p.setXYZ(i,...board(p.getX(i),p.getY(i),p.getZ(i)));
   g.computeVertexNormals();put(g,col);
  };
  // The writing board rises behind the pencil. Its corner casts
  // right up to the counter's far edge without floating past it.
  put(grid(2,2,(i,j)=>{
   const a=i?.118:-.118,h=.064+a*.45;
   return [a+h*delta.dx,.003,.458+(j?.183:-.183)+h*delta.dz];
  }),ink.lavender);
  put(box(.065,.116,0,.1,.286,.623),C.core);
  paper(-.118,.118,-.183,.183,-.009,0,C.frame);
  paper(-.109,.109,-.169,.17,0,.007,C.line);
  clubFace(signs,rows,rows-1,stamp(-.107,.009,-.167),[0,0,.334],[.214,.0963,0],582,195);
  paper(-.098,-.074,-.244,-.069,.008,.025,C.orange);
  paper(-.098,-.074,-.231,-.213,.008,.025,C.frame);
  put(new T.ConeGeometry(.013,.035,6).rotateX(Math.PI/2).translate(...board(-.086,.017,-.052)),C.wood);
 }
 // The divider plates are part of the numbered tee, not a second
 // floor. Twin chevrons on the
 // rubber point downrange. The brass pin seats in a flush cup.
 function tee(x,y,z){
  const put=(g,col)=>parts.push(paint(g.translate(x,y,z),col));
  const strip=(a,b,u,v,h,col)=>put(grid(2,2,(i,j)=>[i?b:a,h,j?v:u]),col);
  strip(-1.046,1.046,-1.651,1.651,.048,C.frame);
  strip(-.98,.98,-1.584,1.584,.052,C.mat);
  for(const s of [-1,1])for(const lead of [-.21,.24]){
   // Two toe marks, open in the middle so the direction is
   // legible from either side of the mat.
   put(grid(2,2,(i,j)=>[lead-.351+.69*i-.246*j,.055,-.376+s*.53*(1.-i)]),C.line);
  }
  const {dx,dz}=KEEL_KEY;
  put(new T.CircleGeometry(.114,8).rotateX(-Math.PI/2).translate(.1,.057,.86),ink.lavender);
  put(new T.CylinderGeometry(.071,.085,.022,8).translate(.1,.069,.86),C.line);
  put(grid(2,2,(i,j)=>[.1+.174*dx*i,.058,.86+.174*dz*i+.085*(j-.5)]),ink.pine);
  put(new T.CircleGeometry(.064,8).rotateX(-Math.PI/2).translate(.1+.196*dx,.059,.86+.196*dz),ink.pine);
  put(new T.CylinderGeometry(.034,.021,.104,6).translate(.1,.112,.86),C.brass);
  put(new T.SphereGeometry(.044,8,4).translate(.1,.196,.86),C.line);
 }
 // Keep the seven stands and all the clubs at their original spots.
 // The three square ends barely cleared the divider. Give each
 // shaft a visible neck, with the long wood facing along the range.
 function irons(x,y,z,show){
  const put=(g,col)=>parts.push(paint(g.translate(x,y,z),col));
  // Two irons with a sloping topline. Beside them, a longer
  // shaft and one broad round driver crown, all inside the rail.
  // A padded clip catches all three handles. Keep the narrow
  // crosspiece between the outer grips and the bag inside its
  // existing envelope, even on the range side of the rail.
  put(new T.CylinderGeometry(.15,.13,.85,8,1,true).translate(0,.43,0),C.bay);
  put(new T.CylinderGeometry(.163,.161,.067,8,1,true).translate(0,.835,0),C.frame);
  put(new T.CircleGeometry(.163,8).rotateX(-Math.PI/2).translate(0,.8685,0),C.frame);
  put(box(-.099,.099,1.092,1.148,-.014,.014),C.core);
  for(const s of [-1,1])put(grid(2,2,(i,j)=>[
   s*(.085+.012*(j-.5)),.864+.229*i,-.013]),C.cushion);
  for(let j=0;j<3;j++){
   const h=.373+.093*j+(show ? .051 : 0);
   const a=(j-1)*.085,tip=.849+h,finish=j===2?C.orange:C.cushion;
   put(new T.CylinderGeometry(.012,.013,h,4,1,true).translate(a,.85+h/2,0),C.rib);
   put(new T.CylinderGeometry(.018,.02,.073,5,1,true).translate(a,tip-.022,0),finish);
   // A raised toe, a clipped corner at the sole and a thin heel.
   const driver=j===2,plate=driver?
    [[-.021,0],[.086,-.011],[.134,.026],[.115,.076],[.019,.069]]:
    [[-.018,0],[.119,-.014],[.135,.036],[.106,.069],[.008,.031]];
   const edge=(i,side)=>{
    const [u,v]=plate[i],gauge=driver?.025+.025*Math.sin(22*u):.022-.14*v;
    return [a+side*gauge-v*.17,tip+v,u];
   };
   const face=(v,c)=>{
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(v.flat(),3));g.computeVertexNormals();put(g,c);
   };
   for(const s of [-1,1]){
    const q=plate.map((_,i)=>edge(i,s));
    face([q[0],q[1],q[2],q[0],q[2],q[3],q[0],q[3],q[4]],driver?C.frame:C.machine);
   }
   for(let i=0;i<5;i++){
    const b=(i+1)%5;
    face([edge(i,-1),edge(b,-1),edge(i,1),edge(i,1),edge(b,-1),edge(b,1)],i===3?finish:C.core);
   }
  }
 }
 // The soda font is inset behind the break in the counter's edge.
 // A lever, short spout and a second drip tray in section at the
 // corner. Everything here lands over the bar's solid footprint.
 function taps(x,y,z){
  const part=(g,col)=>parts.push(paint(g.translate(x,y,z),col));
  const plate=(a,b,h,k,u,v,t)=>part(box(a,b,h,k,u,v),t);
  function tube(a,b,r,t,n=8){
   const start=new T.Vector3(...a),tip=new T.Vector3(...b),d=tip.clone().sub(start);
   const body=new T.CylinderGeometry(r,r,d.length(),n,1,true);
   body.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),d.normalize()));
   part(body.translate(...start.lerp(tip,.5).toArray()),t);
  }
  const cast=(x,z,h,r)=>part(new T.CircleGeometry(r,12)
   .rotateX(-Math.PI/2).translate(x+KEEL_KEY.dx*h,.003,z+KEEL_KEY.dz*h),ink.lavender);
  // Counter shadow of the two uprights clipped to the bar, using
  // the louvre's projection. The top rail connects the uprights.
  const top=.537;
  for(const x of [0,.698]){
   const foot=h=>[x+h*KEEL_KEY.dx,.003,h*KEEL_KEY.dz];
   const a=foot(.035),b=foot(top);
   part(grid(2,2,(i,j)=>[(i?b:a)[0],.003,(i?b:a)[2]+(j?.081:-.081)]),ink.lavender);
   cast(x,0,.047,.112);
   plate(x-.099,x+.099,.005,.065,-.109,.109,C.frame);
   plate(x-.061,x+.061,.044,top,-.068,.068,C.cushion);
   plate(x-.075,x+.075,.081,.132,-.079,.081,C.brass);
  }
  const u=KEEL_KEY.dx*top,v=KEEL_KEY.dz*top;
  plate(u-.04,u+.745,.001,.004,v-.145,v+.087,ink.lavender);
  plate(-.102,.804,.43,.595,-.09,.088,C.machine);
  plate(-.086,.788,.571,.615,-.076,.091,C.brass);
  // Slotted tray and the taps. Two short white pulls, long orange
  // one in the middle. One ribbed cup left under the first spout.
  plate(-.048,.758,.005,.046,.137,.368,C.core);
  for(let i=0;i<6;i++)plate(.023,.689,.045,.055,.161+i*.03,.18+i*.03,C.frame);
  for(let i=0;i<3;i++){
   const a=.124+i*.225;
   tube([a,.513,.076],[a,.513,.241],.039,C.curtain);
   tube([a,.513,.214],[a,.513,.247],.048,C.brass);
   tube([a,.518,.228],[a,.373,.227],.023,C.frame);
   tube([a,.506,.179],[a,.698,.148],.016,C.core);
   const stem=new T.CylinderGeometry(.035,.023,i===1?.162:.115,7);
   part(stem.rotateX(-.16).translate(a,i===1?.734:.697,.142),i===1?C.orange:C.line);
  }
  part(new T.CylinderGeometry(.066,.05,.165,10).translate(.121,.138,.242),C.cushion);
  tube([.121,.204,.242],[.121,.225,.242],.07,C.rib,10);
  part(new T.CircleGeometry(.061,10).rotateX(-Math.PI/2).translate(.121,.226,.242),C.frame);
  // Folded specials card beside the taps, turned toward the book.
  const ox=.452,oz=.633,angle=.35,w=.337;
  const point=(a,h,z)=>[ox+a*Math.cos(angle)+z*Math.sin(angle),h,oz-a*Math.sin(angle)+z*Math.cos(angle)];
  const card=(p,q,t)=>part(grid(2,2,(i,j)=>point(i?w:0,j?.26:.006,j?p:q)),t);
  card(-.049,-.175,C.frame);card(-.049,.02,C.curtain);
  const xyz=point(.012,.012,.024);clubFace(signs,rows,rows-2,
   [x+xyz[0],y+xyz[1],z+xyz[2]],[.312*Math.cos(angle),0,-.312*Math.sin(angle)],
   [-.065*Math.sin(angle),.236,-.065*Math.cos(angle)],610,171);
 }
 // Glasses slide by the foot into the open runner. Cups have a
 // pale shoulder above a narrow blue, rolled rim.
 function rack(x,y,z){
  const put=(g,t)=>parts.push(paint(g.translate(x,y,z),t));
  const strip=(a,b,h,k,u,v,t)=>put(box(a,b,h,k,u,v),t);
  const shell=(x,z,a,b,u,v,t)=>put(new T.CylinderGeometry(v,u,b-a,8,1,true).translate(x,(a+b)/2,z),t);
  for(const u of [0,1.28]){
   strip(u-.04,u+.04,3.041,3.166,-7.13,4.15,C.wood);
   strip(u-.035,u+.035,2.19,3.09,-.043,.043,C.frame);
   strip(u-.061,u+.061,2.235,2.32,-.066,.066,C.teal);
  }
  strip(-.085,1.365,2.175,2.254,-.15,.15,C.wood);
  strip(-.06,1.34,2.123,2.147,-.12,-.02,C.frame);
  strip(-.06,1.34,2.123,2.147,.02,.12,C.frame);
  for(const u of [.066,.256,.446,.908,1.105]){
   shell(u,0,2.143,2.161,.054,.054,C.line);
   shell(u,0,2.044,2.147,.012,.012,C.rib);
   shell(u,0,2.002,2.056,.063,.011,C.cushion);
   shell(u,0,1.884,2.004,.072,.063,C.line);
   shell(u,0,1.876,1.902,.076,.074,C.teal);
   put(new T.CircleGeometry(.071,8).rotateX(Math.PI/2).translate(u,1.889,0),C.core);
  }
  const stock=[[.065,.298,.162,C.teal],[.264,.371,.093,C.bag],[.501,.287,.193,C.brass]];
  for(const [u,h,v,t] of stock){
   const at=f=>h*f;
   const projected=.82*h;
   put(new T.CircleGeometry(.074,12).rotateX(-Math.PI/2).translate(u+.07,1.162,v+.048),ink.lavender);
   put(grid(2,2,(i,j)=>[u+i*projected*KEEL_KEY.dx,1.163,v+i*projected*KEEL_KEY.dz+(j?.056:-.056)]),ink.lavender);
   shell(u,v,1.161,1.16+at(.63),.064,.064,t);
   shell(u,v,1.16+at(.63),1.16+at(.73),.064,.031,t);
   shell(u,v,1.16+at(.73),1.16+h,.031,.026,t);
   shell(u,v,1.16+at(.18),1.16+at(.49),.065,.065,C.line);
   put(new T.CylinderGeometry(.03,.03,.029,8).translate(u,1.16+h,v),C.frame);
  }
 }
 // The small table on the starboard walk behind the falls. The
 // seat arms, approach and centre lantern all stay clear.
 function lime(x,y,z){
  const put=(g,t)=>parts.push(paint(g.translate(x,y,z),t));
  const a=-.048,b=-.321;
  const can=(r,s,h,k,col)=>put(new T.CylinderGeometry(s,r,h,12,1,true).translate(a,k+h/2,b),col);
  const disc=(r,k,col)=>put(new T.CircleGeometry(r,12).rotateX(-Math.PI/2).translate(a,k,b),col);
  // The foot touches the same lavender as the oblique cast.
  disc(.058,.007,ink.lavender);
  can(.051,.074,.213,.01,C.cushion);
  can(.053,.055,.018,.014,C.line);
  can(.074,.075,.017,.221,C.line);
  disc(.075,.239,C.frame);disc(.067,.241,C.teal);
  put(new T.CylinderGeometry(.008,.008,.177,6).rotateX(.34).translate(a,.31,b+.011),C.climb);
  const slice=(r,h,col)=>put(new T.CylinderGeometry(r,r,h,12)
    .rotateZ(Math.PI/2).translate(a-.012,.25,b-.061),col);
  slice(.052,.014,ink.pine);slice(.044,.017,ink.citron);
  const angle=-1.67,cs=Math.cos(angle),sn=Math.sin(angle);
  const card=(w,h,d,v,t)=>put(new T.BoxGeometry(w,h,d).rotateY(angle)
    .translate(-.259,v,-.147),t);
  card(.187,.02,.093,.014,C.frame);card(.169,.207,.014,.124,C.teal);
  clubFace(signs,rows,rows-1,[x-.259-.08*cs+.009*sn,y+.029,z-.147+.08*sn+.009*cs],
   [.16*cs,0,-.16*sn],[0,.195,0],800,109);
  const {dx,dz}=KEEL_KEY;
  const strip=(u,v,du,dv,h)=>put(grid(2,2,(i,j)=>[u+du*(i-.5)+h*j*dx,.004,v+dv*(i-.5)+h*j*dz]),ink.lavender);
  strip(a,b,-.091,.093,.236);
  strip(-.259,-.147,.165*cs,-.165*sn,.226);
 }
 // The clipboard hooks over the padded arm on the lift side.
 // The racket head rests on the end panel. Everything here stays
 // outside the seat markers, inside the original standing clearance.
 function courtList(x,y,z){
  const set=(g,c)=>parts.push(paint(g.translate(x,y,z),c));
  const strip=(a,b,low,hi,l,r,t)=>set(box(a,b,low,hi,l,r),t);
  strip(-.038,.019,.646,1.109,-.347,-.017,C.frame);
  strip(-.049,-.036,.689,1.086,-.332,-.032,C.line);
  strip(-.077,.001,1.046,1.117,-.259,-.101,C.brass);
  strip(-.121,.055,.65,.702,-.361,-.012,C.frame);
  clubFace(signs,rows,rows-1,[x-.052,y+.69,z-.33],[0,0,.295],[0,.391,0],924,96);
  const frame=(g,t)=>set(g.rotateZ(-.39).rotateY(-Math.PI/2)
    .rotateZ(-.078).translate(-.129,.515,.2),t);
  frame(new T.RingGeometry(.124,.155,18).scale(1,1.21,1),C.frame);
  frame(new T.RingGeometry(.132,.149,18).scale(1,1.21,1).translate(0,0,.002),C.climb);
  for(let i=-3;i<=3;i++){
   const u=i*.032,w=Math.sqrt(.128*.128-u*u);
   frame(new T.PlaneGeometry(.007,w*2.42).translate(u,0,.001),C.frame);
   frame(new T.PlaneGeometry(w*2,.007).translate(0,u*1.21,.001),C.frame);
  }
  for(const e of [-1,1]){
   frame(new T.BoxGeometry(.017,.195,.023).rotateZ(-e*.38).translate(e*.039,-.211,0),C.frame);
  }
  frame(new T.BoxGeometry(.041,.277,.044).translate(0,-.409,0),C.machine);
  frame(new T.BoxGeometry(.046,.17,.046).translate(0,-.448,0),C.frame);
  frame(new T.BoxGeometry(.051,.024,.049).translate(0,-.534,0),C.teal);
 }
 return {wetReturn,lastCabana,almanac,tally,ball,practice,tee,irons,taps,rack,lime,courtList};
}
