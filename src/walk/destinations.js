import * as T from 'three';
import {readingLights,dockingLights,blossomLight,domeLight} from './destination-lights.js';

const {smoothstep,lerp}=T.MathUtils;
// Light is applied only during the actual view draw. Room moods and the
// ship clock remain authoritative, including on teleports and photo shots.
export function createDestinations({scene,sky,hemi,fill,dome}){
 const groups=[];
 function area(name){
  const root=new T.Group();root.name=name;root.visible=false;
  root.userData={noCollide:true,renderOnly:true};groups.push(root);scene.add(root);return root;
 }
 const observation=area('Observation / evening'),lake=area('Reflection Lake / evening');
 const hangar=area('Transfer / night shift'),garden=area('Blossom / sun'),hydro=area('Hydro-Nip / gardens');
 const club=area('Keel Club / sunset');
 readingLights(observation);
 dockingLights(hangar);blossomLight(garden);
 if(dome)domeLight(hydro,dome);
 const mars=sky.getObjectByName('Mars')?.material.uniforms?.observation;
 const sun=new T.Color(),bounce=new T.Color(),direct=new T.Color(),fog=new T.Color(),aim=new T.Vector3();
 const moon=new T.Color(0x9cdbff),tint=new T.Color(),direction=new T.Vector3();
 let h,f,e,active=null;
 function begin(eye,night,enabled){
  const {x,y,z}=eye;
  if(!enabled){
   // Leave the brass lamps on their tables on Performance too,
   // even without the temporary window lighting and environment.
   observation.visible=y>26.3&&y<33.8&&x>170&&x<213&&Math.abs(z)<55;
   return;
  }
  let mix=0,ambient,key,env,top,ground,light,haze,dx,dy,dz;
  if(y>26.3&&y<33.8&&x>170&&x<213&&Math.abs(z)<55){
   active=observation;
   mix=smoothstep(x,170,179);
   ambient=.18;key=.39;env=.091;top=0x739fff;ground=0x53507e;light=0xffae7e;haze=0x293854;
   dx=1;dy=.28;dz=.21;
   if(mars)mars.value=mix;
  }else if(y>-20&&y<-14&&x>0&&x<132&&z>-58&&z<11){
   active=lake;
   mix=smoothstep(x,0,20)*(1-smoothstep(x,115,132))*(1-smoothstep(z,4,11))*(1-smoothstep(y,-17,-14));
   ambient=lerp(.52,.24,night);key=lerp(.36,.19,night);env=lerp(.16,.075,night);
   top=0x62c5ff;ground=0x867364;light=0xffc783;haze=0x315575;
   dx=.45;dy=.58;dz=-.82;
  }else if(y>-35.7&&y<-28.4&&x>148&&x<220&&Math.abs(z)<54){
   active=hangar;mix=smoothstep(x,148,157)*(1-smoothstep(Math.abs(z),44,54));
   ambient=.31;key=.48;env=.138;top=0x91beff;ground=0x827c85;light=0xffcb87;haze=0x4a6485;
   dx=-.86;dy=.51;dz=.37;
  }else if(y>24.3&&y<35.5&&x>97&&x<132&&z>28&&z<62){
   active=garden;mix=1-smoothstep(7,17,Math.hypot(x-114.5,z-46));
   ambient=.59;key=1.29;env=.26;top=0xc9dbff;ground=0xe4a284;light=0xffce87;haze=0xdfcbd0;
   dx=.73;dy=.76;dz=-.61;
  }else if(dome&&y>24.3&&y<35.5&&x<-88&&x>-141&&z<-24&&z>-62){
   active=hydro;mix=1-smoothstep(10,19,dome.centre.distanceTo(eye));
   ambient=.41;key=.43;env=.18;top=0x977aff;ground=0x138295;light=0x56ffcc;haze=0x291c55;
   dx=.42;dy=.31;dz=-.87;
  }else if(y<-40.2&&y>-55.5&&Math.abs(z)<66){
   active=club;mix=1-smoothstep(-45,-40.2,y);
   ambient=.59;key=1.04;env=.21;top=0xffb598;ground=0x774568;light=0xff914b;haze=0xd48e82;
   dx=.79;dy=.27;dz=.63;
  }else return;
  active.visible=mix>.001;
  h=hemi.intensity;f=fill.intensity;e=scene.environmentIntensity;
  sun.copy(hemi.color);bounce.copy(hemi.groundColor);direct.copy(fill.color);aim.copy(fill.position);
  hemi.color.lerp(tint.setHex(top),mix);hemi.groundColor.lerp(tint.setHex(ground),mix);
  tint.setHex(light);if(active===lake)tint.lerp(moon,night);
  fill.color.lerp(tint,mix);fill.position.lerp(direction.set(dx,dy,dz),mix);
  hemi.intensity=lerp(h,ambient,mix);fill.intensity=lerp(f,key,mix);scene.environmentIntensity=lerp(e,env,mix);
  if(scene.fog){fog.copy(scene.fog.color);scene.fog.color.lerp(tint.setHex(haze),mix);}
 }
 function end(){
  if(!active){observation.visible=false;return;}
  active.visible=false;active=null;
  hemi.color.copy(sun);hemi.groundColor.copy(bounce);fill.color.copy(direct);fill.position.copy(aim);
  hemi.intensity=h;fill.intensity=f;scene.environmentIntensity=e;
  if(scene.fog)scene.fog.color.copy(fog);
  if(mars)mars.value=0;
 }
 return {begin,end,dispose(){
  end();
  for(const root of groups){
   root.removeFromParent();
   root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose();o.dispose?.();}});
  }
 }};
}
