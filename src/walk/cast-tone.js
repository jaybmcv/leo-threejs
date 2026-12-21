import {rgb} from '../album.js';
import {optic,deskRug} from './light-sources.js';

// MIN preserves dark lettering and seam strokes. On the inlays, use
// the next darker step of the underlying dye for every silhouette.
export const castTone=`
${deskRug}
vec3 receiverTone(vec3 p){
  vec3 tone;

  float z=abs(p.z);
  tone=${rgb('lavender')};
  // The library's green wool takes the same shadow from walkers,
  // chairs and book trucks, including on the lit side of a rug.
  if(abs(p.y-20.3)<.13&&p.x> -64.25&&p.x< -21.75&&p.z> -38.6&&p.z< -29.2){
   // Aim through the raised print at the actual wool. A 6 mm
   // standoff moves the binding a hand span at grazing angles.
   vec2 ground=p.xz+(p.xz-cameraPosition.xz)*(p.y-20.306)/max(.12,cameraPosition.y-p.y);
   vec2 bound=abs(mod(ground+vec2(67.,38.90251),vec2(12.,5.))-vec2(6.,2.5));
   vec2 rug=readingRug(bound);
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
