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
 // A finger already on the page gives way to a pen. A stylus without
 // pressure keeps a usable width. A cancellation cannot leave the pen down.
 const events=await c.evaluate(()=>{
   const pad=arch.sheet();pad.setPointerCapture=()=>{};
   document.body.appendChild(pad);const log=[];
   const pen={only:false,detect(){log.push('pen')},cancel(){log.push('cancel')},
     begin(x,y,f){log.push(this.input+' '+f);return true},move(){log.push('move')},end(){log.push('end')}};
   arch.bindPaper(pad,pen);
   const hit=(type,id,pointerType,pressure=0)=>pad.dispatchEvent(new PointerEvent('pointer'+type,{pointerId:id,pointerType,pressure,clientX:40,clientY:60}));
   hit('down',1,'touch');hit('down',2,'pen');hit('up',1,'touch');hit('cancel',2,'pen');
   hit('down',3,'touch');hit('up',3,'touch');hit('down',4,'pen',.75);hit('up',4,'pen',.75);
   // Safari versions using Touch events and touchType instead of Pointer Events.
   const prior=window.PointerEvent;window.PointerEvent=undefined;
   arch.bindPaper(pad,pen);window.PointerEvent=prior;
   const touch={identifier:6,touchType:'stylus',clientX:45,clientY:45,force:.38};
   const evt={changedTouches:[touch],preventDefault(){}};
   pad.ontouchstart(evt);pad.ontouchend(evt);
   return log
 });
 assert.deepEqual(events,['touch 50','cancel','pen','pen 50','end','pen 75','end','pen 38','end']);
 await a.route('**/api/art',route=>route.abort());
 assert.deepEqual(await start(a,'first'),[true,false,1,'page']);assert.deepEqual(errors,[]);console.log('PASS WebKit, three clients, room isolation, offline IndexedDB, eraser layers and unsaved PNG')
 }finally{await b.close()}
 }finally{worker.kill()}
})().catch(e=>{console.error(e.message);process.exitCode=1})
