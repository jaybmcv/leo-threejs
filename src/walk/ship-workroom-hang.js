// Surveyed, unobstructed centres in the desktop passage plan. The second
// pair is the room-facing normal, followed by width. An optional flag
// identifies a room sign on this same span. Do not cover it with the art.
export const hangings={
 'd01-launch-d-01':[130.75,-71.9,0,1,6.55],
 'd01-launch-d-02':[217.21,39.525,-1,0,6.55,true],
 'd01-launch-d-03':[-4.79,35.275,-1,0,6.55,true],
 'd01-launch-d-05':[59,72.9,0,-1,6.55],
 'd01-launch-d-06':[199.5,-58.21,0,1,4.48],
 'd01-launch-d-07':[84.21,-51.87,-1,0,6.55,true],
 'd01-launch-d-12':[157.21,22.48,-1,0,6.55,true],
 'd01-launch-d-13':[31,-49.21,0,1,5.44,true],
 'd01-launch-d-14':[-15.66,-40.095,1,0,6.55,true],
 'd01-launch-d-16':[26.21,55.87,-1,0,3.86],
 'd01-launch-d-17':[-38.775,15.21,0,-1,6.55,true],
 'd01-launch-d-18':[234.87,31.21,0,-1,4.48,true],
 'd01-launch-d-19':[21.62,-72.9,0,1,6.55,true],
 'd01-launch-d-20':[-36.38,72.9,0,-1,6.55,true],
 'd01-launch-d-24':[54.405,-72.9,0,1,6.55,true],
 'd01-launch-d-25':[-84.845,-49.9,0,1,6.55,true],
 'd01-launch-d-26':[-77.9,45.845,1,0,6.55,true],
 'd01-launch-d-28':[234.9,-39.62,-1,0,6.55,true],
 'd01-launch-d-29':[97.525,50.9,0,-1,6.55,true],
 'd01-launch-d-30':[131,-35.76,0,1,3.86],
 'd01-new-6':[127.37,-12,0,-1,3.86],
 'd01-new-7':[125.525,12,0,1,5.44],
 'd02-launch-d-09':[124.527,75.9,0,-1,6.55,true],
 'd02-launch-d-21':[5.9,12.2,-1,0,6.55],
 'd02-new-3':[-19.855,5.1,0,1,4.48],
 'd02-new-5':[31.24,9.765,1,0,3.86],
 'd02-new-6':[76.485,-17.26,0,1,4.48],
 'd03-launch-d-02':[126.595,46.79,0,1,6.55,true],
 'd03-launch-d-03':[-89.1,-19.769,-1,0,4.48],
 'd03-launch-d-05':[-19,-23.21,0,1,6.55,true],
 'd03-launch-d-10':[146.9,-40.845,-1,0,6.55,true],
 'd03-launch-d-15':[-36.155,53.21,0,-1,6.55,true],
 'd03-launch-d-20':[134.595,-21.21,0,1,6.55],
 'd03-launch-d-21':[-42.66,66.345,1,0,6.55],
 'd03-new-6':[74.5,-5.1,0,-1,5.44],
 'd04-launch-d-01':[126.9,19.905,-1,0,3.86],
 'd04-launch-d-02':[49,35.275,-1,0,6.55,true],
 'd04-launch-d-03':[107.79,-60.845,1,0,3.86],
 'd04-launch-d-04':[-56.5,-77.9,0,1,6.55],
 'd04-launch-d-06':[-80.75,54.21,0,-1,5.44,true],
 'd04-launch-d-11':[147.88,41.057,0,-1,6.55,true],
 'd04-launch-d-17':[59.5,-35.21,0,1,6.55,true],
 'd04-launch-d-22':[54.38,-77.9,0,1,6.55,true],
 'd04-launch-d-24':[-4.34,-27.155,-1,0,5.44,true],
 'd04-launch-d-25':[138.21,-35.775,-1,0,6.55,true],
 'd04-launch-d-27':[-26.21,-47.87,1,0,6.55,true],
 'd04-new-4':[129.525,-23.76,0,1,3.86],
 'd04-new-5':[45.5,5.1,0,1,5.44],
 'd05-launch-d-02':[-74.34,-20.581,-1,0,4.48],
 'd05-launch-d-04':[59.5,-77.9,0,1,6.55],
 'd05-launch-d-06':[69.88,-42.21,0,1,6.55],
 'd05-launch-d-13':[-85.66,-47.87,1,0,6.55,true],
 'd05-launch-d-15':[90.725,55.9,0,-1,6.55,true],
 'd05-launch-d-17':[21.62,54.79,0,1,6.55],
 'd05-launch-d-23':[-36.38,77.9,0,-1,6.55,true],
 'd05-launch-d-29':[98.725,-55.9,0,1,4.48],
 'd05-new-6':[77.33,-15.21,0,1,3.86],
 'd05-new-8':[156.855,-12,0,-1,3.86]
};

// A native title lives in a shared sign mesh. Fit all of its vertices as one
// rigid rectangle. Scaling both axes equally preserves the original lettering.
export function mountWorkroomTitle(room,p,ix,lo,hi,done){
 const data=hangings[room.id];
 if(!data?.[5])return false;
 const [x,z,nx,nz,w]=data;
 let L=Infinity,R=-Infinity,B=Infinity,H=-Infinity,F=Infinity,D=-Infinity;
 const points=new Map();
 for(let j=lo;j<hi;j++){
  const i=ix?ix.getX(j):j;
  if(points.has(i))continue;
  if(done[i>>3]&(1<<(i&7)))return false;
  const u=p.getX(i)*nz-p.getZ(i)*nx,v=p.getY(i),d=p.getX(i)*nx+p.getZ(i)*nz;
  L=Math.min(L,u);R=Math.max(R,u);B=Math.min(B,v);H=Math.max(H,v);
  F=Math.min(F,d);D=Math.max(D,d);points.set(i,[u,v,d]);
 }
 if(R-L<3||D-F>.1||H-B<.2||H-B>.72)return false;
 const scale=(w-.076)/(R-L),back=room.d===2?.166:.117;
 for(const [i,[u,v,d]] of points){
  const offset=(u-(R+L)*.5)*scale,depth=back+(d-F);
  p.setXYZ(i,x+nz*offset+nx*depth,B+.272+(H-B)*(1-scale)*.5+(v-B)*scale,z-nx*offset+nz*depth);
  done[i>>3]|=1<<(i&7);
 }
 return true;
}

export function mountedAt(id,planes){
 const [x,z,nx,nz,w,header=false]=hangings[id];
 for(const s of planes){
  if(s.glass||s.name!=='V2_glass_wall'||s.hi-s.lo<3||s.depth>.14)continue;
  const dot=p=>(p[0]-x)*nx+(p[1]-z)*nz;
  if(Math.abs(dot(s.a))>.006||Math.abs(dot(s.b))>.006)continue;
  const side=p=>(p[0]-x)*nz-(p[1]-z)*nx;
  const a=side(s.a),b=side(s.b);
  if(Math.min(a,b)>-w*.5-.3||Math.max(a,b)<w*.5+.3)continue;
  const height=Math.min(header?1.768:1.942,Math.max(1.278,w*.305));
  const h=header?2.477-height*.5:(id==='d05-new-6'||id==='d04-new-4')?1.469:1.842;
  return {x,z,nx,nz,w,height,y:s.lo+h,face:s.depth*.5,deck:s.deck};
 }
}
