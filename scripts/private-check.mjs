// Looks for what must not get into the open repository: the values of .env.family and .env.work,
// signed links, folders of this computer, addresses of people. .githooks/pre-push runs it.
//   node scripts/private-check.mjs           the tracked files and all commits that no remote has yet
//   node scripts/private-check.mjs --files   only the tracked files, as they are now
//   git config core.hooksPath .githooks      switches the hook on, once for each clone; npm ci does it, too
// Without the two private files only the general patterns are looked for, and it says so.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {existsSync,lstatSync,readFileSync,readdirSync,readlinkSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseEnv} from 'node:util';

const root=fileURLToPath(new URL('..',import.meta.url));
const git=(args,input)=>execFileSync('git',args,{cwd:root,maxBuffer:2**30,input,stdio:['pipe','pipe','pipe']});
const env=name=>existsSync(join(root,name))?parseEnv(readFileSync(join(root,name),'utf8')):null;
const list=s=>(s||'').split(',').map(t=>t.trim()).filter(Boolean),family=env('.env.family'),work=env('.env.work');

// ---- What to look for
const letter='[\\p{L}\\p{N}]',safe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&').replace(/\s+/g,'\\s+');
// A whole word in any case. A star at the end stands for any ending.
const word=w=>`(?<!${letter})${safe(w.replace(/\*$/,''))}${w.endsWith('*')?'':`(?!${letter})`}`;
const rules=[],rule=(what,rx,fine=()=>false,binary=true)=>rules.push({what,rx:new RegExp(rx,'giu'),fine,binary});
rule('the code of a room','(?<!\\p{L})(?:yard|lili|winter|watch|duo)=[a-f0-9]{32}(?![a-f0-9])',s=>new Set(s.slice(-32)).size<5);
rule('a link past the protection of Vercel','_vercel_share=[a-z0-9]{16,}');
rule('an address of Vercel','[a-z0-9-]+\\.vercel\\.app',s=>/^(example|trial-1)\./i.test(s));
rule('a folder of somebody','/(?:Users|home)/[\\p{L}\\p{N}._-]+/');
rule('an e-mail address','[\\p{L}\\p{N}._+-]+@[\\p{L}\\p{N}-]+(?:\\.[\\p{L}\\p{N}-]+)*\\.\\p{L}{2,}',s=>/^(noreply|git)@|@users\.noreply\.github\.com$|@example\.|\.(test|example)$/i.test(s));
rule('a password in an address','\\b[a-z]+://[^\\s\'"`$<{/@:]*:[^\\s\'"`$<{/@]+@[^\\s\'"`]+',s=>/@(127\.0\.0\.1|localhost)\b/.test(s));
rule('a private key','-----BEGIN [A-Z ]*PRIVATE KEY');
const real=list(family&&family.HOUSES).map(p=>p.split(':')[1]).filter(Boolean).map(s=>s.trim()).join('|'),name=family&&(family.CHILD_NAME||'').trim();
if(real){
  // «дом N», «houses N and M», 'house-N', id:'N', N alone in a tag or on a canvas, N with the letter of the booth.
  const and='(?:\\d+\\p{L}?\\s*(?:,|и|and|–|-)\\s*)*';
  rule('the number of a house',`(?:(?<!\\p{L})дом(?:а|у|е|ом|ы|ов|ам|ами|ах)?|houses?|plate|№)[\\s№-]*${and}(?:${real})(?!\\d|\\s?%|[.,]\\d)`,undefined,false);
  rule('the number of a house',`\\bid:\\s*['"](?:${real})['"]|(?:>|fillText\\(\\s*['"])\\s*(?:${real})\\s?[аa]?\\s*(?:<|['"])|(?<![\\p{L}\\p{N}.#-])(?:${real})\\s?а(?!${letter})`,undefined,false)
}
if(name)rule('the name of the child',`(?<!${letter})${safe(name.replace(/[аеёийоуыэюяь]$/i,''))}(?:|а|я|у|ю|е|и|ы|ь|ом|ем|ой|ей|ою|ею|ин\\p{L}{0,3})(?!${letter})`,undefined,false);
if(work){
  for(const w of list(work.PRIVATE_WORDS))rule('a private word',word(w));
  for(const k of ['SITE','VERCEL_TEAM','VERCEL_PROJECT','MAIN_FOLDER'])if(work[k])rule(k+' of .env.work',word(work[k].replace(/^https?:\/\//,'').replace(/\/+$/,'').split('/').pop()))
}
// Files that stay at home, whatever is in them, and pictures that only look different in the eye.
const home=/^(private|previous|preview|\.vercel)(\/|$)|(^|\/)\.env(\.|$)(?!.*\.example$)|\.zip$/,own=new Map();
const digest=b=>createHash('sha1').update(b).digest('hex');
(function walk(dir){
  if(existsSync(join(root,dir)))for(const f of readdirSync(join(root,dir),{withFileTypes:true}))if(f.isDirectory())walk(dir+'/'+f.name);else if(f.isFile())own.set(digest(readFileSync(join(root,dir,f.name))),dir+'/'+f.name)
})('private');

// ---- Looking
const found=[],told=new Set();
const tell=(place,what,text)=>{const s=place+'  '+what+(text?': '+text.trim().slice(0,80):'');if(!told.has(s)){told.add(s);found.push(s)}};
function look(place,body){
  const binary=body.includes(0),text=body.toString('utf8').replace(/\\u([0-9a-f]{4})/gi,(_,h)=>String.fromCharCode(parseInt(h,16)));
  for(const r of rules)if(r.binary||!binary)for(const m of text.matchAll(r.rx))if(!r.fine(m[0]))tell(binary?place:place+':'+(text.slice(0,m.index).split('\n').length),r.what,m[0])
}
function named(place,path){
  if(home.test(path))tell(place,'a file that stays at home');
  for(const r of rules)for(const m of path.matchAll(r.rx))if(!r.fine(m[0]))tell(place,r.what+' in the name of the file',m[0])
}
function files(){
  const all=git(['ls-files','-z']).toString().split('\0').filter(Boolean);
  for(const path of all){
    named(path,path);const at=join(root,path);let s;try{s=lstatSync(at)}catch{continue}
    if(s.isDirectory())continue;const body=s.isSymbolicLink()?Buffer.from(readlinkSync(at)):readFileSync(at);
    if(own.has(digest(body)))tell(path,'the same as '+own.get(digest(body)));look(path,body)
  }
  return all.length
}
// Every commit, tag, folder and file that these commits bring along, also what a later one has taken out.
function commits(range){
  const paths=new Map(git(['rev-list','--objects',...range]).toString().split('\n').filter(Boolean).map(l=>[l.slice(0,40),l.slice(41)]));
  if(!paths.size)return 0;
  const out=git(['cat-file','--batch'],[...paths.keys()].join('\n')+'\n');let at=0,n=0;
  // Which commit it was is asked only for what has been found.
  const where=(sha,path)=>path+' in '+(git(['log','--format=%h','--find-object='+sha,...range]).toString().split('\n').filter(Boolean).pop()||'a commit');
  while(at<out.length){
    const end=out.indexOf(10,at),[sha,type,size]=out.toString('utf8',at,end).split(' '),body=out.subarray(end+1,end+1+Number(size));at=end+2+Number(size);
    const before=found.length,path=paths.get(sha);
    if(type==='commit'||type==='tag'){if(type==='commit')n++;look(type+' '+sha.slice(0,8),body)}
    else if(type==='blob'){if(own.has(digest(body)))tell(path,'the same as '+own.get(digest(body)));look(path,body);named(path,path)}
    else for(let i=0;i<body.length;){const z=body.indexOf(0,i),entry=body.toString('utf8',body.indexOf(32,i)+1,z),full=(path?path+'/':'')+entry;named(full,full);i=z+21}
    if(type==='blob'&&found.length>before){const w=where(sha,path);for(let i=before;i<found.length;i++)found[i]=w+found[i].slice(path.length)}
  }
  return n
}

const push=process.argv.includes('--push'),none=/^0+$/;let seen='';
if(push){
  // git tells the hook on its input: local name, local commit, remote name, remote commit.
  const remote=process.argv[process.argv.indexOf('--push')+1];let n=0;
  for(const line of readFileSync(0,'utf8').split('\n').filter(Boolean)){
    const [name,mine,,theirs]=line.split(' ');if(none.test(mine))continue;named(name,name);
    let known=[];if(!none.test(theirs))try{git(['cat-file','-e',theirs]);known=[theirs]}catch{}
    n+=commits([mine,'--not','--remotes'+(remote?'='+remote:''),...known])
  }
  seen=n+' commits on their way'
}else{
  seen=files()+' files';
  if(!process.argv.includes('--files'))seen+=', '+commits(['HEAD','--not','--remotes'])+' commits that no remote has'
}
if(!family||!work)console.log('Only the general patterns: there is no '+[!family&&'.env.family',!work&&'.env.work'].filter(Boolean).join(' and no ')+' here');
if(found.length){
  console.log(found.slice(0,60).join('\n')+(found.length>60?'\n… and '+(found.length-60)+' more':''));
  console.log('STOP · '+found.length+' private things in '+seen+'. Nothing of this may go to the open repository.');process.exit(1)
}
console.log('PASS · nothing private in '+seen);
