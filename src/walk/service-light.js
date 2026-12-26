// One cut through the lens serves the lamp and the pool. u goes
// towards the visitor's right facing the cabinet (-Z), d away from
// the rear wall (+X). The throw follows the ordinary figure fill.
const ray=[.33,-.19],length=Math.hypot(...ray);
const datum={ray,tone:'lavender',sin:ray[0]/length,cos:ray[1]/length,lift:.023};
const levels=new Map();
export function registerBay(room,light){
 const xs=room.polygon.map(a=>a[0]),zs=room.polygon.map(a=>a[1]);
 const bay={...datum,y:room.y,source:light.name,pieces:light.pieces,
  bounds:[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]};
 const level=Math.round((room.y-.3)/4);
 let deck=levels.get(level);
 if(!deck)levels.set(level,deck=new Map());
 deck.set(room.id,bay);
}
// Do not unroll ten copies of a key into every figure shader.
// These repeated service bays all have the default bearing.
export function bayAt(x,y,z){
 if(x<=-149||x>=-141||y< -19.74||y>16.35)return;
 const level=Math.round((y-.3)/4);
 if(Math.abs(y-level*4-.3)>.045)return;
 const deck=levels.get(level);
 if(deck)for(const bay of deck.values()){
  const [l,r,a,b]=bay.bounds;
  if(x>l&&x<r&&z>a&&z<b)return bay;
 }
}

export const sortingLamp={
 name:'parcel shelf opal',pieces:['case','shelf','head'],
 deck:'stoneware',pool:'warmPool',height:3.235,
 casts:[[-1.03,1.03,.894,.12,1.626],[-.998,.998,.331,.09,2.50]],
 dogs:[[-1.91,-1.42,1.15,1.24],[-1.91,-1.42,4.38,4.50],[-.879,-.635,3.96,4.15]],
 // Left, right, distance from back. One straight selvedge meets
 // the wall side. The slot widens over the sorting end.
 ribs:[[-1.78,-.08,.17],[-1.78,.33,.58],[-1.78,.33,2.43],
       [-1.78,-.77,3.53],[-1.78,-.77,4.92],[-1.58,-.97,5.12]]
};

// A wide aperture over the folds narrows at the circulation end.
// Give the folding ledge and the high shelf their own projections.
// Each entry is [left, right, front, back, top] on the case.
export const washLamp={
 name:'folding ledge opal',pieces:['washers','folding ledge','shelf'],
 deck:'flight',pool:'opal',height:3.204,
 casts:[[-1.081,1.081,.927,.174,1.159],[-.926,.926,.269,.072,2.535]],
 dogs:[[-1.87,-1.52,.86,.995],[.309,.685,1.82,1.954],[-1.227,-.864,4.787,4.924]],
 ribs:[[-1.435,.226,.166],[-1.746,.53,.452],[-1.746,.53,2.306],
       [-1.531,.33,2.522],[-1.263,.33,2.64],[-1.1,.33,2.828],
       [-1.1,.33,5.258],[-.945,.164,5.52],[-.733,-.047,5.624]]
};

const printHeight=.014;
export function serviceSlot(lamp,edge=0){
 return lamp.ribs.map(([l,r,d],i)=>[l-edge,r+edge,d+(i===0?-edge:i===lamp.ribs.length-1?edge:0)]);
}
export function serviceFootprint(lamp){
 const drop=lamp.height-printHeight;
 return serviceSlot(lamp).map(([l,r,d])=>[l-ray[1]*drop,r-ray[1]*drop,d+ray[0]*drop]);
}
function slot(strip,face,tone,h,floor){
 let [l,r,d]=strip[0];
 for(const [a,b,c] of strip.slice(1)){
  const patch=floor?[[l,-d,h],[a,-c,h],[b,-c,h],[r,-d,h]]:[[l,d,h],[r,d,h],[b,c,h],[a,c,h]];
  face.polygon(tone,patch);
  l=a;r=b;d=c;
 }
}

function foot(deck,l,r,d,rear,top){
 // Convex projection of the front and the right flank. Don't let
 // overlapping shadow pieces double their tone.
 const b=.018,x=-(top-b)*ray[1],z=(top-b)*ray[0];
 deck.polygon('lavender',[[l,-rear,b],[l,-d,b],[l+x,-d-z,b],[r+x,-d-z,b],[r+x,-rear-z,b],[r,-rear,b]]);
}

export function serviceLight(shop,compact,lamp){
 const {height}=lamp;
 const up=shop.face((u,d,h)=>[d,h,-u]),deck=shop.deck(0,0);
 // Return the pan to the room edges, over the hull's existing grid.
 up.rect('flight',-1.989,.03,1.989,7.992,3.373);
 up.rect('sky',1.51,.035,1.78,7.99,3.361);
 up.rect('ocean',1.692,.035,1.716,7.99,3.35);
 for(const d of [1.28,4.96,6.68]){
  up.rect('sky',-1.984,d,1.984,d+.023,3.349);
  up.rect('ink',1.547,d-.105,1.74,d+.115,3.341);
  up.rect('paper',1.583,d-.068,1.703,d+.083,3.33);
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
 for(const [inset,tone,rise] of [[.125,'ink',.017],[.078,'sky',.011],[.052,'ocean',.006],[0,'opal',0]])
  slot(serviceSlot(lamp,inset),up,tone,height+rise);
 // Clips sit only on straight runs. Print each clip and the part that actually crosses the lens.
 const h=height-.013,cast=.018;
 const x=-ray[1]*(h-cast),z=ray[0]*(h-cast);
 for(const [u,v,a,b] of lamp.dogs){
  const [l,r]=lamp.ribs.find((rib,i)=>i&&rib[2]>=b&&lamp.ribs[i-1][2]<=a);
  const left=u<l;
  up.rect('ink',u,a,v,b,h);
  up.rect('sky',u+.035,a+.017,v-.035,b-.017,h-.009);
  if(left)up.rect('paper',v-.11,a+.025,v-.045,b-.025,h-.016);
  else up.rect('teal',u+.077,a+.044,v-.044,b-.044,h-.016);
  deck.rect('lavender',Math.max(u,l)+x,-b-z,Math.min(v,r)+x,-a-z,cast);
 }
 // These layers share the deck plate coordinates. A seam in the
 // substrate continues through both the opening and the cast.
 deck.rect(lamp.deck,-1.986,-7.988,1.986,-.025,.010);
 slot(serviceFootprint(lamp),deck,lamp.pool,printHeight,true);
 const k=d=>compact ? .05+d*.085 : d;
 for(const [l,r,d,back,top] of lamp.casts)foot(deck,l,r,k(d),k(back),top);
}
