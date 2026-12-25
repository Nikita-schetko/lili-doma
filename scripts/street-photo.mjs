// Takes the pictures of the street of the game for the windows of the flat, see street-photo-plan.js.
//   node scripts/street-photo.mjs            both seasons
//   node scripts/street-photo.mjs summer     one of them (the other one keeps its files)
// Run it again whenever something changes on the street side of the yard. It needs Playwright
// (see AGENTS.md) and Pillow for Python. Nothing comes from a photograph of the real world.
// The houses carry their numbers here, too, so there are two sets: private/street with those of
// .env.family, art/street with the made-up ones. MADE_UP=1 takes the second. After a change take both.
import {createRequire} from 'node:module';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdirSync,mkdtempSync,writeFileSync,readFileSync,rmSync,statSync,existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {build} from 'esbuild';
import {album,family,hang} from '../build.mjs';

const root=fileURLToPath(new URL('..',import.meta.url)),{chromium}=createRequire(import.meta.url)('../tests/browser.cjs');
const own=family(),set=album(own),out=set+'street-shapes.js';mkdirSync(set,{recursive:true});
const want=process.argv.slice(2).filter(s=>s==='summer'||s==='winter'),keep=process.env.KEEP,dir=keep||mkdtempSync(join(tmpdir(),'street-'));
const {outputFiles:[code]}=await build({entryPoints:[root+'scripts/street-photo-page.js'],bundle:true,write:false,loader:{'.ulaw':'binary'},define:{FAMILY:JSON.stringify(own)},logLevel:'error'});
const {shapes={},stamps={}}=existsSync(out)?await import(out+'?'+Date.now()):{};
for(const season of want.length&&shapes.summer&&shapes.winter?want:['summer','winter']){
  const browser=await chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']});
  try{
    const page=await browser.newPage();page.on('pageerror',e=>{throw e});page.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,1500))});
    await page.setContent('<body></body>');await page.addScriptTag({content:code.text});
    await page.evaluate(s=>build(s),season);
    const {color,veil,data,report,used}=await page.evaluate(s=>take(s),season);
    for(const [name,url] of [['color',color],['veil',veil]])writeFileSync(join(dir,season+'-'+name+'.png'),Buffer.from(url.split(',')[1],'base64'));
    shapes[season]=data;console.log(season,data.length,'pieces,',data.reduce((n,q)=>n+(q.t?q.t.length/3:0),0),'triangles, the sheet is',Math.round(used*100)+'% full');if(process.env.LIST)console.log(report)
  }finally{await browser.close()}
  // The alpha goes to the lower part of the same file, at half the size: one request less.
  execFileSync('python3',['-c',`
import sys
from PIL import Image
a=Image.open(sys.argv[1]).convert('RGB');b=Image.open(sys.argv[2]).convert('L');w,h=a.size
s=Image.new('RGB',(w,h+h//2),(0,0,0));s.paste(a,(0,0));s.paste(b.resize((w//2,h//2),Image.LANCZOS).convert('RGB'),(0,h))
s.save(sys.argv[3],quality=int(sys.argv[4]),optimize=True,progressive=True,subsampling=2)`,join(dir,season+'-color.png'),join(dir,season+'-veil.png'),set+'street-'+season+'.jpg',process.env.QUALITY||'46']);
  // A browser must never lay an old picture over new shapes: the stamp goes into the address.
  stamps[season]=createHash('md5').update(readFileSync(set+'street-'+season+'.jpg')).digest('hex').slice(0,8);
  console.log(season,Math.round(statSync(set+'street-'+season+'.jpg').size/1024),'KB')
}
writeFileSync(out,'// Made by scripts/street-photo.mjs, do not edit by hand. Centimetres of the yard.\nexport const stamps='+JSON.stringify(stamps)+';\nexport const shapes='+JSON.stringify(shapes)+';\n');
hang(set);console.log('shapes',Math.round(readFileSync(out).length/1024),'KB, all of it in',set.slice(root.length));
if(!keep)rmSync(dir,{recursive:true})
