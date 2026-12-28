import assert from 'node:assert/strict';
import {describeV2} from '../src/v2/wayfinding-data.js';

// Trimmed walk layout. The outboard hull is separate from the walking plan,
// the inboard overlap is a corridor and the next room has a different name.
function checkWindowRow(){
 const deck={number:8,name:'Neighborhood 03',y:-11.7},id='nose-commons-03',name='The Colour Works · bow café';
 const rect=(a,b,h)=>[[a,-h],[b,-h],[b,h],[a,h]];
 const cafe={id,name,kind:'cafe',y:deck.y,height:3.5,deck:8,polygon:rect(229.5,247.5,6),hullEnvelopes:[id]};
 const bay={id,kind:'room',deck:8,ownerId:id,polygon:[[238,-9],[254,-12],[256,0],[254,12],[238,9]]};
 const layout={decks:[deck],rooms:[cafe],shuttles:[],hullPrototypes:{prototypes:[bay]}};
 const place=(x,z,h=0)=>describeV2(layout,{x,y:deck.y+h,z});
 const inRoom='Deck 8 · '+name,outside='Deck 8 · '+deck.name;
 assert.equal(place(237,0),inRoom);
 assert.equal(place(241,7),outside,'Corridor inside hull chart');
 assert.equal(place(247.5,0),inRoom,'No gap at the join');
 assert.equal(place(251.18,.32),inRoom,'Walk to window');
 assert.equal(place(252.43,0,.57),inRoom,'Sit at window');
 assert.equal(place(255,10),outside,'Beyond curve');
 assert.equal(place(250,0,3.4),outside,'Above room');
 layout.fixedRooms=[{id:'next',y:deck.y,height:3.5,name:'Other room',polygon:rect(249,250.5,1)}];
 assert.equal(place(250,0),'Deck 8 · Other room','Walking plan wins');
 layout.fixedRooms=[];
 for(const change of [{ownerId:'other'},{deck:9},{id:'unlinked'},{kind:'cabin'}]){
  layout.hullPrototypes.prototypes=[{...bay,...change}];
  assert.equal(place(250,0),outside);
 }
 delete layout.hullPrototypes;
 assert.equal(place(250,0),outside);
}
checkWindowRow();
console.log('The Colour Works · place name through the bow window seats OK');
