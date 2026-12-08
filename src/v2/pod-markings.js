// Each identifier has two physical aspect ratios. Do not stretch the hatch
// artwork over the long, low inscription on the window side.
export function podMarkings(canvas,cards,labels){
 const tiles=new Map(),h=528,base=h*Math.ceil(cards.length/3);
 canvas.width=2160;canvas.height=base+112*labels.length;
 const c=canvas.getContext('2d'),ink='#0e2c36',paper='#fff3d7',gold='#ecc481';
 c.fillStyle=ink;c.fillRect(0,0,canvas.width,canvas.height);
 c.textAlign='center';c.textBaseline='middle';
 function type(t,x,y,size,color,w){
  c.fillStyle=color;c.font='bold '+size+'px "Segoe UI", Arial, sans-serif';
  c.fillText(t,x,y,w);
 }
 function edge(x,y,w,d){
  c.fillStyle=gold;c.fillRect(x+5,y+5,w-10,d-10);c.fillStyle=ink;c.fillRect(x+9,y+9,w-18,d-18);
  for(const a of [x+18,x+w-21])for(const b of [y+18,y+d-21]){c.fillStyle=gold;c.fillRect(a,b,4,4)}
 }
 cards.forEach((text,i)=>{
  const [title,id,seats]=text.split('\n'),x=(i%3)*720,y=Math.floor(i/3)*h;
  tiles.set(text,[x,y,704,388]);edge(x,y,704,388);
  type(title,x+352,y+74,37,gold,590);
  type(id,x+352,y+178,108,paper,630);
  c.fillStyle=gold;c.fillRect(x+62,y+254,580,3);
  type(seats,x+352,y+311,41,paper,360);
  for(const a of [90,530])for(let j=0;j<3;j++)c.fillRect(x+a+27*j,y+305,18,9);
  // Store the side plaque in the lower band of the same atlas cell.
  const a=y+396;tiles.set(text+'|side',[x,a,704,126]);
  edge(x,a,704,126);type(id,x+352,a+62,81,paper,580);
 });
 labels.forEach((t,i)=>{
  const y=base+i*112;tiles.set(t,[0,y,1024,112]);type(t,512,y+56,76,paper,978);
 });
 return tiles;
}
