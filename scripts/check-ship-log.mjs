import {parseMedia,spotQuery,readSnapshot} from './ship-log-media.mjs';
import {correctGoSpots} from './ship-log-spots.mjs';
import {SHIP_LOG_SHARE_TEXT,shipLogShareLink,readSpot} from '../src/walk/link.js';

// The ship log's pictures and spots (scripts/ship-log-media.mjs): what the parser takes from a build timer's pull request
// description, and that the kept copy holds only what the walk's change boards can use.
let failed=0;
const check=(name,ok,detail='')=>{console.log(`${ok?'ok  ':'FAIL'} ${name}${ok||!detail?'':' · '+detail}`);if(!ok)failed++;};
const RAW='https://raw.githubusercontent.com/jaybmcv/leo-threejs/pr-media/';
const body=`**Where to look**
https://leo.marscatsvoyage.com/walk.html?at=5.29,21.28,52.58&yaw=81&pitch=-24&view=first, then walk along the counter.

| Before | After |
|---|---|
| ![report-view, before](${RAW}feedback-issue-86/7d9254f/report-view-before.jpg) | ![report-view, after](${RAW}feedback-issue-86/7d9254f/report-view-after.jpg) |
| live site | this pull request: \`walk.html?at=24,21.28,51.2&yaw=40&pitch=-25&view=first\` |
| ![before](${RAW}fin-glass-height/d79d321/fin-height-side-before.jpg) | ![after](${RAW}fin-glass-height/d79d321/fin-height-side-after.jpg) |
| ![elsewhere](https://example.com/a-before.jpg) | ![elsewhere](https://example.com/a-after.jpg) |`;
const m=parseMedia(body);
check('the "Where to look" link is the change\'s spot',m.go==='at=5.29,21.28,52.58&yaw=81&pitch=-24&view=first',m.go);
check('each before | after row is one pair, before on the left',m.shots?.length===2&&m.shots[0].before.endsWith('report-view-before.jpg')&&m.shots[0].after.endsWith('report-view-after.jpg'),JSON.stringify(m.shots));
check('a pair takes its spot from the row under it',m.shots?.[0].at==='at=24,21.28,51.2&yaw=40&pitch=-25&view=first'&&!m.shots?.[1].at);
check('a pair is named from its alt text, or its file when that only says before',m.shots?.[0].label==='Report view'&&m.shots?.[1].label==='Fin height side',m.shots?.map(s=>s.label).join());
check('pictures from anywhere but the pr-media branch are left out',!JSON.stringify(m).includes('example.com'));
check('a description with neither gives nothing',JSON.stringify(parseMedia('Just words.'))==='{}');
check('walk links keep only the walk\'s own keys',spotQuery('at=1,2,3&yaw=90.4&pitch=x&live=wss://evil&view=first')==='at=1,2,3&yaw=90&view=first'&&spotQuery('at=1,2')===null);
check('walk links keep their layout version',spotQuery('lv=2&at=1,2,3&yaw=94')==='lv=2&at=1,2,3&yaw=94'&&spotQuery('at=1,2,3&lv=2')==='lv=2&at=1,2,3'&&spotQuery('lv=x&at=1,2,3')==='at=1,2,3'&&spotQuery('lv=0&at=1,2,3')==='at=1,2,3');
check('a new-layout picture\'s spot is kept where it was taken',parseMedia('| ![view, before](https://raw.githubusercontent.com/jaybmcv/leo-threejs/pr-media/a/view-before.jpg) | ![view, after](https://raw.githubusercontent.com/jaybmcv/leo-threejs/pr-media/a/view-after.jpg) |\n| `walk.html?lv=2&at=239.40,-19.69,0.00&yaw=94&pitch=-18` | |').shots?.[0].at==='lv=2&at=239.4,-19.69,0&yaw=94&pitch=-18');
const snap=Object.entries(readSnapshot()),shots=snap.flatMap(([,v])=>v.shots||[]);
const original={739:m,727:m},corrected=correctGoSpots(original),go=corrected[739].go;
check('the corrected rink landing survives fresh and missing media',go!==m.go&&spotQuery(go)===go&&correctGoSpots({})[739].go===go);
check('the correction preserves picture spots and other entries',corrected[739].shots===m.shots&&corrected[727]===m&&original[739].go===m.go);
check('the kept copy has spots and pictures',snap.length>0&&shots.length>0,`${snap.length} changes, ${shots.length} pairs`);
check('every kept spot and picture is one the walk can use',snap.every(([id,v])=>/^\d+$/.test(id)&&(!v.go||spotQuery(v.go)===v.go))&&shots.every(s=>s.label&&/^[\w./-]+\.(jpe?g|png|webp)$/.test(s.before)&&/^[\w./-]+\.(jpe?g|png|webp)$/.test(s.after)&&(!s.at||spotQuery(s.at)===s.at)));
// The share uses the same query as Go there, keeping picture spots and legacy layout versions intact.
const visitor='https://leo.example/walk.html?at=999,888,777&name=Visitor&pass=private#private',query='lv=2&at=-114.55,24.31,-20.51&yaw=-2067&pitch=-19&view=first';
const post=new URL(shipLogShareLink(query,visitor)),walk=new URL(post.searchParams.get('url'));
check('sharing opens X with only the fixed message and a public walk link',post.origin==='https://x.com'&&post.pathname==='/intent/post'&&[...post.searchParams.keys()].join()==='text,url'&&SHIP_LOG_SHARE_TEXT==='Check out this new update on Leo'&&post.searchParams.get('text')===SHIP_LOG_SHARE_TEXT);
check('the share address encodes both parameters and round-trips the spot',post.href.includes('text=Check+out+this+new+update+on+Leo')&&post.href.includes('url=https%3A%2F%2Fleo.example%2Fwalk.html%3Flv%3D2%26at%3D-114.55%252C24.31%252C-20.51')&&JSON.stringify(readSpot(walk.search))===JSON.stringify(readSpot('?'+query)));
check('the walk link uses the current origin without visitor data',walk.origin==='https://leo.example'&&walk.pathname==='/walk.html'&&!walk.hash&&!post.href.includes('private')&&!post.href.includes('Visitor')&&!walk.search.includes('999'));
check('every recorded Go there and picture query shares its own spot',snap.every(([,e])=>[e.go,...(e.shots||[]).map(s=>s.at)].filter(Boolean).every(q=>{const url=new URL(new URL(shipLogShareLink(q,visitor)).searchParams.get('url'));return JSON.stringify(readSpot(url.search))===JSON.stringify(readSpot('?'+q));})));
check('a change without a spot shares the normal walk start',[undefined,null,'','at=1,2'].every(q=>new URL(shipLogShareLink(q,visitor)).searchParams.get('url')==='https://leo.example/walk.html'));
check('only public spot keys can enter a share link',new URL(new URL(shipLogShareLink(query+'&name=Visitor&pass=private&live=secret',visitor)).searchParams.get('url')).search===walk.search);
if(failed){console.log(`${failed} ship log check(s) failed`);process.exit(1);}
console.log('ship log checks pass');
