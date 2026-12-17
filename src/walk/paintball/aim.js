import {bodyHeight} from './rules.js';

// Match the ellipsoid in rules.js playerHit. Pick depth along the camera ray
// without steering towards the centre of a body or past a nearer wall.
export function crosshairPoint(ray,range,players,lookup,target){
 const {origin:o,direction:d}=ray;
 let nearest=range,depth=range;
 for(const {id} of players){
  const player=lookup(id);
  if(!player?.cur)continue;
  const {x,y,z}=player.cur,h=bodyHeight(player.tgt??{});
  const rx=(o.x-x)/.42,ry=(o.y-y-h*.51)/(h*.5),rz=(o.z-z)/.42;
  const dx=d.x/.42,dy=d.y/(h*.5),dz=d.z/.42;
  const a=dx*dx+dy*dy+dz*dz,b=rx*dx+ry*dy+rz*dz,c=rx*rx+ry*ry+rz*rz-1;
  const disc=b*b-a*c;
  if(disc<0||b>=0)continue;
  const entry=(-b-Math.sqrt(disc))/a;
  if(entry<0||entry>=nearest)continue;
  nearest=entry;
  // Aim inside the hit volume, so time-stepping the arc still registers a tag.
  depth=Math.min(range,-b/a);
 }
 return ray.at(depth,target);
}
