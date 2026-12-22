// The Keel Loop and the wave pool share the club's surf clock. One
// depth-writing surface per water body. Distances here are in metres.
import * as T from 'three';
import {rgb} from '../album.js';
import {KEEL_KEY} from './keel-club-lantern.js';

const common=`
varying vec3 vSheet;
varying vec2 vShore;
uniform float uSurfT;
uniform vec2 uRiderAt;
// A cut with one screen pixel of antialiasing, fading the narrow
// strokes out as a group just before they would strobe at a grazing view.
float lay(float d){
 float a=max(.0001,.55*fwidth(d));
 return 1.-smoothstep(-a,a,d);
}
float rule(float d){
 float w=max(.0001,fwidth(d));
 return (1.-smoothstep(.15*w,1.24*w,abs(d)))*(1.-smoothstep(.24,.85,w));
}
float crest(float d,float width){
 return lay(abs(d)-width)*(1.-smoothstep(width,4.*width,max(.0001,fwidth(d))));
}
// One broken stroke of warm glass from the long port light.
// Reflect only the opal at its actual height, past the gap for the core.
float opal(vec3 p,float top){
 vec2 q=p.xz+(p.xz-cameraPosition.xz)*((top-p.y)/max(.16,cameraPosition.y-p.y));
 float rim=abs(q.y-(${KEEL_KEY.z}))-3.72;
 float cap=min(abs(q.x)-123.,abs(q.x-171.)-23.);
 return lay(max(rim,cap));
}
`;

function loop({bridges,river,landing,ceiling,current}){
 const nearest=bridges.side.map(x=>`abs(src.x-(${x.toFixed(1)}))`).reduce((a,b)=>`min(${a},${b})`);
 return `
 float along=vShore.x-${current}*uSurfT;
 float across=vShore.y;
 float edge=min(across,${river.width.toFixed(1)}-across);
 // Two unequal wakes, with open water between. Lengths divide the
 // exact distance of the current over one cycle of the wave clock.
 float a=abs(fract(along/18.)-.5),b=abs(fract((along+4.)/13.)-.5);
 float wake=across-2.+.29*sin(.58*across+along*.349066);
 float notch=across-5.32+.42*sin(along*.483322);
 float rip=crest(wake,.063-.04*smoothstep(.03,.132,a))*lay(a-.124)
   +crest(wake-.18,.033)*lay(abs(a-.096)-.027)
   +crest(notch,.065-.041*smoothstep(.02,.083,b))*lay(b-.078);
 vec3 sea=mix(${rgb('teal')},${rgb('ocean')},.36);
 sea=mix(sea,${rgb('mint')},opal(vSheet,${(ceiling-1).toFixed(2)}));
 sea=mix(sea,${rgb('frost')},.7*lay(edge-.29));
 // Shear the bridge deck down to the river along the hall key.
 // Use the half-sine rise of the walk itself and include its two landings.
 float u=(across+${landing.toFixed(1)})/${(river.width+2*landing).toFixed(1)};
 float h=${river.drop}+${river.rise}*sin(u*3.141593);
 vec2 src=vSheet.xz-vec2(${KEEL_KEY.dx},${KEEL_KEY.dz})*h;
 float bank=${nearest};
 float gap=vSheet.x<${(river.aft+river.width).toFixed(1)}?abs(src.y):bank;
 float bar=lay(gap-${(bridges.width/2).toFixed(1)});
 sea=mix(sea,mix(${rgb('ocean')},${rgb('pine')},.44),bar);
 sea=mix(sea,${rgb('ink')},rule(edge-.27));
 // The close water belongs to the ring's bow wave. Let the long
 // current marks break around that patch and reform downstream.
 vec2 wash=vSheet.xz-uRiderAt;
 rip*=smoothstep(10.,23.,dot(wash,wash));
 diffuseColor.rgb=mix(sea,${rgb('opal')},min(1.,rip)*(1.-.72*bar));
`;
}

function lagoon({ceiling,beach}){
 return `
 vec2 p=vSheet.xz;
 float wind=p.y*.59+uSurfT*.628319;
 float roll=.52*sin(wind)+.19*sin(p.y*1.27-uSurfT*.628319);
 float tongue=1.04+.36*sin(p.y*.26-.628319*uSurfT);
 float d=26.*(fract((vShore.x+2.6*uSurfT)/26.)-.294)+.43*roll;
 // The bank stands a little above still water. Carry the white
 // edge onto the wet sloping apron as the breaker runs out.
 float dry=p.x-(${beach.toFixed(1)});
 float toe=dry-4.2-1.16*sin(.628319*uSurfT)-roll;
 float shoal=lay(8.85+.53*roll+.38*sin(.34*p.y)-dry);
 vec3 sea=mix(${rgb('teal')},${rgb('ocean')},.21);
 vec3 lip=mix(${rgb('teal')},${rgb('frost')},.58);
 sea=mix(lip,sea,shoal);
 // A single opaque dye under the crest. No multiplying the tones
 // of the inner shallows and the outer basin in the reflection.
 sea=mix(sea,${rgb('mint')},opal(vSheet,${(ceiling-1).toFixed(2)}));
 float high=lay(10.4-dry);
 float face=lay(abs(d+1.55)-1.46)*high;
 sea=mix(sea,mix(${rgb('teal')},${rgb('ocean')},.65),face);
 float line=high*rule(d+.21)+(1.-high)*rule(toe+.24);
 sea=mix(sea,${rgb('ink')},min(1.,line));
 float spray=lay(abs(d-.15)-.34*tongue)*high;
 spray+=crest(d-.98-roll*.47,.12)*lay(roll-.09)*high;
 spray+=lay(abs(toe)-.2*tongue)*(1.-high)+crest(toe+1.22,.064)*lay(.14-roll);
 spray+=crest(toe-2.1+roll*.56,.048)*lay(abs(roll)-.27);
 diffuseColor.rgb=mix(sea,${rgb('opal')},min(1.,spray));
`;
}

export function keelWater(clock,spec,wave=''){
 const name=wave?'Keel_club_lagoon':'Keel_club_water';
 const m=new T.MeshBasicMaterial({name,side:T.DoubleSide,toneMapped:false});
 if(wave)m.userData.surf=clock;
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,clock);
  sh.vertexShader=wave+'varying vec2 vShore;varying vec3 vSheet;\n'+sh.vertexShader
   .replace('#include <begin_vertex>',`#include <begin_vertex>
    vShore=uv;
    ${wave?`{
     transformed.y=max(uv.y,position.y+surfH(position.x,position.z));
     transformed.x+=surfLean(position.x,position.z);
    }`:''}
    vSheet=transformed;
   `);
  sh.fragmentShader=common+sh.fragmentShader.replace('#include <color_fragment>',
   '#include <color_fragment>\n'+(wave?lagoon(spec):loop(spec)));
 };
 m.customProgramCacheKey=()=>name+'-opal';
 return m;
}

// Plate lips spill in four unequal ribbons, with two full-height
// openings from the promenade to the island. Fold each ribbon at both
// edges so there is a return when seen along the Loop. The last fold
// fans into the same white wake on the river, just clear of the rider.
export function keelFalls(clock,curtains,top,pool){
 const P=[],U=[];
 function point(a,u,t){P.push(...a);U.push(u,t);}
 function quad(a,b,c,d,u,v,r,s){
  point(a,u,r);point(b,v,r);point(c,u,s);
  point(c,u,s);point(b,v,r);point(d,v,s);
 }
 for(const {x0,x1,z,s} of curtains){
  const span=x1-x0;
  // Leave one continuous opening between two pairs of falls. From
  // the sheltered walk it frames the wave gate, with the narrow roll
  // as its far edge. No change to the lip, river, foam or shade.
  for(const [k,a,b] of [[0,0,.189],[1,.239,.426],[2,.656,.710],[3,.761,.995]]){
   const l=x0+span*a,w=span*(b-a);
   // Centre line and width down the fall. The rolls unfold quickly
   // as the water comes over the edge and then fall nearly straight.
   const cuts=[[0,.96,0,.34],[.025,1,0,.29],[.11,.93,.02,.17],[.4,.87,.08,.03],
    [.84,.86,.19,-.01],[.95,.97,.18,-.04],[1,1.06,.14,-.08]];
   const banks=[[0,.11],[.125,0],[.86,.015],[1,.135]];
   const at=([h,spread,drift,out],[u,q])=>[l+w*(.5+(u-.5)*spread)+drift*Math.sin(k*3.7+1.2),top+(pool-top)*h,z+s*(out+q)];
   for(let i=1;i<cuts.length;i++){
    const m=cuts[i-1],n=cuts[i];
    for(let j=1;j<banks.length;j++){
     const p=banks[j-1],q=banks[j];
     quad(at(m,p),at(m,q),at(n,p),at(n,q),p[0],q[0],m[0],n[0]);
    }
   }
   // A broken scallop in plan, flush with the foot of each fall.
   for(let j=0;j<12;j++){
    const t=j/12,h=(j+1)/12;
    const edge=u=>[l+w*(u*1.22-.11),pool+.023,z-s*(.31+.27*Math.sin(Math.PI*u)+.16*Math.sin(u*18+k))];
    const foot=u=>[l+w*(u*1.22-.11),pool+.023,z+s*.26];
    quad(foot(t),foot(h),edge(t),edge(h),t,h,1,1.15);
   }
  }
 }
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(P,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(U,2));
 g.computeVertexNormals();
 const m=new T.MeshBasicMaterial({name:'Keel_club_waterfall',side:T.DoubleSide,toneMapped:false});
 m.onBeforeCompile=sh=>{
  Object.assign(sh.uniforms,clock);
  sh.vertexShader='varying vec3 vSheet;varying vec2 vShore;\n'+sh.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
    vSheet=position;vShore=uv;`);
  sh.fragmentShader=common+sh.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
    float h=vShore.y,u=vShore.x;
    // One folding lip. The highlight narrows and lengthens over
    // the same ten second clock as the river. Keep the two face
    // colours flat, clear of the white scallop at water height.
    float edge=u+.018*sin(vSheet.x*2.+4.*h-uSurfT*3.141593);
    float curl=min(edge,1.-edge);
    float run=fract(h*.79-.4*uSurfT+.08*vSheet.x);
    vec3 bright=mix(${rgb('teal')},${rgb('frost')},.56);
    vec3 returnSide=mix(${rgb('teal')},${rgb('ocean')},.54);
    vec3 tint=mix(bright,returnSide,lay(curl-.146));
    float line=rule(edge-.146);
    float comb=lay(abs(edge-.742)-.04+.021*cos(run*6.283185));
    // A crest rising at most 23 cm above the Loop. From the
    // promenade the rail hides its foot, from the river it joins
    // the small, horizontal wash at the bottom of the same fold.
    float breakAt=.969+.014*cos(14.*u)+.006*sin(32.*u+6.283185*uSurfT);
    float foam=lay(breakAt-h);
    tint=mix(tint,${rgb('opal')},max(comb,foam));
    line=max(line*(1.-foam),rule(breakAt-h));
    diffuseColor.rgb=mix(tint,${rgb('ink')},min(1.,line));
  `);
 };
 m.customProgramCacheKey=()=>'keel-spouts';
 const mesh=new T.Mesh(g,m);mesh.name=m.name;return mesh;
}
