// Three isolated WebKit clients. A real loopback POST must arrive with an Origin,
// even on a page served with Referrer-Policy: no-referrer.
const {webkit}=require('./browser.cjs'),{spawn}=require('node:child_process'),{once}=require('node:events'),assert=require('node:assert/strict');
const code=require('esbuild').buildSync({entryPoints:['src/home/art-archive.js'],bundle:true,format:'iife',globalName:'arch',target:'safari11',write:false}).outputFiles[0].text;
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
 await a.route('**/api/art',route=>route.abort());
 assert.deepEqual(await start(a,'first'),[true,false,1,'page']);assert.deepEqual(errors,[]);console.log('PASS WebKit, three clients, room isolation and offline IndexedDB')
 }finally{await b.close()}
 }finally{worker.kill()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
