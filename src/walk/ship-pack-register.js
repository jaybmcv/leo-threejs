// Origins in the prepared layout. Preserve the 1.24 m centre distance between
// each pair of boxes wherever the corridor refit cuts into the loading bay.
const areas={
 'd03-launch-d-01':[[89.3,95.5,101.7,107.9,114.1,120.3,126.5,132.7,138.9],[17.1,22.9,28.7,34.5,40.3]],
 'd03-launch-d-04':[[-107.7,-101.5,-89.1,-82.9],[11.1,16.9,22.7,28.5]],
 'd03-launch-d-11':[[7.3,13.5,19.7,32.1,38.3,44.5],[47.1]],
 'd03-launch-d-16':[[-64.1,-69.9,-75.7,-81.5],[42.3]],
 'd03-launch-d-22':[[22.5],[63.1,68.9,74.7]],
 'd03-launch-d-26':[[75.3],[11.1,16.9]]
};
export const packRoom=id=>areas[id]!==undefined;
export const emptyStore=id=>id==='d03-launch-d-11'||id==='d03-launch-d-22';
export function packPoint(r,x,z){
 if(r.id==='d03-launch-d-12'&&z>-34)return [x,z];
 const grid=areas[r.id];if(!grid)return;
 const turn=r.id==='d03-launch-d-16',a=grid[0].find(q=>Math.abs(x-q)<(turn?1.45:.751)),
 b=grid[1].find(q=>Math.abs(z-q)<(turn?.751:1.45));
 if(a==null||b==null)return;
 const [l,h,f,k]=r.b,[u,v,w,t]=r.cut,dx=turn?1.87:2.158,dz=turn?2.158:1.87;
 return [x+Math.max(l+u+dx,Math.min(h-v-dx,a))-a,z+Math.max(f+w+dz,Math.min(k-t-dz,b))-b];
}
