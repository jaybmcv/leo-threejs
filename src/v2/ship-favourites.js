// Page shortcuts resolve against the visitor's own catalogue. No separate
// landing coordinates, phone data, player preferences or map markers.
const BRIDGE_DOOR = 'd20-bridge-9-door-approach';
export const FAVOURITE_IDS = Object.freeze([
  'hydro-nip', 'atrium-floor', 'observation-lounge', BRIDGE_DOOR,
  'd16-library-2', 'd16-arena-1', 'keel-club',
]);

// The command room is closed to public Go to. Use the existing public
// bridge-access view, one door width back from the public corridor turn.
// Fail closed if that route ceases to be public. The same entry is listed
// in Deck 20 Highlights. Don't change PLACES, which also drives the maps.
export function directoryPlaces(layout, places, restrictedAt) {
  const route = layout.circulation.corridors.find(c => c.id === BRIDGE_DOOR);
  if (route?.access !== 'public' || places.some(p => p.id === BRIDGE_DOOR)) return places;
  const room = layout.rooms.find(r => r.id === route.owner && r.door?.corridor === route.id);
  if (!room || room.deck !== route.deck || !route.points?.[1]) return places;
  const {center, outward, width} = room.door;
  const [x, z] = route.points[1].map((v, i) => v + outward[i] * width);
  const at = [x, center[1], z];
  if (restrictedAt(at)) return places;
  const door = {
    id: route.id, name: room.name, deck: room.deck, section: 'Highlights',
    detail: 'Deck ' + room.deck + ' · Outside crew door', shortcutNote: 'Outside crew door',
    at, yaw: Math.atan2(center[0] - x, center[2] - z), lv: 2, resolved: true,
  };
  const i = places.findIndex(p => p.deck === room.deck);
  return i < 0 ? places : [...places.slice(0, i), door, ...places.slice(i)];
}

export function favourites(places) {
  return FAVOURITE_IDS.map(id => places.find(p => p.id === id)).filter(Boolean);
}
