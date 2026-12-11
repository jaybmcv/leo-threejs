import * as T from 'three';
const sides=[-1,1];

// Fronts are in local +Z. The depth of the fittings stays within the wall edge
// of the walkable floor. Counters, slots and samples share one room mesh.
function rack(p,x,w,plate,h=1.89){
 const {box}=p,y=1.22;
 box(x,y,.04,w,h,.102,'flightBlue',.041);
 for(const s of sides){
  box(x+s*(w*.5-.05),y,.182,.097,h,.336,'aluminium',.034);
  box(x+s*(w*.5-.05),y,.356,.032,h-.114,.016,'amber');
  box(x,y+s*(h*.5-.05),.196,w-.08,.091,.344,'graphite',.03);
 }
 box(x,y+h*.5-.11,.29,w-.23,.022,.07,'opal');
 box(x,y-h*.5+.112,.181,w-.18,.035,.292,'aluminium');
 for(const s of sides)box(x+s*(w*.5-.22),.18,.103,.135,.34,.24,'graphite',.021);
 if(plate!==null)p.plate(plate,x,y+h*.5-.119,.408,1.219);
}
function letters(p,x,y,j){
 const {box,link}=p;
 const widths=[.348,.312,.36,.33],w=widths[j%4],k=['paper','tape','enamel','paper','creamCloth'][j%5];
 if(j%7===0)return;
 if(j%3===0){
  for(let i=0;i<4;i++)box(x,y+.022+i*.044,.228,w+(i%2)*.036,.038,.226,i%2?k:'carton');
  box(x-.061,y+.093,.346,.047,.185,.01,'amber');
 }else{
  const h=.192+.021*(j%3);
  box(x,y+h*.5,.19,w,h,.108,k,.013);
  box(x+.109,y+h*.71,.251,.051,.044,.014,j%2?'clay':'cobalt');
  for(let i=0;i<2;i++)box(x-.028,y+.054+i*.026,.251,.17-i*.043,.007,.014,'graphite');
  for(const s of sides)link([x+s*w*.43,y+h-.014,.249],[x,y+h-.112,.249],.005,'brass',4);
 }
}
function postbank(p,x,tag){
 const {box}=p,step=.611;
 rack(p,x,step*8+.208,tag);
 for(let j=0;j<5;j++){
  const y=.427+.32*j;
  box(x,y,.211,step*8,.038,.3,'aluminium');
  for(let i=0;i<8;i++){
   const u=x+(i-3.5)*step;
   letters(p,u,y+.02,j*17+i*11+tag);
   box(u,y,.367,.192,.034,.018,['amber','cargoJade','paper'][tag]);
   if(j===0&&i!==7)box(u+step*.5,1.231,.19,.023,1.581,.25,'nickel');
  }
 }
}
function smallCase(p,x,y,s,k){
 const {box,roll}=p,w=s*.813,h=s*.379;
 box(x,y+h*.5,.207,w,h,.245,k,.023);
 box(x,y+h-.027,.21,w+.01,.048,.259,'nickel',.017);
 for(const a of sides){
  box(x+a*w*.325,y+h*.5,.339,.046,h,.016,'graphite');
  box(x+a*w*.325,y+h*.718,.354,.074,.081,.027,'aluminium',.011);
 }
 box(x,y+h*.404,.337,w*.305,h*.482,.019,'manifest');
 roll(x,y+h+.067,.199,.016,.22,'graphite','x',.016,7);
 for(const a of sides)roll(x+a*.102,y+h+.035,.199,.016,.077,'graphite','y',.016,7);
}
function cases(p,x,k,plate,width=4){
 rack(p,x,width+.24,plate);
 const step=width/4;
 for(let j=0;j<3;j++){
  const y=.448+j*.505;
  p.box(x,y,.189,width+.05,.051,.331,'nickel');
  for(let i=0;i<4;i++){
   const index=k+j*3+i;
   if(index%9!==2)smallCase(p,x+(i-1.5)*step,y+.026,Math.min(.99,step)*(1-(index%3)*.084),
    ['cobalt','cargoJade','carton','deepTeal','ochre'][index%5]);
  }
 }
}
function belts(p,x){
 const {box,roll,link}=p;
 rack(p,x,3.03,11);
 for(let i=0;i<6;i++){
  const a=x+(i-2.5)*.436,b=.779+(i%3)*.089;
  roll(a,1.806,.185,.047,.208,'aluminium','z');
  roll(a,1.806,.302,.072,.035,'amber','z');
  for(const s of sides){
   const u=a+s*.099;
   box(u,(1.786+b)/2,.184,.05,1.786-b,.035,i%2?'ochre':'clay');
   link([u,1.786,.184],[a,1.86,.184],.029,i%2?'ochre':'clay');
   box(u,b,.205,.083,.129,.056,'aluminium',.015);
   box(u,b,.239,.047,.071,.021,'graphite');
  }
 }
}
function paperRolls(p,x){
 const {roll,box,solid}=p;
 rack(p,x,2.483,5);
 for(let j=0;j<3;j++){
  const y=.728+.492*j;
  roll(x,y,.208,.026,2.332,'aluminium','x');
  for(const a of sides){
   const u=x+.534*a,k=['enamel','carton','tape','petrol','paper','clay'][2*j+(a>0?1:0)];
   roll(u,y,.208,.126,.943,k,'x',.126,20);
   for(const s of sides)roll(u+s*.47,y,.208,.051,.058,'graphite','x',.051,12);
   solid(new T.BoxGeometry(.911,.242,.012).rotateX(-.088).translate(u,y-.103,.342),k);
   box(u-.287,y-.121,.361,.212,.106,.014,'manifest');
  }
 }
}
function cartons(p,x){
 rack(p,x,1.825,10);
 for(let j=0;j<4;j++){
  const y=.46+j*.384;
  p.box(x,y,.217,1.631,.048,.311,'aluminium');
  for(let i=0;i<5;i++)p.box(x,y+.052+i*.058,.208,1.334+.045*(i%3),.049,.265,i%2?'carton':'tape');
  for(const s of sides)p.box(x+s*.421,y+.17,.346,.067,.278,.017,j%2?'paper':'cargoJade');
 }
}
export function postWall(p){
 // The existing room sign occupies the wall above the deck directory.
 postbank(p,9.48,0);postbank(p,3.883,1);postbank(p,-5.116,2);
 cases(p,-11.529,4,null,4.735);belts(p,13.863);
 p.print('post',-.995,1.381,2.513,1.595);
}
export function freightWall(p){
 cases(p,-5.933,1,3);cases(p,5.939,4,4);
 p.print('freight',0,1.537,6.027,2.103);
}
export function packingWall(p){
 paperRolls(p,-1.975);cartons(p,1.999);p.print('packing',.176,1.245,1.25,1.594);
}
