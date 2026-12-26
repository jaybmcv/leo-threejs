import {fonts,paint} from '../album.js';

// A skipping rope on the mat nearest the yarn ball. Its centreline
// never crosses the change of mat size between the two payloads.
export function stretchKit(shop,phone){
 const art=card(shop.sheet,phone);
 if(phone)mobileMats(shop,art(222,3,274,122));
 const ground=shop.floor(4.36,8.04);
 const tag=art(0,0,199,128);
 // Both handles are about a palm and a half long. The second one
 // has fallen across the folded lap slip.
 const a=[-.586,-.24],b=[.144,-.382];
 const run=[];
 function line([u,v],[s,t],[x,y],[p,q],n){
  for(let j=0;j<n;j++){
   const w=j/n,z=1-w;
   run.push([u*z**3+3*s*w*z*z+3*x*w*w*z+p*w**3,v*z**3+3*t*w*z*z+3*y*w*w*z+q*w**3]);
  }
 }
 line(a,[-1.28,.06],[-.87,.62],[-.18,.444],15);
 line([-.18,.444],[.64,.23],[.16,-.115],[.634,-.151],12);
 line([.634,-.151],[1.25,-.206],[1.12,.7],[.62,.623],15);
 line([.62,.623],[.146,.565],[-.22,-.431],b,16);
 run.push(b);
 const pairs=run.map(([x,y],i)=>{
  const [x1,y1]=run[Math.max(0,i-1)],[x2,y2]=run[Math.min(run.length-1,i+1)];
  const len=Math.hypot(x2-x1,y2-y1);
  return [x,y,(y1-y2)/len,(x2-x1)/len];
 });
 // Separate the strands at the one crossing. All three facets
 // share their edge vertices, even along the turn under the handle.
 function edge(i,r,h){
  const [x,y,u,v]=pairs[i];
  const over=i>38&&i<54 ? .024*Math.sin(Math.PI*(i-38)/16) : 0;
  return [x+r*u,y+r*v,h+over];
 }
 for(let i=1;i<pairs.length;i++){
  const corners=j=>[edge(j,-.015,.073),edge(j,-.014,.084),edge(j,-.005,.094),
   edge(j,.009,.094),edge(j,.014,.084),edge(j,.015,.073)];
  const a=corners(i-1),b=corners(i);
  ground.polygon('ink',[a[0],b[0],b[5],a[5]].map(([x,y])=>[x+.011,y-.012,.072]));
  for(const [j,ink] of ['ink','ochre','opal','ochre','ink'].entries()){
   ground.polygon(ink,[a[j],b[j],b[j+1],a[j+1]]);
  }
 }
 const unit=(x,y,rise)=>{
  const c=Math.cos(rise),s=Math.sin(rise);
  return shop.face((u,v,d)=>shop.point(4.36+x+c*u-s*v,d,8.04-y-s*u-c*v));
 };
 const paper=unit(.526,-.394,.223);
 paper.rect('ink',-.187,-.145,.188,.144,.073);
 paper.rect('paper',-.182,-.14,.182,.14,.075);
 paper.rect(tag,-.174,-.091,.174,.137,.077);
 paper.rect('mint',.043,.12,.133,.152,.079);
 function grip([x,y],angle){
  const plane=unit(x,y,angle);
  plane.rect('ink',.004,-.053,.304,.034,.079);
  // Short flared guards outside a replaceable wrap.
  const ring=(x,r)=>Array.from({length:8},(_,i)=>{
   const q=(i+.5)*Math.PI/4;
   return [x,r*Math.cos(q),.101+r*Math.sin(q)];
  });
  let last=ring(0,.014);
  function section(x,r,main,shadow=main,edge=main){
   const rim=ring(x,r);
   for(let i=0;i<8;i++){
    const k=(i+1)%8;
    const fill=i===1?edge:i>1&&i<6?shadow:main;
    plane.polygon(fill,[last[i],last[k],rim[k],rim[i]]);
   }
   last=rim;
  }
  section(.018,.029,'key');
  section(.043,.031,'ocean','ink','sky');
  section(.049,.026,'key');
  section(.154,.026,'paper','lavender','opal');
  section(.186,.026,'teal','pine','mint');
  section(.247,.026,'paper','lavender','opal');
  section(.257,.032,'ocean','ink','sky');
  section(.281,.032,'key');
  section(.295,.024,'sky','ocean','paper');
  section(.296,.003,'key');
 }
 grip(a,-.409);
 grip(b,-.427);
}

function card(sheet,phone){
 return sheet(g=>{
  if(phone)fan(g);
  g.fillStyle=paint.paper;g.fillRect(0,0,200,128);
  g.fillStyle=paint.ocean;
  g.font='900 28px '+fonts.title+',sans-serif';g.fillText('BELT 03',9,31);
  g.fillStyle=paint.teal;g.fillRect(12,40,174,4);
  g.strokeStyle=paint.ink;g.lineWidth=5;
  const stroke=(x,y,u,v,t,s)=>{g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(u,v,t,s);g.stroke()};
  for(const x of [24,42,59,81])stroke(x,54+x%5,x-2,64,x-5,83);
  stroke(8,80,60,62,89,61);
  stroke(105,66,118,86,125,72);stroke(125,72,136,53,148,49);
  stroke(42,102,120,93,180,98);
  stroke(57,114,86,114,130,107);
 });
}

// Spend the rest of the tally sheet on the small fan, instead of
// stretching a reduced sign across the whole six-metre mat.
function fan(g){
 g.fillStyle=paint.ocean;g.fillRect(207,0,305,128);
 g.save();
 g.translate(359,64);
 g.scale(2.25,1);
 for(const r of [42,51]){
  g.strokeStyle=paint.teal;g.lineWidth=3;
  g.beginPath();g.arc(0,0,r,0,Math.PI*2);g.stroke();
 }
 g.strokeStyle=paint.sand;g.lineWidth=3.4;
 g.beginPath();g.moveTo(-18,-21);g.lineTo(18,-21);g.stroke();
 for(let i=-4;i<=4;i++){
  const a=i*.25;
  g.beginPath();g.moveTo(8*Math.sin(a),-18+8*Math.cos(a));
  g.lineTo(43*Math.sin(a),-18+43*Math.cos(a));g.stroke();
 }
 g.restore();
}

// The mobile payload has 6 × 2.6 m pads with no textile layer.
// Share the desktop weave and alignment marks, keeping the original
// pad corners. Adjacent faces meet without stacked depth planes.
function mobileMats(shop,emblem){
 for(const z of [8,12])for(const x of [-17,-7,3,13]){
  const {rect}=shop.floor(x,z);
  const tile=(tone,l,b,r,t)=>rect(tone,l,b,r,t,.068);
  function tape(tone,w,h,t){
   tile(tone,-w,h-t,w,h);
   tile(tone,-w,-h,w,t-h);
   tile(tone,-w,-h+t,-w+t,h-t);
   tile(tone,w-t,-h+t,w,h-t);
  }
  tape('ink',2.98,1.28,.032);
  tape('teal',2.948,1.248,.06);
  tape('ocean',2.888,1.188,.092);
  tape('mint',2.796,1.096,.015);
  tile(emblem,-.441,-.441,.441,.441);
  tile('ocean',-.441,.441,.441,1.081);
  tile('ocean',-.441,-1.081,.441,-.441);
  for(const s of [-1,1]){
   const side=(tone,l,b,r,t)=>s>0?tile(tone,l,b,r,t):tile(tone,-r,b,-l,t);
   side('ocean',2.176,-1.081,2.781,1.081);
   side('ocean',.441,-1.081,2.176,-.078);
   side('ocean',.441,.078,2.176,1.081);
   side('teal',.441,-.01,2.176,.01);
   for(const sign of [-1,1]){
    const cut=(tone,l,r,h=.078,b=.01)=>sign>0?side(tone,l,b,r,h):side(tone,l,-h,r,-b);
    let l=.441;
    for(let i=0;i<5;i++){
     const u=.604+.357*i;
     cut('ocean',l,u);
     cut('mint',u,u+.019,i%2 ? .045 : .078);
     if(i%2)cut('ocean',u,u+.019,.078,.045);
     l=u+.019;
    }
    cut('ocean',l,2.176);
   }
  }
 }
}
