import {rgb} from '../album.js';
import {REFLECTION_BAYS} from '../v2/reflection-terraces.js';
import {roomKeys} from './light-sources.js';
import {metalworkMaterials} from '../v2/metalwork-draw-layout.js';
import * as T from 'three';

// Polished inserts, painted enamel, tambour and backlit glass all use the same
// profile builder. Each section is [offset, height, finish of strip above it].
// The mapped repeat distance stays in metres even round the corners.
export const gilt=[0xd9aa5e,1],bronze=[0x513826,1],lit=[0xffde93,2],
 ivory=[0xeadfc4,0],marine=[0x15323c,0],teak=[0x904821,3],groove=[0xe5d6b6,4];

// Profiles 16..29 occupy the same buffer as the arcades. Each strip
// carries its original height, so a piped edge follows every curved
// pad, including the corner returns. No metal highlight on leather.
const lakeJoinery=`
   if(grain.z>15.5){
    float finish=grain.z-16.;
    bool under=n.y<-.26;
    vec3 stock=diffuseColor.rgb;
    vec3 local=stock.r>.52?${rgb('paper')}:${rgb('ink')};
    if(finish>11.5){
     vec2 p=vec2(craftW.x,craftW.z+5.8);
     p.x-=${REFLECTION_BAYS.reduceRight((tail,x,i,a)=>i===a.length-1?x.toFixed(2):('craftW.x<'+((x+a[i+1])*.5).toFixed(2)+'?'+x.toFixed(2)+':'+tail),'')};
     vec2 ray=vec2(${roomKeys.promenade.ray.join(',')});
     bool island=finish>12.5;
     float gap,seam;
     vec3 slab=${rgb('limestone')};
     if(island){
      // The planted step on the island sits beneath the crowns at
      // x +.3 and +1.2. Their two round lobes overlap on the stone.
      p=craftW.xz-vec2(44.,-26.8);
      gap=min(length(p-vec2(.3,.1)-ray*6.51)-2.86,length(p-vec2(1.2,3.)-ray*6.64)-2.13);
      vec2 trunk=ray*5.;
      gap=min(gap,length(p-trunk*clamp(dot(p,trunk)/dot(trunk,trunk),0.,1.))-.38);
      if(stock.r>.19)gap=min(gap,length(p-ray*.33)-3.25);
      seam=min(abs(length(p)-5.47),abs(length(p)-6.88));
      if(n.y<.2)gap=-1.;
     }else{
      // Project the table, two lamps and the lintel onto the stone
      // along the avenue light. The rolled seat on the far arc
      // reaches the coping at the outside of the turn.
      vec2 table=p+vec2(0.,2.5);
      gap=length(table-.62*ray)-.74;
      vec2 lamp=vec2(abs(p.x-.93*ray.x)-3.5,p.y+1.3-.93*ray.y);
      gap=min(gap,length(lamp)-.17);
      vec2 sill=p+vec2(0.,.45)-ray*3.41;
      gap=min(gap,max(abs(sill.x)-2.52,abs(sill.y)-.19));
      for(int j=0;j<2;j++){
       float side=j==0?-1.:1.;
       vec2 foot=p-vec2(side*3.425,-.45);
       vec2 post=2.3*ray;
       gap=min(gap,length(foot-post*clamp(dot(foot,post)/dot(post,post),0.,1.))-.19);
       foot-=post;
       vec2 arch=ray*1.11-vec2(side*1.125,0.);
       gap=min(gap,length(foot-arch*clamp(dot(foot,arch)/dot(arch,arch),0.,1.))-.19);
       vec2 v=p-vec2(side*3.5,-1.3);
       gap=min(gap,length(v-ray*clamp(dot(v,ray)/dot(ray,ray),0.,.94))-.095);
      }
      vec2 pad=p-.45*ray;
      gap=min(gap,max(4.085-length(pad),max(pad.y+.98,length(p-ray*.969)-5.1)));
      seam=min(abs(length(p)-3.82),abs(length(p)-5.42));
     }
     float nib=max(.0001,.55*fwidth(gap));
     float pen=max(.0001,.55*length(fwidth(p)));
     local=mix(${rgb('lavender')},slab,smoothstep(-nib,nib,gap));
     local=mix(local,${rgb('ink')},(1.-smoothstep(.0,1.93*pen,seam))*(1.-smoothstep(.025,.095,pen)));
     if(stock.r<.19)local=mix(${rgb('walnut')},${rgb('cedar')},smoothstep(-nib,nib,gap));
    }else if(finish>10.5){
     // One shadow inside the stand. Sun rises along the inside
     // edge of a blade, stopping at the folded tip.
     vec3 fresh=stock.r>.15?${rgb('shoot')}:${rgb('leaf')};
     float cut=grain.y-.48+.32*(grain.x-.5);
     float nib=max(.0001,.56*fwidth(cut));
     local=stock.r>.31?${rgb('cedar')}:mix(${rgb('pine')},fresh,smoothstep(-nib,nib,cut));
    }else if(finish>8.5){
     // Three different ways to see the same folded frame: face,
     // revealed thickness, soffit. Keep the two edges of the reveal
     // distinct when someone sits with their back against the water.
     bool jamb=finish>9.5;
     float low=grain.y;
     float throat=abs(abs(low)-.157);
     float width=max(.00016,fwidth(low));
     float line=(1.-smoothstep(.07,1.04,throat/width))*(1.-smoothstep(.026,.14,width));
     bool turned=n.x+.28*n.z+n.y<-.32;
     vec3 enamel=turned?${rgb('lavender')}:${rgb('paper')};
     if(jamb){
      float light=smoothstep(.157-.5*width,.157+.5*width,abs(low));
      enamel=mix(enamel,turned?${rgb('sky')}:${rgb('porcelain')},light);
      enamel=mix(enamel,${rgb('ink')},line);
     }
     local=enamel;
    }else if(finish>7.5){
     // The tapered leather return shares the seam on the back,
     // with a turned edge and a pair of countersunk press studs.
     vec2 p=grain.xy;
     vec2 width=max(fwidth(p),vec2(.0002));
     vec2 edge=min(p,1.-p);
     float inset=min((edge.x-.077)/width.x,(edge.y-.043)/width.y);
     vec3 body=mix(${rgb('roseClay')},${rgb('garnet')},smoothstep(-1.,0.,inset));
     float seam=1.-smoothstep(.04,1.12,abs(inset));
     body=mix(body,${rgb('ink')},seam);
     vec2 offset=vec2((p.x-.55)*.28,(edge.y-.206)*.474);
     float r=length(offset),nib=max(.0002,.55*fwidth(r));
     vec3 head=mix(${rgb('ochre')},${rgb('ink')},smoothstep(.012-nib,.012+nib,r));
     float tack=1.-smoothstep(.019-nib,.019+nib,r);
     local=mix(${rgb('garnet')},mix(body,head,tack),1.-smoothstep(.045,.16,width.x));
    }else if(finish>4.5){
     bool bolster=finish<5.5;
     vec3 seat=mix(${rgb('garnet')},${rgb('roseClay')},.066);
     vec3 shade=${rgb('claret')};
     float h=grain.y,heel=max(.00012,.52*fwidth(h));
     // Throw the back and the five separate rolls onto the pad.
     // A roll subtends .276 radians and the gap is open to the sky.
     vec2 p=vec2(craftW.x,craftW.z+5.8);
     p.x-=${REFLECTION_BAYS.reduceRight((tail,x,i,a)=>i===a.length-1?x.toFixed(2):('craftW.x<'+((x+a[i+1])*.5).toFixed(2)+'?'+x.toFixed(2)+':'+tail),'')};
     vec2 ray=vec2(${roomKeys.promenade.ray.join(',')});
     vec2 roll=p-ray*.23;
     float phase=atan(-roll.y,roll.x)-.174533;
     float span=.138-abs(mod(phase,.523599)-.2617995);
     float occlusion=max(length(p-ray*.45)-4.83,min(length(roll)-4.615,span*4.6));
     float edge=max(.00012,.6*fwidth(occlusion));
     float cut=abs(h-.518)<.008?smoothstep(-edge,edge,occlusion):0.;
     // Resolve the turn analytically. Derivatives of the 46 m world
     // coordinate make a grazing face alternate lit and unlit by pixel.
     float facing=dot(normalize(p),ray)*(length(p)>5.02?-1.:1.);
     float hair=max(.0001,.59*fwidth(facing));
     bool upright=(h>.37&&h<.465)||(h>.56&&h<.896);
     if(upright)cut=1.-smoothstep(-.43-hair,-.43+hair,facing);
     if(stock.r<.23)cut=1.;
     if(bolster)cut=1.-smoothstep(.638-heel,.638+heel,h);
     local=mix(seat,shade,cut);
     if(stock.r>.55)local=${rgb('roseClay')};
     // A single fine welt follows the seat and back, stopping at
     // the end panels instead of outlining each bevel.
     float lip=bolster?abs(h-.714):min(abs(h-.464),abs(h-.97));
     float stroke=(1.-smoothstep(0.,2.15*heel,lip))*min(1.,.014/heel);
     local=mix(local,${rgb('ink')},stroke);
    }else if(finish>2.5){
     local=under||n.y<.1?${rgb('walnut')}:${rgb('cedar')};
    }else if(finish>1.5){
     local=n.y<-.23?${rgb('oak')}:n.x*.76+n.z*.2<-.57?${rgb('warmPool')}:${rgb('opal')};
    }else if(finish>.5){
     float gloss=.37*n.x+.74*n.y+.48*n.z;
     local=stock.r>.32?(gloss>.36?${rgb('ochre')}:gloss>-.18?${rgb('tuck')}:${rgb('cedar')}):
      (gloss>.2?${rgb('walnut')}:${rgb('ink')});
    }
    diffuseColor.rgb=local;
   }else `;

function inlayMaterial(night){
 const m=new T.MeshBasicMaterial({name:'Atrium / satin metal and reeded joinery',side:T.DoubleSide,vertexColors:true,toneMapped:false});
 m.onBeforeCompile=s=>{
  s.uniforms.shopNight=night;
  const vary='varying vec3 craftW; varying vec3 grain;\n';
  s.vertexShader='attribute float surface;\n'+vary+s.vertexShader.replace('#include <begin_vertex>',
   '#include <begin_vertex>\n craftW=position;\n#ifdef USE_INSTANCING\n craftW=(instanceMatrix*vec4(position,1.)).xyz;\n#elif defined( USE_BATCHING )\n craftW=(batchingMatrix*vec4(position,1.)).xyz;\n#endif\n grain=vec3(surface>38.5?position.xz:uv,surface);');
  s.fragmentShader='uniform float shopNight;\n'+vary+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
   vec3 n=normalize(cross(dFdx(craftW),dFdy(craftW)));
   if(grain.z>31.5){
    // The low embossed chair frames follow their seat matrices. Keep
    // the bright edge on the same side even when the chair turns.
    vec2 throwDir=vec2(${roomKeys.promenade.ray.join(',')});
    float slope=n.y-dot(n.xz,throwDir);
    float roll=max(.0001,.5*fwidth(slope));
    float shadeSide=1.-smoothstep(-.08-roll,-.08+roll,slope);
    vec3 stock=diffuseColor.rgb;
    float finish=grain.z-32.;
    vec3 tea=stock.r>.56?${rgb('opal')}:stock.r>.15?${rgb('cedar')}:${rgb('ink')};
    vec3 dim=stock.r>.56?${rgb('lavender')}:${rgb('velvet')};
    if(finish>.5&&finish<1.5){
     tea=stock.r>.34?${rgb('oak')}:${rgb('ink')};
     dim=stock.r>.34?${rgb('tuck')}:${rgb('ink')};
    }else if(finish>7.5){
     tea=dim=${rgb('lavender')};
    }else if(finish>6.5){
     // A five-piece inlay interrupts the existing paving receiver.
     // Continue its shadow across the inlay. The four cushions sit
     // at z +/-1.02, x +/-1.15, measured from the fixed pedestal.
     vec2 fp=grain.xy;
     vec2 table=abs(fp-.76*throwDir)-vec2(.655,.508);
     vec2 feet=abs(fp-.49*throwDir);
     vec2 along=abs(feet-vec2(0.,1.02))-vec2(.311,.303);
     vec2 across=abs(feet-vec2(1.15,0.))-vec2(.303,.311);
     vec2 posts=abs(fp-.2*throwDir);
     vec2 nearFoot=abs(posts-vec2(0.,1.02))-.15;
     vec2 farFoot=abs(posts-vec2(1.15,0.))-.15;
     float foot=min(max(nearFoot.x,nearFoot.y),max(farFoot.x,farFoot.y));
     float cushion=min(max(along.x,along.y),max(across.x,across.y));
     float gap=min(min(max(table.x,table.y),cushion),foot);
     float w=max(.0001,.57*length(fwidth(fp)));
     tea=${rgb('roseClay')};dim=${rgb('plum')};
     shadeSide=1.-smoothstep(-w,w,gap);
    }else if(finish>5.5){
     tea=stock.r>.51?${rgb('oak')}:stock.r>.15?${rgb('cedar')}:${rgb('claret')};
     dim=stock.r>.51?${rgb('clay')}:${rgb('garnet')};
    }else if(finish>2.5){
     tea=${rgb('pine')};dim=${rgb('weft')};
    }
    diffuseColor.rgb=mix(tea,dim,shadeSide);
   }else ${lakeJoinery}if(grain.z>7.5){
    // The rolled brass strip has one colour at any angle.
    // Darken the repeated underside at distance, keeping the cream field up close.
    float finish=grain.z-8.;
    vec3 old=diffuseColor.rgb;
    vec3 field=old.r>.36?${rgb('paper')}:old.r>.13?${rgb('sky')}:${rgb('ocean')};
    vec3 lit=mix(${rgb('chalk')},${rgb('frost')},.6*shopNight);
    vec3 local=finish<.5?field:finish>1.5?lit:old.r>.3?mix(${rgb('oak')},${rgb('clay')},.28):${rgb('key')};
    // Recess the underlap without throwing a band on the ceiling.
    if(n.y<-.56&&finish<.5&&old.r>.36)local=${rgb('porcelain')};
    // Beyond a couple of galleries the rail, its trim, milk glass and
    // fixings merge. One broad shadow return under each crossing.
    float range=distance(cameraPosition,craftW);
    float returnFace=smoothstep(.42,.83,-n.y);
    vec3 cove=mix(${rgb('sky')},${rgb('ocean')},.24);
    vec3 dusk=mix(${rgb('sky')},${rgb('ocean')},.49+.16*shopNight);
    vec3 farLayer=mix(dusk,cove,returnFace);
    // Hold the painted lift stiles and their opals against the sky.
    // Trim and gallery rails still merge in the upper third.
    if(finish>6.5){
     // The casing at each landing follows the two 3.9 m shafts.
     // Keep this division in the folded fascia as well as its base.
     float side=abs(craftW.z)-4.05;
     float w=max(.002,.55*fwidth(side));
     float flank=smoothstep(-w,w,side);
     vec3 nearTrim=old.r>.41?${rgb('oak')}:${rgb('key')};
     vec3 dark=mix(${rgb('ocean')},${rgb('key')},.72);
     vec3 collar=mix(${rgb('sky')},${rgb('returnFace')},.17);
     diffuseColor.rgb=mix(nearTrim,mix(collar,dark,flank),smoothstep(24.,83.,range));
    }else if(finish>4.5){
     vec3 tower=finish>5.5?${rgb('warmPool')}:${rgb('key')};
     diffuseColor.rgb=mix(tower,farLayer,.38*smoothstep(64.,195.,range));
    }else diffuseColor.rgb=mix(local,farLayer,smoothstep(22.,75.,range));
   }else{
   vec3 v=normalize(cameraPosition-craftW);
   vec3 refl=reflect(-v,n);
   float sky=max(0.,n.y);
   float key=dot(n,vec3(-.34,.76,-.55));
   float soft=.81+.15*key+.19*sky;
   float grazing=clamp(1.-abs(dot(n,v)),0.,1.);
   float s=grain.z;
   vec3 warm=vec3(1.,.64,.29);
   vec3 tint=mix(vec3(1.,.97,.938),vec3(.29,.214,.17),shopNight);
   vec3 albedo=diffuseColor.rgb;
   float repeatU=grain.x*(s<3.5?14.:15.);
   float footprint=max(.0002,fwidth(repeatU));
   float rib=fract(repeatU);
   float visible=1.-smoothstep(.16,.83,footprint);
   float echo=.5+.5*sin(7.4*refl.x+2.*refl.y+3.2*refl.z);
   if(s>6.5){
    // Cross-laid bridge deck. Straight grain runs across every stave,
    // while the highlight follows the full length of the lacquered walk.
    vec2 plank=craftW.xz;
    float course=floor(plank.y*4.);
    float stripe=fract(plank.y*4.);
    float tinting=.93+.11*sin(course*174.87)+.082*sin(course*9.7);
    float line=sin(plank.y*249.+.9*sin(plank.x*4.+course)+1.84*cos(plank.y*48.));
    float nearField=1.-smoothstep(.004,.037,fwidth(plank.y));
    albedo*=tinting*(.98+.059*line*nearField);
    albedo*=1.-.59*smoothstep(.469,.497,abs(stripe-.5))*(1.-smoothstep(.012,.146,fwidth(plank.y)));
    albedo+=.09*pow(grazing,2.)*vec3(.76,.87,.97)+.06*pow(echo,14.)*warm;
   }else if(s>5.5){
    // Fine hide grain, wide satin highlight and amber bounce at the welt.
    float a=dot(craftW,vec3(287.,465.,238.));
    float b=dot(craftW,vec3(-521.,76.,372.));
    float hide=sin(a+2.*cos(b))*.053+sin(b*1.72)*.038;
    albedo*=.92+hide*(1.-smoothstep(.75,3.2,fwidth(a)))+.07*echo;
    albedo+=warm*(.102*pow(echo,22.)+.145*pow(grazing,3.));
   }else if(s>4.5){
    // Basket work, two offset over-under rows with a reed at each end.
    vec2 uvw=grain.xy*vec2(18.,53.);
    float weave=sin(uvw.x*3.14159)*cos(uvw.y*3.14159);
    float band=abs(fract(uvw.y)-.5);
    float weight=1.-smoothstep(.29,.82,max(fwidth(uvw.x),fwidth(uvw.y)));
    albedo*=mix(.83,1.+.31*weave-.51*smoothstep(.29,.48,band),weight);
   }else if(s>2.5){
    float slope=sin(rib*6.283185);
    float dip=1.-smoothstep(.35,.497,abs(rib-.5));
    float depth=mix(1.,s<3.5?.28+.75*dip+.21*slope:.74+.27*dip+.11*slope,visible);
    float wood=.94+.102*sin(floor(repeatU)*13.61)+.065*sin(3.81*floor(repeatU));
    wood+=.065*sin(56.*repeatU+1.1*sin(3.4*grain.y+floor(repeatU)))*(1.-smoothstep(.025,.13,footprint));
    if(s<3.5)albedo*=mix(.89,wood,visible);
    albedo*=depth;
    float rim=exp(-16.*abs(grain.y-.116));
    albedo+=rim*warm*(.37+.16*shopNight);
   }
   vec3 color=albedo*tint*soft;
   if(s>.5&&s<1.5){
    float shine=.52+.53*echo+.68*pow(echo,12.)+.27*grazing;
    color=albedo*shine*mix(vec3(1.),vec3(.6,.49,.315),shopNight);
    color+=warm*pow(echo,22.)*(.16+.13*shopNight);
   }else if(s>1.5&&s<2.5){
    color=albedo*vec3(1.73,1.21,.94)*(.96+sky*.08-.21*pow(grazing,2.));
   }else color+=.047*pow(grazing,3.)*vec3(.82,.87,.94);
   diffuseColor.rgb=color;
   }`);
 };
 m.onBeforeCompile.desktopRigid=true;
 metalworkMaterials.set(m,{hook:m.onBeforeCompile,render:m.onBeforeRender,night});return m;
}

// Carry the circulation finish in the existing profile attribute. The
// winter rink, community finish and loose furniture retain their own recipes.
export function metalwork(night,enamel=false){
 // Lake bridge planks still use the original deck grain.
 const shift=enamel==='cafe'?32:enamel==='lake'?16:enamel?8:0;
 const pos=[],uv=[],col=[],kind=[],indices=[],c=new T.Color();
 function quad(a,b,d,e,finish,u0,u1,v0,v1){
  const k=pos.length/3;
  pos.push(...a,...b,...d,...e);indices.push(k,k+1,k+2,k+2,k+1,k+3);
  uv.push(u0,v0,u1,v0,u0,v1,u1,v1);
  const [hex,type]=finish;c.setHex(hex);
  for(let i=0;i<4;i++){col.push(c.r,c.g,c.b);kind.push(shift===16&&type===7?type:type+shift);}
 }
 function rail(profile,at,steps){
  for(let j=0;j<steps.length-1;j++){
   const [a,u]=steps[j],[b,v]=steps[j+1];
   for(let i=1;i<profile.length;i++){
    const [r,h,finish]=profile[i-1],[R,H]=profile[i];
    if(!finish)continue;
    quad(at(a,r,h),at(b,r,h),at(a,R,H),at(b,R,H),finish,u,v,h,H);
   }
  }
 }
 function round(x,y,z,profile,sides=48,from=0,to=Math.PI*2){
  const radius=Math.max(...profile.map(p=>p[0]));
  const steps=Array.from({length:sides+1},(_,i)=>{const a=from+(to-from)*i/sides;return [a,(a-from)*radius];});
  rail(profile,(a,r,h)=>[x+r*Math.cos(a),y+h,z+r*Math.sin(a)],steps);
 }
 function frame(x,y,z,w,d,profile,yaw=0){
  const c=Math.cos(yaw),s=Math.sin(yaw);
  rail(profile,([i,j],r,h)=>{
   const dx=i*(.5*w+r),dz=j*(.5*d+r);
   return [x+dx*c+dz*s,y+h,z+dz*c-dx*s];
  },[[[-1,-1],0],[[1,-1],w],[[1,1],w+d],[[-1,1],2*w+d],[[-1,-1],2*(w+d)]]);
 }
 function finish(root,name,instances){
  if(!indices.length)return 0;
  const g=new T.BufferGeometry();g.setIndex(indices);
  for(const [key,array,n] of [['position',pos,3],['color',col,3],['surface',kind,1],['uv',uv,2]])
   g.setAttribute(key,new T.Float32BufferAttribute(array,n));
  g.computeBoundingSphere();
  if(instances&&!instances.length){g.dispose();return 0;}
  const mat=inlayMaterial(night);
  const o=instances?new T.InstancedMesh(g,mat,instances.length):new T.Mesh(g,mat);
  if(instances){
   instances.forEach((m,i)=>o.setMatrixAt(i,m));
   o.computeBoundingSphere();
  }
  o.name=name;o.userData={noCollide:true,renderOnly:true};root.add(o);
  return indices.length/3*(instances?instances.length:1);
 }
 return {round,frame,quad,rail,finish};
}
