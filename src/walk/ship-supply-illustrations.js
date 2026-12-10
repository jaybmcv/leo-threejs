// Eight original travel prints at a common 3:1 proportion. Co-ordinates are
// local to the artwork, with no text baked into the scene's wall textures.
const palettes=[
 ['#10253d','#537797','#ec9e73','#ffdfb1','#b65a46','#852f34','#402438','#171f33'],
 ['#102738','#307e8a','#d79f59','#ffdb91','#ca7945','#b54934','#285161','#132332'],
 ['#191e3a','#4c5988','#c88783','#ffe8bc','#93506a','#623657','#353852','#171a30'],
 ['#06243a','#0a5b68','#7ebba9','#fff1c9','#e7b85f','#aa6547','#114152','#0a2131'],
 ['#221d36','#773947','#dc8458','#ffdf94','#d5a169','#924844','#54273c','#211c31'],
 ['#558682','#95b8a6','#f2d2a7','#fff8d0','#c78e6e','#629082','#316e71','#164952'],
 ['#7d819d','#dac0b1','#f2d5b0','#fff4cf','#df916c','#99859c','#575875','#293a59'],
 ['#346581','#7eacb9','#eec0a7','#fff3c9','#ce8264','#6390a0','#3c6178','#213f59']
];
export function illustration(c,j){
 const [sky,haze,dawn,cream,ochre,rust,blue,ink]=palettes[j];
 const width=1200,tau=Math.PI*2,wellness=j>=5,travel=j===3||j===4;
 let seed=131+j;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const circle=(x,y,r,k)=>{c.fillStyle=k;c.beginPath();c.arc(x,y,r,0,tau);c.fill()};
 const block=(x,y,w,h,k)=>{c.fillStyle=k;c.fillRect(x,y,w,h)};
 function draw(p,k,t=0){
  c.beginPath();for(const [x,y] of p)c.lineTo(x,y);
  if(t){c.lineWidth=t;c.strokeStyle=k;c.stroke()}else{c.fillStyle=k;c.fill()}
 }
 const grad=c.createLinearGradient(0,0,0,330);
 grad.addColorStop(0,sky);grad.addColorStop(.51,haze);grad.addColorStop(.87,dawn);grad.addColorStop(1,cream);
 c.save();c.beginPath();c.rect(0,0,width,400);c.clip();block(0,0,width,400,grad);
 if(j===2||j===4||j===6){c.translate(width,0);c.scale(-1,1)}
 if(!wellness)for(let n=0;n<129;n++){
  const x=width*rand(),y=rand()*180,r=rand();
  circle(x,y,r*.8+.17,cream);
  if(r>.96){block(x-3,y-.45,6,.9,cream);block(x-.45,y-4,.9,8,cream)}
 }
 const sx=[914,319,744,825,896,327,445,697][j],sy=wellness?159:j===1?178:156;
 const radius=[106,105,117,136,123,82,107,74][j];
 circle(sx,sy,radius,cream);
 c.save();c.beginPath();c.arc(sx,sy,radius,0,tau);c.clip();
 for(let i=0;i<13;i++)block(sx-radius,sy+8*i,radius*2,1+.37*i,dawn);
 c.restore();
 for(const a of [1.08,1.14,1.33]){
  c.strokeStyle=cream+'88';c.lineWidth=.95;c.beginPath();c.arc(sx,sy,a*radius,0,tau);c.stroke();
 }
 for(let i=0;i<21;i++){
  const x=width*rand(),y=126+rand()*139,w=25+137*rand();
  block(x,y,w,1.1+rand()*2,cream+'75');
  if(i%3===0)block(x+w*.12,y+6,w*.49,1.3,cream+'8c');
 }
 function ridge(y,h,k,phase){
  const pts=[[0,400]];
  for(let i=0;i<=120;i++){
   const t=i*.056+phase;
   pts.push([i*10,y+h*(.57*Math.sin(t)+.29*Math.cos(t*2.3)+.19*Math.sin(t*4.7)+.048*Math.cos(t*13)+.05*rand())]);
  }
  draw([...pts,[1200,400]],k);
 }
 if(wellness){
  ridge(230,63,ochre+'b0',j);ridge(252,57,rust,j+1.17);ridge(269,44,blue,j+4.7);
  // Long bands of reflected light on an inland sea.
  const water=c.createLinearGradient(0,279,0,400);water.addColorStop(0,dawn);water.addColorStop(1,blue);
  block(0,279,width,122,water);
  for(let i=0;i<205;i++){
   const x=rand()*width,y=rand()*110+279;
   block(x,y,rand()*57+2,rand()*1.8+.4,blue+'55');
   if(i<92)block(sx+(rand()-.5)*(249-(y-279)),y,rand()*32+4,1.2,cream+'aa');
  }
  for(let i=0;i<8;i++){
   const x=483+rand()*299,y=58+rand()*102,k=4+rand()*9;
   draw([[x-1.41*k,y-k*.42],[x-.64*k,y-.36*k],[x,y],[x+.92*k,y-.69*k],[x+1.56*k,y-.76*k],[x+.83*k,y-.48*k],[x,y+.26*k]],ink);
  }
  for(let i=0;i<3;i++){
   const x=352+rand()*472,y=307+rand()*43,h=15+rand()*27;
   draw([[x-17,y],[x+21,y],[x+13,y+4],[x-12,y+4]],ink);
   draw([[x,y-h],[x,y-2],[x-h*.47,y-2]],cream);
   draw([[x+2,y-h*.74],[x+2,y-3],[x+h*.29,y-3]],rust);
  }
  // The outline of each pine remains legible at aisle distance.
  for(const s of [0,1]){
   c.save();if(s){c.translate(width,0);c.scale(-1,1)}
   const end=s?435:296;
   draw([[0,305],[end*.32,322],[end*.74,364],[end,393],[end+123,400],[0,400]],ink);
   for(let i=0;i<26;i++){
    const f=rand(),x=f*end*.9,y=312+f*82,h=(38+rand()**2*(s?226:135))*(1-f*.88);
    block(x-2,y-h,4,h+10,ink);
    for(let m=1;m<=10;m++){
     const a=y-h+m*h*.089,w=(m+2)*h*.015;
     draw([[x,a-h*.22],[x-w*rand()-w*.36,a],[x+w*(.73+rand()*.65),a+rand()*4]],ink);
    }
   }
   c.restore();
  }
 }else if(travel){
  for(let i=0;i<9;i++){
   c.strokeStyle=cream+'77';c.lineWidth=1.25;c.beginPath();c.moveTo(0,189+5*i);c.quadraticCurveTo(542,304+5*i,1200,34+5*i);c.stroke();
  }
  ridge(348,53,blue,2);ridge(382,62,ink,0);
  // A brass and ivory sky liner with a stepped promenade and swept keel.
  c.save();c.translate(629,230);c.rotate(-.104);
  for(let i=0;i<3;i++){
   draw([[-338,8+i*9],[-692,40+i*19],[-331,13+i*9]],cream);
   draw([[-257-i*26,-3],[-314-i*26,-76+i*22],[-256-i*21,-70+i*22],[-159-i*26,-6]],i===1?rust:ink);
  }
  draw([[-399,-5],[247,-5],[323,10],[408,26],[345,37],[184,62],[-234,56],[-295,33]],ink);
  draw([[-402,-10],[-219,-28],[152,-28],[285,-14],[407,26],[-271,26]],cream);
  draw([[-252,-25],[-148,-64],[98,-63],[186,-38],[269,-18],[-229,-18]],ochre);
  draw([[-199,-39],[-135,-61],[80,-61],[149,-41]],blue);
  for(let i=0;i<6;i++)block(-109+i*41,-63,4,24,cream);
  for(let i=0;i<42;i++)circle(-264+i*13.4,3,3.43,ink);
  for(const y of [32,39])draw([[-247,y],[296,y],[245,y+3],[-215,y+3]],ochre);
  draw([[-199,16],[-80,16],[-294,82],[-386,82]],rust);
  draw([[-176,19],[-109,19],[-299,75],[-347,75]],cream);
  c.restore();
 }else if(j===1){
  ridge(253,45,rust,3);block(0,292,width,108,blue);
  for(let i=0;i<85;i++){
   const x=rand()*width,h=rand()*59;block(x,296-h,3+rand()*54,h,blue);
  }
  for(let i=0;i<16;i++)draw([[606,294],[i*117-330,402]],haze,2);
  for(const [x,y,k] of [[-90,105,.75],[483,59,1],[914,134,.67]]){
   c.save();c.translate(x,y);c.scale(k,k);
   block(-40,0,512,8,ink);block(-40,27,512,8,ink);
   for(let n=0;n<19;n++)draw([[-39+n*27,4],[-26+n*27,30],[-12+n*27,4]],ink,3);
   for(const u of [16,282]){
    draw([[u,28],[u-38,291],[u-16,291],[u+7,86],[u+48,291],[u+69,291],[u+19,28]],ink);
    block(u-4,-24,27,38,ink);block(u+2,-20,15,6,ochre);
   }
   block(111,32,84,17,ink);
   for(const u of [117,189])draw([[u,39],[u,124]],ink,2);
   block(95,123,118,65,ink);block(99,127,110,57,ochre);
   for(let a=0;a<8;a++)block(106+a*13,131,3,49,rust);
   c.restore();
  }
  for(let i=0;i<11;i++)for(let k=0;k<(Math.abs(i-5)>2?2:1);k++){
   const x=i*119-32,y=399-k*53;
   block(x,y-52,116,52,ink);block(x+2,y-50,111,47,[rust,blue,ochre][(i+k)%3]);
   for(let j=0;j<9;j++)block(x+7+j*12,y-47,3,41,ink+'80');
   block(x+6,y-44,22,9,cream);
  }
 }else{
  ridge(268,53,ochre,2);ridge(294,76,rust,j+.7);ridge(339,59,blue,j+2);ridge(387,92,ink,j+4);
  for(let i=0;i<6;i++){
   c.beginPath();c.strokeStyle=i%2?cream:ochre;c.lineWidth=i<2?4:1.5;
   c.moveTo(-20,303+i*15);c.bezierCurveTo(133,101+i*10,421,326+i*6,692,156+i*3);c.stroke();
  }
  c.save();c.translate(630,158);c.rotate(-.23);
  draw([[-177,-62],[178,-41],[11,85],[-22,16]],cream);
  draw([[-22,16],[178,-41],[-123,78],[-80,19]],ink);
  draw([[-177,-62],[178,-41],[-60,6]],dawn);
  draw([[-100,84],[178,-41],[39,112]],cream);
  draw([[-100,84],[178,-41],[-41,82]],ochre);c.restore();
  for(let i=0;i<8;i++)circle(132+i*27,111-Math.sin(i*.37)*24,3.2,cream);
 }
 c.restore();
}
