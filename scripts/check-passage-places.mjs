// The Go to landings on the Hydro-Nip Lounge's forward wall follow the desktop passage refit (ship-passage-features.js).
// The refit moves that wall aft by CLUB_FRONT with the arcade row and the vault door on it. Before 2026-12-24 the five
// landings stayed where the unrefitted wall was: four arrived behind the wall, in the passage, and the treadmill's fell
// inside its own deck and was refused.
//   node scripts/check-passage-places.mjs
import assert from 'node:assert/strict';
import layout from '../src/plan/selected-layout.js';
import {featurePlaces} from '../src/v2/goto-features.js';
import {CLUB_FRONT,activateDesktopClubhouse,onDesktopClubhouse} from '../src/plan/clubhouse-passage.js';
import {CLUB_WALL_PLACES,movePassagePlaces} from '../src/walk/ship-passage-features.js';
import {LOUNGE_PLAN} from '../src/plan/lounge-layout-v2.js';

assert(CLUB_FRONT>0,'the refit moves the wall aft');
const places=featurePlaces(layout),before=new Map(places.map(p=>[p.id,[...p.at]]));
for(const id of CLUB_WALL_PLACES)assert(before.has(id),id+' is no longer a Go to place: update CLUB_WALL_PLACES');
// Unrefitted (phones, the authoring walk): every landing stands on the room side of the planned wall.
for(const id of CLUB_WALL_PLACES)assert(before.get(id)[0]<LOUNGE_PLAN.arcadeWall-1,id+' stands clear of the planned wall');
// Nothing moves until the refit is active, and then exactly once.
let ran=0;onDesktopClubhouse(()=>{ran+=movePassagePlaces(places);});
assert.equal(ran,0,'no move before the refit');
activateDesktopClubhouse();
assert.equal(ran,CLUB_WALL_PLACES.length,'each wall landing moves once');
assert.equal(movePassagePlaces(places),0,'a second call moves nothing');
const wall=LOUNGE_PLAN.arcadeWall-CLUB_FRONT;
for(const p of places){
 const was=before.get(p.id);
 if(!CLUB_WALL_PLACES.includes(p.id)){assert.deepEqual(p.at,was,p.id+' must not move');continue;}
 assert(Math.abs(p.at[0]-(was[0]-CLUB_FRONT))<1e-9&&p.at[1]===was[1]&&p.at[2]===was[2],p.id+' moves aft by the wall\'s own distance');
 assert(p.at[0]<wall-1,p.id+' stands on the room side of the refitted wall');
}
// The treadmill's landing is behind its deck, not on it: the deck runs 0.55 to 3.15 m out from the wall (arcade.js MILL).
assert(places.find(p=>p.id==='arcade-treadmill').at[0]<wall-3.15-.3,'the treadmill landing clears its deck');
console.log('Passage places:',CLUB_WALL_PLACES.length,'lounge wall landings follow the refitted wall by',CLUB_FRONT,'m.');
