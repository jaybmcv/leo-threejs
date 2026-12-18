import {rgb} from '../album.js';

// Printed in linear space after the photographic curve, before output
// encoding and distance fog. Roles come from the prepared triangle ranges.
// Zero means an unregistered face in a mixed batch. Leave it untouched.
export const shipPrint=`
void printDeck(inout vec3 paint){
 float role=stock.x,look=stock.y;
 if(role<.5)return;
 vec3 p=kitWorld;
 vec3 n=normalize(kitFaceNormal);
 float dist=length(cameraPosition-p);
 float pen=inkScale*1.12*(1.-smoothstep(12.,74.,dist));
 bool liner=look==1.,flight=look==2.,night=look==3.;
 vec3 dark=${rgb('key')}, hull=${rgb('paper')};
 vec3 shade=liner?${rgb('roseClay')}:night?${rgb('sky')}:${rgb('lavender')};
 vec3 band=liner?${rgb('walnut')}:night?${rgb('key')}:${rgb('ocean')};
 vec3 light=liner?${rgb('chalk')}:night?${rgb('frost')}:${rgb('paper')};
 vec2 cell=p.xz/vec2(6.24,5.3)+.5;
 vec2 uv=abs(fract(cell)-.5);
 vec2 aa=max(fwidth(cell),vec2(.0001));
 vec2 joint=(.5-uv)/aa;
 float seam=ruling(min(joint.x,joint.y),1.,pen);
 // Floors. The registered carpet routes follow the real rooms, and the
 // pools lock to the ceiling grid. A single half-tone crosses the walkway.
 if(role==1.){
  float beam=repeatLine(p.x-.36*p.z,12.48);
  float edge=max(fwidth(p.x-.36*p.z),.0001);
  float lightCut=1.-smoothstep(3.98,3.98+edge,beam);
  vec3 board=night?${rgb('porcelain')}:hull;
  vec3 floorColour=mix(shade,board,lightCut);
  if(stock.z>.5){
   floorColour=mix(liner?${rgb('cedar')}:${rgb('shade')},liner?${rgb('sand')}:${rgb('sky')},lightCut);
  }
  paint=mix(floorColour,dark,seam*.5);
 }else if(role==3.){
  // Flanged transom with a warm or cool recessed lens. Secondary
  // strokes disappear before the beam itself becomes subpixel.
  float rail=(uv.x-.407)/aa.x;
  vec3 lid=night?${rgb('shade')}:liner?${rgb('sand')}:${rgb('porcelain')};
  vec3 c=mix(lid,shade,smoothstep(-.5,.5,rail));
  float rim=max((uv.x-.17)/aa.x,(uv.y-.045)/aa.y);
  c=mix(c,band,1.-smoothstep(1.,2.,rim));
  c=mix(c,light,1.-smoothstep(-1.,0.,rim));
  paint=mix(c,dark,max(seam,ruling(rail,1.,pen))*.85);
 }else if(role==2.){
  float h=mod(p.y+39.7,4.);
  float u=abs(n.z)>.55?p.x:p.z;
  float joint=ruling(repeatLine(u,4.8),fwidth(u),pen);
  vec3 panel=n.x+.62*n.z<-.5?shade:hull;
  float belt=h<.31||h>3.34?1.:0.;
  panel=mix(panel,band,belt);
  float rail=ruling(h-.39,fwidth(p.y),pen);
  paint=mix(panel,dark,max(joint*.6,rail));
 }else{
  paint=abs(n.y)>.8?${rgb('sky')}:band;
 }
}
`;
