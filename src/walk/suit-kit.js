import {paint as p,fonts} from '../album.js';

// These are the 22 suit lockers in the two outside aisles of areas.js.
// Each bank runs away from the entrance. The grilles made in area-finish
// face the same direction on both banks, unlike the order of the bays.
export function* suitKit(shop,catchHead){
 const tags=lockers(shop.sheet),gloves=dryingPair(shop.sheet),visor=visorSheet(shop.sheet);
 for(const bank of [0,1])for(let i=0;i<11;i++){
  if(i%4===0)yield;
  const x=bank?15:-15,z=20-i*4;
  const door=shop.upright(x+.4,z,1,0);
  panel(door,tags,bank,i,catchHead,!bank&&i===4?gloves:null);
  headDock(shop.upright(x-.4,z,-1,0),tags,bank,i,visor,catchHead);
  // An address on the end return reads before you turn into the rack.
  for(const dir of [1,-1]){
   const end=shop.upright(x,z+dir*.8,0,dir);
   end.rect('ink',-.356,.168,-.307,2.35,.005);
   end.rect('sky',-.323,.176,-.309,2.337,.008);
   end.rect('ink',-.31,1.453,.344,1.848,.005);
   tags.address(end,bank,i,-.248,1.52,1.13,.006);
   end.rect('ocean',-.346,.122,.345,.174,.006);
  }
 }
}

// The plain side of each suit locker carries the drying grille and the
// handle from area-finish.js. Leave the real slots and steel pull visible.
function panel(door,tags,bank,index,catchHead,gloves){
 const {rect:r}=door;
 r('ink',-.743,.988,.743,2.417,.004);
 r('flight',-.727,1.004,.727,2.399,.007);
 for(const u of [-.743,.727])r('ink',u,.146,u+.016,1.01,.004);
 r('ink',-.743,.136,.743,.18,.004);
 r('sky',-.727,.181,.727,.258,.007);
 for(const u of [-.626,.626])r('ocean',u-.052,.459,u+.052,.958,.01);
 r('ink',-.718,1.983,.718,2.389,.01);
 r(tags.name,-.677,2.018,.677,2.357,.012);
 r('ink',.195,1.645,.703,1.995,.011);
 tags.address(door,bank,index,.224,1.686);
 // Pull and rebate.
 r('lavender',.438,.984,.668,1.465,.012);
 r('ink',.478,1.023,.68,1.48,.016);
 r('sky',.503,1.048,.663,1.453,.018);
 r('ocean',.522,1.069,.634,1.414,.02);
 r('paper',.551,1.083,.61,1.414,.023);
 r('ink',.514,1.409,.646,1.45,.025);
 r('ink',.514,1.05,.646,1.095,.025);
 for(const y of [1.176,1.738])r(catchHead,-.671,y-.029,-.613,y+.029,.015);
 if(gloves)dryingGloves(door,gloves,catchHead);
}

// A single damp pair hung by the cuffs on A05. Break the profile at
// the thumb and finger ends rather than putting a rectangle on the door.
function dryingGloves(door,pair,head){
 const cuff=[[6,19],[74,23],[83,92],[10,102]];
 const palm=[[70,32],[101,15],[155,15],[178,24],[176,85],[155,98],[70,88]];
 const thumb=[[93,88],[133,82],[178,105],[180,117],[155,119]];
 const fingers=[[159,18],[211,18],[237,37],[242,46],[238,67],[224,88],[160,89]];
 door.rect('lavender',-.167,1.635,-.016,1.794,.012);
 for(const back of [true,false]){
  const hand=back?-1:1,a=back ? .41 : .096,c=Math.cos(a),s=Math.sin(a),k=.00153;
  function draw(shape,shade){
   const points=shape.map(([x,y])=>[
    -.069+hand*(.032+k*(x*s+(y-60)*c))-(shade ? .021 : 0),
    1.697-k*(c*x-s*(y-60))-(back ? .014 : 0)-(shade ? .031 : 0),
    shade ? .013 : back ? .02 : .028,x/256,1-y/128]);
   door.polygon(shade?'lavender':pair[back?0:1],back?points.reverse():points);
  }
  for(const shade of [true,false])for(const piece of [palm,thumb,fingers,cuff])draw(piece,shade);
 }
 door.rect('ink',-.147,1.663,.009,1.811,.033);
 door.rect('sky',-.134,1.682,-.004,1.796,.036);
 door.rect('ink',-.126,1.674,-.012,1.741,.039);
 door.rect('orange',-.118,1.682,-.021,1.723,.042);
 door.rect(head,-.091,1.743,-.047,1.788,.042);
}

// Keep the bank letter beside each number. A locker is a smaller
// address than the two large digits on a pressure door.
function lockers(sheet){
 const plate=sheet(g=>{
  storage(g);
  g.fillStyle=p.teal;g.fillRect(139,24,61,6);
  g.font='bold 20px '+fonts.label;g.fillText('EQUIPMENT',212,34);
  g.fillStyle=p.paper;g.font='900 69px '+fonts.title;g.fillText('SUIT KIT',134,101,345);
 });
 return {address:lockerAddress(sheet),name:plate()};
}

// Both columns use the full height of the enamel. Split the number
// into digits so a visitor at the latch gets two times the vertical detail.
function lockerAddress(sheet){
 const glyphs=[];
 for(let k=0;k<2;k++){
  const tile=sheet(g=>{
   g.textAlign='center';g.font='900 108px '+fonts.title;
   for(let i=0;i<6;i++){
    const q=i+6*k,x=i*85;
    if(q<10){g.fillStyle=p.teal;g.fillRect(x,0,85,128);}
    g.fillStyle=q<10?p.ink:p.paper;
    g.fillText('0123456789AB'[q],x+42.5,102,72);
   }
  });
  for(let i=0;i<6;i++)glyphs.push(tile(i*85+3,2,79,124));
 }
 return (face,b,n,left,y,scale=1,z=.013)=>{
  const rect=(ink,x,b,r,t,d)=>face.rect(ink,left+x*scale,y+b*scale,left+r*scale,y+t*scale,z+d-.013);
  rect('ink',-.018,-.031,.465,.257,.013);
  rect(glyphs[10+b],0,0,.148,.226,.015);
  rect('teal',.159,0,.447,.226,.015);
  rect(glyphs[Math.floor((n+1)/10)],.166,.003,.301,.223,.017);
  rect(glyphs[(n+1)%10],.302,.003,.437,.223,.017);
 };
}

function storage(g){
 // A cuff tucked over its mate. The white splints and stepped knuckles
 // make it a pressure glove even at the end of the narrow locker aisle.
 const contour=(d,col)=>{g.fillStyle=col;g.fill(new Path2D(d));};
 contour('M50 92L25 84L22 72L13 64L11 26L19 26L22 47L24 46L23 18L30 16L33 43L35 42L34 13L42 12L43 37L46 35L47 15L54 15L56 43L73 66Z',p.sky);
 contour('M21 91L69 91L68 106L23 104Z',p.teal);
 contour('M100 79L111 58L105 43L95 41L90 33L80 38L75 22Q70 12 62 19L39 29L38 42L27 38Q16 40 22 55L52 86L60 90L95 83Z',p.ink);
 contour('M56 82L36 65L27 48L33 45L48 54L41 34L49 31L52 34L60 51L63 49L52 27L61 24L64 27L73 46L76 44L67 22L75 20L79 24L87 43L90 42L86 31L94 30L98 34L106 55L105 67L99 76L64 87Z',p.paper);
 contour('M65 87L54 76L57 67L86 54L91 58L97 75Z',p.lavender);
 contour('M46 59L85 43L89 49L50 66Z',p.teal);
 contour('M55 95L103 78L112 96L62 114Z',p.paper);
 contour('M63 99L99 86L102 91L66 104Z',p.ocean);
 contour('M89 91L97 88L100 96L92 99Z',p.teal);
}

// Cuff to fingertips in the long direction of the strip. Same pair,
// different views: palm out on one side, knuckle ribs on the other.
function dryingPair(sheet){
 const gloves=sheet(g=>{
  for(let i=0;i<2;i++){
   g.save();g.translate(i*256,0);
   const fill=(d,k)=>{g.fillStyle=k;g.fill(new Path2D(d));};
   const line=(d,k=p.ink,w=3)=>{g.strokeStyle=k;g.lineWidth=w;g.stroke(new Path2D(d));};
   // Ribbed cuff, woven wrist, reinforcement patch.
   fill('M10 23L74 27L78 89L13 97Z',p.paper);
   fill('M52 26L72 28L77 87L57 89Z',p.lavender);
   fill('M14 28L37 30L39 91L17 92Z',p.ocean);
   fill('M20 31L28 32L29 88L23 89Z',p.teal);
   line('M46 29L48 44M50 66L52 88M65 44L57 52L68 65');
   // The thumb lies on the outside of the palm.
   fill('M79 32L103 19L150 19L169 26L175 82L161 92L132 88L117 90L82 85Z',i?p.custard:p.sky);
   fill('M104 78L135 86L160 97L173 109L174 114L160 115L129 104L100 89Z',i?p.sky:p.paper);
   line('M111 81Q139 84 165 105M149 98L143 104',p.ink,4);
   if(i){
    for(let r=0;r<3;r++){
     const x=101+18*r;
     line('M'+x+' 31l4 42',p.ink,13);line('M'+x+' 30l4 42',p.sky,7);
    }
    line('M155 35L150 75',p.ink,3);
   }else{
    fill('M100 34Q130 21 161 30L151 58L111 77Q101 63 100 34Z',p.ocean);
    line('M129 74Q114 74 109 56',p.paper,4);
   }
   // Dark tips, chalk backs and one joint each. The outside finger
   // is visibly shorter and the cuff flattens where it is pinched.
   for(let j=0;j<4;j++){
    const y=29+17*j,d=[207,230,226,218][j],x=167-j*2;
    line('M'+x+' '+y+'H'+d,p.ink,23);
    line('M'+x+' '+y+'H'+d,i?p.paper:p.flight,13);
    line('M'+(d-18)+' '+(y-6)+'l-2 10',p.ocean,3);
    line('M'+(d-2)+' '+y+'h5',p.sky,11);
   }
   g.restore();
  }
 });
 return [gloves(0,0,256,128),gloves(256,0,256,128)];
}

function headDock(face,tags,bank,slot,visor,fastener){
 const {rect:r,polygon:cut}=face;
 r('ink',-.741,.18,.741,2.41,.004);
 r('flight',-.728,.193,.728,2.396,.007);
 r('paper',-.71,.347,.71,2.375,.009);
 r('ink',-.707,1.191,.707,1.214,.012);
 r('sky',-.706,1.177,.706,1.19,.012);
 for(const u of [-.654,.654])for(const h of [1.14,2.318])
  r(fastener,u-.028,h-.028,u+.028,h+.028,.013);
 cut('lavender',[[-.313,1.795,.013],[-.247,1.693,.013],[.131,1.693,.013],[.247,1.818,.013],[.247,2.029,.013],[-.313,2.047,.013]]);
 cut('ink',[[-.252,1.902,.016],[-.159,1.786,.016],[.159,1.786,.016],[.252,1.902,.016],[.252,2.11,.016],[.173,2.22,.016],[-.173,2.22,.016],[-.252,2.11,.016]]);
 r('ocean',-.233,1.90,.233,2.11,.018);
 r('ink',-.603,1.496,-.291,1.713,.013);
 tags.address(face,bank,slot,-.585,1.529,.616,.016);
 r(visor.ring,.113,1.461,.688,1.679,.016);
 // A parallel and a meridian of the original helmet. Follow the dome
 // to within the depth of its wall bracket. The dark rim stays exposed.
 function lens(i,k){
  const u=i/8,v=k/6,a=(u-.5)*Math.PI,b=(v-.5)*Math.PI*.75;
  const width=.232*Math.cos(b);
  return [width*Math.sin(a),2+.232*Math.sin(b),.1+width*Math.cos(a),u,v];
 }
 function strip(i,b,t,stock){
  cut(stock,[lens(i,b),lens(i+1,b),lens(i+1,t),lens(i,t)]);
 }
 for(let i=0;i<8;i++){
  for(let j=2;j<6;j++)strip(i,j,j+1,visor.glass);
  // From an arm's length the alignment marks subtend only a few
  // texels. Cut them into the same facets as the two halves of the
  // catch. The triangle tips just meet the two lips of the gasket.
  if(i!==3&&i!==4){
   strip(i,1,2,visor.glass);
   strip(i,0,.43,visor.glass);strip(i,.57,1,visor.glass);
  }else{
   const s=i===3?-1:1;
   function half(stock,...points){
    const v=points.map(([u,h])=>lens(4+u*s,h));
    cut(stock,s===1?v:v.reverse());
   }
   half(visor.glass,[0,2],[0,1],[.212,1],[1,1],[1,2]);
   half('orange',[0,0],[.343,0],[0,.43]);
   half(visor.glass,[.343,0],[1,0],[1,.43],[0,.43]);
   half('orange',[0,.57],[.212,1],[0,1]);
   half(visor.glass,[0,.57],[1,.57],[1,1],[.212,1]);
  }
  strip(i,.43,.57,i===0||i===7?visor.glass:'ink');
 }
}

// The helmet stock in areas.js is a 220 mm radius navy sphere. The visor
// wraps its forward hemisphere. The seal on the lower rim and the two
// register marks match the drawing on the adjacent inspection card.
function visorSheet(sheet){
 const tile=sheet(g=>{
  const fill=(d,colour)=>{g.fillStyle=colour;g.fill(new Path2D(d))};
  const path=(d,colour,w)=>{g.strokeStyle=colour;g.lineWidth=w;g.stroke(new Path2D(d))};
  g.fillStyle=p.paper;g.fillRect(3,4,164,120);
  fill('M3 10L28 10L43 21L125 21L145 8L168 8L167 104L148 100L131 111L124 124L3 124Z',p.lavender);
  fill('M22 5L40 5L51 14L116 14L130 5L151 5L127 36L38 38Z',p.paper);
  fill('M36 19L130 19Q149 19 150 40L147 61L134 82L123 92L56 92L40 83L20 58L18 37Q17 20 36 19Z',p.ink);
  fill('M41 24L127 24Q145 24 145 41L143 58L129 81L119 86L54 86L37 75L23 53L23 41Q23 24 41 24Z',p.ocean);
  fill('M25 37Q31 27 47 27L127 27L135 31L118 49L57 59L33 65L25 54Z',p.sky);
  fill('M56 28L88 28L49 54L30 55L30 47Z',p.frost);
  fill('M104 28L111 28L78 48L71 48Z',p.paper);
  path('M99 82L117 82L124 78',p.teal,2);
  for(const u of [13,157]){
   for(const [r,t] of [[12,p.ink],[9,p.paper],[6,p.sky],[2,p.ink]]){
    g.beginPath();g.arc(u,61,r,0,Math.PI*2);g.fillStyle=t;g.fill();
   }
  }
  fill('M39 86L57 94L116 94L136 82L128 101L110 112L61 112L48 104Z',p.paper);
  fill('M61 95L109 95L102 110L68 110Z',p.ink);
  fill('M70 98L81 98L81 105L73 105ZM89 98L100 98L97 105L89 105Z',p.teal);
  // Cross section through the index on the ring. Two carets meeting
  // across that joint tell the wearer the latch is home.
  g.translate(178,0);
  g.fillStyle=p.teal;g.fillRect(15,20,7,86);
  g.font='900 41px '+fonts.title;g.fillStyle=p.paper;
  g.fillText('VISOR',38,58,154);
  g.font='bold 20px '+fonts.label;g.fillStyle=p.frost;
  g.fillText('ALIGN MARKS',39,92,154);
  fill('M220 58L220 43L238 22H293L308 43V58Z',p.paper);
  fill('M230 81L220 77V68H308V77L298 81Z',p.sky);
  path('M232 101H296M232 89H296',p.paper,4);
  fill('M254 43H274L264 58ZM254 82H274L264 68Z',p.ink);
  path('M201 63H239M290 63H321',p.teal,3);
 });
 return {glass:tile(1,1,168,126),ring:tile(179,1,331,126)};
}
