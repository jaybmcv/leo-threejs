// The key shadow sits off centre so its long end can reach the head.
// Express the position of the heels only once, in quad coordinates.
export const stanceOrigin=.81;
export const stanceLength=2.33,catWidth=.42;
export const figureCastGLSL=`
// One stroke from the sole to the hip. The stretched quad is about
// four times as long as it is wide. Work in units of its half width.
float trouser(vec2 p,vec2 heel,float side,vec2 vBearing){
 vec2 d=p-heel;
 // Trace each side to its own shorts leg. The ankle narrows above
 // the shoe and the two calves separate again on the next step.
 vec2 hip=vec2(.246*side*vBearing.x,-1.03);
 vec2 leg=hip-heel;
 float t=clamp(dot(d,leg)/dot(leg,leg),0.,1.);
 float sole=length(vec2(dot(d,vBearing),.722*dot(d,vec2(-vBearing.y,vBearing.x))))-.224;
 return min(sole,length(d-leg*t)-mix(.111,.156,t));
}
float figureCast(vec2 q,vec4 vHeels,vec2 vBearing){
 vec2 p=q*vec2(1.,4.);
 vec4 feet=vHeels*vec4(1.,4.,1.,4.)-vec4(0.,4.*${stanceOrigin},0.,4.*${stanceOrigin});
 float pair=min(trouser(p,feet.xy,1.,vBearing),trouser(p,feet.zw,-1.,vBearing));
 float spread=abs(vBearing.x);
 float coat=length(vec2(p.x,.61*max(0.,abs(p.y-.05)-.55)))-.49;
 // The two sleeves overlap as the wearer turns side-on.
 float sleeves=length(vec2(abs(p.x)-.407*spread,(p.y+.12)*.213))-.214;
 coat=min(coat,sleeves);
 // Silhouette of the hood and the head. Project the width between
 // the ear tips on the axis perpendicular to the light. In profile
 // they run together. Keep the ends inside the one contact quad.
 float cheek=p.x-.092*vBearing.y;
 float skull=length(vec2(cheek,(p.y-2.12)*.70))-(.694+.083*spread);
 float tip=abs(cheek)-(.073+.37*spread);
 float rise=p.y-3.724;
 float ears=length(vec2(tip,max(0.,rise)))-.128+.13*min(0.,rise);
 ears=max(2.34-p.y,ears);
 return min(min(pair,coat),min(skull,ears));
}`;
