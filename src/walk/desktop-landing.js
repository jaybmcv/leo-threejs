import {onDesktopClubhouse} from '../plan/clubhouse-passage.js';

// The room refit is applied only to a prepared desktop scene. Keep the shared
// landing rules intact and exclude the extra space inside the moved returns
// from both immediate landings and the search for a nearby standable point.
export function desktopLanding(area){
 let zones=area.ZONES;
 onDesktopClubhouse(()=>{
  const extension=area.restrictedZones().filter(z=>z.name==='clubhouse');
  zones=area.ZONES.concat(extension);
 });
 return {
  restrictedAt:p=>area.restrictedAt(p,zones),
  publicStand:(p,options)=>area.publicStand(p,{...options,zones})
 };
}
