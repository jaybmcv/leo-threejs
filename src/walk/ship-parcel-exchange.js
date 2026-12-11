import * as T from 'three';
import {workIsland,linenShelf} from './ship-linen-exchange.js';
const sides=[-1,1],V=T.Vector3,pi=Math.PI;
export function lockerBank(p){
 const {box,roll}=p;
 box(0,1.344,-.017,5.576,2.64,.977,'walnut',.053);
 box(0,.073,-.003,5.626,.144,1.055,'deepTeal',.032);
 box(0,.127,0,5.591,.028,1.077,'brass');
 box(0,2.588,0,5.626,.124,1.041,'oak',.048);
 box(0,2.661,0,5.697,.048,1.108,'brass',.021);
 box(0,2.712,0,5.717,.076,1.117,'walnut',.036);
 box(0,2.531,.526,5.484,.017,.012,'opal');
 for(const s of sides){
  const x=2.754*s;
  box(x,1.34,.481,.101,2.378,.111,'brass',.032);
  box(x,1.34,.533,.071,2.29,.037,'deepTeal',.017);
  box(x+s*.041,1.34,-.014,.038,2.131,.783,'oak',.018);
  box(s*1.385,1.37,-.506,2.64,2.259,.04,'oak',.019);
  box(s*1.385,1.371,-.528,2.441,2.049,.014,'walnut');
 }
 for(let i=0;i<6;i++){
  const x=(i-2.5)*.897;
  for(let j=0;j<3;j++){
   const y=.536+j*.793;
   box(x,y,.478,.875,.769,.065,'deepTeal',.022);
   box(x,y,.514,.811,.705,.017,'brass');
   box(x,y,.526,.793,.688,.016,j===1?'cargoJade':'petrol');
   box(x-.036,y+.013,.542,.363,.164,.022,'brass',.011);
   for(let k=-1;k<=1;k++)box(x-.03,y-.205+k*.033,.539,.293,.014,.013,'softblack');
   box(x+.309,y,.544,.089,.29,.044,'walnut',.021);
   box(x+.308,y+.007,.578,.032,.182,.054,'brass',.015);
   box(x+.307,y+.189,.549,.046,.021,.026,(j*3+i)%5?'opal':'amber',.009);
   for(const s of sides)box(x-.389,y+.198*s,.543,.038,.111,.051,'brass',.013);
  }
 }
 box(0,2.655,.565,1.17,.285,.092,'brass',.041);
 box(0,2.655,.612,1.124,.25,.033,'walnut',.016);
}
function packageBox(p,x,y,z,w,h,d,k,ribbon){
 const {box,edge}=p;
 box(x,y+h/2,z,w,h,d,k,.018);
 box(x,y+h*.976,z,w+.012,.033,d+.017,k,.015);
 const strap=ribbon?'claret':'tape';
 box(x,y+h+.012,z,w*.127,.011,d+.022,strap);
 for(const s of sides){
  box(x,y+h*.511,z+s*(d*.5+.012),w*.125,h*.99,.01,strap);
  if(ribbon){
   box(x,y+h+.014,z,w+.019,.011,d*.117,strap);
   box(x+s*(w*.5+.004),y+h*.513,z,.017,h,d*.112,strap);
   edge([new V(x,y+h+.028,z),new V(x+s*.083,y+h+.1,z+.012),new V(x+s*.138,y+h+.059,z),new V(x+s*.083,y+h+.039,z-.031),new V(x,y+h+.029,z-.013)],.013,strap);
  }
 }
 box(x+.24*w,y+h+.024,z+d*.18,w*.263,.009,d*.331,'manifest');
 box(x-w*.263,y+h*.543,z+d*.511+.006,w*.291,h*.412,.011,'cargoCard');
}
export function returns(p){
 const {box,roll}=p;
 box(0,.096,0,1.874,.161,1.69,'walnut',.06);
 box(0,.379,0,1.972,.533,1.767,'deepTeal',.077);
 box(0,.193,0,1.988,.029,1.779,'brass',.014);
 box(0,.653,0,2.027,.083,1.833,'brass',.036);
 box(0,.701,0,1.988,.066,1.811,'oak',.031);
 box(0,.742,0,1.571,.052,.887,'walnut',.026);
 box(0,.768,0,1.46,.019,.792,'softblack',.009);
 for(const s of sides){
  roll(0,.781,s*.371,.021,1.421,'brass','x');
  box(.754*s,.377,.888,.051,.381,.015,'brass');
  box(.922*s,.367,.891,.051,.342,.018,'oak');
  box(.987*s,.435,0,.035,.194,.58,'walnut',.016);
  box(1.013*s,.416,0,.044,.069,.476,'brass',.019);
 }
 box(0,.412,.901,1.073,.281,.041,'brass',.019);
}
export function parcelShelf(p){
 linenShelf(p,true);
 for(let j=0;j<3;j++)for(let i=0;i<4;i++){
  const x=(i-1.5)*1.15,y=.251+j*.85;
  const small=(i+j)%3===1;
  packageBox(p,x,y,0,.97,small?.232:.477,1.047,['carton','clay','carton','cargoJade'][(i+j)%4],!small&&i===1);
  if(small)packageBox(p,x+.012,y+.253,.049,.84,.24,.895,'paper',false);
 }
}
function spools(p,x,y,z){
 const {roll,box}=p;
 box(x,y+.034,z,1.101,.061,.599,'walnut',.025);
 for(const s of sides){
  roll(x+.486*s,y+.395,z,.024,.746,'brass');
  box(x+.486*s,y+.072,z,.089,.068,.455,'brass',.026);
 }
 for(let j=0;j<2;j++){
  const b=y+.261+.338*j;
  roll(x,b,z,.029,1.077,'brass','x');
  roll(x,b,z,.142,.886,j?'paper':'carton','x',.142,20);
  for(const s of sides){
   roll(x+.441*s,b,z,.049,.041,'oak','x');
   roll(x+.528*s,b,z,.042,.024,'deepTeal','x');
  }
  p.solid(new T.BoxGeometry(.821,.223,.011).rotateX(-.19).translate(x,b-.088,z+.149),j?'paper':'carton');
 }
}
function tape(p,x,y,z){
 const {roll,box}=p;
 box(x,y+.033,z,.366,.063,.175,'deepTeal',.03);
 for(const s of sides)box(x-.084,y+.094,z+.073*s,.134,.114,.026,'petrol',.011);
 roll(x-.072,y+.139,z,.102,.111,'tape','z',.102,18);
 roll(x-.072,y+.139,z,.047,.208,'brass','z',.047,14);
 box(x+.147,y+.111,z,.052,.119,.154,'deepTeal',.023);
 box(x+.139,y+.179,z,.036,.017,.147,'aluminium');
}
function scale(p,x,y,z){
 const {box,roll}=p;
 box(x,y+.057,z,.794,.111,.687,'deepTeal',.051);
 box(x,y+.115,z,.734,.051,.611,'brass',.024);
 box(x,y+.151,z,.779,.042,.689,'aluminium',.021);
 box(x,y+.061,z+.348,.312,.072,.023,'sortControl');
 roll(x-.31,y+.306,z-.418,.031,.635,'brass');
 box(x-.31,y+.625,z-.418,.382,.21,.087,'petrol',.04);
 box(x-.31,y+.625,z-.367,.335,.161,.017,'sortControl',.008);
 packageBox(p,x+.016,y+.174,z,.521,.269,.435,'carton',false);
}
export function packing(p,k){
 workIsland(p,k);
 const {box,roll}=p;
 box(0,.902,.003,2.699,.03,1.314,'blotter',.015);
 for(const s of sides)box(0,.923,.609*s,2.564,.012,.026,'tape');
 spools(p,-1.813,.889,-.081);
 if(k==='wrap'){
  packageBox(p,-.582,.921,-.023,.943,.423,.693,'clay',true);
  packageBox(p,.237,.921,.012,.54,.274,.667,'paper',false);
  for(let i=0;i<4;i++){
   const x=1.621+.189*i;
   roll(x,1.023,-.411,.084,.267,['claret','petrol','paper','ochre'][i]);
   for(const s of sides)roll(x,1.023+s*.121,-.411,.091,.026,'oak');
  }
 }else{
  scale(p,-.617,.925,-.028);packageBox(p,.394,.919,.038,.882,.342,.61,'carton',false);
  packageBox(p,1.812,.892,-.126,1.025,.406,.819,'cargoJade',true);
 }
 tape(p,1.073,.92,.027);
 for(let i=0;i<4;i++)box(1.887+i*.007,.908+i*.018,.409,.475,.016,.301,i===3?'manifest':'paper',.006);
 for(let j=0;j<3;j++)packageBox(p,(j-1)*.829,.31,-.029,.719,.287,.821,'carton',false);
}
export function serviceDesk(p){
 const {box,roll,link}=p;
 box(0,.099,0,5.944,.166,1.183,'walnut',.055);
 box(0,.483,0,5.93,.706,1.151,'deepTeal',.066);
 box(0,.163,0,5.966,.049,1.199,'brass',.024);
 box(0,.837,0,6.082,.119,1.249,'walnut',.052);
 box(0,.89,0,6.136,.049,1.301,'brass',.022);
 box(0,.951,0,6.114,.079,1.294,'alabaster',.035);
 for(const s of sides){
  for(let i=0;i<13;i++)box(s*(1.241+.132*i),.494,.578,.072,.602,.058,'oak',.024);
  box(1.147*s,.488,.594,.051,.603,.066,'brass',.019);
  box(s*1.564,.479,-.592,2.681,.437,.061,'walnut',.024);
  box(s*1.589,.524,-.641,.365,.048,.071,'brass',.019);
 }
 box(0,.484,.598,2.092,.521,.071,'brass',.032);
 box(0,1.008,0,2.154,.042,1.048,'blotter',.021);
 box(0,1.048,.129,.451,.059,.291,'walnut',.023);
 link([0,1.083,.168],[0,1.33,.143],.035,'brass');
 box(0,1.371,.135,.871,.492,.078,'walnut',.032);
 box(0,1.372,.181,.832,.448,.033,'brass',.016);
 box(0,1.372,.202,.808,.429,.021,'cargoJade',.009);
 box(0,1.371,.09,.824,.453,.022,'sortControl');
 for(const s of sides)box(0,1.37+s*.026,.219,.412,.009,.013,'brass');
 box(.081,1.073,-.249,.638,.063,.211,'graphite',.013);
 for(let x=-5;x<=5;x++)for(let j=0;j<3;j++)box(.081+x*.054,1.109,-.31+j*.057,.043,.021,.044,'aluminium');
 scale(p,1.867,.992,.108);
 packageBox(p,-2.176,.991,.012,.947,.471,.636,'carton',false);
 packageBox(p,-1.334,.991,.061,.517,.361,.445,'clay',true);
 roll(-.772,1.047,.345,.101,.097,'walnut');
 roll(-.772,1.122,.345,.081,.071,'brass','y',.043,16);
 roll(-.772,1.183,.345,.017,.049,'brass');
}
export function collectionBoard(p){
 const {box}=p;
 box(0,0,0,5.147,1.219,.125,'walnut',.052);
 box(0,0,.071,5.072,1.154,.043,'brass',.019);
 for(const s of sides){
  box(2.181*s,.944,0,.068,.826,.068,'brass');
  box(2.181*s,1.274,0,.177,.076,.169,'walnut',.031);
 }
}
