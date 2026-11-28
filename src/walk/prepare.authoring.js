import {stripAtmosphere,createAtmosphere} from './atmosphere.js';
import {feature} from '../v2/feature-owner.js';
import {checkpointPreparedWalk} from '../v2/prepared-authoring.authoring.js';
import {finishLaunchBGeometry} from '../v2/launch-b-geometry.authoring.js';
import layout from '../plan/selected-layout.js';
import {prepareClubhouseAccess} from '../v2/clubhouse-access.js';
import {prepareV2LoungeFalls} from '../v2/lounge-falls-fit.js';
import {patchDepth} from '../v2/patch-sampler.js';
import {findRestSpots,solidSpots} from '../v2/rest.authoring.js';
import {createLounge} from './lounge.authoring.js';
import {createConcession} from './concession.authoring.js';
import {createSelfieBooth} from './selfie.authoring.js';
import {createPoolTable} from './pool/table.authoring.js';
import {mergeByMaterial} from './merge-by-material.js';
import {createPinballMachine} from './pinball/machine.js';
import {buildColliders,prepareExteriorForWalking} from '../v2/world.authoring.js';
import {resolveRoomFrames} from '../plan/rooms.js';
import {solid} from './collision.authoring.js';
import {STATIC_LIFT_PARTS} from './lifts.authoring.js';
import {stripProvisions,createProvisions} from './provisions.authoring.js';
import {createLifeSupportPipes} from './life-support-pipes.authoring.js';
import {stripPlayFurniture,createKittens} from './kittens.authoring.js';
import {prepareBlossomBed,createBlossomGarden} from './blossom.authoring.js';
import {createCatTree,createNosePark} from './cat-tree.authoring.js';
import {createKeelClub} from './keel-club.authoring.js';
import {findRestSpots as treeRestSpots} from './rest.js';
import {prepareLoungeFalls,createLoungeFalls} from './lounge-falls.js';
import {createDiningRobots} from './dining-robots.authoring.js';
import {createHydrationNook} from './hydration-nook.authoring.js';
import {createCargoTrolley} from './cargo-trolley.authoring.js';
import {createWardTrolley} from './ward-trolley.js';
import {stripHold,createMazeHold} from './maze/hold.js';
import {stripCargoMaintenance,createMctBay} from './mct-bay.js';
import {dressFreightGate,createFreightGate} from './freight-gate.js';
import {dressSurgery} from './surgery.authoring.js';
import {createMudwater} from './mudwater.authoring.js';
import {dressImaging} from './imaging.js';
import {createJaguarGate} from './jaguar-gate.authoring.js';
import {createLoungeEntranceSigns} from './lounge-entrance-signs.authoring.js';
import {createArcade} from './arcade.authoring.js';
import {createVault} from './vault.authoring.js';
import {prepareVaultLift,createVaultLift} from './vault-lift.authoring.js';
import {createStageLift} from './stage-lift.js';
import {placeAttendant,dressTheatre,createTheatreCast} from './theatre.authoring.js';
import {dressGamingLounge} from './gaming-lounge.authoring.js';
import {dressRecreationHall} from './recreation-hall.js';
import {createMissionHolo} from './mission-holo.authoring.js';
import {createSwordCase} from './sword-case.authoring.js';
import {createChinampa} from './chinampa.js';
import {stripBaggage,createBaggage} from './baggage.js';
// Room edits and proxy colliders must be identical in the page and the Node checker.
export function prepareWalkWorld(ship,{into,exteriorPrepared=false,afterBase=null,afterRest=null,kit=null,anisotropy=1,still=false,urls={},hat=''}={}){
 const dropped=exteriorPrepared?0:prepareExteriorForWalking(ship);
 // Refrigerated provisions loses its shared locker cabinets before the colliders see them (provisions.js).
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"stripProvisions(ship);"});
 stripProvisions(ship);
 // Baggage reclaim's straight belts and counter give way to four corner carousels (baggage.js).
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"stripBaggage(ship);"});
 stripBaggage(ship);
 stripAtmosphere(ship);
 // Container hold A loses its container stacks and aisle lines for the Container Maze (maze/hold.js).
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"stripHold(ship);"});
 stripHold(ship);
 // Cargo maintenance loses its repair benches to the MCT charging and service bays (mct-bay.js).
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"stripCargoMaintenance(ship);"});
 stripCargoMaintenance(ship);
 // The Deck 17 commons' aft planter loses its green tree and shrubs for the cherry blossom garden, and a corner for its
 // pond, and gains the bench under the tree (blossom.js).
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"prepareBlossomBed(ship);"});
 prepareBlossomBed(ship);
 // The Hydro-Nip Lounge's kitchen island and its chairs give way to the waterfall pond, and the bench behind the falls
 // joins the lounge (lounge-falls.js).
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"prepareLoungeFalls(ship);"});
 prepareLoungeFalls(ship);
 // The theatre's attendant moves behind the concession counter (theatre.js) before the walls are fitted.
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"placeAttendant(ship);"});
 placeAttendant(ship);
 // Its old chairs give way to rows of cinema seats (theatre.js), solid and sittable.
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"dressTheatre(ship);"});
 dressTheatre(ship);
 // The Deck 16 training room's briefing furniture gives way to the gaming lounge's (gaming-lounge.js), solid and sittable.
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"dressGamingLounge(ship);"});
 dressGamingLounge(ship);
 // Recreation hall gains table games and TV couches before collision and sitting spots are gathered.
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"dressRecreationHall(ship);"});
 dressRecreationHall(ship);
 // Young explorers' green play furniture gives way to the kitten habitats (kittens.js).
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"stripPlayFurniture(ship);"});
 stripPlayFurniture(ship);
 // The Deck 5 surgical suite's beds give way to sculpted medical beds (surgery.js), solid and lie-on-able.
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"dressSurgery(ship);"});
 dressSurgery(ship);
 // Deck 5's Diagnostics & imaging: sculpted scanners and glass dividers in place of its rings, benches and
 // partitions (imaging.js), solid, the beds lie-on-able.
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"dressImaging(ship);"});
 dressImaging(ship);
 // Deck 1's aft spares room gains the freight gate's logistics console and its chair (freight-gate.js), solid and sittable.
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"dressFreightGate(ship);"});
 dressFreightGate(ship);
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"resolveRoomFrames(ship.root);finishLaunchBGeometry(ship,layout);prepareV2LoungeFalls(ship,()=>createLoungeFalls(ship),patchDepth);"});
 resolveRoomFrames(ship.root);finishLaunchBGeometry(ship,layout);prepareV2LoungeFalls(ship,()=>createLoungeFalls(ship),patchDepth);
 globalThis.__leoAuthoringWork?.("prepare-step",{step:"prepareVaultLift(ship);"});
 prepareVaultLift(ship);
 const accessLift=createVaultLift({addMover(){return{place(){}}}});prepareClubhouseAccess(ship,accessLift);
 const colliders=buildColliders(ship,{extra:[ship.exterior],filter:o=>solid(o)&&!STATIC_LIFT_PARTS.test(o.name),...(into?{into}:{})});
 afterBase?.(colliders);checkpointPreparedWalk(ship);
 const restSpots=findRestSpots(ship.inside),seats=solidSpots(restSpots,colliders),lounge=createLounge(ship,colliders);afterRest?.({restSpots,seats,lounge});
 const booth=createSelfieBooth();colliders.addStatic(booth.group);
 const carpet=ship.root.getObjectByName('Activity_floor'),poolTable=carpet?createPoolTable(carpet):null;if(poolTable){colliders.addStatic(poolTable.group);mergeByMaterial(poolTable.group);}
 // The same hall's pinball machine at its end wall (pinball/machine.js): solid as one plain box.
 const pinball=feature('pinball/machine',ship,()=>createPinballMachine(ship));if(pinball)colliders.addStatic(pinball.solid,()=>true);
 // The Deck 16 theatre's concession stand (concession.js): solid too.
 const concession=feature('concession',ship,()=>createConcession(ship));if(concession)colliders.addStatic(concession);
 // The theatre's seats as drawn and its actors on the stage (theatre.js): the actors solid as plain boxes.
 const theatreCast=feature('theatre',ship,()=>createTheatreCast(ship,kit,{hat}));if(theatreCast)colliders.addStatic(theatreCast.solid,()=>true);
 // Refrigerated provisions' fridges, shelving and strip curtain (provisions.js): solid as plain boxes, the curtain not.
 const provisions=feature('provisions',ship,()=>createProvisions(ship));if(provisions)colliders.addStatic(provisions.solid,()=>true);
 // Life-support control's colour-coded service pipework (life-support-pipes.js): its regulator boxes and supply
 // cabinets solid as plain boxes, the pipes overhead dressing.
 const pipework=feature('life-support-pipes',ship,()=>createLifeSupportPipes(ship));if(pipework)colliders.addStatic(pipework.solid,()=>true);
 // Young explorers' kitten habitats (kittens.js): the climbing trees, step towers, toys and kittens solid as plain boxes.
 const kittens=feature('kittens',ship,()=>createKittens(ship,kit));if(kittens)colliders.addStatic(kittens.solid,()=>true);
 // Communal dining's three serving robots (dining-robots.js): solid as plain boxes.
 const diningRobots=feature('dining-robots',ship,()=>createDiningRobots(ship));if(diningRobots)colliders.addStatic(diningRobots.solid,()=>true);
 // The exercise studio's hydration and towel nook (hydration-nook.js): solid as one plain box.
 const hydration=feature('hydration-nook',ship,()=>createHydrationNook(ship));if(hydration)colliders.addStatic(hydration.solid,()=>true);
 // Container hold A's parked hand trolley (cargo-trolley.js): solid as one plain box, clear of the aisle.
 const trolley=feature('cargo-trolley',ship,()=>createCargoTrolley(ship));if(trolley)colliders.addStatic(trolley.solid,()=>true);
 // The Medical ward's two-tier supply trolley stands outside the aisle line (ward-trolley.js).
 const wardTrolley=feature('ward-trolley',ship,()=>createWardTrolley(ship));if(wardTrolley)colliders.addStatic(wardTrolley.solid,()=>true);
 // Cargo maintenance's MCT charging and service bays (mct-bay.js): the vehicles, power units, tool trolley and lift
 // pump solid as plain boxes; the cables, signs and floor markings dressing.
 const mctBay=feature('mct-bay',ship,()=>createMctBay(ship));if(mctBay)colliders.addStatic(mctBay.solid,()=>true);
 // The Container Maze in the same hold (maze/hold.js): its container walls and walk-through containers solid as plain
 // boxes, the red button's console too.
 const maze=feature('maze/hold',ship,()=>createMazeHold(ship));if(maze)colliders.addStatic(maze.solid,()=>true);
 // The aft freight gate's iris, gantry, lanes and posters (freight-gate.js): its conveyors, transfer hatches and
 // barricades solid as plain boxes, the iris and lane paint flush, the claw overhead dressing. Its entrance door slides
 // as two movable colliders, opening for anyone near it.
 const freightGate=createFreightGate(ship,{still,colliders});if(freightGate)colliders.addStatic(freightGate.solid,()=>true);
 // The cherry blossom garden (blossom.js): its trunk, bridge and pond edges solid.
 const blossom=feature('blossom',ship,()=>createBlossomGarden(ship));if(blossom)colliders.addStatic(blossom.solid,()=>true);
 // The Great Cat Tree in the bow of the atrium (cat-tree.js): its island, trunk, ramp, platforms, bridges and guards solid.
 const catTree=feature('cat-tree',ship,()=>createCatTree(ship));if(catTree)colliders.addStatic(catTree.solid,()=>true);
 // The Toybox Park on the nose floor round the tree (cat-tree.js): its paths' bridge, hillocks and cushions walkable, the rest solid.
 const nosePark=feature('nose-park',ship,()=>createNosePark(ship));if(nosePark)colliders.addStatic(nosePark.solid,()=>true);
 // The Keel Club, the sports hall in the hull under Deck 1 (keel-club.js): its floors, terraces, stairs and bridges walkable, the rest solid.
 const keelClub=feature('keel-club',ship,()=>createKeelClub(ship));if(keelClub)colliders.addStatic(keelClub.solid,()=>true);
 // The Hydro-Nip Lounge's waterfall pond (lounge-falls.js): its rim, bed, causeway, landing and rope rails solid.
 const loungeFalls=createLoungeFalls(ship);if(loungeFalls)colliders.addStatic(loungeFalls.solid,()=>true);
 // The Hydro-Nip Lounge's promenade doorway as a jaguar's open mouth (jaguar-gate.js): the head's relief solid.
 const jaguarGate=feature('jaguar-gate',ship,()=>createJaguarGate());colliders.addStatic(jaguarGate.solid,()=>true);
 // Lounge entrance signs and Deck 19's VIP runner: only its small stanchion proxies are solid.
 const entranceSigns=feature('lounge-entrance-signs',ship,()=>createLoungeEntranceSigns());colliders.addStatic(entranceSigns.solid,()=>true);
 // The arcade row on the Hydro-Nip Lounge's forward wall, Paws Off's treadmill at its far end (arcade.js): solid as plain
 // boxes.
 const arcadeRow=feature('arcade',ship,()=>createArcade());if(arcadeRow)colliders.addStatic(arcadeRow.solid,()=>true);
 // Behind the arcade, the hidden clubhouse's walls and vault door frame (vault.js): solid as plain boxes, the way in
 // left open (the page makes the door itself solid).
 const vault=feature('vault',ship,()=>createVault(ship));colliders.addStatic(vault.solid,()=>true);
 const vaultLift=createVaultLift(colliders);colliders.addStatic(vaultLift.solid,()=>true);
 const stageLift=createStageLift(colliders);
 // Mission control's holographic table (mission-holo.js): its pedestal and top solid as a plain cylinder.
 const missionHolo=feature('mission-holo',ship,()=>createMissionHolo(ship,{anisotropy,still}));if(missionHolo)colliders.addStatic(missionHolo.solid,()=>true);
 // The Captain's office's gold sword case under its spotlight (sword-case.js): solid as a plain box.
 const swordCase=feature('sword-case',ship,()=>createSwordCase(ship));if(swordCase)colliders.addStatic(swordCase.solid,()=>true);
 // Hydroponic garden A's chinampa tank, its water plant and its two reading signs (chinampa.js): solid as plain boxes,
 // the hoses on the floor dressing.
 const chinampa=feature('chinampa',ship,()=>createChinampa(ship,{still}));if(chinampa)colliders.addStatic(chinampa.solid,()=>true);
 const atmosphere=feature('atmosphere',ship,()=>createAtmosphere(ship,{still}));if(atmosphere)colliders.addStatic(atmosphere.solid,()=>true);
 const baggage=feature('baggage',ship,()=>createBaggage(ship,{still}));if(baggage)colliders.addStatic(baggage.solid,()=>true);
 // Mudwater Arena's turning hologram cards, brand art, game link and pack counter (mudwater.js), before the room is
 // merged; its corridor entrance (door surround and pack standee) solid as plain boxes.
 const mudwater=feature('mudwater',ship,()=>createMudwater(ship,{urls,anisotropy}));if(mudwater)colliders.addStatic(mudwater.solid,()=>true);colliders.commit();
 if(catTree){const spots=treeRestSpots(catTree.seats);restSpots.push(...spots);seats.push(...solidSpots(spots,colliders));}
 if(nosePark){const spots=treeRestSpots(nosePark.seats);restSpots.push(...spots);seats.push(...solidSpots(spots,colliders));}
 if(keelClub){const spots=treeRestSpots(keelClub.seats);restSpots.push(...spots);seats.push(...solidSpots(spots,colliders));}
 return {colliders,dropped,restSpots,seats,lounge,booth,poolTable,pinball,concession,theatreCast,provisions,pipework,kittens,diningRobots,hydration,trolley,wardTrolley,maze,mctBay,freightGate,blossom,catTree,nosePark,keelClub,loungeFalls,jaguarGate,entranceSigns,arcadeRow,vault,vaultLift,stageLift,missionHolo,swordCase,chinampa,baggage,atmosphere,mudwater};
}
