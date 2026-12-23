import * as T from 'three';
import {canvasTexture} from '../polish-kit.js';
import {paint as c,fonts} from '../album.js';
import {RINK} from '../v2/winter-rink-layout.js';

// A single sheet for the rental sign, the counter top and all 24 pairs.
// The pair on the teal ticket hangs last, so a loan only shortens one draw.
const ticket=3;
const swatches=['ink','ocean','sky','lavender','paper','teal','frost','returnFace','ochre','lit','weft'];
function print(g){
 const rect=(s,x,y,w,h)=>{g.fillStyle=c[s];g.fillRect(x,y,w,h);};
 const rule=(s,n,...p)=>{
  g.beginPath();g.moveTo(p[0],p[1]);for(let i=2;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);
  g.strokeStyle=c[s];g.lineWidth=n;g.stroke();
 };
 const type=(s,n,x,y,t,font=fonts.title)=>{
  g.fillStyle=c[s];g.textBaseline='middle';g.font='bold '+n+'px '+font+',sans-serif';g.fillText(t,x,y);
 };
 const rivet=(x,y)=>{
  g.beginPath();g.arc(x,y,6,0,Math.PI*2);g.fillStyle=c.lavender;g.fill();rule('ink',2,x-3,y+3,x+3,y-3);
 };
 const arrow=(x,y)=>{
  rule('paper',9,x,y,x+41,y,x+25,y-16);rule('paper',9,x+41,y,x+25,y+16);
 };
 g.lineJoin='round';g.lineCap='round';
 rect('ink',0,0,1024,1024);
 rect('teal',12,12,191,176);
 // Boot and turned-up runner. Also stamped on the ice mat.
 function mark(){
  rect('ink',49,37,57,68);
  g.beginPath();g.moveTo(49,95);g.lineTo(106,67);g.lineTo(125,85);g.quadraticCurveTo(167,88,164,115);
  g.lineTo(49,115);g.fillStyle=c.ink;g.fill();
  for(const x of [69,135])rule('ink',9,x,113,x,139);
  rule('ink',7,42,139,153,139,173,124);
  rule('paper',6,46,154,159,154,181,136);
  for(let i=0;i<3;i++)rule('paper',5,88+i*10,56+i*12,103+i*10,51+i*12);
 }
 mark();
 type('paper',97,240,103,'SKATE RENTAL');
 for(const y of [27,173])rivet(972,y);

 // One cutaway tongue with a dark piping and three pairs of eyelets.
 for(let i=0;i<2;i++){
  const x=12+192*i;
  g.save();g.translate(x,220);
  rect(i?'teal':'porcelain',0,0,164,320);rect('ink',0,0,164,37);
  rect(i?'frost':'ocean',6,6,152,20);rect(i?'weft':'sky',23,47,118,123);
  for(let j=0;j<3;j++){
   const y=66+j*36;
   for(const t of [29,135]){rect('ink',t-10,y-10,20,20);}
   rule('paper',10,29,y,135,y+13);rule('paper',9,29,y+13,135,y);
  }
  rect(i?'weft':'lavender',0,211,164,28);
  rect('ink',0,281,164,39);rect(i?'teal':'sky',9,290,146,11);
  g.restore();
 }
 // Cabinet doors. A common toe rail and a handle above the coin tray.
 rect('paper',412,220,600,320);rect('lavender',412,220,600,36);
 for(const x of [433,990]){rule('ink',4,x,223,x,539);rivet(x,275);rivet(x,519);}
 rect('ink',455,269,117,34);rect('teal',464,279,99,9);
 rect('ocean',436,368,550,4);rect('ink',412,507,600,33);
 type('weft',54,629,445,'ICE');rect('weft',770,402,172,86);arrow(824,445);
 // A leather fitting pad with a shoe scale and a ticket tucked into it.
 rect('weft',10,570,605,300);rect('teal',10,570,8,300);
 for(let n=0;n<31;n++){
  const x=40+18*n,big=n%5===0;
  rule('paper',big?4:2,x,581,x,big?610:595);
  if(big)type('paper',19,x-5,634,''+n,fonts.label);
 }
 type('mint',26,43,799,'HEEL',fonts.label);rule('mint',6,40,661,40,843,138,843);
 g.save();g.translate(353,687);g.rotate(-.071);
 rect('ink',-5,5,218,151);rect('paper',0,0,218,151);rect('teal',0,0,12,151);
 type('ink',24,27,26,'PAIR',fonts.label);type('ink',75,23,82,'04');
 for(let i=0;i<4;i++)rule('sky',4,132+i*19,35,126+i*19,79);
 rule('ocean',6,119,66,197,40);type('ink',18,27,133,'SHARPENED',fonts.label);g.restore();
 rect('ocean',640,568,372,313);rect('teal',651,580,350,292);rect('ink',657,586,338,280);
 for(let i=0;i<5;i++)rule('weft',6,715,611+i*56,950,611+i*56);
 g.save();g.translate(716,626);rect('teal',10,11,191,176);mark();g.restore();
 // Each plate sits on its own shelf edge.
 for(let i=0;i<8;i++){
  const x=8+i*124;rect(i===ticket?'teal':'ocean',x,899,117,58);
  type(i===ticket?'ink':'paper',43,x+29,930,'0'+(1+i),fonts.label);
 }
 swatches.forEach((s,i)=>rect(s,86*i,972,86,52));
}

export function skateCounter(group){
 const map=canvasTexture(1024,1024,print);map.wrapS=map.wrapT=T.ClampToEdgeWrapping;
 const xyz=[],uv=[];
 const pixel=(colour)=>[43+86*swatches.indexOf(colour),997];
 const point=([x,y,z],[u,v])=>{
  // Local axes of the counter sign. Its position and the stand stay fixed.
  xyz.push(z-14.94,y-.64,-17.055-x);uv.push(u/1024,1-v/1024);
 };
 function face(a,b,d,e,stock){
  const [x,y,w=0,h=0]=typeof stock==='string'?pixel(stock):stock;
  point(a,[x,y]);point(b,[x+w,y]);point(d,[x+w,y+h]);
  point(d,[x+w,y+h]);point(e,[x,y+h]);point(a,[x,y]);
 }
 function front(x,y,z,w,h,stock){
  face([x,y+h,z],[x,y+h,z+w],[x,y,z+w],[x,y,z],stock);
 }
 function top(x,y,z,l,w,stock){
  face([x+l,y,z],[x+l,y,z+w],[x,y,z+w],[x,y,z],stock);
 }
 // The same 1.62 x .324 m placard. The doors stop under the oak lip.
 front(-17.055,.478,14.13,1.62,.324,[4,4,992,192]);
 front(-17.056,.061,15.845,.85,.808,[415,223,594,313]);
 for(const z of [13.17,14.05,15.79])front(-17.054,.06,z,.013,.831,'weft');
 front(-17.052,.005,13.09,3.69,.058,'ink');
 front(-17.052,.829,13.09,3.69,.068,'lavender');
 top(-17.097,1.01,14.46,.694,1.395,[12,573,601,295]);
 top(-17.222,.009,13.08,.17,3.73,'lavender');
 // A short rubber mat ends at the opening, well clear of the bleachers.
 const z0=RINK.z-1.41;
 top(RINK.x0-2.44,.009,z0,2.357,2.82,[643,571,366,307]);
 for(let i=0;i<8;i++){
  const z=13.19+.232*(2*i)+.116;
  front(-14.176,1.354,z-.082,.164,.073,[11+i*124,902,111,51]);
 }
 const shape=[[0,.056],[0,.288],[.154,.302],[.181,.202],[.228,.147],[.309,.137],[.348,.105],[.344,.056]];
 function boot(y,z,selected){
  const half=.063,tone=selected?'teal':'paper',edge=selected?'weft':'lavender';
  const at=([depth,h],side)=>[-13.812-depth,y+h,z+side];
  const back=shape.map(p=>at(p,-half)),fore=shape.map(p=>at(p,half));
  // Side profile, including a rounded toe and a separate blade below the sole.
  for(const poly of [back,fore]){
   for(let i=1;i<shape.length-1;i++){
    const t=pixel(i===1||i>=4?tone:edge);
    point(poly[0],t);point(poly[i],t);point(poly[i+1],t);
   }
  }
  const bands=[0,42,114,166,237,279,320];
  for(let i=0;i<shape.length;i++){
   const j=(i+1)%shape.length;
   face(back[i],fore[i],fore[j],back[j],i===0||!j?'ocean':i===1?'ink':
    [14+(selected?192:0),219+bands[i-1],160,bands[i]-bands[i-1]]);
  }
  const x=-14.172;
  front(x,y+.005,z-.02,.04,.022,'ink');
  top(x,y+.027,z-.02,.382,.04,'returnFace');
  for(const s of [-.02,.02]){
   const q=z+s;
   face([x,y+.027,q],[x+.382,y+.027,q],[x+.382,y+.017,q],[x+.013,y+.017,q],'ink');
   face([x+.013,y+.017,q],[x+.382,y+.017,q],[x+.382,y+.001,q],[x+.026,y+.001,q],'sky');
  }
  for(const pad of [.058,.271]){
   front(x+pad,y+.021,z-.021,.042,.041,'ink');
   face([x+pad,y+.058,z],[x+pad+.034,y+.058,z],[x+pad+.034,y+.022,z],[x+pad,y+.022,z],'ocean');
  }
 }
 function pair(row,i){
  const y=.335+row*.55,z=13.19+.464*i,selected=row===2&&i===ticket;
  boot(y,z,selected);boot(y,z+.232,selected);
 }
 for(let row=0;row<3;row++)for(let i=0;i<8;i++)if(row!==2||i!==ticket)pair(row,i);
 const without=xyz.length/3;
 pair(2,ticket);
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.computeVertexNormals();
 const placard=new T.Mesh(geo,new T.MeshBasicMaterial({map,toneMapped:false,side:T.DoubleSide}));
 placard.name='Winter_skate_rental_sign';
 placard.position.set(-17.055,.64,14.94);placard.rotation.y=-Math.PI/2;group.add(placard);
 const withPair=xyz.length/3;
 const show=available=>geo.setDrawRange(0,available?withPair:without);
 show(true);
 return show;
}
