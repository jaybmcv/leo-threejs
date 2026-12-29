import {contains} from '../plan/geometry-v2.js';
import {ATRIUM_STAGE} from '../plan/atrium-v2.js';
export const sideName=z=>z<0?'Port':'Starboard';
const wingXs=[-104,-58,-12,34,80],wingNames=['Aster','Birch','Cedar','Dogwood','Elm'];
export const wingName=x=>wingNames[wingXs.indexOf(x)]||'Transit';
export const deckTitle=(layout,n)=>layout.decks.find(d=>d.number===n)?.name||'Fin & crown';
export const isCrewGallery=p=>p.deck===20&&(/crew.*gallery|skywalk/i.test(p.name||'')||p.access==='crew');
const roomSpot=r=>{
 // The Forum's door opens behind a walk-through projection screen.
 // Arrive at the cross-aisle, clear of the raised stage and facing the seats.
 if(r.id==='d16-voyage-forum-bow'){
  const [x,y,z]=r.door.center;
  return {at:[x+12,y,z],yaw:Math.PI/2};
 }
 if(r.door){const n=r.door.outward,inset=r.id==='d03-kitchen-5'?-1.4:1.4;return {at:[r.door.center[0]-n[0]*inset,r.door.center[1],r.door.center[2]-n[1]*inset],yaw:Math.atan2(-n[0],-n[1])};}
 // Fixed aft rooms have their retained fitting frame and an entry beside the spine.
 const [x,y,z]=r.frame.origin;return {at:[x,y,z-Math.sign(z||1)*(r.depth/2-1.4)],yaw:z<0?Math.PI:0};
};
export function roomPlaces(layout){return [...layout.rooms,...(layout.fixedRooms||[])].filter(r=>!r.aggregate&&!isCrewGallery(r)).map(r=>{
 const house=r.id.includes('-housekeeping-'),tag=house?sideName(r.z)+' '+wingName(Number(r.id.match(/housekeeping-(-?\d+)-/)[1]))+' wing':r.id.startsWith('neighborhood-')?'Neighborhood '+r.id.split('-')[1]:r.kind==='garden'?'Decks 17–19':'';
 return {id:r.id,room:r.id,name:r.name,deck:r.deck,section:house?'Services':'Rooms',detail:'Deck '+r.deck+(tag?' · '+tag:''),...roomSpot(r),lv:2,resolved:true};
});}
export function shuttlePlaces(layout){return layout.shuttles.map(s=>{const c=Math.cos(s.yaw),n=Math.sin(s.yaw),u=-9.5,v=.775;return {id:s.id,room:s.roomId,component:s.id,name:'Escape shuttle '+s.id.split('-').slice(-2).join('').toUpperCase(),deck:s.deck,section:'Escape shuttles',detail:'Deck '+s.deck+' · '+sideName(s.z)+' · 100 seats',at:[s.x+c*u+n*v,s.y+.126,s.z-n*u+c*v],yaw:s.yaw+Math.PI/2,lv:2,resolved:true};});}
export function buildGotoPlaces(layout,features=[]){
 const places=[...roomPlaces(layout),...shuttlePlaces(layout),...features].filter(p=>!isCrewGallery(p)&&!layout.rooms.some(r=>r.closed&&(r.id===p.room||p.at&&p.at[1]>=r.y-.2&&p.at[1]<r.y+r.height&&contains(r.polygon,[p.at[0],p.at[2]]))));
 const seen=new Set();for(const p of places){if(!p.id||seen.has(p.id))throw Error('Duplicate Go-to id');seen.add(p.id);if(!p.at?.every(Number.isFinite)||!Number.isFinite(p.yaw))throw Error('Invalid Go-to pose '+p.id);}
 return places.sort((a,b)=>(a.deck??21)-(b.deck??21)||a.section.localeCompare(b.section)||a.name.localeCompare(b.name,undefined,{numeric:true})||a.id.localeCompare(b.id));
}
export function groupPlaces(layout,places){return [...layout.decks.map(d=>({id:String(d.number),title:'Deck '+d.number+' · '+d.name,deck:d.number})),{id:'fin',title:'Fin & crown',deck:null}].map(g=>({...g,places:places.filter(p=>(p.deck??null)===g.deck)}));}
export function describeV2(layout,point,{crownFloor=120.3}={}){
 const [x,y,z]=Array.isArray(point)?point:[point.x,point.y,point.z];
 if(y>layout.decks.at(-1).y+3.5)return y>=crownFloor-.3?'Crown lounge':'Fin inspection platforms';
 if(x<-230&&Math.abs(z)<4&&Math.abs(y-layout.decks[16].y)<.3)return 'Deck 17 · Fin lift service gallery';
 // Under Deck 1, the sports hall in the hull (src/walk/keel-club.js).
 if(y<layout.decks[0].y-.5)return 'Keel Club · Sports hall';
 const deck=layout.decks.reduce((a,b)=>Math.abs(b.y-y)<Math.abs(a.y-y)?b:a);
 if(deck.number===20&&layout.circulation.bridges.some(b=>b.deck===20&&b.access==='crew'&&contains(b.polygon,[x,z])))return 'Deck 20 · Crew service gallery · Crew only';
 // Bow cafés continue past the last straight floor edge to the curved window seats.
 // The hull chart overlaps the corridor inboard. Only use its outboard part, and
 // give a room on the walking plan priority even where the two footprints overlap.
 const here=[x,z];
 let windowRow;
 const room=[...layout.rooms,...(layout.fixedRooms||[])].find(r=>{
  if(r.aggregate||!(y>=r.y-.2&&y<r.y+r.height-.2))return false;
  if(contains(r.polygon,here))return true;
  if(r.kind==='cafe'&&r.deck===deck.number&&r.hullEnvelopes?.length&&r.polygon.every(v=>x>=v[0])&&
     layout.hullPrototypes?.prototypes?.some(p=>p.kind==='room'&&p.deck===r.deck&&p.ownerId===r.id&&r.hullEnvelopes.includes(p.id)&&contains(p.polygon,here)))windowRow=r;
  return false;
 })||windowRow;
 const shuttle=layout.shuttles.find(s=>{if(y<s.y-.1||y>s.y+3.2)return false;const dx=x-s.x,dz=z-s.z,c=Math.cos(s.yaw),n=Math.sin(s.yaw),u=c*dx-n*dz,v=n*dx+c*dz;return Math.abs(u)<10.68&&Math.abs(v)<3.63;});
 const coreBay=layout.shuttles.some(s=>Math.abs(s.y-y)<.4&&contains(s.polygon,[x,z]));
 const bay=coreBay||(layout.hullPrototypes?.prototypes||[]).some(p=>p.kind==='bay'&&p.deck===deck.number&&y>=p.chart.origin[1]-.2&&y<p.chart.origin[1]+p.rect[3]&&contains(p.polygon,[x,z]));
 const stage=deck.number===6&&contains(ATRIUM_STAGE.polygon,[x,z]);
 const name=shuttle?'Escape shuttle':bay||room?.kind==='escape-bay'?'Escape shuttle bay':room?.name||(stage?ATRIUM_STAGE.name:deck.number===6&&Math.abs(z)<20&&x>-120&&x<120?'Open atrium':deck.name);
 // The observation floor is raised 2 m above its Deck 17 approach.
 return 'Deck '+(room?.id==='observation-lounge'?room.deck:deck.number)+' · '+name;
}
export function deckDirectory(layout){return layout.decks.map(d=>({deck:d.number,title:'Deck '+d.number+' · '+d.name,highlights:[...new Set(layout.rooms.filter(r=>r.deck===d.number&&!r.aggregate&&!r.closed&&!r.id.includes('-housekeeping-')).map(r=>r.name))],crew:d.number===20?'Public deck · Crew only: skywalk gallery, Captain’s bridge, Crew ready room, Flight security':''}));}
