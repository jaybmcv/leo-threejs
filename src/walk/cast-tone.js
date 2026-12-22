import {rgb} from '../album.js';
import {optic,deskRug} from './light-sources.js';

// Dark stock in the club takes a cooler local return. The same
// function dyes the moving silhouettes and the merged static draw.
export const clubReturn=`
vec3 keelDye(vec3 p){
 // Find the receiving stock under a sheet raised above the proud
 // court markings. At a shallow angle its plan alone misses the line.
 vec2 ground=p.xz+(p.xz-cameraPosition.xz)*.016/max(.12,cameraPosition.y-p.y);
 float x=ground.x,flank=abs(ground.y);
 bool pale;
 if(p.y> -49.){
  pale=ground.y< -54.5&&x>5.&&x<62.;
 }else{
  bool tennis=x> -118.&&x< -81.4&&flank<36.6;
  bool pitch=x> -78.&&x< -34.&&flank>11.&&flank<36.;
  bool hoops=x> -72.&&x< -40.&&flank<9.5;
  bool timber=x>=-8.&&x<=112.&&flank<36.;
  pale=x> -121.&&x<124.&&flank<39.5&&!tennis&&!pitch&&!hoops&&!timber;
 }
 return pale?${rgb('lavender')}:${rgb('shade')};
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
