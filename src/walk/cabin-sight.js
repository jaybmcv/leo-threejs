// Sliding privacy doors have no walking collider. The camera can otherwise
// see through a whole street of leaves, or watch one close across the lens.
// Use the *fitted* cabin matrix. A wider street compresses the vestibule, so
// the door on the public plan is no longer where these leaves meet.
const SEAL=3.7175;
const key=(x,y,z)=>x+128*(z+128*y); // 8 m cells, floors 4 m apart

export class CabinSight{
 constructor(cabins,moving,clear){
  this.moving=moving;this.clear=clear;
  this.cells=new Map();
  for(const c of cabins){
   const m=c.matrix.elements,d=c.side*SEAL;
   const x=m[12]+m[8]*d,z=m[14]+m[10]*d;
   const k=key(Math.floor(x/8),Math.floor((c.y+1.7)/4),Math.floor(z/8));
   let list=this.cells.get(k);
   if(!list)this.cells.set(k,list=[]);
   list.push(c);
  }
 }

 // Only a walker can open a door. Delay *closing* an already open
 // pair until the trailing lens has passed the seal, in either direction.
 through(c,feet,lens){
  if(!lens||Math.abs(feet.y-c.y)>.8)return false;
  const m=c.inverse.elements;
  const a=m[2]*feet.x+m[10]*feet.z+m[14]-c.side*SEAL;
  const b=m[2]*lens.x+m[10]*lens.z+m[14]-c.side*SEAL;
  if((a>0?b:-b)>.21)return false;
  const t=Math.abs(a)/(Math.abs(a)+Math.abs(b)||1);
  const x=feet.x+(lens.x-feet.x)*t,z=feet.z+(lens.z-feet.z)*t;
  return Math.abs(m[0]*x+m[8]*z+m[12])<.78;
 }

 // Clip the same two short segments as the bookcase backs. Include the
 // frosted sidelights, but let the lens see through cleared panes.
 limit(ray,far){
  const o=ray.origin,d=ray.direction,y=Math.floor(o.y/4);
  const ex=o.x+d.x*far,ez=o.z+d.z*far;
  const x0=Math.floor((Math.min(ex,o.x)-1.65)/8),x1=Math.floor((Math.max(ex,o.x)+1.65)/8);
  const z0=Math.floor((Math.min(ez,o.z)-1.65)/8),z1=Math.floor((Math.max(ez,o.z)+1.65)/8);
  for(let x=x0;x<=x1;x++)for(let z=z0;z<=z1;z++){
   const row=this.cells.get(key(x,y,z));
   if(!row)continue;
   for(const c of row){
    const m=c.inverse.elements,dz=m[2]*d.x+m[10]*d.z;
    if(Math.abs(dz)<1e-6)continue;
    // Keep the direction unnormalised in local space so t is in world metres.
    const t=(c.side*SEAL-m[2]*o.x-m[10]*o.z-m[14])/dz;
    if(t<0||t>=far)continue;
    const h=o.y+t*d.y-c.y;
    if(h<0||h>3.4)continue;
    const u=Math.abs(m[0]*(o.x+d.x*t)+m[8]*(o.z+d.z*t)+m[12]);
    if(u>1.59||u>.75&&this.clear.has(c.id))continue;
    if(h<2.34&&u<.56*(this.moving.get(c.id)||0))continue;
    far=t;
   }
  }
  return far;
 }
}
