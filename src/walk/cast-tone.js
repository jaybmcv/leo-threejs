import {rgb} from '../album.js';
import {optic,deskRug} from './light-sources.js';

// Deck boards, sand and the maple court are cut light enough to
// receive the opal's full lavender. Only the dark playing fields
// use their local return. The same dye is used for moving silhouettes.
export const clubReturn=`
vec3 keelDye(vec3 p){
 // Resolve a raised sheet against the painted lines at a low angle.
 vec2 a=p.xz+(p.xz-cameraPosition.xz)*.016/max(.12,cameraPosition.y-p.y);
 float x=a.x,z=abs(a.y);
 bool tennis=x> -118.&&x< -81.4&&z<36.6;
 bool pitch=x> -78.&&x< -34.&&z>11.&&z<36.;
 bool padel=a.y< -54.5&&x>=-122.&&x<1.;
 bool turf=x>=152.&&z<30.;
 if(p.y< -49. ? (tennis||pitch||turf):padel)return ${rgb('shade')};
 return ${rgb('lavender')};
}
`;

// One texture for both the inlay and the floor contacts above it.
// The ink on brass is a deeper brass. The blue stock takes its own
// return too, since even the darkest lavender would leave it unmarked.
export const dialPrint={value:null};
export const dialGLSL=`
vec3 shadeDial(vec3 colour){
 return colour*.51;
}
`;

// MIN preserves dark lettering and seam strokes. On the inlays, use
// the next darker step of the underlying dye for every silhouette.
export const castTone=`
${deskRug}
${clubReturn}
vec3 receiverTone(vec3 p){
  if(p.y< -47.3)return keelDye(p);
  vec3 tone;

  float z=abs(p.z);
  tone=${rgb('lavender')};
  if(abs(p.y-20.55)<.33&&p.x> -141.&&p.x< -89.&&p.z> -58.39&&p.z< -21.79)tone=${rgb('baize')};
  if(abs(p.y-20.3)<.12&&p.x> -140.84&&p.x< -89.16&&p.z>21.95&&p.z<55.63)tone=${rgb('stalls')};
  // The library's green wool takes the same shadow from walkers,
  // chairs and book trucks, including on the lit side of a rug.
  if(abs(p.y-20.3)<.13&&p.x> -64.25&&p.x< -21.75&&p.z> -38.6&&p.z< -29.2){
   // Aim through the raised print at the actual wool. A 6 mm
   // standoff moves the binding a hand span at grazing angles.
   vec2 ground=p.xz+(p.xz-cameraPosition.xz)*(p.y-20.306)/max(.12,cameraPosition.y-p.y);
   vec2 rug=readingRug(ground);
   if(rug.x<0.&&rug.y>=0.)tone=.38*${rgb('pine')};
  }
  // The observation bearing and field now both take undiluted ink.
  if(abs(p.y+35.7)<.16&&p.x>148.13&&p.x<219.8&&z<1.92){
   float chevron=abs(mod(p.x+.72*z,7.)-3.5);
   if(z>=1.2||chevron>.27)tone=.44*${rgb('key')};
  }
  if(abs(p.y+23.7)<.14&&((abs(p.x-95.)<1.24&&p.z> -39.24&&p.z< -5.38)||
     (abs(p.z+38.)<1.24&&p.x>=95.&&p.x<122.52)))tone=.34*${rgb('ocean')};
  if(abs(p.y-36.3)<.22){
   bool stepTop=abs(p.x-170.)<3.&&z<3.5;
   bool inlay=stepTop&&(abs(p.x-170.)>2.75||z>${optic.half}||abs(p.z-${optic.spine})<${optic.web});
   if(inlay||length(p.xz-vec2(182.4,0.))<.85)tone=.46*${rgb('ocean')};
  }
  return tone;
}
`;
