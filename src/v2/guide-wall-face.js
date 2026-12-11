/** Mirror the position and discard cases of shipSurface in ship-interior-finish.
 * Points are in world space. Shifted normal offsets are accepted only on identity
 * meshes, with matching axis-aligned vertex normals. Unknown roles stay visible. */
export function guideWallFace(tag,a,b,c,normal,ia,ib,ic,identity) {
 if(!Number.isInteger(tag)||tag<0||tag>253)return false;
 const lo=Math.min(a.y,b.y,c.y),hi=Math.max(a.y,b.y,c.y);
 if(tag===242){
  if(!(hi<39.878||lo>46.002||Math.max(a.x,b.x,c.x)<169.998||Math.min(a.x,b.x,c.x)>200.002||Math.min(a.z,b.z,c.z)>38.002||Math.max(a.z,b.z,c.z)<-38.002))return false;
 }
 if(hi< -39.882)return true;
 // Keep vertices in the shader's tolerance band out of a blocker.
 if(lo< -39.878)return false;
 if(tag===251||tag===252||tag%8===7&&tag!==247)return false;
 if(tag===247)return false;
 if(tag===250)return hi<24.20||lo>36.40;
 if(tag===239||tag===240||tag===241||tag===243||tag>=245&&tag<=249)return false;
 if(tag>=64&&tag<128){a.y+=.005;b.y+=.005;c.y+=.005;return true;}
 if(tag>=128&&tag<192){
  if(!identity||lo<=-35.61||hi>=-31.79||!normal||normal.normalized||normal.isInterleavedBufferAttribute||normal.itemSize!==3)return false;
  const read=['getX','getY','getZ'],k=read.findIndex(n=>Math.abs(normal[n](ia))===1);
  if(k<0)return false;const axis=['x','y','z'][k],s=normal[read[k]](ia);
  if(![ia,ib,ic].every(i=>read.every((n,j)=>normal[n](i)===(j===k?s:0))))return false;
  a[axis]+=s*.0035;b[axis]+=s*.0035;c[axis]+=s*.0035;return true;
 }
 if(tag===253){
  if(!identity||!normal||normal.isInterleavedBufferAttribute||normal.normalized||normal.itemSize!==3)return false;
  const ys=[normal.getY(ia),normal.getY(ib),normal.getY(ic)];if(!ys.every(v=>Number.isFinite(v)&&Math.abs(v-.65)>.002))return false;
  if(ys.every(v=>v>.65)){a.y-=.018;b.y-=.018;c.y-=.018;return true;}return ys.every(v=>v<.65);
 }
 return tag<64||tag>=192&&tag<=238||tag===242||tag===244;
}
