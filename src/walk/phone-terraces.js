import {rgb} from '../album.js';
import {lakeBay,lakePaving} from './atrium-metalwork.js';
import {colour} from './phone-gallery.js';

// reflection-terraces.js builds the same 150° seats and 7.2 m arches
// on both clients. The phone keeps their native silhouettes and rests.
// Paint the welt on the actual turn, in metres, without a seat atlas.
const upholstery=`
 float radius=length(p);
 float angle=atan(-p.y,p.x)-.174533;
 float width=max(.0001,length(fwidth(p)));
 float height=max(.0001,fwidth(h));
 float joint=abs(mod(angle+.261799,.523599)-.261799)*radius;
 float stitch=1.-smoothstep(.0,1.04,joint/width);
 float rim=1.-smoothstep(.0,1.04,min(abs(h-.468),abs(h-.926))/height);
 float face=dot(normalize(p),ray)*(radius>5.01?-1.:1.);
 vec3 hide=mix(${rgb('garnet')},${rgb('roseClay')},.066);
 bool seatTop=n.y>.62;
 float cut=seatTop?step(4.78,length(p-ray*.43)):1.-step(-.43,face);
 vec3 leather=mix(hide,${rgb('claret')},cut);
 if(h>.945)leather=mix(hide,${rgb('roseClay')},.27);
 float seam=seatTop?abs(radius-4.24):min(abs(h-.49),abs(h-.943));
 float trim=1.-smoothstep(.0,1.,seam/(seatTop?width:height));
 float line=seatTop?0.:max(rim,h>.52?stitch:0.);
 leather=mix(leather,${rgb('roseClay')},trim*(1.-smoothstep(.018,.047,width)));
 local=mix(leather,${rgb('ink')},line*(1.-smoothstep(.033,.11,height)));
`;

// A reveal follows the inside and outside of the curved jamb. The
// plinth at its foot and the two tubs share ivory stock with the arch.
const frame=`
 float inset=.19-abs(p.y+.45);
 float pen=max(.0001,fwidth(p.y));
 bool turn=n.x+.28*n.z+n.y<-.32;
 vec3 enamel=turn?${rgb('lavender')}:${rgb('paper')};
 if(craftW.z< -17.||h<.029){
  float finish=craftW.z< -17.?13.:12.;
  vec3 stock=vec3(1.);
  ${lakePaving}
 }else if(abs(p.x)>3.8){
  local=n.y>.5?${rgb('patina')}:n.x<-.4?${rgb('claret')}:${rgb('cedar')};
  if(n.y<.3&&h>.369)local=${rgb('gilt')};
 }else{
  float nib=1.-smoothstep(.01,1.06,abs(inset-.033)/pen);
  float lip=1.-smoothstep(.024,.024+pen,inset);
  local=mix(enamel,turn?${rgb('sky')}:${rgb('porcelain')},lip);
  if(abs(n.z)<.5)local=mix(local,${rgb('ink')},nib*(1.-smoothstep(.035,.14,pen)));
  if(h<.227)local=h>.184?${rgb('gilt')}:${rgb('key')};
 }
`;

const stock={
 ivory:frame,
 clay:upholstery,
 walnut:`
  local=n.y>.65?${rgb('cedar')}:${rgb('claret')};
  if(h<.345)local=h<.08?${rgb('key')}:${rgb('walnut')};
  if(h<.1&&h>.06)local=${rgb('gilt')};
  if(h>.60)local=${rgb('paper')};
 `,
 brass:`local=n.x+n.z>.45?${rgb('gilt')}:${rgb('ink')};`,
 light:`local=n.y<-.45?${rgb('sand')}:${rgb('opal')};`,
 leaf_light:`local=n.y+n.x*.6<.17?${rgb('pine')}:${rgb('leaf')};`,
 leaf:`local=n.y+n.x*.6<.38?${rgb('leaf')}:${rgb('shoot')};`
};

export function terraceStock(m,y){
 const part=m.name.slice('P4_reflection_'.length);
 if(!Object.hasOwn(stock,part)||!m.name.startsWith('P4_reflection_'))return;
 const leaf=part.startsWith('leaf');
 colour(m,'-lake-'+part,s=>{
  s.fragmentShader=s.fragmentShader.replace('#include <colorspace_fragment>',`{
   vec3 craftW=cameraPosition-vViewPosition*mat3(viewMatrix);
   vec3 n=normalize(cross(dFdx(craftW),dFdy(craftW)));
   float h=craftW.y-(${y.toFixed(3)});
   ${lakeBay}
   // Only these low planters on the four peninsulas use this treatment.
   // The leaf stock also belongs to the trees on the island.
   if(${leaf?'h>.29&&h<.96&&abs(p.x)>4.&&abs(p.x)<5.3&&p.y> -1.7&&p.y<.2':'true'}){
    vec3 local;
    ${stock[part]}
    gl_FragColor.rgb=local;
   }
  }
  #include <colorspace_fragment>`);
 });
}
