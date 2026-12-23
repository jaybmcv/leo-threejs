// Clear widths are measured between wall centrelines. Allow 350 mm for
// mouldings and returns beyond two 2.65 m passenger floor modules.
export const passageWidth=5.65;
// Fixed hull, transit cores, decks above and pod positions never move.
// The identifiers are the actual service rooms, in ship coordinates (m).
const rooms={
 'baggage-5':[-84.25,4,-39.75,38],
 'new-3':[-33,4,-16.6,16.3], 'new-5':[31,4,47.4,16.3],
 'new-6':[71,-18,87.4,-4], 'new-7':[111,11.8,127.4,23.3],
 '01':[90.7,29.1,142.3,49], '02':[-126.9,-29.72,-89.1,-5.1],
 '03':[90.7,-49,113,-24.4], '04':[-43.9,-19.3,5.9,-5.1],
 '05':[14.1,-19.3,63.9,-5.1], '07':[118.7,-54.8,142.3,-24.4],
 '09':[108,56.1,142.3,75.9], '10':[72.1,5.1,105.3,19.3],
 '11':[32.7,22,45.3,49], '12':[-111.9,5.1,-89.95,29.5],
 '13':[-25.3,-49,-12.7,-26.1], '14':[32.7,-49,45.3,-26.1],
 '15':[-80.9,-19.3,-52.1,-5.1], '16':[-40.3,43.7,-30.1,72.9],
 '17':[-84.25,43.7,-59.6,49], '18':[-80.9,-49,-70.7,-26.1],
 '19':[93.1,-18.7,114.4,-5.1], '20':[133.7,-75.9,142.3,-60.5],
 '21':[-10.9,5.1,5.9,19.3], '22':[120.1,-18.7,142.3,-9.1],
 '23':[-24.4,22,-16,49], '25':[133.1,13.6,142.3,23.3],
 '26':[14.1,5.1,25.3,19.3], '27':[53.1,5.1,63.9,16.3],
 '28':[-126.9,5.1,-118.1,29.5], '30':[-53.9,43.7,-47,55.3]
};
export function planOceanTerminal(layout){
 for(const r of layout.rooms){
  if(r.deck!==2)continue;
  if(r.id==='d02-new-5'||r.id==='d02-new-7')r.publicFront=true;
  const ext=rooms[r.id.replace(/^d02-(launch-d-)?/,'')];
  if(!ext)continue;
  const [l,b,h,t]=ext,x=(l+h)/2,z=(b+t)/2,w=h-l,d=t-b;
  const [nx,nz]=r.door.outward,door=r.door.center;
  const dx=x+nx*w/2-door[0],dz=z+nz*d/2-door[2];
  r.polygon=[[l,b],[h,b],[h,t],[l,t]];r.x=x;r.z=z;r.width=w;r.depth=d;r.area=w*d;
  r.center=[x,r.y,z];r.size=[w,r.height,d];r.frame={...r.frame,origin:r.center.slice()};
  r.door.center=[door[0]+dx,r.y,door[2]+dz];
  const route=layout.circulation.corridors.find(c=>c.id===r.door.corridor);
  if(route&&(dx||dz)){
   const [u,v]=route.points[0];
   route.points=[[u+dx,v+dz],nx?[u+dx,v]:[u,v+dz],...route.points]
    .filter(([a,b],i,p)=>!i||Math.hypot(a-p[i-1][0],b-p[i-1][1])>.001);
  }
 }
 // The north cross-passage lies between -16 and -7. Register the
 // marked street at the centre of this free span rather than on its edge.
 const cross=layout.circulation.corridors.find(c=>c.id==='d2-launch-d-street-2-1');
 if(cross&&cross.points[0][0]===-15){
  for(const ring of [cross.points,cross.polygon])for(const point of ring)point[0]+=3.5;
 }
 return layout;
}

