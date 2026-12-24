import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {restrictedAt} from '../src/walk/public-area.js';
import layout from '../src/plan/selected-layout.js';
import {contains} from '../src/plan/geometry-v2.js';
import {V2_PLACES} from '../src/v2/wayfinding.js';
import {plannedStanding} from '../src/v2/standing.js';
import {groupPlaces} from '../src/v2/wayfinding-data.js';
import {FAVOURITE_IDS, directoryPlaces, favourites} from '../src/v2/ship-favourites.js';

const places = directoryPlaces(layout, V2_PLACES, restrictedAt);
const picks = favourites(places);
assert.equal(new Set(FAVOURITE_IDS).size, 7);
assert.deepEqual(picks.map(p => p.id), FAVOURITE_IDS, 'Every favourite must resolve in Go to');
assert.deepEqual(picks.map(p => [p.name, p.deck]), [
  ['Hydro-Nip Lounge', 17], ['Open atrium', 6], ['Forward observation lounge', 17],
  ['Captain’s bridge', 20], ['Voyage library', 16], ['Mudwater Arena', 16], ['Keel Club', 1],
]);
const decks = groupPlaces(layout, places);
for (const p of picks) {
  assert.deepEqual(decks.flatMap(d => d.places.filter(q => q.id === p.id)), [p], p.id);
  assert.equal(favourites([p])[0], p, 'Search must reuse the actual landing for ' + p.id);
  assert.ok(Number.isFinite(p.yaw) && p.at.every(Number.isFinite), p.id);
  if (p.deck !== 20) assert.equal(V2_PLACES.find(q => q.id === p.id), p);
}

// The captain's office and the closed bridge are not destinations for this
// shortcut. The public approach is real circulation data and must stay public.
const door = picks[3];
const room = layout.rooms.find(r => r.id === 'd20-bridge-9');
const route = layout.circulation.corridors.find(c => c.id === room.door.corridor);
const [x, y, z] = door.at;
assert.equal(door.id, route.id);
assert.equal(route.access, 'public');
const view = JSON.parse(readFileSync(new URL('./walk-frame-views.json',import.meta.url),'utf8')).find(v => v.name === 'bridge-access');
assert.ok(door.at.every((v,i) => Math.abs(v-view.at[i]) < .001));
assert.equal(restrictedAt(door.at), null);
assert.equal(directoryPlaces(layout,V2_PLACES,()=>'crew'), V2_PLACES);
assert.equal(door.yaw, Math.atan2(room.door.center[0] - x, room.door.center[2] - z));
assert.equal(door.section, 'Highlights');
assert.ok(plannedStanding(layout, x, y, z));
assert.ok(!contains(room.polygon, [x, z]));
assert.ok(!layout.circulation.bridges.some(b => b.deck === door.deck && b.access === 'crew' && contains(b.polygon, [x, z])));
assert.ok(!places.some(p => p.room === room.id || p.id === room.id));
const blocked = {...layout, circulation: {corridors: [{...route, access: 'crew'}]}};
assert.ok(!directoryPlaces(blocked, V2_PLACES, restrictedAt).some(p => p.id === route.id));
console.log('Seven Favourites in visitor order. Six native destinations and the public view of the bridge door.');
