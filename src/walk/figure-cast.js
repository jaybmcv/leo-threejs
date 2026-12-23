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
 // Roll from heel to toe rather than stamping a disc at each ankle.
 vec2 boot=vec2(dot(d,vBearing),dot(d,vec2(-vBearing.y,vBearing.x)));
 float sole=length(vec2(boot.x,max(0.,abs(boot.y)-.116)))-(.182+.012*boot.y);
 float calf=mix(.092,.137,smoothstep(.04,.42,t))+.060*smoothstep(.69,.80,t);
 return min(sole,length(d-leg*t)-calf);
}
float figureCast(vec2 q,vec4 vHeels,vec2 vBearing){
 vec2 p=q*vec2(1.,4.);
 vec4 feet=vHeels*vec4(1.,4.,1.,4.)-vec4(0.,4.*${stanceOrigin},0.,4.*${stanceOrigin});
 float left=trouser(p,feet.xy,1.,vBearing);
 float right=trouser(p,feet.zw,-1.,vBearing);
 // At a grazing angle the gap between the two trouser legs fits
 // inside one screen pixel. Filter the crease where the two distances
 // meet, before taking derivatives. A hard min there makes a row of
 // holes even with depth testing disabled.
 float footprint=fwidth(q.x);
 float r=max(.0001,2.8*min(footprint,.48)*smoothstep(.056,.19,footprint));
 float join=max(0.,r-abs(left-right));
 float pair=min(left,right)-.25*join*join/r;
 float spread=abs(vBearing.x);
 // Clip the trousers into the hem, then follow the taper of the
 // shoulders and the empty notch under each cuff.
 float y=clamp(p.y,-1.39,1.03);
 float waist=.372+.067*smoothstep(-1.,.27,y);
 float coat=length(vec2(p.x,.72*max(0.,abs(y+.06)-.70)))-waist;
 coat=max(coat,-1.31-p.y);
 coat=max(coat,p.y-1.26);
 float sleeve=abs(p.x)-spread*(.476-.12*smoothstep(-.24,.9,y));
 float longArm=abs(p.y+.041);
 float sleeves=length(vec2(sleeve,.56*max(0.,longArm-.71)))-.16;
 sleeves+=.041*(1.-smoothstep(-.76,-.68,y));
 coat=min(coat,sleeves);
 // Cast the lifted tail from the same bearing as the ears. Its root
 // vanishes into the shorts when the key is directly behind the walker.
 float sweep=clamp((p.y+.95)/1.74,0.,1.);
 float hook=vBearing.y*(.25+.565*smoothstep(.0,.76,sweep)-.062*smoothstep(.76,1.,sweep));
 float tail=length(vec2(p.x-hook,p.y+.95-1.74*sweep))-(.157-.065*sweep);
 coat=min(coat,tail);
 // Silhouette of the hood and the head. Project the width between
 // the ear tips on the axis perpendicular to the light. In profile
 // they run together. Keep the ends inside the one contact quad.
 float cheek=p.x-.092*vBearing.y;
 float skull=length(vec2(cheek,(p.y-2.04)*.696))-(.652+.069*spread);
 skull=min(skull,length(vec2(cheek,(p.y-2.30)*.68))-(.574+.068*spread));
 // Bury both ear roots in the crown, even at the widest heading.
 float tip=abs(cheek)-(.073+.35*spread);
 float rise=p.y-3.76;
 float ears=length(vec2(tip,max(0.,rise)))-.094-.121*smoothstep(.0,1.24,-rise);
 ears=max(2.23-p.y,ears);
 return min(min(pair,coat),min(skull,ears));
}`;
