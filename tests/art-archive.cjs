// Three isolated WebKit clients. A real loopback POST must arrive with an Origin,
// even on a page served with Referrer-Policy: no-referrer.
const {webkit}=require('./browser.cjs'),{spawn}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict');
const code=require('esbuild').buildSync({stdin:{contents:"export * from './src/home/art-archive.js';export * from './src/home/art-ink.js';export {gallery} from './src/home/art-gallery.js'",resolveDir:process.cwd()},bundle:true,format:'iife',globalName:'arch',target:'safari11',write:false}).outputFiles[0].text;
(async()=>{
 const worker=spawn(process.execPath,['server.mjs'],{env:{PATH:process.env.PATH,HOST:'127.0.0.1',PORT:'0'}});
 try{
 const [buf]=await once(worker.stdout,'data'),origin=buf.toString().split(' ')[2].trim();
 const b=await webkit.launch(),errors=[];
 try{
 async function start(p,room){
   await p.goto(origin+'/robots.txt');p.on('pageerror',e=>errors.push(e.message));
   await p.addScriptTag({content:code});
   return p.evaluate(async room=>{const shared=await arch.localGallery(room);window.book=arch.makeArchive({shared});return [shared,await book.load(),book.items().length,book.pins().shirt||'']},room)
 }
 const a=await b.newPage(),c=await b.newPage(),d=await b.newPage();const r=await start(a,'first');assert.deepEqual(r,[true,true,0,'']);
 const q=await a.evaluate(async()=>{const page={id:'page',lines:[[1,3,5,6,100,100,50]]};return [book.save(page),book.draft(page),book.pin('shirt',page.id),await book.flush(),book.status()]});
 assert.deepEqual(q,[true,true,true,true,'saved']);
 assert.deepEqual(await start(c,'first'),[true,true,1,'page']);assert.deepEqual(await start(d,'second'),[true,true,0,'']);
 assert(await a.evaluate(()=>book.publish(922,[1,23,-12008,90000000])));
 assert.deepEqual(await c.evaluate(()=>book.snapshot(922)),[1,23,-12008,90000000]);
 assert.equal(await d.evaluate(()=>book.snapshot(922)),null);
 assert(await a.evaluate(()=>book.publish(923,[1])));
 assert.equal(await c.evaluate(()=>book.snapshot(922)),null);
 assert.deepEqual(await start(a,'second'),[true,true,0,'']);assert.equal(await a.evaluate(()=>book.resume()),null);
 assert.deepEqual(await start(a,'first'),[true,true,1,'page']);assert.equal(await a.evaluate(()=>book.resume().id),'page');
 // Compare the live cache with a fresh rendering of each interleaved sheet.
 const checks=await c.evaluate(()=>{
   const pad=arch.sheet(),saved=arch.sheet(),paint=arch.deskInk(pad),lines=[];
   const dot=(who,kind,hue,x)=>[who,kind,hue,21,x,100,50];
   const pixel=(canvas,x)=>Array.from(canvas.getContext('2d').getImageData(x,100,1,1).data);
   const matches=[],overlap=[];
   for(const l of [dot(0,0,1,100),dot(1,0,6,100),dot(0,0,3,100),dot(0,3,2,400),
                   dot(1,3,2,100),dot(1,4,5,180),dot(0,1,1,180)]){
     lines.push(l);
     for(const secret of [false,true]){
       paint(lines,secret);arch.draw(saved.getContext('2d'),{lines},{secret});
       if(!secret&&[3,4].includes(lines.length))overlap.push(pixel(pad,100));
       for(const x of [100,180])matches.push(pixel(pad,x).every((n,i)=>Math.abs(n-pixel(saved,x)[i])<2))
     }
   }
   const host=document.createElement('div');host.innerHTML='<div class="art-shade"><div class="art-card"></div></div>';document.body.append(host);
   const dialog=arch.gallery({root:host,album:{status:()=>'full'}});
   dialog.unsaved({id:'unsaved',lines});dialog.update();
   let filename='';
   host.addEventListener('click',e=>{if(e.target.tagName==='A'){filename=e.target.download;e.preventDefault()}});
   document.querySelector('#art-download').click();
   return [matches.every(Boolean)&&String(overlap[0])===String(overlap[1]),pixel(pad,100).slice(0,3),!document.querySelector('#art-place')&&filename==='Lili-unsaved.png']
 });
 assert.deepEqual(checks,[true,[249,195,40],true]);
 await a.route('**/api/art',route=>route.abort());
 assert.deepEqual(await start(a,'first'),[true,false,1,'page']);assert.deepEqual(errors,[]);console.log('PASS WebKit, three clients, room isolation, offline IndexedDB, eraser layers and unsaved PNG')
 }finally{await b.close()}
 }finally{worker.kill()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
