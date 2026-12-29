// Paw Pool's sound, synthesized like Alien Cat Invasion's: the kick, balls clicking (louder and brighter for harder
// hits), the cushion, a ball dropping, the cue ball dropping, a fresh rack, an 8-ball foul and the cleared table (or the
// end of an 8-ball match, won or lost). Nothing is loaded. `muted()` follows the walk's Sound toggle.
// Ready for 8-ball's screen, which doesn't ask for them yet (POOL.md): 'turn' (the turn passes), 'groups' (solids and
// stripes are settled), and 'win' and 'lose' to end a match with instead.
export function createSound(muted=()=>false){
 let ctx=null,master=null,lastClick=0;
 const ready=()=>{
  if(muted())return null;
  if(!ctx){const A=globalThis.AudioContext||globalThis.webkitAudioContext;if(!A)return null;ctx=new A();master=ctx.createGain();master.gain.value=.3;master.connect(ctx.destination);}
  if(ctx.state==='suspended')ctx.resume().catch(()=>{});return ctx;
 };
 // One note: `freq` holds, or glides from the first to the second. `soft` is how long it takes to swell to full loudness
 // (0 starts it at once, with a tick), in seconds.
 function tone(type,freq,len,gain=.5,at=0,soft=0){
  const c=ready();if(!c)return;const t=c.currentTime+at,o=c.createOscillator(),g=c.createGain();o.type=type;
  if(Array.isArray(freq)){o.frequency.setValueAtTime(freq[0],t);o.frequency.exponentialRampToValueAtTime(freq[1],t+len);}else o.frequency.setValueAtTime(freq,t);
  if(soft){g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(gain,t+soft);}else g.gain.setValueAtTime(gain,t);
  g.gain.exponentialRampToValueAtTime(.001,t+len);o.connect(g).connect(master);o.start(t);o.stop(t+len+.02);
 }
 function noise(len,gain=.5,from=4000,to=300,at=0){
  const c=ready();if(!c)return;const t=c.currentTime+at,buf=c.createBuffer(1,Math.ceil(c.sampleRate*len),c.sampleRate),d=buf.getChannelData(0);
  for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  const s=c.createBufferSource(),f=c.createBiquadFilter(),g=c.createGain();s.buffer=buf;f.type='lowpass';f.frequency.setValueAtTime(from,t);f.frequency.exponentialRampToValueAtTime(to,t+len);
  g.gain.setValueAtTime(gain,t);g.gain.exponentialRampToValueAtTime(.001,t+len);s.connect(f).connect(g).connect(master);s.start(t);
 }
 return {
  kick(power){tone('sine',[140,50],.18,.5+power*.4);noise(.06,.25+power*.3,1800,200);},
  rack(){[0,.05,.1,.16].forEach(at=>noise(.05,.18,3500,900,at));},
  // The step's events from rules.js, and 8-ball's own (above). A name it doesn't know makes no sound.
  play(events){
   for(const e of events){
    if(e.startsWith('click')){const now=performance.now();if(now-lastClick<30)continue;lastClick=now;
     // A soft touch is a low tock and a hard hit a bright crack, and no two are quite alike.
     const v=Math.min(1,+e.slice(6)/10),pitch=(1300+v*1500)*(.96+Math.random()*.08);tone('triangle',[pitch,pitch*.62],.04+v*.03,.08+v*.4);}
    else if(e==='cushion')tone('sine',[180,90],.12,.25);
    // Down the pocket: a round drop in pitch, a deep thud under it, and a muffled roll away.
    else if(e==='pot'){tone('sine',[300,85],.42,.34,0,.012);tone('sine',[120,48],.5,.3,.07,.02);noise(.5,.14,700,90,.1);}
    else if(e==='scratch')[330,262].forEach((f,i)=>tone('square',f,.16,.18,i*.14));
    else if(e==='foul')[196,147].forEach((f,i)=>tone('sawtooth',f,.22,.12,i*.18));
    else if(e==='clear')[523,659,784,1046,1318].forEach((f,i)=>tone('triangle',f,.16,.32,i*.09));
    else if(e==='turn')[440,587].forEach((f,i)=>tone('sine',f,.24,.2,i*.11,.015));
    else if(e==='groups')[392,494,587].forEach((f,i)=>tone('triangle',f,.22,.2,i*.08,.01));
    // A win climbs and holds a bright chord; a loss steps down and settles low.
    else if(e==='win'){[523,659,784].forEach((f,i)=>tone('triangle',f,.18,.3,i*.11));[784,988,1175,1568].forEach(f=>tone('triangle',f,.9,.15,.36,.02));}
    else if(e==='lose')[392,349,311,233].forEach((f,i)=>tone('sine',f,i===3?.8:.3,.24,i*.2,.02));
   }
  },
 };
}
