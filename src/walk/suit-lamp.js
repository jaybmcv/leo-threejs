import {roomKeys,registerKey} from './light-sources.js';

// The suit-up room at x10 has two banks of three raised pressure
// trays. Only their 80 mm floor, above the main aisle, takes the key.
registerKey('suit',-35.62,[-4,24,-71.5,-34.49],[-.27,-.34],
 'six chamber inspection lights',['bench plinth','pressure jamb','lamp guard'],.024);
// Coordinates in each housing, looking down. The asymmetric truncation
// at the switch end makes the projection recognisable in either direction.
export const inspectionLamp={
 x:.42,z:.38,y:2.729,tray:.084,
 rim:[[-.88,-2.14],[.94,-2.14],[1.42,-1.66],[1.42,1.39],
      [.67,2.14],[-1.04,2.14],[-1.42,1.76],[-1.42,-1.6]]
};
export function inspectionLight(){
 const {rim,x,y,z,tray}=inspectionLamp,[dx,dz]=roomKeys.suit.ray;
 return rim.map(([u,v])=>[x+u+dx*(y-tray),z+v+dz*(y-tray)]);
}

// The exterior roof in areas.js belongs to the shell and is absent
// from the prepared walk. Fit the inner skin at that actual underside
// height, meeting all four bulkheads above the parked leaves.
export function inspectionBay(shop,x,z,bolt){
 const lamp=inspectionLamp;
 const roof=shop.face((u,v,h)=>shop.point(x+u,h,z+v));
 roof.rect('paper',-3.908,-4.417,3.908,4.417,2.900);
 for(const s of [-1,1]){
  const q=s*3.64;
  roof.rect('ink',q-.14,-4.295,q+.14,4.295,2.896);
  roof.rect('flight',q-.115,-4.29,q+.115,4.29,2.893);
  const end=s*3.615;
  roof.rect('ink',-3.51,end-.143,3.51,end+.143,2.896);
  roof.rect('flight',-3.536,end-.118,3.536,end+.118,2.893);
  for(const stop of [-1,1]){
   const u=stop*3.58;
   roof.rect('ocean',u-.173,end-.147,u+.173,end+.147,2.89);
   roof.rect(bolt,u-.061,end-.061,u+.061,end+.061,2.886);
  }
 }
 // A shallow pressed well around the opal. The narrow edge and outer
 // mitres are solid, so an oblique view still has a return.
 const outline=(scale)=>lamp.rim.map(([u,v])=>[lamp.x+scale*u,lamp.z+scale*v]);
 function ring(t,r,h){
  roof.polygon(t,outline(r).map(([u,v])=>[u,v,h]));
 }
 const lip=outline(1.112);
 for(let j=0;j<lip.length;j++){
  const [a,b]=lip[j],[c,d]=lip[(j+1)%lip.length];
  const dx=c-a,dz=d-b,w=Math.hypot(dx,dz);
  const f=shop.upright(x+(a+c)/2,z+(b+d)/2,dz/w,-dx/w);
  f.rect('ink',-w/2,lamp.y+.01,w/2,2.90);
  f.rect(j===0||j===7?'lavender':'sky',-w/2+.01,lamp.y+.05,w/2-.01,2.877,.003);
 }
 ring('ink',1.112,lamp.y+.01);
 ring('flight',1.09,lamp.y+.007);
 ring('ocean',1.035,lamp.y+.004);
 ring('frost',1,lamp.y);
 ring('opal',.917,lamp.y-.003);
 // The air return is attached to the wide flange on the service
 // side of the opening. A seam on the opposite side meets the rail.
 roof.rect('ink',-2.94,-2.617,-2.036,1.784,2.891);
 roof.rect('flight',-2.902,-2.578,-2.074,1.743,2.887);
 roof.rect('ink',-2.77,-2.2,-2.21,1.31,2.88);
 for(let slot=0;slot<8;slot++){
  const at=-2.158+.431*slot;
  roof.rect('sky',-2.727,at,-2.253,at+.305,2.873);
  roof.rect('paper',-2.727,at,-2.253,at+.046,2.87);
 }
 for(const w of [-2.75,-2.24]){
  for(const end of [-2.42,1.536])roof.rect(bolt,w-.046,end-.046,w+.046,end+.046,2.882);
 }
 roof.rect('sky',2.782,-3.49,2.812,3.49,2.889);
 for(const end of [-3.12,3.12]){
  roof.rect('ocean',2.696,end-.139,2.906,end+.139,2.886);
  roof.rect('flight',2.725,end-.112,2.882,end+.112,2.883);
  roof.rect(bolt,2.759,end-.046,2.851,end+.046,2.88);
 }

 const deck=shop.floor(x,z);
 function cut(stock,h,profile){
  deck.polygon(stock,profile.map(([u,v])=>[u,-v,h]).reverse());
 }
 deck.rect('flight',-3.801,-4.291,3.801,4.291,lamp.tray);
 cut('chalk',lamp.tray+.003,inspectionLight());
 // A short keeper overlaps the lens. Its shadow and the projections
 // of both bench feet take the same rake as figures in this chamber.
 const key=roomKeys.suit,[dx,dz]=key.ray;
 const top=lamp.y-.018,drop=top-lamp.tray;
 const stop=[[-.162,2.354],[.376,2.354],[.503,2.511],[.503,2.692],[-.289,2.692],[-.289,2.511]];
 const lock=shop.upright(x+.107,z+2.685,0,1);
 lock.rect('ocean',-.373,top,.373,top+.032);
 roof.polygon('ink',stop.map(([a,b])=>[a,b,top]));
 roof.rect('sky',-.253,2.522,.469,2.657,top-.004);
 roof.rect('teal',-.08,2.379,.294,2.486,top-.007);
 roof.rect('frost',-.055,2.423,.269,2.478,top-.01);
 for(const u of [-.178,.394])roof.rect(bolt,u-.047,2.538,u+.047,2.632,top-.009);
 cut(key.tone,.09,stop.map(([u,v])=>[u+dx*drop,v+dz*drop]));
 for(const side of [-1,1]){
  const a=side*3.35-.30,b=a+.6,rise=.54-lamp.tray;
  const u=dx*rise,v=dz*rise;
  cut(key.tone,.09,[[a+u,-2.5+v],[b+u,-2.5+v],[b,-2.5],[b,2.5],[a,2.5],[a+u,2.5+v]]);
 }
 // The inner jamb faces of the two plates beside the positive end.
 // Out at the wall the shadow terminates on the inside of the tray.
 const travel=2.9-lamp.tray,c=4.29+travel*dz;
 cut(key.tone,.09,[[-3.79,c],[-1.5+travel*dx,c],[-1.5,4.29],[-3.79,4.29]]);
 cut(key.tone,.09,[[1.5+travel*dx,c],[3.8+travel*dx,c],[3.8,4.29],[1.5,4.29]]);
 // Leave the route through the pressure seals open. Two removable
 // channels, each in line with a seat plinth, end at the thresholds.
 for(const s of [-1,1]){
  const q=2.81*s;
  deck.rect('sky',q-.019,-4.224,q+.019,4.224,.093);
  for(const station of [-2.54,2.54]){
   deck.rect('ocean',q-.059,station-.106,q+.059,station+.106,.096);
   deck.rect(bolt,q-.039,station-.039,q+.039,station+.039,.099);
  }
  const end=4.156*s;
  deck.rect('sky',-2.82,end-.016,2.82,end+.016,.094);
 }
 // The access lid under the return grille stays on the service side.
 // Its long recessed lift has a single release at the free end.
 function plate(stock,h,inset){
  const a=-2.69+inset,b=-1.997-inset,c=-.904+inset,e=.572-inset,r=.117-inset*.4;
  cut(stock,h,[[a,c],[b-r,c],[b,c+r],[b,e],[a+r,e],[a,e-r]]);
 }
 plate('ocean',.093,0);
 plate('flight',.096,.023);
 deck.rect('ocean',-2.541,-.45,-2.382,.783,.098);
 deck.rect('sky',-2.501,-.421,-2.401,.717,.1);
 deck.rect('paper',-2.472,-.365,-2.425,.684,.102);
 deck.rect('ink',-2.171,-.188,-2.037,.494,.098);
 deck.rect('teal',-2.145,.282,-2.064,.462,.101);
 for(const r of [-.1,.03,.16])deck.rect('sky',-2.151,r,-2.056,r+.044,.1);
}
