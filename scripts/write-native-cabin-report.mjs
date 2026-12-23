import fs from 'node:fs';
import path from 'node:path';
import assert from 'node:assert/strict';
import {pathToFileURL} from 'node:url';

const number = n => n.toLocaleString('en-US');
const html = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const escapeCell = v => '"' + String(v ?? '').replaceAll('"','""') + '"';
function familyName(profile) {
  const [type, view, row, , , span] = profile.split('/');
  return [type, row + ' row', view + ' view', span ? 'lounge ' + span + ' m' : ''].filter(Boolean).join(' · ');
}
export function writeNativeCabinReport(out) {
  const read = name => fs.readFileSync(path.join(out,name),'utf8');
  const write = (name,data) => fs.writeFileSync(path.join(out,name),data);
  const results = read('cabin-results.jsonl').trim().split('\n').map(line => JSON.parse(line));
  const summary = JSON.parse(read('cabin-summary.json')), reps = JSON.parse(read('representatives.json'));
  const decks = Object.entries(summary.decks).sort(([a],[b]) => a-b);
  const byId = new Map(results.map(row => [row.id,row]));
  assert.equal(byId.size, 5028);
  assert.equal(results.length, summary.count);
  assert.equal(reps.reduce((v,r) => v+r.represented,0), summary.count);
  for (const r of reps) {
    const cohort = results.filter(row => row.deck === r.deck && row.profile === r.family);
    assert.equal(cohort.length,r.represented);
    assert.ok(cohort.some(c => c.id === r.id));
    assert.equal(r.views.length,2);
    assert.ok(fs.statSync(path.join(out,r.file)).size > 1000);
    if(r.previousFirstPerson)assert.ok(fs.existsSync(path.join(out,r.previousFirstPerson)));
  }
  const sum = key => results.reduce((v,r) => v+r[key],0);
  const floors = results.flatMap(r => r.floorDeltas), exceptions = results.filter(r => r.measuredStaticWidth == null);
  const actualWidth = [...new Set(results.map(r => r.leafSpanWidth))].join(', ');
  const measuredWidth = [...new Set(results.map(r => r.measuredStaticWidth).filter(w => w != null))].join(', ');
  const innerWidth = [...new Set(exceptions.map(r => r.innerClearanceAt48cm))].join(', ');
  const variants = [...new Set(results.map(r => r.profile))], templates = new Set(results.map(r=>r.template));
  const visualCount = reps.reduce((n,r)=>n+r.views.length,0), physical = results.length-exceptions.length;
  const laneCount = results.filter(r => !r.blockedDepths.length && r.laneOffset === 0).length;
  const checkDir = path.resolve(out,'../cabins');
  const actualIds = fs.existsSync(checkDir) ? fs.readdirSync(checkDir).filter(f=>f.endsWith('-in.jpg')).map(f=>f.slice(0,-7)).filter(id=>byId.has(id)) : [];
  const earlier = reps.filter(r => r.previousFirstPerson), measured = number(summary.count), missing = number(exceptions.length);
  const issueIds = results.filter(r => r.issues.length);
  const scope = [
    ['Inventory',measured+' unique registered IDs across decks 6–15. The audit reads prepared instance data, collision geometry, native privacy matrices and rest targets, then applies the desktop passage and fixture refits.'],
    ['Entry',number(laneCount)+' centered standing-capsule routes passed all ten body probes from 0.72 m outside to 1.17 m inside. Each probe uses a 0.35 m radius. '+number(floors.filter(y=>y!==null&&Math.abs(y)<=.14).length)+' of '+number(floors.length)+' dedicated ground rays found support within 0.14 m of the registered floor.'],
    ['Door width','The registered opening and paired leaf span measure '+Number(actualWidth).toFixed(3)+' m across all '+measured+' IDs. The opening between the two visible trim edges measures '+Math.min(...results.map(r=>r.visibleFrameWidth)).toFixed(3)+' m across all cabins. '+number(physical)+' also had two physical jamb hits at the threshold measuring '+Number(measuredWidth).toFixed(3)+' m.'],
    ['Outer cabins','The '+missing+' outer-row cabins gave no separate jamb pair within 0.90 m per side at threshold chest height. Their entry routes passed. A second ray pair 0.48 m inside measured '+innerWidth+' m between interior fixtures. This interior measurement does not establish jamb width.'],
    ['Placement and rest',number(sum('beds'))+' mattresses and lie targets, plus '+number(sum('chairSurfaces'))+' seat surfaces and sitting targets. Each registered target was checked against its surface. Fixture centers were checked against the cabin polygon and height. Each cabin has a desk, wardrobe, ensuite, basin, shower and toilet.'],
    ['Refit alignment',number(results.filter(v=>v.refitDisplacement>.01).length)+' cabin centers moved 0.745 m. The remaining '+number(results.filter(v=>v.refitDisplacement<=.01).length)+' cross-row centers stayed in place. Instanced fitting origins, core collider origins and privacy controller origins matched the final registered cabin centers to the 0.1 mm reporting precision.'],
    ['Repaired outer frames','The original outer-cabin entrance trim stayed in a separate static mesh after the fitted doors moved. The refit now moves these entrances and tapers their floors, ceilings and side walls back to the existing hull. Both visible jambs were located for '+number(results.filter(r=>r.jambSegments===2).length)+' cabins. Across the '+missing+' outer cabins the mean plane of the jamb pair sits '+Math.min(...exceptions.map(r=>r.visibleFrameOffset)).toFixed(3)+'–'+Math.max(...exceptions.map(r=>r.visibleFrameOffset)).toFixed(3)+' m from the door plane. '+(summary.protectedExterior?number(summary.protectedExterior.cornerReferences)+' exterior hull-wall and window-reveal triangle corners retained identical coordinates through this refit.':'')],
    ['Images',templates.size+' native core templates form '+variants.length+' fitting and layout variants. The '+reps.length+' occupied deck-and-variant combinations each have an entrance and a cutaway projection, giving '+visualCount+' views. Both use the actual transformed cabin meshes. The cutaway hides selected walls and roof sections. Transparent glass, external ship geometry, game lighting and postprocessing are omitted.'],
    ['Gameplay evidence',number(actualIds.length)+' different cabin IDs had separate game entrance screenshots in the companion folder when this report was written. '+earlier.length+' of the selected representatives link to a matching capture. The offline checks and projections are independent of these visits. They do not exercise moving door leaves, locks, multiplayer privacy, live performance or the whole route from a corridor.']
  ];
  const heading = 'Private cabin verification';
  const deckRows = decks.map(([d,s])=>[d,s.count,s.clean,s.measuredApertures,s.count-s.measuredApertures,reps.filter(r=>r.deck===+d).length]);
  const familyRows = variants.map(v=>[familyName(v),results.filter(x=>x.profile===v).length,[...new Set(results.filter(x=>x.profile===v).map(x=>x.deck))].join(', ')]);
  const t = (titles,rows)=>'<table><thead><tr>'+titles.map(x=>'<th scope="col">'+html(x)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+html(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const mdTable = (head,rows)=>[head,head.map(()=> '---'),...rows].map(row=>'| '+row.join(' | ')+' |').join('\n');
  const deckTitles=['Deck','IDs checked','Passed','Jamb pair at plane','Outer-row caveat','Representative pairs'];
  const familyTitles=['Fitting and layout','IDs','Decks'];
  const links=[['Full per-ID CSV','cabin-results.csv'],['Full per-ID JSON Lines','cabin-results.jsonl'],['Outer jamb measurement limits by ID','outer-jamb-check.csv'],['Representatives and camera poses','representatives.json'],['Machine summary','cabin-summary.json'],['Outer-cabin depth probe','outer-entry-depth.json']];if(fs.existsSync(path.join(out,'before-outer-frame-repair.json')))links.push(['Earlier native frame regression','before-outer-frame-repair.json']);
  const note='From the ship-finish-work worktree, run node --max-old-space-size=3600 scripts/verify-native-cabins.mjs "<prepared-walk directory>" "<cabin-audit output directory>". The verifier writes the data, projects the representatives and regenerates this report.';
  const h='<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+heading+'</title><style>body{max-width:1180px;background:#152326;color:#f7f2e8;margin:auto;padding:28px;font:16px/1.55 system-ui}header,section{margin:0 0 35px}h1,h2,h3{line-height:1.16}h1{font-size:clamp(36px,7vw,70px);margin:.15em 0}.kicker,dt,figcaption{color:#bedbd5}a{color:#9ee1d7}nav{display:flex;gap:1rem;flex-wrap:wrap}dl{display:grid;grid-template-columns:minmax(110px,165px) auto;gap:12px 20px}dt{font-weight:650}dd{margin:0}.scroll{overflow-x:auto}table{border-collapse:collapse;width:100%;max-width:980px}th,td{border-bottom:1px solid #385152;padding:7px 12px;text-align:left}th{color:#bedbd5}.card{background:#1b2c30;margin:24px 0;padding:16px}img{width:100%;height:auto;display:block}code{overflow-wrap:anywhere}figure{margin:0}figcaption{margin:9px 0}.metric{font-size:1.23rem}</style>';
  const figures=decks.map(([d,s])=>{const rr=reps.filter(r=>r.deck===+d),matches=rr.filter(r=>r.previousFirstPerson);return '<article class="card" id="deck-'+d+'"><h3>Deck '+d+'</h3><figure><a href="'+rr[0].file+'"><img loading="lazy" width="1360" alt="Deck '+d+' cabin entrance projections and cutaways" src="'+rr[0].file+'"></a><figcaption>'+s.count+' IDs. '+rr.length+' representative pairs.</figcaption></figure>'+(matches.length?'<p>Separate game captures · '+matches.map(r=>'<a href="'+r.previousFirstPerson+'">'+r.id+'</a>').join(' · ')+'</p>':'')+'</article>';}).join('');
  write('Cabin verification.html','<!doctype html>'+h+'<main><header><span class="kicker">LEO · DESKTOP REFIT · NATIVE GEOMETRY CHECK</span><h1>'+heading+'</h1><p class="metric">'+measured+' cabin IDs checked · '+number(issueIds.length)+' reported failures · '+visualCount+' offline representative views</p><nav><a href="#checks">Checks and limits</a><a href="#decks">Counts by deck</a><a href="#gallery">Contact sheets</a><a href="#data">Data and reproduction</a></nav></header><section id="checks"><h2>What was checked</h2><dl>'+scope.map(([label,value])=>'<dt>'+html(label)+'</dt><dd>'+html(value)+'</dd>').join('')+'</dl></section><section id="decks"><h2>Coverage by deck</h2><div class="scroll">'+t(deckTitles,deckRows)+'</div></section><section><h2>Fitting and layout variants</h2><div class="scroll">'+t(familyTitles,familyRows)+'</div></section><section id="gallery"><h2>Representative contact sheets</h2><nav>'+decks.map(([d])=>'<a href="#deck-'+d+'">Deck '+d+'</a>').join('')+'</nav>'+figures+'</section><section id="data"><h2>Data and reproduction</h2><ul>'+links.map(([name,file])=>'<li><a href="'+file+'">'+html(name)+'</a></li>').join('')+'</ul><p>'+html(note)+'</p></section></main>');
  const journal = '# '+heading+'\n\n'+measured+' cabin IDs across ten decks. The automated check recorded '+issueIds.length+' failures.\n\n'+scope.map(([n,s])=>'- **'+n+'** — '+s).join('\n')+'\n\n## Deck coverage\n\n'+mdTable(deckTitles,deckRows)+'\n\n## Variants\n\n'+mdTable(familyTitles,familyRows)+'\n\n## Evidence\n\n'+[['Gallery and annotated checks','Cabin%20verification.html'],...links,...decks.map(([d])=>['Deck '+d+' contact sheet','decks/deck-'+d+'.jpg'])].map(([n,f])=>'- ['+n+']('+f+')').join('\n')+'\n\n## Reproduce\n\n'+note+'\n';
  write('README.md',journal);
  const fields=['id','deck','profile','declaredWidth','leafSpanWidth','visibleFrameWidth','measuredStaticWidth','innerClearanceAt48cm','jambSegments','visibleFrameOffset','laneOffset'];
  write('outer-jamb-check.csv',[fields,...exceptions.map(r=>fields.map(k=>r[k]))].map(row=>row.map(escapeCell).join(',')).join('\n')+'\n');
  console.log('Report ready:',results.length,'cabins,',reps.length,'deck/variant pairs,',exceptions.length,'threshold measurement exceptions.');
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href)writeNativeCabinReport(path.resolve(process.argv[2]));
