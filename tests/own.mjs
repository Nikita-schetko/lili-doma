// The name and the numbers of a family: they come from .env.family into the words, the plates and the
// pictures, without it the made-up ones stand, and nobody on the net can read the file.
import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {request} from 'node:http';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {build} from 'esbuild';
import {album,family,pictures} from '../build.mjs';
import * as plain from '../src/own.js';
import {neighbours,zones} from '../src/yard/layout.js';

const root=fileURLToPath(new URL('..',import.meta.url)),made=['5','3','7','12','10','14'],here=process.env.MADE_UP;delete process.env.MADE_UP;
// ---- Without the file: exactly these words and numbers
assert.deepEqual(made.map(plain.number),made);assert.equal(plain.number('5А'),'5А');
assert.equal(plain.child,'');assert.equal(plain.hooray,'Ура!');assert.equal(plain.title,'Лили дома · 3D-игра');
assert.equal(plain.tell('Ты поймала все три лапки!'),'Ты поймала все три лапки!');
assert.equal(zones.find(z=>z.id==='booth').name,'Будка 5А');
// Every house with a number is known to build.mjs, and the page itself names nobody.
for(const {id} of neighbours)assert(/^\d+$/.test(id)?made.includes(id):['olive','tall'].includes(id),id);
const page=readFileSync(root+'public/index.html','utf8');
assert(page.includes('<title>'+plain.title+'</title>'));assert(page.includes('<h2>'+plain.hooray+'</h2>'));

const dir=mkdtempSync(join(tmpdir(),'lili-own-')),file=join(dir,'.env.family');
let server;
try{
  // ---- With it
  const write=text=>{writeFileSync(file,text);return family(file)};
  assert.deepEqual(family(join(dir,'nothing')),{child:'',houses:{}});
  const own=write('# a remark\nCHILD_NAME=Соня\nHOUSES=5:91, 3:92,7:93,12:94,10:95,14:96\n');
  assert.deepEqual(own,{child:'Соня',houses:{5:'91',3:'92',7:'93',12:'94',10:'95',14:'96'}});
  const {outputFiles:[code]}=await build({entryPoints:[root+'src/own.js'],bundle:true,write:false,minify:true,format:'esm',target:'safari11',define:{FAMILY:JSON.stringify(own)}});
  const said=await import('data:text/javascript;base64,'+Buffer.from(code.contents).toString('base64'));
  assert.deepEqual(made.map(said.number),['91','92','93','94','95','96']);assert.equal(said.number('5А'),'91А');
  assert.equal(said.hooray,'Ура, Соня!');assert.equal(said.title,'Лили дома · Соня и Лили 3D');assert.equal(said.tell('Ты поймала все три лапки!'),'Соня, ты поймала все три лапки!');
  // Only a name, only some of the numbers: the rest stays made up.
  assert.deepEqual(write('CHILD_NAME="Соня"\r\n'),{child:'Соня',houses:{}});assert.deepEqual(write('HOUSES=7:93'),{child:'',houses:{7:'93'}});
  for(const slip of ['91','5-91','8:91','5:','5:91,5:92','5:91А'])assert.throws(()=>write('HOUSES='+slip),/HOUSES/,slip);
  // The pictures go with the numbers, not with the name.
  assert(album(own).endsWith('/private/street/'));assert(album({child:'Соня',houses:{}}).endsWith('/art/street/'));
  process.env.MADE_UP='1';assert.deepEqual(family(file),{child:'',houses:{}});delete process.env.MADE_UP;
  for(const name of pictures)assert(existsSync(root+'art/street/'+name),name);

  // ---- The server shows public/ and nothing beside it, however one asks
  server=spawn(process.execPath,['server.mjs'],{cwd:root,env:{...process.env,HOST:'127.0.0.1',PORT:'0'}});
  const port=await new Promise((ok,no)=>{let t='';server.stdout.on('data',d=>{t+=d;const m=/:(\d+)\s/.exec(t);if(m)ok(m[1])});server.on('exit',()=>no(Error('the server has stopped')))});
  const ask=path=>new Promise((ok,no)=>request({host:'127.0.0.1',port,path},r=>{r.resume();ok(r.statusCode)}).on('error',no).end());
  assert.equal(await ask('/index.html'),200);
  for(const path of ['/.env.family','/.env.work','/../.env.family','/%2e%2e/.env.family','/..%2f.env.family','/%2e%2e%2f%2eenv.family','/fonts/../../.env.family','//.env.family','/private/street/street-shapes.js','/../private/street/street-shapes.js','/..%2fprivate%2fstreet%2fstreet-shapes.js','/../art/street/street-summer.jpg','/../build.mjs'])assert.equal(await ask(path),404,path);
}finally{if(server){server.removeAllListeners('exit');server.kill()}rmSync(dir,{recursive:true,force:true});if(here)process.env.MADE_UP=here}
console.log('PASS · own name and numbers, the made-up ones, slips of the pen, nothing of it on the net');
