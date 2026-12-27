// The shallow mobile room keeps its existing doorway and collision
// envelope. A thin printed skin meets the rear edge of the fixtures.
// A laminate strip drawn through the same sampler can run any length.
import {ROOM_ENTRY_HEIGHT} from '../v2/room-entries.js';
import {jambSymbol} from './gangway.js';
import {paint,fonts} from '../album.js';

function stripArt(g,title){
 // The deck and current location line on the original sign stay above it.
 g.fillStyle=paint.ink;g.fillRect(0,0,512,128);
 g.textBaseline='alphabetic';
 g.fillStyle=paint.paper;g.font='bold 54px '+fonts.title;
 g.textAlign='center';g.fillText(title,256,49,428);
 const stripe=(col,a,b,y,h)=>{g.fillStyle=paint[col];g.fillRect(a,y,b-a,h)};
 for(const x of [28,462])stripe('teal',x,x+22,28,5);
 // From the top of the handrail down to the kick plate.
 for(const [x,col] of [[5,'ink'],[11,'flight'],[18,'sky'],[32,'ocean'],[36,'ink'],
  [41,'lavender'],[51,'flight'],[219,'sky'],[227,'ocean'],[232,'key']])
  stripe(col,x,248,66,25);
 // The two door jambs. A latch recess, bead and shoe near the floor.
 stripe('paper',2,125,96,32);
 stripe('ink',125,253,96,32);
 stripe('key',264,505,64,64);
 stripe('flight',298,481,73,44);
 stripe('sky',298,481,82,14);
 stripe('teal',280,295,77,39);
 stripe('sky',478,494,69,53);
 stripe('paper',480,485,73,45);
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
 const artwork=shop.sheet(g=>stripArt(g,room.name));
 const chip=(x,y)=>artwork(x,y,0,0);
 const ink=chip(196,112),edgeLight=chip(120,78),shade=chip(223,78),wall=chip(68,112);
 const panel=(side,l,r)=>{
  // Across an eight-metre face a horizontal line has one UV.
  side.polygon(artwork(5,76,241,0),[[l,.022,.057,1,0],[r,.022,.057,1,0],
   [r,.995,.057,0,0],[l,.995,.057,0,0]]);
 };
 const inside=shop.upright(0,8,0,-1);
 const back=shop.upright(0,0,0,1);
 // Close the jamb from inside as well. A phone uses a two-sided
 // sign batch. The outward name must not show backwards on exit.
 inside.rect(wall,-1.948,ROOM_ENTRY_HEIGHT+.003,1.948,3.372,.0513);
 back.rect(wall,-1.948,.025,1.948,3.372,.0513);
 for(const s of [-1,1]){
  const side=shop.upright(s*2,4,-s,0);
  side.rect(wall,-3.947,.991,3.947,3.372,.0513);
  panel(side,-3.947,3.947);
  for(const u of [-3.91,3.91]){
   side.rect(shade,u-.034,.02,u+.034,3.37,.061);
   side.rect(ink,u-.018,.02,u+.003,3.37,.063);
  }
  for(const u of [-2.201,2.084]){
   side.rect(shade,u-.009,.99,u+.009,3.37,.054);
   side.rect(ink,u-.057,.865,u+.057,1.016,.061);
   side.rect(edgeLight,u-.033,.929,u+.036,.96,.064);
  }
  const pair=(l,r)=>s>0?[l,r]:[-r,-l];
  panel(back,...pair(1.03,1.944));
  const [l,r]=pair(edge+.014,1.947);
  inside.rect(wall,l,.025,r,ROOM_ENTRY_HEIGHT+.003,.0513);
  panel(inside,...pair(edge+.169,1.944));
 }
 const front=shop.upright(0,8,0,1);
 const h=ROOM_ENTRY_HEIGHT;
 for(const s of [-1,1]){
  const u=s*(edge+.108);
  front.polygon(artwork(264,65,240,61),[
   [u-.112,.015,.0662,1,1],[u+.112,.015,.0662,1,0],
   [u+.112,h+.068,.0662,0,0],[u-.112,h+.068,.0662,0,1]]);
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
  for(let j=0;j<indices.length;j+=3)
   front.polygon(wall,[die[indices[j]],die[indices[j+1]],die[indices[j+2]]]);
 }
}
