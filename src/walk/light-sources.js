import {dinnerX,dinnerZ,joinPlaces,windowPlaces} from '../plan/dining-places.js';
// The solar vector points aft. No direct sun is assigned to these interior
// receivers. Use local diffusers, with a finite footprint in lamp space.
// Table centres in areas.js. The triple opals are practicals.
export {dinnerX,dinnerZ};
// Each tray column shares the stage marker and the cap lamp above it.
export const growX=[-18,-9,0,9,18],growZ=[-12,-7,7,12];
export const stageAt=(x,z)=>(growX.indexOf(x)+growZ.indexOf(z))%3;
// The bow pair are asymmetric, clipped at the two forward corners.
export const optic={height:3.12,half:2.4,clip:1.05,spine:.776,web:.089,ends:[155.25,168.6,183.42]};
// The wing lenses face forward from the pressure wall. The opening,
// its central bar and its throw in bridge-paint share this profile.
export const wingLens={
 x:150.41,y:6.13,centres:[-21.72,28.31],
 half:3.81,rise:1.665,mitre:.646,post:.096
};
// A low reading light in the receiver transom, directly under the
// starboard wing lamp. Its baffles share the dial's line of sight.
export const receiverLens={
 x:wingLens.x,y:3.043,z:wingLens.centres[1],half:wingLens.half,rise:.877,mitre:.706,
 blades:[[-2.02,.214],[3.314,.187]]
};
// The opposite bank uses the same shutter section, trimmed to one
// 4.60 m bay between the opaque ribs in the port pressure return.
export const chartLens={
 x:wingLens.x,y:1.944,z:-20.7,half:2.04,rise:receiverLens.rise,mitre:.516,
 blades:[[-.942,.263],[.691,.186]]
};
export const canopy=[160.75,171.75];
// Stations surveyed at the two lower sockets of the inclined bridge
// beams. The liner and the suspension struts meet on this same x.
// Raising a fitting moves it back along the throw, preserving its pool.
export const bankRise=2.44;
export function suspensionX(station,rise=bankRise){
 const [start,,end]=optic.ends;
 return station-roomKeys.bridge.ray[0]*rise*(station-start)/(end-start);
}
export const gantries=[-28,-13,0,13,28];
// Work lights over the pad, stairs and servicing bench. Keep the tow
// path in one piece under the long bars of the gantries.
export const outlets=[15.04,24,31.22];
// The hook-up spot and isolator each need a work light close to
// the line. Leave the other three spans between pads open.
export const loadingSpots=[[184,-6.56],[171,6.56]];
export const workLamp={height:5.424,half:[.609,.404],bar:.026,spread:4.875};
// Same station and passenger aisle offsets as arrival-bridge-fields.js.
const arrival=[[2,-1.9],[11,-1.9],[4,-11.2],[8,-11.2],[8,7.4],[11,7.4]]
 .map(([i,z])=>[-141+(i-.5)*4.285,-52.5175106+z]);
export const hallClock={x:arrival[0][0]-.26,y:2.812,z:arrival[0][1],radius:.51};
// A shaft cut through both deck heads. Stations follow the main
// chords of the timber rail where it meets the glazed panel.
export const gardenWell={
 centre:[-119,-52.5175106],lip:[3.3,9.5,4.1],sky:[7.27,9.9,4.5],
 mullions:[2.87382,7.00036],sash:.118,spine:.096
};
export const portal={x:-129.79,z:-52.51751,y:3.178,halfX:1.23,halfZ:4.42,split:2.13,web:.112,
 // Allow the ends to enter their retaining ring by 29.5 mm either side.
 get chord(){return 2*this.halfX*Math.sqrt(1-(this.split/this.halfZ)**2)+.059}
};
export const galley={x:[22.37,27.64],z:[32.75,40.24,47.14],height:2.886};
export const galleyEnd={z:52.52,height:3.202};
// Radius of the largest round print inside the fourteen-sided fruit.
export const peelRadius=.955;
// The observation headings already in the prepared fitout. Keep the
// posts, contact stops and shadows on one survey. Heights above deck.
export const loungeHeaders=[[174,30,5],[190,-5,5],[175,5,8]];
export const headerLegs=[
 // width, depth, foot, head, finish
 [.065,.065,0,2.34,0x4e6263],
 [.23,.23,0,.07,0x9f8d6e],
 [.145,.105,2.28,2.4,0xb5a080]
];
export const headerFeet=loungeHeaders.flatMap(([x,z,w])=>[-1,1].map(s=>[x+s*.40*w,z]));
// The two carriage lamps and their matching apertures, forward lounge.
export const horizonArm=.286;
const trackLamp=s=>[173+30.236*Math.cos(horizonArm),s*30.236*Math.sin(horizonArm)];
// The mist arch carries one opal either side of the service web.
// The low ends sit on the two lamp caps above the racks. The optical
// spread is across the aisle only. Saddle straps interrupt both slots.
export const mistLamp={
 owner:'grow-return',centres:[[-101.5,-52.5175106]],
 span:12.518,sections:6,rise:3.258,fall:.0092,face:.085,
 half:.16,spread:8.52,web:.036,post:.129,offset:.036
};
export const mistTop=t=>mistLamp.rise-mistLamp.fall*t*t;
export function mistFoot(t,u=0){
 const {face,spread,centres:[[x,z]]}=mistLamp;
 const [dx,dz]=roomKeys.grow.ray,h=mistTop(t)-face;
 return [x+dx*h+u*spread,z+dz*h+t];
}
// Floor and shadow share a coordinate system. The other casts sit
// above three raised trims. Printing the lamp guards on that sheet
// would leave a gap between a guard and the edge of its own light.
export function mistOptics(){
 const {span,sections,offset,web,spread,post}=mistLamp;
 const feet=Array.from({length:sections+1},(_,i)=>mistFoot((i/sections-.5)*span));
 // The six chords form a convex line in floor coordinates. Each
 // projected x is the furthest of the six lines at that z.
 const lines=feet.slice(1).map(([x1,z1],i)=>{
  const [x,z]=feet[i],slope=(x1-x)/(z1-z);
  return [slope,x-slope*z];
 });
 return {lines,z:(feet[0][1]+feet[sections][1])/2,
  ties:feet.slice(1,-1).filter((_,i)=>i%2).map(p=>p[1]),post,
  rib:offset*spread,halfWeb:web*spread/2};
}
export function mistBeam(){
 const {lines,z,ties,post,rib,halfWeb}=mistOptics();
 const axis=lines.map(([m,b])=>'('+m.toFixed(7)+'*p.z+('+b.toFixed(7)+'))').reduce((a,b)=>'max('+a+','+b+')');
 const nearest=ties.map(t=>'abs(p.z-('+t.toFixed(6)+'))').reduce((a,b)=>'min('+a+','+b+')');
 return `
 vec3 underArch(vec3 p){
  float x=p.x-${axis};
  float bar=min(abs(x-${rib.toFixed(6)})-${halfWeb.toFixed(6)},${nearest}-${(post/2).toFixed(6)});
  return vec3(x,beamEdge(1.+bar),p.z-(${z.toFixed(6)}));
 }`;
}
// The reading shade has one forward opening. A visitor sees the
// same fan across the desk and, clear of its edge, on the deck.
const logLights={
 owner:'destination-lights',receiver:'floor',
 centres:[[178,16],[178,27],[178,38],[186,11],[186,23],[186,35],[195,11],[195,23],[203,11]]
  .flatMap(([x,z])=>[[x,z],[x,-z]]),
 table:.8,bulb:.574,lip:[.145,.518],half:.685
};
export function readingPort(){
 const {table,bulb,lip:[radius,rise],half}=logLights,[x,z]=roomKeys.lounge.ray;
 // The backrest blanks the forward edge of the aperture.
 const from=Math.atan2(z,x)-half,to=-Math.atan2(.735/2,1.45-.185/2);
 const outer=radius*(bulb+table)/(bulb-rise);
 const zoom=(bulb+table)/(bulb-.002);
 return {from,to,outer,zoom};
}
// Two flush warming strips between the guards. The louvres limit
// the throw along the counter. A wider cut across it reaches the
// boards on both sides. Beam widths here are radii at the lens.
export const passTop={height:.9785,centre:[25,59.39972],half:[39.112/2,1.251/2]};
const pastry={
 owner:'dining-light',centres:[[13.57,59.33972],[43.36,59.33972]],
 height:2.729,half:[1.073,.385],spread:[.443,.685],mitre:.111,corner:.27
};
export function passLight(height){
 const t=pastry.height-height;
 return pastry.half.map((r,i)=>r+t*pastry.spread[i]);
}
// Project the four corners of the bar through the warming lamps.
// The left end lies past the first lamp's entire cone.
export function passStop(){
 const [[,z],[x]]=pastry.centres;
 const {height,centre:[u,v],half:[i,j]}=passTop;
 const [w,d]=passLight(height),[a,b]=passLight(0);
 return {end:x+(u+i-x)*a/w,centre:z+(v-z)*b/d,lip:j*b/d};
}
// The ceramic light at the dining crossing. A retaining strap divides
// the glass along the short axis. The lens spreads further across the
// traffic lane than along the two handles. All heights are above deck.
export const tureen={
 owner:'dining-gallery',centres:[[12.67,44.09972]],height:2.551,
 half:[1.018,1.486],strap:.057,spread:[2.53,1.49]
};
export function servingLight(){
 const {half,spread,strap}=tureen;
 return {span:half.map((a,i)=>a*spread[i]),bar:strap*spread[1]};
}
export const fittings={
 tureen,
 pastry,
 logLights,
 mist:mistLamp,
 sight:{owner:'observation-sight',centres:[[31*6.24,5.3]],height:5.842,
  radius:.866,stop:.329,limit:.63,spread:6.23},
 azimuth:{owner:'observation-sight',centres:[trackLamp(-1),trackLamp(1)]},
 longTable:{owner:'dinner-fittings',opal:true,centres:joinPlaces.map(([x,z])=>[25+x,44.39972+z])},
 windowBay:{owner:'dinner-fittings',opal:true,turned:true,centres:windowPlaces.map(([x,z])=>[25+x,44.39972+z])},
 supper:{owner:'dinner-fittings',opal:true,centres:dinnerX.flatMap(x=>dinnerZ.map(z=>[25+x,44.39972+z]))},
 galleyEnd:{owner:'dining-light',centres:galley.x.map(x=>[x,galleyEnd.z])},
 galley:{owner:'dining-light',centres:galley.x.flatMap(x=>galley.z.map(z=>[x,z]))},
 exhibit:{owner:'library-wheel',centres:[[-66.58,-34.1905132],[-57,-43.4025132]]},
 reader:{owner:'ship-library-fittings',bar:2.661,
  slot:{owner:'library-watch',height:3.245,shift:[-6.193,-.746],lens:[.918,.132],reach:[2.18,1.674]},
  lamps:[-1.288,0,1.288],top:.842,height:1.077,
  centres:[-16,-4,8,20].flatMap(x=>[8,13].map(z=>[x-45,z-44.4025132]))},
 task:{owner:'bridge-fittings',centres:[-1,1].flatMap(s=>[
  ...[160,165,170].map(x=>[x,s*24.69]),[185.83,s*7],[178.83,s*14]])},
 canopy:{owner:'bridge-fittings',centres:canopy.map((_,i)=>[(optic.ends[i]+optic.ends[i+1])/2,.78*optic.height]),turn:0},
 overhaul:{owner:'rotor-service',centres:[[206.026,-40.915]],height:4.343,
  radius:.841,spread:4.358,lip:.61,bar:.233},
 apron:{owner:'bay-fittings',centres:gantries.flatMap(x=>outlets.flatMap(z=>[[184+x,z],[184+x,-z]])).concat(loadingSpots)},
 opal:{owner:'arrival-bridge-fields',centres:arrival,glazing:arrival.slice(4),
  lip:3.112,aperture:[1.639,.549],rib:.872,web:.057,spread:1.82},
 grow:{owner:'grow-fittings',centres:growX.flatMap(x=>growZ.map(z=>[-115+x,-52.5175106+z]))},
 panel:{owner:'ship-print',spacing:[6.24,5.3]}
};
export const pools=[
 ['tureen',...servingLight().span],
 ['pastry',...passLight(0)],
 ['mist',mistLamp.half*mistLamp.spread,mistLamp.span/2],
 ['sight',...Array(2).fill(fittings.sight.radius*fittings.sight.spread)],
 ['overhaul',...Array(2).fill(fittings.overhaul.radius*fittings.overhaul.spread)],
 ['apron',...workLamp.half.map(r=>r*workLamp.spread)],['azimuth',1.02,2.23],['supper',2.39,1.62],['longTable',2.39,1.62],['windowBay',1.62,2.39],
 ['galley',1.61,2.387],['galleyEnd',1.61,2.387],['grow',2.48,.804],['reader',2.227,1.146],['exhibit',2.421,1.893],['panel',1.685,.77]
].map(([source,x,z])=>({source,half:[x,z],receiver:'floor'}));

export const beamGLSL=`
// Filter the cut over one screen pixel. A fixed feather in deck
// metres spreads several centimetres on a board at the reader's feet.
float beamEdge(float d){
 float a=max(.0001,.5*fwidth(d));
 return 1.-smoothstep(1.-a,1.+a,d);
}
float cutBeam(vec2 q,vec2 span){
 vec2 d=abs(q)-span;
 return 1.+max(max(d.x,d.y),.707107*(d.x+d.y+.27));
}
`;
// Invert the projection of the tilted plate into the deck. The lens is
// perpendicular to (dx,-1,dz), so along the throw its footprint stretches
// by the length of that vector. Perpendicular to it the scale stays one.
export function apronBeam(){
 const [dx,dz]=roomKeys.bay.ray,L=Math.hypot(dx,1,dz);
 const f=n=>n.toFixed(6);
 const {height,half:[w,d],bar,spread}=workLamp;
 function nearest(a,values){
  let v=f(values[0]);
  for(let i=1;i<values.length;i++)
   v='('+a+'>'+f((values[i]+values[i-1])*.5)+'?'+f(values[i])+':'+v+')';
  return v;
 }
 return `
float apronBeam(vec2 deck){
 vec2 post=deck-vec2(${f(184+height*dx)},${f(height*dz)});
 vec2 jump=vec2(${nearest('abs(post.x)',gantries.filter(x=>x>=0))},
                ${nearest('abs(post.y)',outlets)});
 if(abs(post.y)<${f((loadingSpots[1][1]+outlets[0])*.5)}){
  float station=post.y<0.?${f(loadingSpots[0][0]-184)}:${f(loadingSpots[1][0]-184)};
  if(abs(post.x-station)<6.5)jump.y=${f(loadingSpots[1][1])};
 }
 vec2 p=post-mix(-jump,jump,step(vec2(0.),post));
 vec2 axis=vec2(${f(dx)},${f(dz)});
 p=abs(p-axis*(dot(p,axis)*${f(1/(L*(1+L)))}));
 vec2 q=p-vec2(${f(w*spread)},${f(d*spread)});
 float edge=max(max(q.x,q.y),${f(bar*spread)}-p.y);
 float width=clamp(.5*fwidth(edge),.001,.43);
 return 1.-smoothstep(-width,width,edge);
}`;
}

// Bound the inspection lamp by the projected lens plus a pixel
// allowance. Leave the inexpensive repeat on the rest of the apron.
export function overhaulZone(){
 const {centres:[[x,z]],height,radius,spread}=fittings.overhaul;
 const bound=s=>((radius*spread)*Math.hypot(1,s)+.6).toFixed(3);
 const [dx,dz]=roomKeys.bay.ray;
 return 'abs(p.x-'+(x+height*dx).toFixed(3)+')<'+bound(dx)+
       '&&abs(p.z-('+(z+height*dz).toFixed(3)+'))<'+bound(dz);
}
// A bearing lamp locks into a 6.24 x 5.3 m roof slot. X in lens space is
// along the sight, Z across. Use this same basis for the deck aperture
// and for the cast of the movable pointer below the glass.
export function sightLamp(){
 const {height,spread,centres:[[x,z]]}=fittings.sight;
 const [dx,dz]=roomKeys.lounge.ray,run=Math.hypot(dx,dz),s=dx/run,t=dz/run;
 const L=Math.hypot(run,1);
 const aim=[s/L,run/L,t/L],normal=[-dx/L,1/L,-dz/L],across=[-t,0,s];
 const u=x+dx*height,v=z+dz*height;
 const deck=(a,b)=>[u+spread*(s*L*a-t*b),v+spread*(t*L*a+s*b)];
 return {aim,normal,across,deck,centre:[u,v],xScale:[s/(spread*L),t/(spread*L)],zScale:[-t/spread,s/spread]};
}
export function poolMask(id,receiver='floor',position='p'){
 const p=pools.find(p=>p.source===id),s=fittings[id];
 if(!p||!s?.owner||receiver!=='floor'||p.receiver!==receiver||!p.half.every(x=>x>0))
  throw Error('Unregistered floor light '+id+' on '+receiver);
 const pair=a=>'vec2('+a.map(x=>x.toFixed(5)).join(',')+')';
 // A clipped rectangular beam. The transition is confined to the rim.
 const code=q=>'cutBeam('+q+','+pair(p.half)+')';
 if(id==='mist')return 'beamEdge('+code(position+'.xz')+')';
 if(id==='sight'){
  const {centre,xScale,zScale}=sightLamp();
  const q='('+position+'.xz-'+pair(centre)+')';
  const u='dot('+q+','+pair(xScale)+')',v='dot('+q+','+pair(zScale)+')';
  return 'beamEdge(1.+max(length(vec2('+u+','+v+'))-'+s.radius+',max('+v+'-'+s.stop+',-'+v+'-'+s.limit+')))';
 }
 if(id==='overhaul'){
  const [dx,dz]=roomKeys.bay.ray,L=Math.hypot(dx,1,dz);
  const {centres:[[x,z]],height,lip,spread,bar}=fittings.overhaul;
  const axis=pair([dx,dz]),centre=pair([x+height*dx,z+height*dz]);
  const q='('+position+'.xz-'+centre+')';
  const plane='('+q+'-'+axis+'*(dot('+q+','+axis+')*'+(1/(L*(1+L))).toFixed(6)+'))';
  return 'beamEdge(1.+max(length('+plane+')-'+p.half[0].toFixed(5)+',max(-'+plane+'.y-'+
   (lip*spread).toFixed(5)+','+(.0415*spread).toFixed(5)+'-abs('+plane+'.y-'+(bar*spread).toFixed(5)+'))))';
 }
 if(id==='tureen'){
  const q='('+position+'.xz-'+pair(s.centres[0])+')';
  const {bar}=servingLight();
  return 'beamEdge(1.+max(length('+q+'/'+pair(p.half)+')-1.,'+bar.toFixed(5)+'-abs('+q+'.y)))';
 }
 if(id==='pastry'){
  // The pass itself hides the centre of the pool. Project the
  // worktop's outside lips through the same aperture as the light.
  const [[a,z],[b]]=s.centres;
  const q='vec2(min(abs('+position+'.x-'+a+'),abs('+position+'.x-'+b+')),'+position+'.z-'+z+')';
  const {end,lip,centre}=passStop();
  return 'beamEdge(max('+code(q)+',1.+min('+lip+'-abs('+position+'.z-'+centre+'),'+end+'-'+position+'.x)))';
 }
 if(id==='reader')return 'beamEdge(1.+readingRug('+position+'.xz).y)';
 if(id==='apron')return 'apronBeam('+position+'.xz)';
 if(id==='azimuth'||id==='grow'||id==='galley'||id==='galleyEnd'||s.opal){
  // Orthogonal banks, so two 1-D minima locate the nearest fitting.
  const near=(axis,i)=>[...new Set(s.centres.map(c=>c[i]))].map(x=>'abs('+axis+'-('+x.toFixed(5)+'))').reduce((a,b)=>'min('+a+','+b+')');
  const d=code('vec2('+near(position+'.x',0)+','+near(position+'.z',1)+')');
  if(s.opal){
   // The three bell shades share one continuous pool. A vertical
   // downlight, independent of the raking sun through the louvres.
   const dx=near(position+'.x',0),dz=near(position+'.z',1);
   const [a,b]=s.turned?[dz,dx]:[dx,dz];
   return 'beamEdge(length(vec2(max('+a+'-.77,0.),'+b+'))/'+Math.min(...p.half)+')';
  }
  return id!=='grow'?'beamEdge('+d+')':'(1.-smoothstep(.975,1.025,'+d+'))';
 }
 if(id==='exhibit'){
  const lobes=s.centres.map(c=>{
   const q='abs('+position+'.xz-'+pair(c)+')';
   return 'max('+code(q)+',1.086-'+q+'.x)';
  });
  return 'beamEdge(min('+lobes.join(',')+'))';
 }
 const terms=s.spacing?[code('mod(p.xz+.5*'+pair(s.spacing)+','+pair(s.spacing)+')-.5*'+pair(s.spacing))]:
  s.centres.map(c=>code('p.xz-'+pair(c)));
 return '(1.-smoothstep(.97,1.03,'+terms.reduce((a,b)=>'min('+a+','+b+')')+'))';
}

// Rays in metres of floor displacement per metre of caster height.
// A key is shared by the furniture print and the actor instance stream.
export const roomKeys={};
export function registerKey(id,y,bounds,ray,source,pieces,lift=.012){
 const [dx,dz]=ray,length=Math.hypot(dx,dz);
 roomKeys[id]={id,y,bounds,ray,source,pieces,lift,tone:'lavender',sin:dx/length,cos:dz/length};
}
registerKey('dining',20.3,[-.94,50.94,27.46,67.64],[.5/.3,-.81/.3],
 'aft panes and parallel louvres',['table','chair','buffet','cart','tea counter','soup pass','window screen','table leaf']);
registerKey('bridge',36.3,[151,195,-38.4,30.4],[2.26,-.78],
 'aft transom, pressure leaves and paired bars',['jamb','latch','station','rail','seat','helm','plotter','chart press','radio loop','receiver shutters','chart shutters'],.029);
export function keyAt(x,y,z){
 for(const name in roomKeys){
  const k=roomKeys[name];
  if(Math.abs(k.y-y)>(name==='bridge'?.15:.045))continue;
  const [l,r,a,b]=k.bounds;
  if(x>l&&x<r&&z>a&&z<b&&(name!=='marine'||x<98||z< -34))return k;
 }
}

registerKey('bay',-35.7,[148.13,219.8,-48,48],[-1.47,-.535],
 'high bay lamps',['beam','feed reel','cradle','stairs','shuttle','travelling winch','tow tractor','pad beacon','hoist docket'],.046);
// Keep both safety rails clear. Across the centre, cast-tone picks
// the shadow colour of the enamel or the white arrow underneath.
roomKeys.bay.strips=[[-48,-8.65],[-7.02,7.02],[8.65,48]];

registerKey('library',20.3,[-70.9,-19.1,-67.4,-27.49],[1.37,.46],
 'reading rail diffusers',['desk','reading chair','stack','ladder','book drop','book truck','reading vault','atlas wheel','stack arcades','new books','deck lintel']);

// Draw one island per table. A continuous binding, two light cuts.
// Use the same footprint under a reader and on the actual wool.
// Clamp at the end desks so there are no phantom lamps.
export function shelfBeam(surface){
 const {height,shift,lens,reach}=fittings.reader.slot;
 const span=height-surface;
 if(span<0)throw Error('Reading lamp shines down');
 return {
  centre:roomKeys.library.ray.map((r,i)=>shift[i]+r*span),
  half:reach.map((r,i)=>lens[i]+(r-lens[i])*span/height)
 };
}
function readingFields(){
 const {reader}=fittings;
 const [x,z]=reader.centres[0];
 const [dx,dz]=roomKeys.library.ray;
 const pair=a=>'vec2('+a.map(v=>v.toFixed(6)).join(',')+')';
 const pend=pools.find(p=>p.source==='reader');
 const ledge=shelfBeam(0);
 return `
float woolLight(vec2 p){
 return max(max(p.x,p.y),.70710678*(p.x+p.y+.27));
}
vec2 readingRug(vec2 p){
 vec2 q=p-${pair([x,z])};
 vec2 pitch=vec2(12.,5.);
 q-=pitch*clamp(floor(q/pitch+.5),vec2(0.),vec2(3.,1.));
 float rug=max(abs(q.x)-3.08,abs(q.y)-2.13);
 float rail=woolLight(abs(q-${pair(ledge.centre)})-${pair(ledge.half)});
 float pendant=woolLight(abs(q-${pair([dx*reader.bar,dz*reader.bar])})-${pair(pend.half)});
 // Both footprints stop short of the next island. Flatten the
 // outside distance before this address wraps, so fwidth sees
 // the shape of the light and never the change in table index.
 return vec2(rug,min(.05,min(rail,pendant)));
}`;
}
export const deskRug=readingFields();

// Deck 16. The paired amber and teal cues illuminate opposite ends of
// the raised board. The house strips are the key on both levels.
registerKey('arena',20.3,[-141,-89,-58.39,-21.79],[.56,-.48],
 'house strips and table pendants',['standee','table','chair','tier','step','counter'],.025);
registerKey('board',20.75,[-118,-104,-46.79,-30.79],roomKeys.arena.ray,
 'board truss and corner cans',['podium','stool','board frame'],.018);

registerKey('theater',20.3,[-140.84,-89.16,21.95,55.63],[-.54,-.39],
 'house opals and foyer strips',['chair','armrest','counter','drape','stage'],.027);

registerKey('grow',-31.7,[-140.9,-89.1,-69.42,-35.62],[-.54,1.31],
 'slotted grow lamps and mist arch',['leaves','risers','shelves','desk','feed pipes','filters','germination wheel','picking scale','arbors','collector','return coil'],.024);

registerKey('lounge',26.3,[170.1,206.98,-46.5,46.5],[1.106,-.476],
 'aft transom, bearing lamp, reading shades and twin horizon lamps',['lounge seat','table','scope','posts','rails','transit roll']);

// The windows follow the hull to z -78.121, beyond the nominal
// 34 m hall depth. Rake the grow panel toward the boarding clock.
// The upper fork must clear both lips to meet the triple opal.
export const guideAt=[-16,0,-3];
registerKey('arrival',-35.7,[-141,-89,-78.14,-35.52],[-1.847,.353],
 'three-cell welcome transom, transfer opals and upper grow panel',['climbing tree','islands','planters','hanging board','station clock','transfer cart','garden notice','welcome guide','side tables','sky bars']);

// A narrow spot at the entrance and between studies, a wider throw
// beside each caption. The return leg has another half metre of dry
// paving. Each row records X, Z, beam radius and optional glass slide.
export const exhibition={
 y:2.992,lens:.48,
 centres:[
  [93.772,-39.947,.70],
  [93.772,-33.55,.594],
  [93.772,-29.10,.753,'ray'],
  [93.772,-24.65,.648,'in'],
  [93.772,-20.20,.753,'bell'],
  [93.772,-15.75,.559],
  [93.772,-11.30,.753,'turtle'],
  [93.772,-6.85,.636],
  [99.33,-39.947,1.139,'whale'],
  [103.66,-39.947,.648,'bend'],
  [107.99,-39.947,1.139,'octopus'],
  [112.32,-39.947,.659],
  [116.65,-39.947,1.139,'sea horse'],
  [120.98,-39.947,.672]
 ]
};
// The gallery has two dry arms. Keep contacts inside those arms,
// clear of the separate swimming course.
registerKey('marine',-23.7,[92.04,123.96,-41.95,-4.05],[-.27,-.181],
 'gimballed marine opals',['tank posts','tank plinth','upper rail','strainer','feed shelf'],.032);

// The roof slot is above the street. The low aft sun cannot reach
// Deck 6 through it. A single continuous opal in the starboard sill
// lights the avenue from slightly off axis, past the ship clock.
export const avenueLamp={inset:1.17,below:1.69,spread:.075};
// A scarf joint at every fifth roof bow holds the long opal in
// sections. The diagonal saddle overlaps both ends. Its throw has
// the same lengthwise bias as the clamp, spread by the diffuser.
export const avenueJoint={first:3,step:5,skew:1.74,width:1.18};

// Backlit compass lantern under the first crossing. Blue enamel on
// one opal. Its mitres describe both the lens and the light below.
export const landingLens={front:.24,back:.13,side:.24,drop:.351,rose:2.38};
export function landingOpal(bridges){
 const crossing=bridges.find(c=>c.deck===7);
 if(!crossing)return null;
 const {nose,back,left,right,y}=crossing;
 const a=nose+landingLens.front,b=back-landingLens.back;
 return {x:(a+b)/2,z:(left+right)/2,y:y-landingLens.drop,
  reach:(b-a)/2-.48,span:(right-left)/2-1.07,mitre:.82};
}
// The tower-side roof diffusers light the park. Limit the key to the
// shared low lawn, away from the cabin thresholds and upper walkways.
// The 90 mm picnic hems and the 95 mm plaza paw both sit above the
// walk surface, which is the Deck 6 floor.
registerKey('toybox',-19.7,[148.1,222.,-37.,37.],[.74,-.46],
 'tower-side roof diffusers and foot den lantern',
 ['gate','post','bench','pavilion','yarn','basket','cushion','bank','first landing','tree','ground lamp'],.102);

const drop=56+3.57-avenueLamp.below;
registerKey('promenade',-19.7,[-125.87,126.9,-15,15],[-44/drop,(1.24-14+avenueLamp.inset)/drop],
 'starboard opal and landing lantern',['opal saddles','planters','crowns','lamps','shop fittings','desk','signs','clock case and suspension','skybridge plates','market wings'],.018);
