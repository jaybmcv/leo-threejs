import {paint as p,fonts} from '../album.js';

// These are the 22 suit lockers in the two outside aisles of areas.js.
// Each bank runs away from the entrance. The grilles made in area-finish
// face the same direction on both banks, unlike the order of the bays.
export function suitKit(shop,catchHead){
 const tags=lockers(shop.sheet),gloves=dryingPair(shop.sheet);
 for(const bank of [0,1])for(let i=0;i<11;i++){
  const x=bank?15:-15,z=20-i*4;
  const door=shop.upright(x+.4,z,1,0);
  panel(door,tags,bank,i,catchHead,!bank&&i===4?gloves:null);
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
