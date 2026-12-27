// The shallow mobile room keeps its existing doorway and collision
// envelope. A thin printed skin meets the rear edge of the fixtures.
// A laminate strip drawn through the same sampler can run any length.
import {ROOM_ENTRY_HEIGHT} from '../v2/room-entries.js';
import {jambSymbol} from './gangway.js';
import {paint,fonts} from '../album.js';

function stripArt(g,title,narrow=false){
 // The deck and current location line on the original sign stay above it.
 g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
 g.textBaseline='alphabetic';
 g.fillStyle=paint.paper;g.font='bold 54px '+fonts.title;
 g.textAlign='center';g.fillText(title,256,49,428);
 const stripe=(col,a,b,y,h)=>{g.fillStyle=paint[col];g.fillRect(a,y,b-a,h)};
 for(const x of [28,462])stripe('teal',x,x+22,28,5);
 // From the top of the handrail down to the kick plate.
 const rail=[[5,'ink'],[11,'flight'],[18,'sky'],[32,'ocean'],[36,'ink'],
  [41,'lavender'],[51,'flight'],[219,'sky'],[227,'ocean'],[232,'key']];
 for(const [x,col] of rail)stripe(col,x,248,66,25);
 // A removable intake grille above the way out. Keep the four
 // black openings in a small rectangle with enough samples to
 // read them from either end of the bar.
 stripe('paper',0,256,95,33);
 stripe('ink',240,256,95,33);
 stripe('porcelain',0,15,96,9);
 stripe('ocean',16,236,95,33);
 stripe('sky',21,231,99,24);
 for(let x=41;x<212;x+=44){
  stripe('key',x,x+35,102,16);
  stripe('ocean',x,x+35,115,3);
 }
 for(const x of [27,221])stripe('ink',x,x+4,109,4);
 // The landing cover has a single material across its width.
 // The two edges of the highlight are cut in the mesh at eye level.
 stripe('sky',328,504,64,64);
 stripe('teal',328,504,67,8);
 stripe('flight',328,504,78,42);
 stripe('paper',328,504,120,2);
 // Retaining shoe at a joint in the trolley rail. The left edge
 // of this swatch clears the grille and the right clears WING.
 stripe('ink',263,314,64,64);
 stripe('sky',270,307,69,49);
 stripe('flight',270,307,69,12);
 stripe('key',284,293,90,8);
 stripe('paper',285,292,93,2);
 if(narrow){
  // Fold the rail into the free space next to the reveal. The short
  // section beside the case has its own end cap and catch. Give that
  // face the full depth of the strip, even looking along the wall.
  for(const [x,col] of rail)stripe(col,415+Math.round(92*(x-5)/241),512,64,64);
  stripe('ink',414,429,65,19);
  stripe('opal',420,425,70,9);
  // A thin fold on the four corners. The middle of the same strip
  // carries the flat enamel of the wall around the long rails.
  stripe('lavender',0,256,86,9);
  stripe('enamel',11,241,86,9);
  stripe('paper',11,14,86,9);
  stripe('paper',238,241,86,9);
 }
}

// These service rooms have a 4 × 8 m shell with a central opening.
// A new layout can still keep the furniture without the lining.
export function frontFits({door,polygon},x,z){
 return Math.abs(door.width-8/3)<.001&&Math.abs(door.center[0]-x-8)<.001&&
  Math.abs(door.center[2]-z)<.001&&polygon.length===4&&
  polygon.every(([a,b])=>Math.abs(Math.abs(a-x-4)-4)<.001&&Math.abs(Math.abs(b-z)-2)<.001);
}

export function phoneBayFront(shop,room){
 const edge=room.door.width/2+.006;
 const artwork=shop.sheet(g=>stripArt(g,room.name,true));
 lining(shop,edge,artwork,2,8);
 const chip=(x,y)=>artwork(x,y,0,0);
 const ink=chip(248,112),edgeLight=chip(120,78),shade=chip(223,78),wall=chip(7,112);
 const front=shop.upright(0,8,0,1);
 const h=ROOM_ENTRY_HEIGHT;
 for(const s of [-1,1]){
  const u=s*(edge+.108);
  front.rect(ink,u-.112,.015,u+.112,h+.068,.0625);
  front.rect(shade,u-.087,.029,u+.083,h+.041,.0644);
  front.rect(artwork(400,65,0,61),u-.051,.065,u+.033,h+.012,.0662);
  // Return the lining through the reveal without narrowing the clear
  // opening. Keep the post below the sign, its rim and the cut symbol.
  const lip=s*(edge-.004);
  front.polygon(shade,[
   [lip,.015,-.058],[lip,.015,.0662],[lip,h+.003,.0662],[lip,h+.003,-.058]]);
 }
 const top=h+.001;
 front.polygon(ink,[
  [-edge,top,-.058],[edge,top,-.058],[edge,top,.0662],[-edge,top,.0662]]);
 front.rect(ink,-edge-.22,h+.001,edge+.22,h+.077,.0677);
 front.rect(edgeLight,-edge+.014,h+.036,edge-.014,h+.055,.069);
 front.rect(artwork(1,1,510,60),-1.184,h+.088,1.184,h+.408,.069);
 // The cabinet symbol belongs to the left post. Use the same
 // scale and eye height as the normal desktop wayfinding.
 const u=-edge-.168;
 front.rect(shade,u-.165,1.282,u+.165,1.612,.067);
 front.rect(ink,u-.147,1.30,u+.147,1.594,.068);
 for(const {points,indices} of jambSymbol(room)){
  const die=points.map(({x,y})=>[u+.0054*x,1.455+y*.0054,.069]);
  front.polygon(wall,die,indices);
 }
}

function lining(shop,edge,artwork,half,length){
 const chip=(x,y)=>artwork(x,y,0,0);
 const narrow=half===2;
 const edgeLight=chip(120,78),shade=chip(223,78),wall=narrow?chip(120,90):chip(7,112);
 const panel=(side,l,r,end=0)=>{
  // Stop short of each fold, leaving the deeper shoe continuous.
  const a=l+(end<0 ? .116 : 0),b=r-(end>0 ? .116 : 0);
  const badge=end&&side===back;
  const p=badge&&end<0?1:0,q=badge&&end>0?1:0;
  const strip=badge?artwork(415,68,92,56):artwork(5,76,241,0);
  side.polygon(strip,
   [[a,.022,.057,1,p],[b,.022,.057,1,q],[b,.995,.057,0,q],[a,.995,.057,0,p]]);
  if(!narrow)return;
  // In the central bays the prepared steel shoe stands 84.5 mm
  // from the wall axis. Wrap it only below shin height.
  side.polygon(artwork(20,78,19,0),[
   [l,.014,.087,0,0],[r,.014,.087,0,0],
   [l,.204,.087,.49,0],[r,.204,.087,.49,0],
   [l,.225,.057,1,0],[r,.225,.057,1,0]
  ],[0,1,3,0,3,2,2,3,5,2,5,4]);
 };
 // Close the 140 mm cornice on all four walls. Mitre the
 // undersides so neighbouring returns share one diagonal.
 const cornice=(face,span)=>{
  const low=span-.0528,high=span-.143;
  face.rect(edgeLight,-high,3.194,high,3.372,.143);
  face.polygon(shade,[[-low,3.184,.0528],[low,3.184,.0528],
   [high,3.194,.143],[-high,3.194,.143]]);
 };
 const inside=shop.upright(0,length,0,-1);
 const back=shop.upright(0,0,0,1);
 // Close the jamb from inside as well. A phone uses a two-sided
 // sign batch. The outward name must not show backwards on exit.
 const h=ROOM_ENTRY_HEIGHT;
 inside.rect(narrow?wall:chip(7,100),.052-half,h+.003,half-.052,3.372,.0534);
 inside.rect(chip(24,78),.052-half,h+.163,half-.052,h+.192,.0546);
 // Leave daylight above the raised tip of the centred exit plate.
 inside.rect(artwork(18,96,216,30),.241,h+.465,1.128,h+.619,.0558);
 for(const x of [-1.269,1.242])
  inside.rect(shade,x-.007,h+.191,x+.007,3.372,.0546);
 back.rect(narrow?artwork(4,90,244,0):wall,.052-half,.025,half-.052,3.372,.0528);
 if(narrow){
  cornice(inside,half);
  cornice(back,half);
 }
 for(const s of [-1,1]){
  const side=shop.upright(s*half,length*.5,-s,0);
  const l=.053-length*.5,r=length*.5-.053;
  // The public wall panels stand 52 mm proud. Printed joins belong
  // on the room side of those panels, beneath the wall equipment.
  side.rect(wall,l,.991,r,narrow?3.196:3.372,.0528);
  panel(side,l,r);
  if(narrow)cornice(side,length*.5);
  for(const u of [-2.201,2.084]){
   side.rect(shade,u-.007,narrow ? .225 : .065,u+.007,narrow?3.19:3.37,.058);
   side.rect(artwork(264,65,49,62),u-.072,.824,u+.072,1.02,.061);
  }
  const pair=(l,r)=>s>0?[l,r]:[-r,-l];
  const end=narrow?s:0;
  panel(back,...pair(1.03,half-.056),end);
  const [a,b]=pair(edge+.014,half-.053);
  const trim=end?artwork(s<0?4:211,90,37,0):wall;
  inside.rect(trim,a,.025,b,ROOM_ENTRY_HEIGHT+.003,.0528);
  panel(inside,...pair(edge+.169,half-.056),end);
 }
}

// An existing stair blade runs across the middle of the phone lintel.
// Seat the housekeeping plate below the stair sign on the wall instead.
// Leave the opening, the blade and the approaches on both hands clear.
export function wingEntry(shop,room,compact,length){
 const edge=room.door.width/2+.006;
 const artwork=shop.sheet(g=>{
  stripArt(g,'');
  g.fillStyle=paint.key;g.fillRect(0,0,512,62);
  g.fillStyle=paint.paper;g.font='900 62px '+fonts.title;
  g.fillText('HOUSEKEEPING',256,54,482);
  g.fillStyle=paint.ink;g.fillRect(319,77,145,34);
  g.fillStyle=paint.mint;g.font='900 32px '+fonts.label;
  g.fillText('WING',390,105,119);
 });
 // Only the phone needs a wall finish. Its two-sided page also closes
 // off the reverse of the new plate. Desktop draws the room skin already.
 if(compact)lining(shop,edge,artwork,3,length);
 // Dress the exposed shoulder. The prepared phone bead is proud
 // of the wall at the opening. Keep the shoe in front of the bead,
 // within 16 mm of the wall face and well inside the body stop.
 const inset=d=>d<0?d:compact ? .062+(d-.06)*.5 : .0512+(d-.06)*.32;
 const face=shop.upright(0,length,0,1,inset),h=ROOM_ENTRY_HEIGHT;
 const {rect,polygon}=face;
 const host=(c,x,y,w,t,d)=>rect(c,x,y,x+w,y+t,d);
 const bar=(s,c,a,b,y,t,d)=>{
  const k=s>0?edge:-edge;
  rect(c,k+(s>0?a:-b),y,k+(s>0?b:-a),t,d);
 };
 for(const s of [-1,1]){
  bar(s,'ink',0,.151,.018,compact?h+.07:h-.046,.060);
  bar(s,'sky',.017,.127,.032,h-.063,.061);
  bar(s,'flight',.023,.064,.188,h-.09,.062);
  bar(s,'ink',0,.177,.04,.375,.064);
  bar(s,'ocean',.011,.159,.068,.298,.065);
  bar(s,'paper',.021,.149,.269,.296,.066);
  bar(s,'ink',.031,.128,.112,.159,.066);
  bar(s,'ink',.003,.145,1.384,1.891,.064);
  bar(s,'teal',.105,.132,1.413,1.865,.065);
  const u=s*(edge-.004);
  const side=[[u,.015,.066],[u,.015,-.061],[u,h+.002,-.061],[u,h+.002,.066]];
  polygon('sky',s>0?side.reverse():side);
 }
 const y=h+.001;
 polygon('ocean',[[-edge,y,-.058],[edge,y,-.058],[edge,y,.066],[-edge,y,.066]]);
 // The desktop portal already has a chamfered head and its own lamp.
 if(compact){
  rect('ink',-edge-.15,y,edge+.15,h+.122,.063);
  rect('sky',-edge-.128,y+.028,edge+.128,h+.103,.064);
  rect('opal',-edge+.09,y+.032,edge-.09,h+.063,.066);
 }

 // The same one, two or three slots as the drawers. Set them at
 // eye height. They should still read at a full stop against the sign.
 const x=-edge-.947;
 polygon('key',[[x,1.462,.0655],[x+.814,1.462,.0655],[x+.814,1.893,.0655],
  [x+.034,1.893,.0655],[x,1.86,.0655]]);
 host('ink',x+.024,1.705,.767,.166,.066);
 host(artwork(2,2,508,58),x+.032,1.718,.754,.129,.068);
 host(artwork(322,78,138,32),x+.018,1.491,.34,.151,.067);
 for(let i=0;i<3;i++){
  const u=x+.463+i*.11;
  host(['mint','flight','sand'][i],u,1.515,.099,.135,.067);
  for(let j=0;j<=i;j++)host('key',u+.021+j*.025,1.544,.012,.064,.068);
 }
}
