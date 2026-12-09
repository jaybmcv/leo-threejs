import plan from './desktop-passage-data.json' with {type:'json'};
export const CLUB_FRONT=plan.rooms.find(r=>r.id==='commons-1').cut[1],CLUB_BACK=plan.rooms.find(r=>r.id==='commons-3').cut[0];
let active=false;const hooks=new Set();
export const clubhouseRefitted=()=>active;
export function onDesktopClubhouse(fn){hooks.add(fn);if(active)fn();}
export function activateDesktopClubhouse(){if(active)return;active=true;for(const fn of hooks)fn();}
