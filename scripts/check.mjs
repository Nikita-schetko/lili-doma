// All tests that need no browser, a few at a time, one line for each. A failed one is repeated
// once, because a busy computer lets some of them run out of time.
//   node scripts/check.mjs            everything
//   node scripts/check.mjs yard door  only tests whose name contains one of these words
//   LANES=2 node scripts/check.mjs    fewer at once
import {existsSync,readdirSync} from 'node:fs';
import {spawn,spawnSync} from 'node:child_process';
import {hang} from '../build.mjs';
const words=process.argv.slice(2),lanes=Number(process.env.LANES)||4;
// Two of them need more than Node: a Redis server on this computer, a browser of Playwright.
const has={redis:!spawnSync('redis-server',['--version']).error,playwright:existsSync('node_modules/playwright')};
const needs={'access.mjs':'redis','parent.mjs':'redis','login.mjs':'playwright'};
// yard-post.mjs is a helper of the others.
const list=readdirSync('tests').filter(f=>(/\.mjs$/.test(f)&&f!=='yard-post.mjs'||f==='relay.cjs')&&(!words.length||words.some(w=>f.includes(w))));
const run=f=>new Promise(done=>{
  let text='';const from=Date.now(),p=spawn(process.execPath,['tests/'+f]);
  p.stdout.on('data',d=>text+=d);p.stderr.on('data',d=>text+=d);
  p.on('close',code=>done({f,code,text,s:Math.round((Date.now()-from)/1000)}))
});
let bad=0,left=0;
// The game imports what a build lays there.
hang();
async function lane(){
  while(list.length){
    const f=list.shift(),want=needs[f];if(want&&!has[want]){console.log('NOT RUN '+f+': needs '+want);left++;continue}
    let r=await run(f),again=false;
    if(r.code){again=true;r=await run(f)}
    if(r.code)bad++;
    const skip=/SKIP/.test(r.text)?' (skipped a part: '+r.text.split('\n').find(t=>/SKIP/.test(t)).trim().slice(0,90)+')':'';
    console.log((r.code?'FAIL':again?'ok, second time':'ok')+' '+f+' '+r.s+' s'+skip);
    if(r.code)console.log(r.text.split('\n').slice(-14).join('\n'))
  }
}
await Promise.all(Array.from({length:lanes},lane));
console.log((bad?bad+' failed':'All passed')+(left?', '+left+' not run':''));process.exit(bad?1:0)
