import {linenHeaderTop} from './service-jars.js';

// One cut through the lens serves the lamp and the pool. u goes
// towards the visitor's right facing the cabinet (-Z), d away from
// the rear wall (+X). Project both the case and the walker along
// the same [X, Z] vector from each cover to its working surface.
const ordinaryThrow=[.33,-.19];
function bearing({ray=ordinaryThrow}){
 const length=Math.hypot(...ray);
 return {ray,tone:'lavender',sin:ray[0]/length,cos:ray[1]/length,lift:.023};
}
const levels=new Map(),wings=new Map();
export function registerBay(room,light){
 const xs=room.polygon.map(a=>a[0]),zs=room.polygon.map(a=>a[1]);
 const bay={...bearing(light),y:room.y,source:light.name,pieces:light.pieces,
  bounds:[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]};
 const level=Math.round((room.y-.3)/4);
 // Keep the side stations out of the centre lookup. Each hand has
 // only five entries on a deck, regardless of the number of decks.
 const wing=light===wingLamp,bank=wing?wings:levels;
 const key=wing?level*2+Number(bay.bounds[2]>0):level;
 let deck=bank.get(key);
 if(!deck)bank.set(key,deck=new Map());
 deck.set(room.id,bay);
}
// Do not unroll ten copies of a key into every figure shader.
// Each installation has one local throw, shared by the cast and the walker.
export function bayAt(x,y,z){
 if(y< -19.74||y>16.35)return;
 const side=Math.abs(z)>42;
 if(side ? Math.abs(z)>=70||x<=-113||x>=79 : x<=-149||x>=-141)return;
 const level=Math.round((y-.3)/4);
 if(Math.abs(y-level*4-.3)>.045)return;
 const deck=side?wings.get(level*2+Number(z>0)):levels.get(level);
 if(deck)for(const bay of deck.values()){
  const [l,r,a,b]=bay.bounds;
  if(x>l&&x<r&&z>a&&z<b)return bay;
 }
}

export const sortingLamp={
 name:'parcel shelf opal',pieces:['case','shelf','head'],
 deck:'stoneware',height:3.235,
 casts:[[-1.03,1.03,.894,.12,1.626],[-.998,.998,.331,.09,2.716]],
 // Tilt the inspection fixture towards the labels. Both
 // access clips stay on the long edges of the metal cowl.
 ray:[.286,-.124],
 dogs:[[-1.267,-1.063,.97,1.11],[.153,.344,2.738,2.875]],
 ribs:[[-1.04,.172,.201],[-1.168,.313,.329],[-1.168,.313,1.804],
       [-1.053,.246,1.922],[-1.053,.246,3.387],[-.936,.129,3.504]]
};

// A wide aperture over the folds narrows at the circulation end.
// Give the folding ledge and the high shelf their own projections.
// Each entry is [left, right, front, back, top] on the case.
export const washLamp={
 name:'folding ledge opal',pieces:['washers','folding ledge','shelf'],
 deck:'flight',height:3.204,
 casts:[[-1.081,1.081,.9225,.174,1.142],[-.924,.924,.439,.072,2.508]],
 // Over the door seals a wider lens covers the two drums. End
 // the second length short of the pegs and above the boot mat.
 ray:[.279,-.105],
 dogs:[[-1.368,-1.163,.71,.856],[.16,.364,3.29,3.436]],
 ribs:[[-1.056,.39,.178],[-1.267,.6,.373],[-1.267,.6,1.6],
       [-.861,.273,1.956],[-.861,.273,4.327],[-.73,.142,4.458]]
};

// Two long covers share a narrow middle rib. The opal throws
// down the centre of the 1.5 m blue strip.
export const linenLamp={
 name:'linen counter opal',pieces:['low drawers','open shelf','linen sign'],
 deck:'causeway',height:3.28,
 casts:[[-1.07,1.07,.902,.199,.739],[-1.04,1.04,.795,.24,1.38],
        [-.91,.91,.245,.063,linenHeaderTop]],
 // Seat the two springs within the outer lip of the pan.
 ray:[.27,-.044],
 dogs:[[-.651,-.452,1.22,1.348],[.174,.379,3.421,3.549]],
 ribs:[[-.438,.15,.174],[-.554,.266,.303],[-.554,.266,2.342],
       [-.566,.278,2.442],[-.566,.278,4.481],[-.438,.15,4.61]]
};

// The packing bench is wider than it is tall. Light the whole ledge,
// then carry just the bin nearest the doorway into the short neck.
// The lens and its projection both fit the shallower desktop shell.
export const wingLamp={
 name:'housekeeping shelf light',pieces:['drawer bank','bins','supply head'],
 deck:'porcelain',height:3.206,
 casts:[[-1.07,1.07,.903,.199,.882],[-1.044,1.044,.795,.23,1.52],
        [-.942,.942,.249,.063,2.642]],
 dogs:[[-1.67,-1.31,.74,.878],[.182,.545,1.485,1.613],[-1.008,-.643,2.96,3.109]],
 ribs:[[-1.244,.192,.206],[-1.523,.414,.457],[-1.523,.414,1.86],
       [-.872,-.077,2.294],[-.872,-.077,3.506],[-.747,-.202,3.65]]
};

const printHeight=.014;
export function serviceSlot(lamp,edge=0){
 return lamp.ribs.map(([l,r,d],i)=>[l-edge,r+edge,d+(i===0?-edge:i===lamp.ribs.length-1?edge:0)]);
}
export function serviceFootprint(lamp){
 const {ray=ordinaryThrow}=lamp,drop=lamp.height-printHeight;
 return serviceSlot(lamp).map(([l,r,d])=>[l-ray[1]*drop,r-ray[1]*drop,d+ray[0]*drop]);
}
function slot(strip,face,tone,h,floor){
 // Each rib is the common edge of two neighbouring plates. Keep
 // the triangle order and use the same two corners on both sides.
 const points=[],tris=[];
 for(const [l,r,d] of strip){
  const n=points.length;
  points.push([l,floor?-d:d,h],[r,floor?-d:d,h]);
  if(n>0){
   if(floor)tris.push(n-2,n,n+1,n-2,n+1,n-1);
   else tris.push(n-2,n-1,n+1,n-2,n+1,n);
  }
 }
 face.polygon(tone,points,tris);
}

// At framing scale the rails, worktop and upper rack are one
// connected fixture. Keep their outer projected contour. Two stamps
// crossing a scored joint leave a lateral step in the same shadow.
export function cabinetCast(lamp,compact){
 const {ray=ordinaryThrow}=lamp,points=[],b=.018;
 const depth=d=>compact ? .05+d*.085:d;
 for(const [l,r,d,rear,h] of lamp.casts){
  const x=-(h-b)*ray[1],z=(h-b)*ray[0],back=depth(rear),lip=depth(d);
  points.push([l,-back],[l,-lip],[l+x,-lip-z],[r+x,-lip-z],[r+x,-back-z],[r,-back]);
 }
 points.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
 function side(guide){
  const edge=[];
  for(const p of guide){
   while(edge.length>1){
    const [x,y]=edge.at(-2),[u,v]=edge.at(-1);
    if((u-x)*(p[1]-y)>(v-y)*(p[0]-x)+1e-8)break;
    edge.pop();
   }
   edge.push(p);
  }
  edge.pop();
  return edge;
 }
 return [...side(points),...side(points.reverse())].map(([u,v])=>[u,v,b]);
}

// The wide working end and the narrow passage each have a single
// pressed diffuser. Short ribs and the thin return at each end show
// how to unclip a cover. They are inside the lens, clear of the pan.
function lenses(up,lamp){
 const {ribs,height}=lamp,h=height-.002;
 const wide=2,neck=ribs.findLastIndex(([l,r],i)=>i&&l===ribs[i-1][0]&&r===ribs[i-1][1]);
 for(const i of [wide,neck]){
  const [a,b,d]=ribs[i],[,,start]=ribs[i-1];
  // Seat each cross rib under the spring on the rim.
  const clip=lamp.dogs.find(([,,u,v])=>u>=start&&v<=d);
  const y=(clip[2]+clip[3])*.5;
  up.rect('sky',a,y-.019,b,y+.019,h-.004);
  if(i===neck)up.rect('sky',b-.138,start+.044,b-.101,d-.075,h-.002);
  const c=i===wide?b-.118:a+.11;
  up.rect('flight',c-.038,start+.048,c+.038,d-.057,h-.002);
 }
}

export function serviceLight(shop,compact,lamp,half=2,length=8,toHall=false){
 const {height}=lamp;
 const up=shop.face((u,d,h)=>[d,h,-u]),deck=shop.deck(0,0);
 // Return the pan to the room edges, over the hull's existing grid.
 const linen=lamp===linenLamp;
 up.rect(linen?'sky':'flight',.011-half,.03,half-.011,length-.008,3.373);
 if(linen){
  // Four covers with a return over the crib shelf and a bevel
  // at the service chase. Leave the last batten over the door.
  let start=.073;
  for(const end of [1.28,4.96,6.68,length]){
   const a=.082-half,b=half-.504,d=end-.058;
   up.polygon('flight',[[a+.14,start,3.37],[b-.205,start,3.37],
    [b,start+.155,3.37],[b,d-.188,3.37],[b-.201,d,3.37],
    [a+.115,d,3.37],[a,d-.12,3.37],[a,start+.148,3.37]]);
   start=end+.075;
  }
  up.rect('ocean',half-.564,.072,half-.542,length-.064,3.366);
 }
 up.rect('sky',half-.49,.035,half-.22,length-.01,3.361);
 up.rect('ocean',half-.308,.035,half-.284,length-.01,3.35);
 const joints=lamp===wingLamp?[1.28,length-1.14]:[1.28,4.96,6.68];
 for(const d of joints){
  // Score the joints on the pan itself. A batten below it reads
  // as a line extending onto the wall when seen obliquely.
  up.rect(linen?'ocean':'sky',.055-half,d,half-.055,d+.023,3.369);
  up.rect('ink',half-.453,d-.105,half-.26,d+.115,3.341);
  up.rect('paper',half-.417,d-.068,half-.297,d+.083,3.33);
 }
 const outside=serviceSlot(lamp,.125);
 for(let i=1;i<outside.length;i++){
  const [l,r,d]=outside[i-1],[a,b,c]=outside[i];
  up.polygon('ocean',[[l,d,height],[a,c,height],[a,c,3.38],[l,d,3.38]]);
  up.polygon('sky',[[b,c,height],[r,d,height],[r,d,3.38],[b,c,3.38]]);
 }
 const [l,r,d]=outside.at(-1);
 up.polygon('ink',[[l,d,height],[r,d,height],[r,d,3.38],[l,d,3.38]]);
 const [a,b,c]=outside[0];
 up.polygon('ocean',[[b,c,height],[a,c,height],[a,c,3.38],[b,c,3.38]]);
 for(const [inset,tone,rise] of [[.125,'ink',.017],[.078,'sky',.011],[0,'opal',0]])
  slot(serviceSlot(lamp,inset),up,tone,height+rise);
 lenses(up,lamp);
 // The edge dogs stay on the luminaire. Their shallow overlap
 // diffuses away well before the pool reaches the deck.
 const h=height-.013;
 for(const [u,v,a,b] of lamp.dogs){
  const [l]=lamp.ribs.find((rib,i)=>i&&rib[2]>=b&&lamp.ribs[i-1][2]<=a);
  const left=u<l;
  up.rect('ink',u,a,v,b,h);
  up.rect('sky',u+.035,a+.017,v-.035,b-.017,h-.009);
  if(left)up.rect('paper',v-.11,a+.025,v-.045,b-.025,h-.016);
  else up.rect('teal',u+.077,a+.044,v-.044,b-.044,h-.016);
 }
 // These layers share the deck plate coordinates. A seam in the
 // substrate continues through both the opening and the cast.
 if(linen){
  // The opal picks out the central half of a three metre hall
  // band. The blue shoulders join through the doorway under the
  // original directional enamel. Keep the cloth inside the case.
  deck.rect(lamp.deck,-.71,.012-length,.71,-.025,.010);
  for(const [a,b] of [[.014-half,-.75],[.75,half-.014]])
   deck.rect('stoneware',a,.012-length,b,-.025,.010);
  for(const x of [-.73,.73])deck.rect('sky',x-.02,.012-length,x+.02,-.025,.010);
  if(toHall){
   // Above the 10 mm public deck, below the enamel. Stop
   // under the metal edging on the hex finish and overlap
   // the two outside cells on the continuous blue finish.
   const reach=compact?1.7:1.876;
   slot([[-.75,.75,length-.88],[-1.192,1.192,length-.366],
    [-1.192,1.192,length+.142],[-1.5,1.5,length+.611],
    [-1.5,1.5,length+reach]],deck,'sky',.016,true);
   deck.polygon('causeway',[[-.71,.89-length,.017],[-.71,.202-length,.017],
    [-.492,-length-.075,.017],[.492,-length-.075,.017],
    [.71,.202-length,.017],[.71,.89-length,.017]]);
  }
 }else if(lamp===sortingLamp){
  // Keep the hand truck on the sand in the middle. Two narrow
  // blue beds run under the ledges on the side walls.
  deck.rect(lamp.deck,-1.096,.012-length,1.096,-.025,.010);
  for(const s of [-1,1]){
   const bay=(a,b,tone)=>deck.rect(tone,s<0?-b:a,.012-length,s<0?-a:b,-.025,.010);
   bay(1.156,half-.014,'flight');
   bay(1.096,1.156,'sky');
  }
 }else if(lamp===washLamp){
  // A blue apron in front of the drums. The channel at the low
  // side starts under the line. Its two cheeks catch the light.
  deck.rect(lamp.deck,-1.204,.012-length,1.204,-.025,.010);
  deck.rect('stoneware',.014-half,.012-length,-1.204,-.025,.010);
  deck.rect('stoneware',1.204,.012-length,half-.014,-.025,.010);
  deck.rect('sky',-1.274,-5.486,-1.204,-.216,.012);
  deck.rect('ocean',-1.267,-5.441,-1.236,-.232,.013);
  for(const v of [1.437,3.64,5.398]){
   deck.rect('ink',-1.297,-v-.054,-1.197,-v+.054,.015);
   deck.rect('flight',-1.273,-v-.028,-1.215,-v+.029,.016);
  }
 }else deck.rect(lamp.deck,.014-half,.012-length,half-.014,-.025,.010);
 slot(serviceFootprint(lamp),deck,'pool',printHeight,true);
 deck.polygon('lavender',cabinetCast(lamp,compact));
}
