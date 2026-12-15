import {stripAtmosphere,createAtmosphere} from './atmosphere.js';
import {installPreparedColliders} from '../v2/prepared-codec.public.js';
import {yieldToPage,hallTurn} from '../v2/yield-to-page.js';
import {finishLaunchBGeometry} from '../v2/launch-b-geometry.js';
import layout from '../plan/selected-layout.js';
import {prepareV2LoungeFalls} from '../v2/lounge-falls-fit.js';
import {findRestSpots,solidSpots} from '../v2/rest.js';
import {createLounge} from './lounge.public.js';
import {createConcession} from './concession.public.js';
import {createSelfieBooth} from './selfie.public.js';
import {createPoolTable} from './pool/table.public.js';
import {mergeByMaterial} from './merge-by-material.js';
import {createPinballMachine} from './pinball/machine.js';
import {buildColliders,prepareExteriorForWalking} from '../v2/world.public.js';
import {resolveRoomFrames} from '../plan/rooms.js';
import {solid} from './collision.js';
import {STATIC_LIFT_PARTS} from './lifts.js';
import {stripProvisions,createProvisions} from './provisions.public.js';
import {createLifeSupportPipes} from './life-support-pipes.public.js';
import {stripPlayFurniture,createKittens} from './kittens.public.js';
import {prepareBlossomBed,createBlossomGarden} from './blossom.public.js';
import {createCatTree,createNosePark} from './cat-tree.public.js';
import {createKeelClub,inKeelHall} from './keel-club.public.js';
import {findRestSpots as keelRestSpots} from './rest.js';
import {prepareLoungeFalls,createLoungeFalls} from './lounge-falls.js';
import {createDiningRobots} from './dining-robots.public.js';
import {createHydrationNook} from './hydration-nook.public.js';
import {createCargoTrolley} from './cargo-trolley.public.js';
import {createWardTrolley} from './ward-trolley.js';
import {stripHold,createMazeHold} from './maze/hold.js';
import {stripCargoMaintenance,createMctBay} from './mct-bay.js';
import {dressFreightGate,createFreightGate} from './freight-gate.js';
import {dressSurgery} from './surgery.public.js';
import {createMudwater} from './mudwater.public.js';
import {dressImaging} from './imaging.js';
import {createJaguarGate} from './jaguar-gate.public.js';
import {createLoungeEntranceSigns} from './lounge-entrance-signs.public.js';
import {createArcade} from './arcade.public.js';
import {createVault} from './vault.js';
import {createVaultLift} from './vault-lift.js';
import {createStageLift} from './stage-lift.js';
import {placeAttendant,dressTheatre,createTheatreCast} from './theatre.public.js';
import {dressGamingLounge} from './gaming-lounge.public.js';
import {dressRecreationHall} from './recreation-hall.js';
import {createMissionHolo} from './mission-holo.public.js';
import {createSwordCase} from './sword-case.public.js';
import {createChinampa} from './chinampa.js';
import {stripBaggage,createBaggage} from './baggage.js';
// Room edits and proxy colliders must be identical in the page and the Node checker.
export async function prepareWalkWorld(ship,{into,exteriorPrepared=false,afterBase=null,afterRest=null,kit=null,anisotropy=1,still=false,urls={},hat=''}={}){
 const dropped=0,colliders=installPreparedColliders(into,ship.v2PreparedColliders);
 afterBase?.(colliders);
 // A turn between the page's own base work (its lifts, signs and guides) and the lounge: the two ran as one step.
 await yieldToPage();
 const restSpots=ship.v2PreparedRest,seats=ship.v2PreparedSeats.map(i=>restSpots[i]),lounge=createLounge(ship,colliders);afterRest?.({restSpots,seats,lounge});
 await yieldToPage();
 const booth=createSelfieBooth();colliders.addStatic(booth.group);
 await yieldToPage();
 const carpet=ship.root.getObjectByName('Activity_floor'),poolTable=carpet?createPoolTable(carpet):null;if(poolTable){colliders.addStatic(poolTable.group);mergeByMaterial(poolTable.group);}
 await yieldToPage();
 // The same hall's pinball machine at its end wall (pinball/machine.js): solid as one plain box.
 const pinball=createPinballMachine(ship);if(pinball)colliders.addStatic(pinball.solid,()=>true);
 await yieldToPage();
 // The Deck 16 theatre's concession stand (concession.js): solid too.
 const concession=createConcession(ship);if(concession)colliders.addStatic(concession);
 await yieldToPage();
 // The theatre's seats as drawn and its actors on the stage (theatre.js): the actors solid as plain boxes.
 const theatreCast=createTheatreCast(ship,kit,{hat});if(theatreCast)colliders.addStatic(theatreCast.solid,()=>true);
 await yieldToPage();
 // Refrigerated provisions' fridges, shelving and strip curtain (provisions.js): solid as plain boxes, the curtain not.
 const provisions=createProvisions(ship);if(provisions)colliders.addStatic(provisions.solid,()=>true);
 await yieldToPage();
 // Life-support control's colour-coded service pipework (life-support-pipes.js): its regulator boxes and supply
 // cabinets solid as plain boxes, the pipes overhead dressing.
 const pipework=createLifeSupportPipes(ship);if(pipework)colliders.addStatic(pipework.solid,()=>true);
 await yieldToPage();
 // Young explorers' kitten habitats (kittens.js): the climbing trees, step towers, toys and kittens solid as plain boxes.
 const kittens=createKittens(ship,kit);if(kittens)colliders.addStatic(kittens.solid,()=>true);
 await yieldToPage();
 // Communal dining's three serving robots (dining-robots.js): solid as plain boxes.
 const diningRobots=createDiningRobots(ship);if(diningRobots)colliders.addStatic(diningRobots.solid,()=>true);
 await yieldToPage();
 // The exercise studio's hydration and towel nook (hydration-nook.js): solid as one plain box.
 const hydration=createHydrationNook(ship);if(hydration)colliders.addStatic(hydration.solid,()=>true);
 await yieldToPage();
 // Container hold A's parked hand trolley (cargo-trolley.js): solid as one plain box, clear of the aisle.
 const trolley=createCargoTrolley(ship);if(trolley)colliders.addStatic(trolley.solid,()=>true);
 await yieldToPage();
 // The Medical ward's two-tier supply trolley stands outside the aisle line (ward-trolley.js).
 const wardTrolley=createWardTrolley(ship);if(wardTrolley)colliders.addStatic(wardTrolley.solid,()=>true);
 await yieldToPage();
 // Cargo maintenance's MCT charging and service bays (mct-bay.js): the vehicles, power units, tool trolley and lift
 // pump solid as plain boxes; the cables, signs and floor markings dressing.
 const mctBay=createMctBay(ship);if(mctBay)colliders.addStatic(mctBay.solid,()=>true);
 await yieldToPage();
 // The Container Maze in the same hold (maze/hold.js): its container walls and walk-through containers solid as plain
 // boxes, the red button's console too.
 const maze=createMazeHold(ship);if(maze)colliders.addStatic(maze.solid,()=>true);
 await yieldToPage();
 // The aft freight gate's iris, gantry, lanes and posters (freight-gate.js): its conveyors, transfer hatches and
 // barricades solid as plain boxes, the iris and lane paint flush, the claw overhead dressing. Its entrance door slides
 // as two movable colliders, opening for anyone near it.
 const freightGate=createFreightGate(ship,{still,colliders});if(freightGate)colliders.addStatic(freightGate.solid,()=>true);
 await yieldToPage();
 // The cherry blossom garden (blossom.js): its trunk, bridge and pond edges solid.
 const blossom=createBlossomGarden(ship);if(blossom)colliders.addStatic(blossom.solid,()=>true);
 await hallTurn();
 // The Great Cat Tree in the bow of the atrium (cat-tree.js): its island, trunk, ramp, platforms, bridges and guards solid.
 const catTree=createCatTree(ship);if(catTree)colliders.addStatic(catTree.solid,()=>true);
 await hallTurn();
 const nosePark=createNosePark(ship);if(nosePark)colliders.addStatic(nosePark.solid,()=>true);
 await hallTurn();
 // The Keel Club, the sports hall in the hull under Deck 1 (keel-club.js): its floors, terraces, stairs and bridges walkable, the rest solid.
 const keelClub=createKeelClub(ship);if(keelClub)colliders.addStatic(keelClub.solid,()=>true);
 await yieldToPage();
 // The Hydro-Nip Lounge's waterfall pond (lounge-falls.js): its rim, bed, causeway, landing and rope rails solid.
 const loungeFalls=createLoungeFalls(ship);if(loungeFalls)colliders.addStatic(loungeFalls.solid,()=>true);
 await yieldToPage();
 // The Hydro-Nip Lounge's promenade doorway as a jaguar's open mouth (jaguar-gate.js): the head's relief solid.
 const jaguarGate=createJaguarGate();colliders.addStatic(jaguarGate.solid,()=>true);
 await yieldToPage();
 // Lounge entrance signs and Deck 19's VIP runner: only its small stanchion proxies are solid.
 const entranceSigns=createLoungeEntranceSigns();colliders.addStatic(entranceSigns.solid,()=>true);
 await yieldToPage();
 // The arcade row on the Hydro-Nip Lounge's forward wall, Paws Off's treadmill at its far end (arcade.js): solid as plain
 // boxes.
 const arcadeRow=createArcade();if(arcadeRow)colliders.addStatic(arcadeRow.solid,()=>true);
 await yieldToPage();
 // Behind the arcade, the hidden clubhouse's walls and vault door frame (vault.js): solid as plain boxes, the way in
 // left open (the page makes the door itself solid).
 const vault=createVault(ship);colliders.addStatic(vault.solid,()=>true);
 await yieldToPage();
 const vaultLift=createVaultLift(colliders);colliders.addStatic(vaultLift.solid,()=>true);
 const stageLift=createStageLift(colliders);
 await yieldToPage();
 // Mission control's holographic table (mission-holo.js): its pedestal and top solid as a plain cylinder.
 const missionHolo=createMissionHolo(ship,{anisotropy,still});if(missionHolo)colliders.addStatic(missionHolo.solid,()=>true);
 await yieldToPage();
 // The Captain's office's gold sword case under its spotlight (sword-case.js): solid as a plain box.
 const swordCase=createSwordCase(ship);if(swordCase)colliders.addStatic(swordCase.solid,()=>true);
 await yieldToPage();
 // Hydroponic garden A's chinampa tank, its water plant and its two reading signs (chinampa.js): solid as plain boxes,
 // the hoses on the floor dressing.
 const chinampa=createChinampa(ship,{still});if(chinampa)colliders.addStatic(chinampa.solid,()=>true);
 await yieldToPage();
 const atmosphere=createAtmosphere(ship,{still});if(atmosphere)colliders.addStatic(atmosphere.solid,()=>true);
 const baggage=createBaggage(ship,{still});if(baggage)colliders.addStatic(baggage.solid,()=>true);
 await yieldToPage();
 // Mudwater Arena's turning hologram cards, brand art, game link and pack counter (mudwater.js), before the room is
 // merged; its corridor entrance (door surround and pack standee) solid as plain boxes.
 const mudwater=createMudwater(ship,{urls,anisotropy});if(mudwater)colliders.addStatic(mudwater.solid,()=>true);colliders.commit();
 // The Keel Club's seats and beds come from the club itself, not the bake, so a moved or reshaped lounger needs no rebake.
 if(keelClub){const live=keelRestSpots(keelClub.seats),keep=s=>!inKeelHall(s.point);
  for(let i=restSpots.length;i--;)if(!keep(restSpots[i]))restSpots.splice(i,1);
  for(let i=seats.length;i--;)if(!keep(seats[i]))seats.splice(i,1);
  restSpots.push(...live);seats.push(...solidSpots(live,colliders));}
 await yieldToPage();
 return {colliders,dropped,restSpots,seats,lounge,booth,poolTable,pinball,concession,theatreCast,provisions,pipework,kittens,diningRobots,hydration,trolley,wardTrolley,maze,mctBay,freightGate,blossom,catTree,nosePark,keelClub,loungeFalls,jaguarGate,entranceSigns,arcadeRow,vault,vaultLift,stageLift,missionHolo,swordCase,chinampa,baggage,atmosphere,mudwater};
}
