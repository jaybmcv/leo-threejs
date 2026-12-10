import {passageAxis} from '../plan/desktop-passage-plan.js';

// Native bench centrelines before the desktop passage inset. These are
// independent assemblies. The shelf, tools and board must translate with the
// cabinet rather than each following a different point on the wall falloff.
// Each entry gives the exhibit, long axis and occupied rows/columns.
const rows={
 'd04-launch-d-05':['circuit','z',[-3.9,1.9,7.7,13.5,19.3,25.1],[-49.3,-61.7,-67.9,-74.1]],
 'd04-launch-d-07':['drive','x',[-6.7,5.7,11.9,18.1,24.3],[59.1,64.9,70.7]],
 'd04-launch-d-09':['cartridge','z',[65.9,60.1,54.3,48.5,42.7,36.9],[-52.7]],
 'd04-launch-d-15':['reuse','x',[-12.7,-6.5,-.3,12.1,18.3,24.5],[11.1]],
 'd04-launch-d-16':['motor','z',[-117.1,-122.9],[-70.7,-64.5,-52.1,-45.9]],
 'd04-launch-d-18':['piston','x',[-73.3,-79.5,-91.9],[-47.1,-52.9]],
 'd04-launch-d-20':['pleats','x',[-105.7,-99.5,-93.3],[64.1,69.9]],
 'd05-launch-d-03':['wheel','x',[-107.7,-101.5,-95.3,-89.1,-82.9,-76.7],[11.1,16.9,22.7,28.5,34.3]],
 'd05-launch-d-12':['casters','x',[-12.7],[11.1,16.9,22.7,28.5,34.3]],
 'd05-launch-d-14':['grips','z',[-64.1,-69.9,-75.7,-81.5],[42.3]],
 'd05-launch-d-19':['optics','z',[125.9],[-29.7,-23.5,-17.3]],
 'd05-launch-d-24':['footrest','z',[-4.9],[-27.3,-33.5,-45.9,-52.1]],
 'd05-launch-d-31':['light','z',[60.1,65.9],[-8.3]]
};
export const benchType=id=>rows[id]?.[0];
export function benchPoint(r,x,z){
 const grid=rows[r.id];if(!grid)return;
 const [,axis,xs,zs]=grid,wide=axis==='x';
 const a=xs.find(q=>Math.abs(q-x)<(wide?.76:.46)),b=zs.find(q=>Math.abs(q-z)<(wide?.46:.76));
 if(a==null||b==null)return;
 function translate(n,offset,span){
  const lo=r.b[offset],hi=r.b[offset+1],l=r.cut[offset],h=r.cut[offset+1];
  const origin=passageAxis(n,lo,hi,l,h),pad=span?1.76:1.06;
  return Math.max(lo+l+pad,Math.min(hi-h-pad,origin))-n;
 }
 return [x+translate(a,0,wide),z+translate(b,2,!wide)];
}
