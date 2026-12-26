// What public/game.js is made of. The whole of three handed over as one thing (`f(T)`, `{T}`) drags in 190 KB nobody uses,
// and nothing tells of it. Builds in the memory, writes nothing. LIST=1 shows the forty biggest files.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import esbuild from 'esbuild';
import {hang} from '../build.mjs';

const root=fileURLToPath(new URL('..',import.meta.url));hang();
const {outputFiles,metafile}=await esbuild.build({absWorkingDir:root,entryPoints:['src/main.js'],outfile:'none.js',write:false,metafile:true,bundle:true,minify:true,charset:'utf8',target:'safari11',legalComments:'none',logLevel:'silent',loader:{'.ulaw':'binary'},define:{DEBUG:'false',FAMILY:'{"houses":{}}'}});
const bytes=outputFiles[0].contents.length,text=outputFiles[0].text,parts=Object.entries(Object.values(metafile.outputs)[0].inputs).map(([f,q])=>[f.replace(/.*node_modules\//,''),q.bytesInOutput]).sort((a,b)=>b[1]-a[1]),kb=n=>Math.round(n/1024)+' KB';
if(process.env.LIST)console.log(parts.slice(0,40).map(([f,n])=>kb(n).padStart(8)+'  '+f).join('\n'));
const three=parts.filter(([f])=>/^three\/build/.test(f));
assert.equal(three.length,1,'three is in it '+three.length+' times');
assert(three[0][1]<560*1024,'three takes '+kb(three[0][1])+': somewhere the whole of it is handed over, look for `T,` and `(T)`');
// The hiding places at home get theirs by name, see nook-parts.js.
const given=new Set([...readFileSync(root+'src/nook-parts.js','utf8').matchAll(/(\w+):T\.\1\b/g)].map(m=>m[1])),missing=[];
for(const f of readdirSync(root+'src').filter(f=>/^nook-.*\.js$/.test(f))){const code=readFileSync(root+'src/'+f,'utf8');if(/import \* as T/.test(code))continue;for(const m of code.matchAll(/\bT\.([A-Z]\w+)/g))if(!given.has(m[1]))missing.push(f+': T.'+m[1])}
assert.deepEqual(missing,[],'not in the list `three` of nook-parts.js');
assert(!/liliTest/.test(text),'the door for the tests is open');
assert(bytes<5.9*1024*1024,'game.js has grown to '+kb(bytes)+'. Is all of that needed? LIST=1 says what is in it');
console.log('PASS · game.js '+kb(bytes)+', of it three '+kb(three[0][1])+', '+parts.length+' files');
