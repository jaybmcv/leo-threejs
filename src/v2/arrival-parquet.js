import {nativePart,stamp} from './arrival-native-panels.js';
import {section,base,K} from './liner-kit/bridge/surface-kit.mjs';
const mod=(a,b)=>(a%b+b)%b;
function mask(points){return {x:points.map(p=>p[0]),z:points.map(p=>p[1]),sides:points.map(([x,z],i)=>{const [X,Z]=points[(i+1)%points.length];return p=>(X-x)*(p[2]-z)-(Z-z)*(p[0]-x)})}}
function remove(p,m){if(p.every(q=>q[0]<Math.min(...m.x))||p.every(q=>q[0]>Math.max(...m.x))||p.every(q=>q[2]<Math.min(...m.z))||p.every(q=>q[2]>Math.max(...m.z)))return [p];
 let core=p;const out=[];for(const side of m.sides){if(core.length<3)break;if(core.every(q=>side(q)<=0)){out.push(core);break}if(core.every(q=>side(q)>=0))continue;out.push(section(core,q=>-side(q)));core=section(core,side)}return out.filter(q=>q.length>=3)}
function clipped(g,p,dx,dy,dz,foot,holes,inside=null,tile=p.face,heading=0){let done=false;for(const {V,I}of p.meshes){for(let n=0;n<I.length;n+=3){const face=Array.from(I.subarray(n,n+3),i=>{const q=Array.from(V.subarray(11*i,11*i+11));if(tile!==p.face){q[6]+=(tile%4-p.face%4)/4;q[7]+=(Math.floor(tile/4)-Math.floor(p.face/4))/4}if(heading){const u=q[6]*4-tile%4,v=q[7]*4-Math.floor(tile/4);if([4,7,10].includes(tile)&&heading===-1){q[6]=(tile%4+1-u)/4;q[7]=(Math.floor(tile/4)+1-v)/4}else if(tile===13){if(heading===1)q[6]=(tile%4+1-u)/4}else if(tile===12||tile===14){q[6]=(tile%4+(heading===1?v:1-v))/4;q[7]=(Math.floor(tile/4)+(heading===1?1-u:u))/4}}q[0]+=dx;q[1]+=dy;q[2]+=dz;return q});
 let poly=section(section(section(face,q=>q[0]-foot.X[0]),q=>foot.X.at(-1)-q[0]),q=>foot.Z-q[2]);if(inside)for(const side of inside.sides)poly=section(poly,side);if(poly.length<3)continue;
 const xx=poly.map(q=>q[0]),a=Math.min(...xx),b=Math.max(...xx),xs=[a,...foot.X.filter(x=>x>a&&x<b),b];let pp=[poly];if(Math.min(...poly.map(q=>q[2]))<Math.max(...xs.map(foot.low))){pp=[];for(let i=1;i<xs.length;i++){const l=xs[i-1],r=xs[i];if(r-l<1e-6)continue;const v=foot.low(l),k=(foot.low(r)-v)/(r-l);pp.push(section(section(section(poly,q=>q[0]-l),q=>r-q[0]),q=>q[2]-v-(q[0]-l)*k))}}
 for(const h of holes)pp=pp.filter(f=>f.length>=3).flatMap(f=>remove(f,h));for(const f of pp){if(f.length<3)continue;const first=g.p.length/3;for(const q of f){g.p.push(...q.slice(0,3));g.n.push(...q.slice(3,6));g.uv.push(...q.slice(6,8));g.c.push(...q.slice(8,11))}for(let i=1;i<f.length-1;i++)g.ix.push(first,first+i,first+i+1);done=true}}}return done}
export function buildArrivalDeck({deck,wood,border},room,f,rec){
 const x0=room.door.center[0],z0=room.door.center[2],cx=room.center[0],ax=cx-2.5,az=z0+2.2,end=f.X.at(-1),fy=room.y+.025,hw=3.27;
 const oct=(x,z,a,b,c,t=0)=>{a-=t;b-=t;c-=t*(2-Math.SQRT2);return [[-a+c,-b],[a-c,-b],[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c]].map(([u,v])=>[x+u,z+v])};
 const signed=P=>P.reduce((s,[x,z],i)=>{const [u,v]=P[(i+1)%P.length];return s+x*v-u*z},0);
 const cut=P=>mask(signed(P)>0?P:[...P].reverse());
 const face=(P,col,h=fy,t=K.plain,uv=null)=>border.poly(P.map(([x,z],i)=>[x,(Array.isArray(h)?h[i]:h)-base,z]),t,col,[0,1,0],uv);
 const blend=(p,q,t)=>p.map((v,i)=>v+t*(q[i]-v));
 const circle=(r)=>Array.from({length:72},(_,i)=>[ax+r*Math.cos(Math.PI*i/36),az+r*Math.sin(Math.PI*i/36)]);
 const rr=3.84,ring=cut(circle(rr)),B=6.9,C=1.15,padHalfX=2.95,padHalfZ=3.43;
 const pads=[[-13,-9.5],[-12.5,9.5],[13,-9.5],[13.5,9.5]].map(([x,z])=>[cx+x-.20*Math.sign(x),z0+z]);
 // Let the neighboring finished pad edges set the limit on each shoulder.
 // The tree stays centered on its medallion. The border, bed and cutout all use one landing outline.
 const reveal=.42,near=pads.filter(([,z])=>Math.abs(z-az)<B+padHalfZ);
 const west=Math.max(ax-7.15,...near.filter(([x])=>x<ax).map(([x])=>x+padHalfX+reveal));
 const east=Math.min(ax+7.15,...near.filter(([x])=>x>ax).map(([x])=>x-padHalfX-reveal));
 const apronX=(west+east)/2,A=(east-west)/2,outer=oct(apronX,az,A,B,C),landing=cut(outer);
 const padHoles=pads.map(([x,z])=>cut(oct(x,z,padHalfX,padHalfZ,.23))),holes=[landing,...padHoles];
 const inner=circle(rr),T=border.T,vec=p=>new T.Vector2(...p),coords=[...outer,...inner],bed=P=>face(P,0x5b4432,fy-.004);
 for(const [a,b] of [[x0,west],[east,end]])bed([[a,z0-hw],[b,z0-hw],[b,z0+hw],[a,z0+hw]]);
 for(const F of T.ShapeUtils.triangulateShape(outer.map(vec),[inner.map(vec)]))bed(F.map(i=>coords[i]));
 rec.timberBacking={offsetBelowTile:.004,tint:0x5b4432,triangles:border.ix.length/3};
 rec.padStations=pads;rec.route={width:hw*2,rows:3,from:x0,to:end,axisZ:z0,garden:[ax,az,rr]};rec.centralLanding={padClearance:reveal,center:[apronX,az],width:A*2,depth:B*2,cutCorner:C};rec.floorSources={};rec.ivoryStations=[];rec.markedStations=[];
 // Each material owns its footprint. Gold and parquet never share a depth plane.
 const cuts=[],band=[0,.035,.121,.168,.197],colors=[0x483525,0xba904b,0x54412e,0xdebf78];
 for(const s of [-1,1]){
  const line=t=>{const a=A-t,b=B-t,c=C-(2-Math.SQRT2)*t;return [[x0,z0+s*(hw-t)],[apronX-a,z0+s*(hw-t)],[apronX-a,az+s*(b-c)],[apronX-a+c,az+s*b],[apronX+a-c,az+s*b],[apronX+a,az+s*(b-c)],[apronX+a,z0+s*(hw-t)],[end,z0+s*(hw-t)]]};
  const paths=band.map(line),strip=(P,Q,j)=>[P[j],P[j+1],Q[j+1],Q[j]];
  for(let j=0;j<7;j++){cuts.push(cut(strip(paths[0],paths.at(-1),j)));for(let n=1;n<paths.length;n++)face(strip(paths[n-1],paths[n],j),colors[n-1])}
 }
 const radii=[rr,3.62,3.52,3.28,3.195,3.035,2.97,2.64],tones=[0xad854a,0x554331,0x856543,0xd1af6a,0x47433b,0xc1a471,0x73503a];
 for(let j=0;j<tones.length;j++){const P=circle(radii[j]),Q=circle(radii[j+1]);for(let n=0;n<P.length;n++){const k=(n+1)%P.length;face([P[n],P[k],Q[k],Q[n]],j===1&&n%6===0?0xd4b67e:tones[j])}}
 rec.medallion={radii,segments:72,center:[ax,az]};rec.edgeInlay={width:band.at(-1),segments:cuts.length,flush:true};
 // Seat islands carry a chamfered perimeter, an inner brass hairline, and three registration cuts per long side.
 for(const [x,z] of pads){const P=[0,.035,.112,.196,.225].map(t=>oct(x,z,padHalfX,padHalfZ,.23,t));
  for(let i=0;i<8;i++){const k=(i+1)%8;for(let j=1;j<P.length;j++){const h=fy+.018,a=P[j-1],b=P[j];const breaks=j===3&&i%2===0?[0,.16,.176,.196,.212,.232,.248,1]:[0,1];
   for(let n=1;n<breaks.length;n++){const l=breaks[n-1],r=breaks[n];face([blend(a[i],a[k],l),blend(a[i],a[k],r),blend(b[i],b[k],r),blend(b[i],b[k],l)],j===3&&n%2===0?0xd2ad6a:colors[j-1],j===1?[fy,fy,h,h]:h)}}}
  const inner=cut(P.at(-1));for(let i=-1;i<=1;i++)for(let j=-2;j<=1;j++){const a=x+(i-.5)*3.04,l=z+j*2.18;let Q=[[a,0,l],[a+3.04,0,l],[a+3.04,0,l+2.18],[a,0,l+2.18]];for(const S of inner.sides)Q=section(Q,S);if(Q.length>=3)face(Q.map(p=>[p[0],p[2]]),0xffffff,fy+.018,K.walk,Q.map(p=>[(p[0]-a)/3.04,(p[2]-l)/2.18]))}
 }
 // Stagger the promenade stations between adjacent rows. Leave head room around the route graphics.
 const promenade=[4,0,7,10,0,4,1,0,10,3,0,4,0,7,10,0,4];
 for(let a=x0,i=0;a<end-.001;i++){const si=5+mod(i,6),part=j=>nativePart('floor-'+si+'-'+j),X=part(19).station,dx=a-X[0];
  for(let k=-1;k<=1;k++){const p=part(k<0?18:19);if(clipped(wood,p,dx,fy-36.334,z0-1.09+k*2.18-p.station[2],f,[...holes,...cuts])){rec.floors++;rec.floorSources[2]=(rec.floorSources[2]||0)+1}}
  for(const dir of [-1,1]){let edge=z0+dir*hw;for(let k=0;dir===1?edge<f.Z:edge>f.min;k++){const j=dir===1?20+mod(k,9):17-mod(k,8),p=part(j),[,,l,r]=p.station;
    let t=promenade[mod(i+5*k+(dir===1?3:0),promenade.length)];if(k===0){if(i<=1||i===15)t=12;else if(i===4||i===11)t=14;else if(i%3===0)t=13}
    const xmin=a,xmax=a+X[1]-X[0],zmin=dir===1?edge:edge-(r-l),zmax=dir===1?edge+(r-l):edge;
    if(t!==0){const overlaps=h=>xmin<Math.max(...h.x)+.01&&xmax>Math.min(...h.x)-.01&&zmin<Math.max(...h.z)+.01&&zmax>Math.min(...h.z)-.01;
     const rim=f.X.filter(v=>v>xmin&&v<xmax);
     if(holes.some(overlaps)||xmax>end+.001||zmax>f.Z+.001||zmin<Math.max(...[xmin,Math.min(end,xmax),...rim].map(f.low))+.001)t=0;
     else if([12,13,14].includes(t))rec.markedStations.push({tile:t,extent:[xmin,zmin,xmax,zmax]});
    }
    if(clipped(deck,p,dx,fy-36.334,edge-(dir===1?l:r),f,holes,null,t,[4,7,10].includes(t)?((i+k)%2?1:-1):(a<ax?1:-1))){rec.ivoryStations.push({i,k,dir,tile:t,extent:[xmin,zmin,xmax,zmax]});rec.floors++;rec.floorSources[t]=(rec.floorSources[t]||0)+1}edge+=dir*(r-l)}}
  if(a<east&&a+X[1]-X[0]>west){for(let k=-4;k<=4;k++){const p=part(k<0?18:19);clipped(wood,p,dx,fy-36.334,z0-1.09+k*2.18-p.station[2],f,[ring,...cuts],landing)}}
  a+=X[1]-X[0]
 }
}

