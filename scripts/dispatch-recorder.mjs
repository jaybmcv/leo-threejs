// Loaded with `node --import` before a script that starts other scripts (scripts/check-check-sets.mjs runs the check
// runners this way): every process the script would start is written down instead, and none is started. A started
// process reports success at once, with no output. LEO_DISPATCH_RECORD names the JSON file written when the script
// exits: [{command,args,layout}], layout being the LEO_LAYOUT the process would get. Nothing reads this file but the
// guard, and nothing but `--import` loads this module.
import module from 'node:module';
import cp from 'node:child_process';
import fs from 'node:fs';
import {EventEmitter} from 'node:events';
import {PassThrough} from 'node:stream';

const file=process.env.LEO_DISPATCH_RECORD;
if(!file)throw new Error('scripts/dispatch-recorder.mjs: set LEO_DISPATCH_RECORD to the file it writes');
delete process.env.LEO_DISPATCH_RECORD;
const started=[];
const note=(command,args,options)=>{if(!Array.isArray(args)){options=args;args=[];}
 started.push({command:String(command),args:args.map(String),layout:(options?.env??process.env).LEO_LAYOUT??null});return options;};
const out=options=>options?.encoding&&options.encoding!=='buffer'?'':Buffer.alloc(0);
// A child that has already finished well: the 'exit' and 'close' a runner waits for come on the next turn.
function child(){
 const c=new EventEmitter();c.pid=0;c.exitCode=null;c.signalCode=null;c.killed=false;c.kill=()=>true;
 c.stdin=new PassThrough();c.stdout=new PassThrough();c.stderr=new PassThrough();
 setImmediate(()=>{c.stdout.end();c.stderr.end();c.emit('spawn');c.exitCode=0;c.emit('exit',0,null);c.emit('close',0,null);});
 return c;
}
cp.spawn=(command,args,options)=>{note(command,args,options);return child();};
cp.fork=(script,args,options)=>{if(!Array.isArray(args)){options=args;args=[];}
 note(process.execPath,[...(options?.execArgv??[]),script,...args],options);return child();};
cp.spawnSync=(command,args,options)=>{options=note(command,args,options);return {pid:0,status:0,signal:null,output:[null,out(options),out(options)],stdout:out(options),stderr:out(options)};};
cp.execFileSync=(command,args,options)=>{options=note(command,args,options);return out(options);};
cp.execSync=(command,options)=>{note(command,['(shell)'],options);return out(options);};
cp.execFile=(command,args,options,done)=>{done=[args,options,done].find(f=>typeof f==='function');
 note(command,Array.isArray(args)?args:[],typeof options==='object'?options:typeof args==='object'&&!Array.isArray(args)?args:undefined);
 const c=child();if(done)setImmediate(()=>done(null,'',''));return c;};
cp.exec=(command,options,done)=>{done=[options,done].find(f=>typeof f==='function');note(command,['(shell)'],typeof options==='object'?options:undefined);
 const c=child();if(done)setImmediate(()=>done(null,'',''));return c;};
module.syncBuiltinESMExports();
process.on('exit',()=>fs.writeFileSync(file,JSON.stringify(started)));
