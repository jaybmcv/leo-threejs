import * as T from 'three';

export function baggage(p,key){
 const {box,roll,link,pad}=p;
 const trunk=key==='trunk',duffel=key==='weekender',tote=key==='tote';
 const k=trunk?'walnut':tote?'clay':duffel?'juniper':'indigo';
 const trim=trunk?'brass':duffel?'oak':tote?'creamCloth':'aluminium';
 if(tote||duffel){
  pad(0,-.02,0,.632,.315,.407,k);
  box(0,-.114,0,.603,.064,.383,k,.027);
  for(const s of [-1,1]){
   const x=s*.139;
   box(x,-.023,-.204,.038,.252,.022,trim,.006);
   box(x,.122,0,.039,.021,.37,trim,.009);
   box(x,-.023,.202,.038,.247,.021,trim,.006);
   link([x,.121,-.068],[x*.57,.211,-.021],.017,trim);
  }
  link([-.087,.211,-.021],[.087,.211,-.021],.019,trim);
  box(.008,-.019,-.213,.182,.094,.017,trim,.012);
  box(.008,-.019,-.225,.145,.073,.008,'manifest');
  return;
 }
 box(0,-.007,0,.636,.337,.48,k,trunk?.014:.041);
 for(const s of [-1,1]){
  const x=.218*s;
  box(x,-.011,0,.035,.349,.487,trim,.007);
  for(const v of [-1,1])box(.289*s,-.14,.213*v,.055,.067,.058,'graphite',.013);
  box(.148*s,.053,-.245,.043,.089,.022,trim,.006);
  box(.066*s,-.015,-.255,.029,.033,.05,'graphite');
 }
 box(0,.051,0,.641,.013,.487,trim);
 box(0,-.017,-.278,.167,.027,.023,'oak',.009);
 box(-.219,-.036,-.251,.082,.135,.012,'manifest',.004);
 for(const s of [-1,1])box(.091*s,.185,0,.021,.065,.04,'graphite');
 box(0,.216,0,.201,.026,.04,'graphite',.009);
}
function helmet({roll,solid,box}){
 roll(0,-.145,0,.177,.059,'graphite','y',.165,20);
 solid(new T.SphereGeometry(.216,20,12).scale(1,.955,1).translate(0,.049,0),'enamel');
 solid(new T.SphereGeometry(.209,20,10).scale(.951,.728,.876).translate(0,.062,-.058),'brass');
 solid(new T.SphereGeometry(.207,20,10).scale(.891,.675,.858).translate(0,.066,-.073),'blackglass');
 for(const s of [-1,1]){
  roll(.201*s,.035,0,.075,.052,'aluminium','x');
  roll(.229*s,.035,0,.051,.013,'petrol','x');
 }
 box(-.059,.137,-.219,.063,.012,.012,'opal');
}
export function pack(p,key){
 const {roll,solid,box,pad,link}=p;
 if(['trunk','tote','carry','weekender'].includes(key))baggage(p,key);
 else if(key==='helmet')helmet(p);
 else if(key==='buoy'||key==='seals'){
  const buoy=key==='buoy';
  box(0,-.149,0,.514,.053,.373,'graphite',.011);
  for(const z of [-.124,.109]){
   solid(new T.TorusGeometry(.165,.047,7,22).translate(0,.061,z),buoy?'amber':'graphite');
   for(let j=0;j<4;j++)solid(new T.TorusGeometry(.165,.049,7,3,.367)
    .rotateZ(Math.PI*.193+j*Math.PI*.5).translate(0,.061,z),buoy?'enamel':'brass');
   box(0,-.112,z,.115,.065,.12,'softblack');
  }
 }else if(key==='bandage'||key==='suit'){
  for(let j=0;j<3;j++){
   const y=-.105+j*.136,suit=key==='suit';
   pad(0,y,0,.621,.146,.437,suit?(j===1?'ocean':'creamCloth'):(j===1?'clinicTeal':'paper'));
   box(-.122,y,-.212,.069,.134,.025,suit?'amber':'petrol',.006);
   box(-.122,y,-.23,.041,.041,.011,'paper');
  }
 }else if(['tray','kit','pouch','pack'].includes(key)){
  const first=key==='pouch',shade=first?'claret':key==='pack'?'amber':key==='tray'?'stainless':'enamel';
  box(0,.001,0,.619,.354,.438,shade,.035);
  box(0,.036,0,.623,.018,.445,first?'clay':'deepTeal');
  for(const x of [-.224,.224]){
   box(x,.001,-.221,.036,.281,.02,'graphite',.007);
   box(x,.034,-.238,.049,.074,.019,'aluminium',.006);
   link([x*.42,.176,0],[x*.42,.232,0],.014,'softblack');
  }
  link([-.095,.232,0],[.095,.232,0],.016,'softblack');
  if(first||key==='kit'){
   box(0,.006,-.23,.158,.158,.015,'enamel',.012);
   box(0,.006,-.24,.042,.126,.01,'petrol');box(0,.006,-.241,.126,.042,.01,'petrol');
  }else box(0,-.018,-.23,.232,.091,.011,'manifest');
 }else return false;
 return true;
}
