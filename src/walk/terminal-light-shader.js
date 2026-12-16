// The existing shaded, opaque desktop passes all carry the same world position.
// Work in linear light, after the material response and before ACES. Nothing
// modifies depth, vertex order, transparency, the guide's UVs or the shadow pass.
export const terminalLight=`
uniform highp vec4 uLounge;
#define LEO_INTERIOR_LIGHT
vec3 leoSurface=vec3(0.);
vec2 leoFittings=vec2(0.);

// The ceiling plan is a staggered lattice. Find a diffuser in the row above
// the fragment and the two neighbouring rows for a continuous penumbra.
float leoPool(vec2 w,float deck){
 vec2 unit=vec2(3.12,2.65);
 vec2 q=w/unit;
 float period=deck==19.?14.:6.;
 float falloff=0.;
 for(int i=-1;i<=1;i++){
  float row=floor(q.y+.5)+float(i);
  vec2 toLens=vec2(mod(q.x+2.*row+600.+period*.5,period)-period*.5,q.y-row)*unit;
  float l=max(0.,1.-dot(toLens,toLens)*.049);
  falloff+=l*l*l;
 }
 return falloff;
}
void leoPanel(inout vec3 light,vec3 w,float fade){
 float role=leoSurface.x,look=leoSurface.y,deck=leoSurface.z;
 vec3 hue=look==1.?vec3(1.,.662,.329):look==3.?vec3(.47,.79,1.):
          look==2.?vec3(.65,.85,1.):vec3(1.,.87,.692);
 float pool=leoPool(w.xz,deck);
 vec3 response=vec3(.666,.68,.718)+hue*(.559*pool);
 if(role==2.){
  float h=w.y+39.7-(deck-1.)*4.;
  // Edge shadow below the cornice and at the foot of each wall, with a
  // warmer return just below the top rail.
  response*=.65+.35*smoothstep(0.,.45,h)*(1.-smoothstep(3.02,3.88,h));
  response+=hue*(.16+.32*pool)*exp(-3.6*abs(h-3.24));
 }else if(role==3.){
  response+=hue*.48*pool*pool;
 }else{
  vec3 ray=w-cameraPosition;
  vec2 bounce=ray.xz/max(.6,-ray.y);
  float gloss=leoPool(w.xz+3.6*bounce,deck);
  float grazing=1.-inversesqrt(1.+dot(bounce,bounce));
  response+=hue*.32*gloss*gloss*grazing;
 }
 // The furniture map is shared with the existing wall shade pass. A
 // wider, soft bounce collects under the actual seats and worktops.
 if(role==1.)response*=1.-.46*sqrt(leoFittings.x);
 response+=hue*.13*leoFittings.y;
 light*=mix(vec3(1.),response,fade);
}

// The first atlas pair contains floor contact and leaf transmission.
// Above the floor only transmission is used, so we can project that
// lookup along the incoming light without another texture read.
const vec3 leoSun=vec3(4.8,3.32,-1.6);
vec4 leoLightAt(vec2 w,float height){
 vec2 size=vec2(textureSize(uPractical,0));
 vec2 p=clamp((w+vec2(160.,80.))*16.,vec2(.5),vec2(1279.5,1023.5));
 vec2 q=p;
 if(height>.095&&height<leoSun.y)
  q=clamp(p-leoSun.xz*(16.*height/leoSun.y),vec2(.5),vec2(1279.5,1023.5));
 p.y+=size.y-1024.;
 q.y+=size.y-1024.;
 return vec4(textureLod(uPractical,q/size,0.).rg,textureLod(uPractical,(p+vec2(1280.,0.))/size,0.).rg);
}
float leoStripe(float x,float radius,float aa){
 return (1.-smoothstep(max(0.,radius-aa),radius+aa,abs(x)))*min(1.,radius/aa);
}
// Compass rose in the existing parquet at the centre of the welcome sign.
// Fold the four main and four half points separately so their facets catch
// a different side of the skylight. Subpixel inlays fade with distance.
void leoRose(inout vec3 wood,vec2 p,float aa,float gloss){
 float r=length(p);
 if(r>1.65||aa>=.08)return;
 float a=atan(p.y,p.x+.00001);
 float shimmer=.5+.5*cos(3.*a+.6+gloss*4.);
 vec3 gold=vec3(.685,.383,.108)*(.6+.7*shimmer)+gloss*.08;
 vec3 dark=vec3(.061,.028,.015)+wood*.28;
 float stamp=leoStripe(r-1.32,.065,aa);
 vec3 face=mix(wood,dark,stamp);
 float rim=leoStripe(r-1.38,.017,aa)+leoStripe(r-1.242,.009,aa)+leoStripe(r-1.018,.009,aa);
 float tick=abs(fract(a*7.639437+.5)-.5)*.169;
 rim+=leoStripe(tick,.012,aa)*leoStripe(r-1.32,.031,aa);
 face=mix(face,gold,clamp(rim,0.,1.));
 for(int i=0;i<2;i++){
  vec2 q=(i==0?mat2(.7071,-.7071,.7071,.7071):mat2(1.))*p;
  if(abs(q.y)>abs(q.x))q=vec2(q.y,-q.x);
  q*=sign(q.x+.000001);
  float edge=abs(q.y)+q.x*.153-(i==0?.141:.221);
  face=mix(face,dark,1.-smoothstep(.017-aa,.017+aa,edge));
  vec3 facet=mix(gold*.56,gold*1.2,smoothstep(-aa,aa,q.y));
  face=mix(face,facet,1.-smoothstep(-aa,aa,edge));
 }
 face=mix(face,dark,1.-smoothstep(.166-aa,.166+aa,r));
 face=mix(face,gold,leoStripe(r-.134,.014,aa)+leoStripe(r,.065,aa));
 wood=mix(wood,face,1.-smoothstep(.03,.08,aa));
}
// Stitched segments, brass welting and a recessed light in the seat plinth.
// Coordinates follow the two planter radii and the actual seat extrusions.
void leoSeat(inout vec3 light,vec3 albedo,vec2 p,float h,float aa){
 vec2 local=p-vec2(-2.5,2.2);
 bool tree=dot(local,local)<13.;
 if(!tree){
  float x=p.x<0.?-13.:13.;
  local=p-vec2(x+(p.y>0.?.5:0.),p.y<0.?-9.5:9.5);
 }
 float r=length(local),s=r-(tree?2.:1.2);
 if(s<-.09||s>.76||h<.034||h>.91)return;
 float angle=atan(local.y,local.x);
 float shift=cos(angle*5.+.6)*.5+.5;
 float fillet=clamp(1.-aa*18.,0.,1.);
 vec3 brass=vec3(.73,.377,.106)*(.56+1.55*shift*shift);
 float section=abs(fract(angle*(tree?3.8197186:2.5464791)+.5)-.5);
 // Outer walls of the two 80-segment annuli. Avoid tinting props or a
 // visitor in front of the seats, independent of existing contact shade.
 if(h<.3&&abs(s-.74)<.004){
  float groove=.5+.5*cos(angle*(tree?224.:160.));
  vec3 wood=vec3(.146,.053,.023)*(.8+.67*shift)*(.87+.25*groove*fillet);
  light=mix(wood,brass,leoStripe(h-.254,.014,aa)+leoStripe(h-.055,.012,aa));
  light+=vec3(1.,.53,.16)*(.33*exp(-25.*abs(h-.115))+2.*leoStripe(h-.115,.009,aa));
  light*=.56+.44*smoothstep(.04,.16,h);
 }else if(s>.105&&h>.29&&h<.456&&albedo.r>albedo.b*1.35){
  float seam=leoStripe(section,.009,aa);
  float hem=leoStripe(section-.027,.0045,aa)+leoStripe(s-.688,.006,aa);
  light*=vec3(.84,.68,.58)*(.69+.31*smoothstep(.0,.085,section))*(1.-.55*seam*fillet);
  light*=.65+.35*smoothstep(.139,.28,s);
  light+=vec3(.36,.172,.049)*(.68*hem*fillet+leoStripe(h-.411,.006,aa)*.62);
 }else if((abs(s-.14)<.004||abs(s)<.012)&&h>.46&&h<.901){
  // Keep the loose sage cushions, only pick up the porcelain and backrest.
  float band=leoStripe(h-.825,.018,aa)+leoStripe(h-.54,.009,aa);
  float flute=cos(angle*(tree?160.:96.));
  light*=vec3(.7,.79,.78)*(.91+.09*flute*fillet);
  light=mix(light,brass,clamp(band,0.,1.));
 }
}

void leoInterior(inout vec3 light,vec3 w,vec3 albedo,vec3 viewNormal){
 if(uLounge.w<.5||w.y< -39.83||w.y>41.)return;
 vec3 local=w-uLounge.xyz;
 vec2 p=local.xz;
 float h=local.y;
 float aa=clamp(length(fwidth(w))*.36,.001,.08);
 float fade=1.-smoothstep(40.,87.,distance(w,cameraPosition));
 if(fade<=0.)return;
 if(leoSurface.x>0.)leoPanel(light,w,fade);
 if(h<-.09||h>7.36||abs(p.x)>45.||p.y< -27.||p.y>35.)return;
 float level=(1.-smoothstep(3.38,3.8,h));
 float hall=(1.-smoothstep(25.92,26.15,abs(p.x)))*(1.-smoothstep(16.7,17.1,p.y)) * smoothstep(-27.,-24.5,p.y);
 float foyer=(1.-smoothstep(36.,44.,abs(p.x)))*(1.-smoothstep(30.,35.,p.y))*smoothstep(-27.,-24.,p.y);
 float zone=mix(hall,foyer,level)*fade*(1.-smoothstep(7.30,7.36,h));
 if(zone<=0.)return;
 vec3 old=light;
 vec4 map=leoLightAt(w.xz,h);
 float floorMask=1.-smoothstep(.065,.095,h);
 float roof=smoothstep(2.84,3.24,h)*level;
 float pane=1.-smoothstep(-22.,-7.,p.y);
 float warm=map.b;
 // Preserve the adjoining foyer palette outside the room.
 vec3 amber=mix(vec3(1.,.56,.209),vec3(1.,.48,.135),hall);
 vec2 ring=(p-vec2(-4.,0.))/vec2(9.5,4.1);
 float rim=abs(length(ring)-1.);
 float halo=exp(-8.6*rim);
 float lower=1.-smoothstep(1.3,3.25,h);
 // Keep cool window fill, with a warmer return from the parquet and a
 // soft penumbra under the rim. All energy is added before tone mapping.
 float sky=1.-smoothstep(.74,1.66,length(ring));
 vec3 fill=vec3(.29,.239,.227)+vec3(.075,.12,.165)*pane;
 fill+=vec3(.565,.338,.134)*map.a*(.73+1.45*roof);
 fill+=amber*warm*(.53+lower*.98);
 fill+=vec3(.42,.49,.55)*sky;
 fill+=vec3(1.18,.59,.173)*roof*halo;
 fill+=vec3(.23,.108,.033)*lower*(1.-floorMask);
 float beam=map.g*(1.-smoothstep(2.96,3.29,h));
 // A single oblique key, in the same direction as the projected canopy.
 // The slope of the face controls direct light; the shadowed side still
 // picks up soft light from the room. A low grazing angle catches the rim.
 vec3 n=viewNormal*mat3(viewMatrix);
 float facing=dot(n,normalize(leoSun));
 float upright=smoothstep(.08,.35,h)*(1.-smoothstep(2.35,3.1,h));
 float edge=1.-clamp(dot(n,normalize(cameraPosition-w)),0.,1.);
 float rimLight=edge*edge*edge*(.45+.55*max(0.,facing));
 fill=mix(fill,max(fill,vec3(.53,.53,.64)),upright);
 fill+=vec3(2.36,1.39,.56)*beam*max(0.,facing);
 // Let indirect light continue up through the garden opening.
 if(h>3.38){
  vec3 garden=vec3(.835,.91,.975)+vec3(.47,.41,.28)*map.g;
  fill=mix(fill,garden+vec3(.52,.44,.16)*sky,smoothstep(3.38,4.,h));
 }
 light*=mix(vec3(.78,.803,.85)+amber*warm*.81,fill,hall);
 light+=hall*upright*(vec3(.42,.214,.074)*rimLight+vec3(.016,.019,.027)*max(n.y,0.));
 if(h>3.22&&h<3.36&&rim<.14){
  // Follow the aperture, including the long sides of its oval.
  float bevel=(length(ring)-1.)/length(ring/vec2(9.5,4.1));
  float brass=leoStripe(bevel-.095,.023,aa)+leoStripe(bevel-.19,.009,aa);
  light=mix(light,vec3(.75,.438,.169)*(.73+.27*cos(ring.x*11.)),min(brass,1.));
 }
 if(h>.032&&h<.92&&hall>.99)leoSeat(light,albedo,p,h,aa);
 if(floorMask>0.){
  // The projected window bays are fixed to the deck. The specular return
  // moves with the eye, using the reflected ray to the coffer plane.
  float phase=(p.x-.34*p.y+26.)/3.16;
  float bars=1.-smoothstep(.393,.495,abs(fract(phase)-.5));
  float reach=smoothstep(-25.,-19.,p.y)*(1.-smoothstep(-16.,-6.,p.y));
  vec2 slope=(w.xz-cameraPosition.xz)/max(.45,cameraPosition.y-w.y);
  vec2 reflected=w.xz+3.25*slope;
  float grazing=smoothstep(.2,1.,1.-inversesqrt(1.+dot(slope,slope)));
  float glow=leoLightAt(reflected,0.).a*(1.-smoothstep(18.,25.,length(reflected-uLounge.xz)));
  float inSky=length((reflected-uLounge.xz-vec2(-4.,0.))/vec2(9.5,4.1));
  float timber=smoothstep(.035,.18,albedo.r-albedo.b);
  vec3 base=light;
  base*=mix(vec3(1.),vec3(.69,.68,.67),timber);
  base+=vec3(.043,.092,.156)*reach*bars;
  float grain=clamp(.54+albedo.r*.76,.55,1.);
  base+=vec3(.17,.162,.136)*(1.-smoothstep(.26,1.47,inSky))*(.32+grazing)*grain;
  base+=vec3(.52,.274,.082)*glow*(.18+grazing)*grain;
  // The warm directional return follows the surface sheen without
  // painting a bright reflection over the entire cream side aisle.
  base+=vec3(.29,.149,.04)*beam*grain*(.22+grazing);
  base+=vec3(.105,.048,.016)*halo;
  if(h<.041&&abs(p.x+14.6)<1.65&&abs(p.y)<1.65)leoRose(base,p+vec2(14.6,0.),aa,grazing);
  light=mix(light,base,floorMask*hall);
  light+=floorMask*amber*warm*.077;
  light*=1.-floorMask*.83*map.r;
 }
 light=mix(old,light,zone);
}
`;
