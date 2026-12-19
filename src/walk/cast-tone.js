import {rgb} from '../album.js';
import {optic} from './light-sources.js';

// MIN preserves dark lettering and seam strokes. On the inlays, use
// the next darker step of the underlying dye for every silhouette.
export const castTone=`
vec3 receiverTone(vec3 p){
  vec3 tone;

  float z=abs(p.z);
  tone=${rgb('lavender')};
  if(abs(p.y-26.3)<.16&&p.x>170.&&p.x<206.98&&z<1.66&&length(p.xz-vec2(206.24246,0.))>2.82)
   tone=.68*${rgb('lavender')};
  if(abs(p.y+35.7)<.16&&p.x>148.13&&p.x<219.8&&z<1.92){
   float chevron=abs(mod(p.x+.72*z,7.)-3.5);
   if(z>=1.2||chevron>.27)tone=.44*${rgb('key')};
  }
  if(abs(p.y-36.3)<.22){
   bool stepTop=abs(p.x-170.)<3.&&z<3.5;
   bool inlay=stepTop&&(abs(p.x-170.)>2.75||z>${optic.half}||abs(p.z-${optic.spine})<${optic.web});
   if(inlay||length(p.xz-vec2(182.4,0.))<.85)tone=.46*${rgb('ocean')};
  }
  return tone;
}
`;
