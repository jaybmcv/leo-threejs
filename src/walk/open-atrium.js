// The prepared facade controls visibility and remains
// the sole owner of the slab, guard, glass, walking and landing geometries.
import * as T from 'three';
import {paint} from '../album.js';
import {buildInTurns} from '../v2/yield-to-page.js';
import {phase6Programme} from '../v2/phase6-programme.js';
import {fitPhoneAvenue} from './ship-garden-finish.js';
import {plantBorders,lightTrees} from './atrium-borders.js';
import {furnishArcade} from './atrium-market.js';
import {meadow} from './atrium-meadow.js';
import {brasserie} from './atrium-brasserie.js';
import {cascadeGarden} from './atrium-cascade.js';
import {winterCourt} from './atrium-winter.js';
import {liftCourt} from './atrium-lifts.js';
import {theatre} from './atrium-theatre.js';
import {skyBridges,crossings} from './atrium-crossings.js';
import {fitTerraces} from './atrium-terraces.js';
import {saveSignFaces} from './nameplates.js';
import {concierge,nameBoards} from './atrium-concierge.js';
import {fitCourt} from './atrium-court.js';
import {illuminatePaving,lawnCoverage} from './atrium-paving.js';
import {galleryEdges,roofBows} from './atrium-cornice.js';
import {lightGalleries,velvetReturn} from './atrium-light.js';
import {jasmineMaterial} from './atrium-jasmine.js';

export function finishOpenAtrium(scene,layout,winter=false,turn=null,{compact=false}={}){
 return buildInTurns(buildPromenade(scene,layout,winter,compact),turn);
}

// The live walk still owns the early hall while the full facade assembles.
// A planter, a table group or a lighting receiver always finishes before
// the next turn. The clock and visibility callbacks are published last.
function* buildPromenade(scene,layout,winter,compact){
 const facade=scene.getObjectByName('V2_atrium_facade_gated');
 if(!facade)return;
 const root=new T.Group(),night={value:0};
 root.name='Atrium / Grand Promenade';root.userData={noCollide:true,renderOnly:true};
 const edges=galleryEdges(layout,night,compact),roof=roofBows(layout,night,compact),bridges=crossings(layout);
 root.add(edges,roof);facade.add(root);
 const report={levels:edges.userData.levels,arches:roof.userData.bows,profileTriangles:edges.geometry.index.count/3};
 yield;
 const plan=phase6Programme(layout,{atriumOnly:true}).parts.filter(p=>p.deck===6&&p.room.startsWith('atrium6-')&&!(winter&&p.winterPlaza));
 yield;
 // Phones already carry the market, theatre and gardens. Fit the roof,
 // gallery returns and receivers to that geometry, without the second
 // layer of close props or the desktop opening and corridor refits.
 const hotDrinks=[];
 const boards=plan.filter(p=>p.part==='sign'&&/^atrium6-(lobby|park|lake|stage)$/.test(p.room));
 if(!compact){
  report.theatre=theatre(root,layout.decks[5].y,night);
  report.crossings=skyBridges(root,layout,night,bridges);
  report.fir=winter?winterCourt(scene,root,layout.decks[5].y,night):0;
  report.liftBays=liftCourt(root,layout,night);
  report.trees=lightTrees(scene,night);
  yield;
  report.flowers=plantBorders(root,plan,night,facade,layout.decks[5].y);
  const blooms=root.getObjectByName('Atrium / hostas, azaleas and hydrangeas')?.material;
  report.concierge=concierge(root,plan,layout.decks[5].y,night,blooms);
  saveSignFaces(scene,boards);
  yield;
  report.dining=brasserie(root,plan,night);
  report.meadow=meadow(root,facade,plan,layout.decks[5].y,night,blooms);
  yield;
  report.market=furnishArcade(root,facade,plan,night,hotDrinks);
  yield;
  report.terraces=fitTerraces(root,plan,layout.decks[5],night);
  yield;
  report.court=fitCourt(root,layout.decks[5],plan,night);
 }
 lawnCoverage(scene.getObjectByName('Voyager_lawn_blades'));
 yield;
 report.receivers=illuminatePaving(facade,layout.decks[5],plan,night,roof.userData.clock,
  {opal:roof.userData.opal,bridges,wings:layout.cabins,gallery:layout.decks[9].y});
 yield;
 const glass=lightGalleries(facade,layout,night,compact);
 report.glazing=glass.stats;
 report.velvet=velvetReturn(scene,layout);
 if(!compact)yield;
 else{
  report.avenue=yield* fitPhoneAvenue(scene,facade,root,plan,night,layout.decks[5].y);
  yield;
  nameBoards(root,null,boards);
  saveSignFaces(scene,boards);
  // The tree silhouettes are in plazaLightField, on the paving itself.
  const dapple=facade.getObjectByName('P6_atrium_tree_shade');
  if(dapple&&report.receivers)dapple.material.visible=false;
 }
 if(!compact||scene.userData.shipGardenFinish?.report?.cascadeFaces){
  const jasmine=jasmineMaterial(night,compact);
  yield;
  report.outcrop=cascadeGarden(scene,root,layout.decks[5].y,jasmine,night,compact);
 }
 report.trails=scene.userData.shipGardenFinish?.report?.instances.terraceReplacements??0;
 scene.userData.atriumFinish=report;
 // On the shorter sight lines the fog fills the centre of the avenue.
 // The mood pass resets the colour each frame. Ease from that fresh colour
 // to the skylight's blue as darkness falls, leaving the cull planes alone.
 // Below the upper galleries the shade belongs to the avenue.
 // Up by the roof it takes the skylight's colour. Follow the visitor
 // smoothly between decks, including in a lift.
 const dusk=new T.Color(paint.atriumHaze),sky=new T.Color(paint.sky),mist=dusk.clone();
 const shadeY=layout.decks[9].y,skyY=layout.decks[18].y;
 function update(n,inside=0,y=shadeY){
  night.value=n;
  if(inside>0&&n>0&&scene.fog){
   mist.lerpColors(dusk,sky,T.MathUtils.smoothstep(y,shadeY,skyY));
   scene.fog.color.lerp(mist,inside*n);
  }
 }
 return {shadeWindows:glass.shadeWindows,update,report,hotDrinks,plan:glass.plan};
}
