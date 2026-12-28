import {contains} from '../plan/geometry-v2.js';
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
const levels=new Map(),wings=new Map(),workrooms=new Map();
let bow;
export function registerBay(room,light){
 const xs=room.polygon.map(a=>a[0]),zs=room.polygon.map(a=>a[1]);
 const bay={...bearing(light),y:room.y,source:light.name,pieces:light.pieces,
  bounds:[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]};
 // The café has side recesses and two deep bites for the passages.
 // Keep its irregular plan separate from the rectangular service bays.
 if(light.followPlan){
  // On a high downlight the figure reaches only as far as the
  // projected head plus half its width. Give the standing and
  // crouching footprints the same ratio, calculated once here.
  const extent=1.72*Math.hypot(...light.ray)+.215;
  const plan={...bay,outline:room.polygon,figureSpan:extent};
  if(room.y< -24){
   const level=Math.round((room.y-.3)/4);
   let rooms=workrooms.get(level);
   if(!rooms)workrooms.set(level,rooms=new Map());
   rooms.set(room.id,plan);
  }else bow=plan;
  return;
 }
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
 if(y>16.35)return;
 if(y< -23.745){
  const level=Math.round((y-.3)/4);
  const rooms=workrooms.get(level);
  if(rooms)for(const bay of rooms.values()){
   const [l,r,a,b]=bay.bounds;
   if(Math.abs(y-bay.y)<=.045&&x>l&&x<r&&z>a&&z<b&&contains(bay.outline,[x,z]))return bay;
  }
  return;
 }
 // Deck 5 has a single teaching station, outside the ten matched
 // sets of service rooms flanking the park. Use its actual edges.
 const park=y>=-19.74,side=park&&Math.abs(z)>42;
 if(park&&(side ? Math.abs(z)>=70||x<=-113||x>=79 : x<=-149||x>=-141)){
  if(bow&&x>bow.bounds[0]&&x<bow.bounds[1]&&Math.abs(y-bow.y)<=.045&&
   z>bow.bounds[2]&&z<bow.bounds[3]&&contains(bow.outline,[x,z]))return bow;
  return;
 }
 const level=Math.round((y-.3)/4);
 if(Math.abs(y-level*4-.3)>.045)return;
 const deck=side?wings.get(level*2+Number(z>0)):levels.get(level);
 if(deck)for(const bay of deck.values()){
  const [l,r,a,b]=bay.bounds;
  if(x>l&&x<r&&z>a&&z<b)return bay;
 }
}

// The visitor's contact is already visible in the doorway. Let its
// extension develop during the first stride, along the room's actual
// edges (including the two recesses), never along the edge of the pool.
export function opalReach(light,x,z){
 let nearest=1;
 const points=light.outline;
 for(let i=0,j=points.length-1;i<points.length;j=i++){
  const [a,b]=points[j],[u,v]=points[i],dx=u-a,dz=v-b;
  const t=Math.min(1,Math.max(0,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz||1)));
  const l=x-a-dx*t,r=z-b-dz*t;
  nearest=Math.min(nearest,l*l+r*r);
 }
 return nearest*(3-2*Math.sqrt(nearest));
}
// The follow camera can hide the rig against a low ceiling while the
// deck is still visible. Only keep that third-person contact in the
// active room, not through a wall, a ceiling or in first person.
export function belowOpal(x,y,z){
 if(y< -24){
  const level=Math.floor((y-.255)/4),floor=level*4+.3;
  return y<floor+2.5&&!!bayAt(x,floor,z)?.figureSpan;
 }
 return !!bow&&y>=bow.y-.045&&y<bow.y+2.5&&bayAt(x,bow.y,z)===bow;
}

export const sortingLamp={
 name:'parcel shelf opal',pieces:['case','shelf','head'],
 deck:'stoneware',height:3.235,
 casts:[[-1.03,1.03,.894,.12,1.626],[-.998,.998,.331,.09,2.716]],
 // Throw along the packing apron. Even the high header stays
 // inside its binding. The housing sits over the working face.
 ray:[.286,-.0185],
 dogs:[[-.883,-.679,.97,1.11],[.542,.733,2.738,2.875]],
 ribs:[[-.679,.557,.201],[-.778,.656,.329],[-.778,.656,1.922],
       [-.778,.656,3.387],[-.662,.54,3.504]]
};

// Carry the drum light along the wet apron without a change in
// width at the join. Both folds cast into the same light.
// Each entry is [left, right, front, back, top] on the case.
export const washLamp={
 name:'folding ledge opal',pieces:['washers','folding ledge','shelf'],
 deck:'flight',height:3.204,
 casts:[[-1.081,1.081,.9225,.174,1.142],[-.924,.924,.439,.072,2.508]],
 ray:[.279,-.105],
 dogs:[[-1.228,-1.027,.71,.856],[.345,.548,3.29,3.436]],
 ribs:[[-.931,.261,.178],[-1.13,.46,.373],[-1.13,.46,1.835],
       [-1.13,.46,4.327],[-.974,.304,4.48]]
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
 dogs:[[-.651,-.452,1.22,1.348],[.162,.367,3.421,3.549]],
 ribs:[[-.438,.15,.174],[-.554,.266,.303],[-.554,.266,2.38],
       [-.554,.266,4.481],[-.438,.15,4.61]]
};

// The stair-side cart is served from the rail on its left. Aim
// across the counter towards the rear wall. The head and one side
// of the case now project into that return.
export const wingLamp={
 name:'housekeeping shelf light',pieces:['drawer bank','bins','supply head'],
 deck:'stoneware',height:3.206,ray:[-.224,-.20],
 casts:[[-1.074,1.074,.903,.194,.879],[-1.044,1.044,.795,.238,1.52,.879],
        [-.942,.942,.249,.063,2.642,2.084]],
 dogs:[[-1.45,-1.242,1.45,1.59],[-.037,.162,3.52,3.66]],
 ribs:[[-1.175,-.102,1.039],[-1.348,.071,1.212],[-1.348,.071,2.578],
       [-1.348,.071,3.893],[-1.215,-.062,4.026]]
};

const printHeight=.014,castHeight=.018,wallDepth=.054;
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
 const {ray=ordinaryThrow}=lamp,points=[],b=castHeight;
 const depth=d=>compact ? .05+d*.085:d;
 for(const [l,r,d,rear,h,low=b] of lamp.casts){
  const back=depth(rear),lip=depth(d);
  if(ray[0]<0){
   // Towards the back wall. The upper shadow changes direction
   // where the rear edge first strikes the wall. The projecting
   // head only lands on the wall, never in the deck silhouette.
   const atWall=a=>(a-wallDepth)/-ray[0];
   const t0=low-b,t1=Math.min(h-b,atWall(lip));
   if(t0>t1)continue;
   for(const t of [t0,Math.max(t0,Math.min(t1,atWall(back))),t1]){
    const a=Math.max(wallDepth,back+t*ray[0]),z=lip+t*ray[0],x=-t*ray[1];
    points.push([l+x,-a],[r+x,-a],[l+x,-z],[r+x,-z]);
   }
   continue;
  }
  const x=-(h-b)*ray[1],z=(h-b)*ray[0];
  points.push([l,-back],[l,-lip],[l+x,-lip-z],[r+x,-lip-z],[r+x,-back-z],[r,-back]);
 }
 if(compact&&lamp===wingLamp){
  // Only 72 mm of the throw survives between the trolley and
  // the phone wall. Carry a narrow contact under the recessed
  // plinth too, attached to the same outline. The two ends sit
  // inside the drawer corners. The cast still meets the shade
  // on the wall, well clear of the light in the aisle.
  const toe=depth(.886)+.117;
  points.push([-1.025,-toe],[1.025,-toe]);
 }
 return outline(points,b);
}

function outline(points,b){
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

// The long edges are straight. Pair the two spring catches with
// a cross rib inside the diffuser. Leave the pan outside clear.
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

// Continue the silhouette over the wall behind the case. Stop the
// projection at the same line where the floor takes over. The gap
// between case and header is real, so keep the two shapes apart.
function wingShade(shop,compact){
 const [along,across]=wingLamp.ray;
 const drop=z=>((compact ? .05+z*.085 : z)-wallDepth)/-along;
 const wall=shop.upright(0,0,0,1),cabinet=[],header=[],base=castHeight;
 for(const [l,r,d,rear,h,low=base] of wingLamp.casts){
  const a=drop(rear),b=Math.min(h-base,drop(d));
  if(b<=a)continue;
  const bounds=low>wingLamp.casts[1][4]?header:cabinet;
  for(const t of [a,Math.max(a,Math.min(b,low-base)),b]){
   const bottom=Math.max(base,low-t);
   for(const u of [l-t*across,r-t*across])
    bounds.push([u,bottom],[u,h-t]);
  }
 }
 // Lift only the lower print over the shallow trolley rail.
 wall.polygon('lavender',outline(cabinet,compact ? .058 : wallDepth));
 wall.polygon('lavender',outline(header,wallDepth));
}

export function serviceLight(shop,compact,lamp,half=2,length=8,toHall=false){
 const {height}=lamp;
 const up=shop.face((u,d,h)=>[d,h,-u]),deck=shop.deck(0,0);
 // Return the pan to the room edges, over the hull's existing grid.
 const linen=lamp===linenLamp;
 // At the last bank of carts the transverse ceiling rib crosses
 // at x=73.32. Its white return hangs to 3.372 m and can show
 // through the pan. Set the wing pan and its three fittings below it.
 const pan=lamp===wingLamp ? 3.354 : 3.373;
 up.rect(linen?'sky':'flight',.011-half,.03,half-.011,length-.008,pan);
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
 up.rect('sky',half-.49,.035,half-.22,length-.01,pan-.012);
 up.rect('ocean',half-.308,.035,half-.284,length-.01,pan-.023);
 const joints=lamp===wingLamp?[1.28,length-1.14]:[1.28,4.96,6.68];
 for(const d of joints){
  // Score the joints on the pan itself. A batten below it reads
  // as a line extending onto the wall when seen obliquely.
  up.rect(linen?'ocean':'sky',.055-half,d,half-.055,d+.023,pan-.004);
  up.rect('ink',half-.453,d-.105,half-.26,d+.115,pan-.032);
  up.rect('paper',half-.417,d-.068,half-.297,d+.083,pan-.043);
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
  // Keep the central two cells inside the jambs. Bind the short
  // edge as well, so the mat ends cleanly on a tiled landing.
  deck.rect(lamp.deck,-.71,.052-length,.71,-.025,.010);
  for(const [a,b] of [[.014-half,-.75],[.75,half-.014]])
   deck.rect('stoneware',a,.012-length,b,-.025,.010);
  for(const x of [-.73,.73])deck.rect('sky',x-.02,.012-length,x+.02,-.025,.010);
  deck.rect('sky',-.71,.012-length,.71,.052-length,.010);
  if(toHall){
   // The street is four 750 mm cells wide. Run its edges straight
   // to the two post shoes. Sit 1 mm above the 10 mm landing so
   // the street edge meets this section even on an oblique sightline.
   shop.deck(0,0,'landing').rect('sky',-1.5,-length-1.876,1.5,.012-length,.011);
  }
  // Close the two exposed edges of the upper landing below
  // the deck datum for ink (+6 mm). The tiled phone landing
  // needs its own clear top face. Its relief varies by deck.
  if(toHall)shop.deck(0,0,'underlay').rect('porcelain',-1.5,-length-1.876,1.5,.012-length,.0045);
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
  // Bind both edges of the washable mat all the way to the sill.
  // The channels straddle the phone deck joint 1.2 m from centre.
  // The short ties sit at the two cross seams in the outer plate.
  deck.rect(lamp.deck,-1.204,.012-length,1.204,-.025,.010);
  for(const side of [-1,1]){
   const strip=(tone,l,r,h,a=.025,b=length-.012)=>
    deck.rect(tone,side<0?-r:l,-b,side<0?-l:r,-a,h);
   strip('stoneware',1.204,half-.014,.010);
   strip('sky',1.164,1.248,.012);
   strip('ink',1.186,1.218,.013);
   for(const v of [1.1,length-1.1])strip('flight',1.175,1.233,.015,v-.088,v+.088);
  }
 }else{
  wingShade(shop,compact);
  // The non-slip strip below the measure runs under the pipe
  // to the edge of the room. Leave the working area pale.
  const edge=half-.741;
  deck.rect(lamp.deck,.014-half,.012-length,edge,-.025,.010);
  deck.rect('sky',edge,.012-length,edge+.06,-.025,.010);
  // On the wide phone landing the blue dado already reaches the
  // skirting. Run the deck finish through to that shoe. Keep the
  // blue rule marking the service edge beneath the gauge.
  deck.rect(compact?lamp.deck:'flight',edge+.06,.012-length,half-.014,-.025,.010);
 }
 slot(serviceFootprint(lamp),deck,'pool',printHeight,true);
 deck.polygon('lavender',cabinetCast(lamp,compact));
}
