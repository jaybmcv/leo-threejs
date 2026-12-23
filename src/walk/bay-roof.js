import {rgb} from '../album.js';

// One entry per staggered feed. The bow extension cuts station 82
// and introduces a shorter last row at 84. The liner emitter, including
// the upper hull polygons, is the independent reference in the check.
// i, first socket, last socket, first and last rail joint in ceiling bays.
export const feeds=[
 [68,0,32,-1,33],[70,-1,31,-1,33],[72,0,32,-1,33],
 [74,-1,31,0,33],[76,0,32,0,33],[78,1,31,0,32],
 [80,2,30,1,32],[84,2,28]
];
export const stationZ=j=>-75.3425106+j*4.65;
export const stationX=i=>-141+i*4.285;

// Carry the profile of the native steel light surrounds into the
// liner. Transverse folds meet every other aperture. The last few
// sockets in the bow are direct mounts with no feed in the room.
const bays=Array.from({length:9},(_,i)=>feeds.find(f=>f[0]===68+i*2));
const limits=bays.map(f=>{
 const [,low,high,start,end]=f||[0,2,0];
 return 'vec4('+[low,high,start??2,end??0].map(v=>v+'.').join(',')+')';
});
export const boardingRoof=`
vec3 boardingRoof(vec3 p){
 // The carrier steps in below the edge of each opal. Follow the
 // actual ray up to the common skin, so the steps don't break a line.
 vec2 q=p.xz+(p.xz-cameraPosition.xz)*((-28.557-p.y)/max(.38,p.y-cameraPosition.y));
 vec2 vx=dFdx(q),vy=dFdy(q);
 float width=max(.0001,length(vec2(vx.x,vy.x)));
 vec3 stock=mix(${rgb('mist')},${rgb('paper')},.27);
 vec3 web=mix(${rgb('seaSalt')},${rgb('sky')},.23);
 const vec4 spans[9]=vec4[9](${limits.join(',')});
 float n=clamp(floor((q.x-${stationX(68).toFixed(4)})/8.57),0.,8.);
 vec4 range=spans[int(n)];
 float x=q.x-${stationX(69).toFixed(4)}-n*8.57;
 float t=(q.y+${(-stationZ(0)).toFixed(6)})/4.65;
 float j=range.x+2.*floor((t-.5-range.x)*.5+.5);
 float z=(t-j-.5)*4.65;
 bool feed=t>=range.z&&t<=range.w;
 bool seat=j>=range.x&&j<=range.y;
 // A clipped rectangular bezel fits the shape of the opal.
 vec2 local=vec2(x+2.1425,z);
 vec2 gate=abs(local)-vec2(1.54,.926);
 float side=max(gate.x,gate.y),corner=gate.x+gate.y+.345;
 vec2 axis=corner>side?vec2(1.):gate.x>gate.y?vec2(1.,0.):vec2(0.,1.);
 axis*=sign(local);
 float toe=max(corner,side);
 // A bell mouth from the cable shoe to the edge of the lamp.
 float end=max(-.97-x,x),splay=abs(z)-.71*x-1.33;
 float flare=max(end,splay);
 if(feed&&flare<toe){
  toe=flare;
  axis=end>splay?vec2(1.,0.):vec2(-.71,sign(z));
 }
 float fillet=max(.0001,length(vec2(dot(axis,vx),dot(axis,vy))));
 float joint=min(feed?(abs(x)-.41)/width:10.,seat?toe/fillet:10.);
 vec3 paint=mix(stock,web,clamp(.5-joint,0.,1.));
 float land=feed?clamp(.5+(.317-abs(x))/width,0.,1.):0.;
 paint=mix(paint,${rgb('sand')},land);
 float pen=ruling(joint,1.,1.1)*(1.-smoothstep(12.,43.,length(p-cameraPosition)));
 return mix(paint,${rgb('key')},pen);
}
`;
