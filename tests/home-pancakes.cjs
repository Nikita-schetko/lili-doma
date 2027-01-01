// A complete breakfast through the menu with real controls. Local debug build only.
const {chromium,webkit}=require('./browser.cjs'),{alone}=require('./menu.cjs'),assert=require('node:assert/strict');
const engine=process.env.ENGINE==='webkit'?webkit:chromium;
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'';
assert(['','alone','two','buddy','four'].includes(part));
assert(['localhost','127.0.0.1'].includes(new URL(base).hostname),'Use a local debug server');
const room=()=>require('node:crypto').randomBytes(16).toString('hex'),wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
let home=room();
(async()=>{
 const browser=await engine.launch(engine===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[],pages=[];
 let step='start';
 const label=t=>{step=t;if(process.env.LOUD)console.log(t)};
 const shot=async(p,name)=>{if(shots){await wait(600);await p.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:88})}};
 async function page(width,height,seat){
   const p=await browser.newPage({viewport:{width,height},hasTouch:true,isMobile:true});pages.push(p);
   p.setDefaultTimeout(50000);p.on('pageerror',e=>{errors.push(e.stack);console.log('game error',e.message)});p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
   if(process.env.LEGACY)await p.addInitScript(()=>{
     Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});
     const get=HTMLCanvasElement.prototype.getContext;
     HTMLCanvasElement.prototype.getContext=function(name,...args){return name==='webgl2'?null:get.call(this,name,...args)}
   });
   await p.goto(seat===undefined?base:base+'#yard='+home);
   await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
   if(seat===undefined)await alone(p,'free');else{
     await p.fill('#lobby-name',['Папа','Аня','Соня','Саша'][seat]);await p.tap('#lobby-ask .lobby-yellow');
     await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
     await p.waitForFunction(()=>liliTest.outing.party()&&!liliTest.outing.busy()&&document.querySelector('#hud.yard')&&!document.querySelector('#yard-fade.on'));
     await p.tap('#pause');await p.tap('#yard-leave');
     await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy()&&liliTest.games.rules)
   }
   await p.evaluate(()=>{window.pancakes=()=>liliTest.games.rules.find('pancakes')});return p
 }
 async function start(p){
   await p.tap('#play-open');await p.locator('#play-cards button',{hasText:/Лови блин|Помочь с блинами/}).tap();
   await p.waitForSelector('#cake-touch');await wait(980);
 }
 const tap=(p,id)=>p.tap('#cake [data-bake="'+id+'"]');
 const at=(p,n)=>p.waitForFunction(n=>pancakes().q.step===n,n);
 const check=async p=>assert.deepEqual(await p.evaluate(()=>Array.from(document.querySelectorAll('#cake button')).filter(b=>b.offsetWidth).filter(b=>{
   const r=b.getBoundingClientRect();return r.height<42||r.left<0||r.right>innerWidth||r.top<0||r.bottom>innerHeight||!b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
 }).map(b=>b.dataset.bake)),[]);
 async function swipe(p){
   const {width,height}=p.viewportSize();
   await p.mouse.move(width*.5,height*.57);await p.mouse.down();await p.mouse.move(width*.54,height*.32,{steps:6});await p.mouse.up()
 }
 async function breakfast(a,b,pr){
   const two=a!==b,guests=Array.from(new Set([a,b]));
   const phase=(p,name,round)=>p.waitForFunction(([name,n])=>{
     const m=pancakes().meal;return m.phase===name&&(n<0||m.round===n)
   },[name,round]);
   const all=(name,n=-1)=>Promise.all(guests.map(p=>phase(p,name,n)));
   const food=async (p,wrong=false)=>{
     const id=await p.evaluate(()=>pancakes().wish(pancakes().target()));
     await tap(p,'food'+(wrong?(id+1)%3:id))
   };
   const shotNow=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/'+pr+'-'+name+'.jpg',type:'jpeg',quality:93})};
   await all('idle');await check(a);await shot(a,pr+'-idle');
   const count=await a.evaluate(()=>pancakes().art.marks(true).length);
   label('choose breakfast');await tap(b,'eat');
   for(let r=0;r<3;r++){
     await all('pick',r);
     await Promise.all(guests.map(p=>p.waitForSelector('[data-bake="food0"]')));
     for(const p of guests)await check(p);
     if(!r){
       await shotNow(a,'orders');if(two)await shotNow(b,'phone');
       await food(a,true);await wait(280);
       assert.equal(await a.evaluate(()=>pancakes().meal.ready),0);
       assert(await a.isVisible('[data-bake="food0"]'))
     }
     await food(a);
     if(two){
       await b.waitForFunction(()=>pancakes().meal.ready&1);
       if(!r)await shotNow(b,'ready');
       if(r===1){
         await a.waitForSelector('[data-for="dog"]');await shotNow(a,'help');await food(a)
       }else await food(b)
     }
     await all('bite',r);
     const animation=async(t,key)=>{
       if(!shots)return;
       await a.waitForFunction(t=>pancakes().meal.t>=t,t);await shotNow(a,key)
     };
     if(!r){await animation(.78,'reach');await animation(1.32,'bite');await animation(1.62,'crumbs');await animation(2.68,'joy')}
     if(r===1&&two){await b.waitForFunction(()=>pancakes().meal.t>=1.3);await shotNow(b,'phone-bite')}
     if(r===2)await animation(3.04,'wipe')
   }
   await all('done');await check(a);await shot(a,pr+'-done');
   assert.equal(await a.evaluate(()=>pancakes().art.marks(true).length),count)
 }
 async function play(a,b=a){
   const two=a!==b,pr=two?'two':'one';label(pr+' kitchen');await start(a);await shot(a,pr+'-bowl');await check(a);
   if(two){await b.waitForFunction(()=>pancakes().q.sid);await start(b);await a.waitForFunction(()=>pancakes().team().length===2)}
   label('ingredients');await tap(b,'nose');await check(b);await shot(b,pr+'-sniff');await tap(b,'sock');await b.waitForFunction(()=>!pancakes().trips.dog);await tap(a,'i0');await tap(a,'i0');
   for(let i=0;i<3;i++)await tap(b,'i1');
   await a.waitForFunction(()=>pancakes().q.items[1]===3);
   await tap(a,'i2');await tap(a,'i2');await shot(b,pr+'-flour');await tap(a,'i3');await at(a,1);
   label('whisk');await shot(a,pr+'-mix');for(let i=0;i<8;i++)await tap(a,'twirl');
   await at(b,2);await tap(b,'p5');await check(b);await shot(b,pr+'-secret');
   label('pour');await tap(b,'ready');await at(a,3);for(let i=0;i<4;i++)await tap(a,'pour');
   await at(a,4);await shot(a,pr+'-pan');await wait(560);
   label('flip');await swipe(a);await at(b,6);await wait(1350);await check(b);
   label('jam and fruit');await tap(b,'t3');const {width,height}=b.viewportSize();
   for(const x of [.44,.56])await b.touchscreen.tap(width*x,height*.48);
   await b.waitForFunction(()=>pancakes().art.marks(true).length>=3);await tap(b,'undo');await tap(b,'t3');await b.touchscreen.tap(width*.56,height*.48);
   await tap(a,'t2');
   await a.mouse.move(450,455);await a.mouse.down();await a.mouse.move(515,493,{steps:7});await a.mouse.move(580,455,{steps:7});await a.mouse.up();
   if(two)await b.waitForFunction(()=>pancakes().art.marks(true).some(x=>x.type===2));
   const marks=p=>p.evaluate(()=>pancakes().art.marks(true));
   await wait(680);assert.deepEqual(await marks(a),await marks(b));await shot(a,pr+'-cake');
   label('breakfast');await tap(a,'serve');await at(b,7);await check(a);await tap(a,'h1');await b.waitForFunction(()=>pancakes().meal.phase==='gift');await wait(1650);await shot(a,pr+'-table');
   await breakfast(a,b,pr);
   await tap(a,'save');await a.waitForSelector('#cake-book canvas');await shot(a,pr+'-album');await tap(a,'back');
   await tap(a,'again');await at(b,0);
   assert.equal(await b.evaluate(()=>pancakes().q.cook),'dog');
   assert.equal((await marks(a)).length,0);await tap(a,'exit');
   if(two){await b.waitForFunction(()=>pancakes().host());await tap(b,'exit')}
   for(const p of new Set([a,b])){await p.waitForSelector('#play-open:visible');assert(!await p.isVisible('#cake'));await p.close()}
 }
 async function serve(a,b=a){
   await a.evaluate(()=>{const g=pancakes();for(const id of [0,0,1,1,1,2,2,3])g.act(0,id);for(let n=0;n<8;n++)g.act(1)});
   await at(b,2);await tap(b,'p5');await tap(b,'ready');await at(a,3);
   await a.evaluate(()=>{for(let n=0;n<4;n++)pancakes().act(3)});await at(a,4);await wait(550);await tap(a,'flip');await at(a,6);
   await tap(a,'serve');await at(b,7)
 }
 async function buddy(){
   label('breakfast with the house dog');
   const a=await page(1024,768,2);
   await start(a);
   await serve(a);await wait(2600);
   await shot(a,'buddy');await check(a);
   assert.deepEqual(await a.evaluate(()=>pancakes().diners()),['girl','dog']);
   assert.deepEqual(await a.evaluate(()=>pancakes().team()),['girl']);
   await tap(a,'eat');await a.waitForSelector('[data-bake="food0"]');
   await tap(a,'food'+await a.evaluate(()=>pancakes().wish('girl')));
   await a.waitForFunction(()=>pancakes().meal.phase==='bite'&&pancakes().meal.mask===3);
   await a.waitForFunction(()=>pancakes().meal.t>.63);await shot(a,'buddy-bite');
   await tap(a,'exit');await a.waitForSelector('#cake',{state:'hidden'});
   assert.deepEqual(await a.evaluate(()=>pancakes().diners()),[]);
   await a.close();console.log('PASS · the free house dog joins, eats and leaves')
 }
 async function four(){
   label('four friends');
   const [a,b]=await Promise.all([page(1024,768,0),page(390,844,2)]);
   await start(a);await b.waitForFunction(()=>pancakes().q.sid);await start(b);
   await a.waitForFunction(()=>pancakes().team().length===2);
   // The full recipe has its own test. Two late friends arrive for the meal.
   await serve(a,b);
   const [c,d]=await Promise.all([page(568,320,1),page(640,480,3)]);
   const kids=[a,b,c,d];await Promise.all([c,d].map(async p=>{await at(p,7);await start(p)}));
   for(const p of kids)await p.waitForFunction(()=>pancakes().team().length===4);
   await wait(1800);for(const p of kids)await check(p);
   await shot(a,'four-idle');await shot(b,'four-portrait');await shot(c,'four-wide');
   await tap(c,'eat');
   for(const p of kids)await p.waitForSelector('[data-bake="food0"]');
   await shot(a,'four-pick');await shot(b,'four-phone');await shot(c,'four-landscape');
   const order=async p=>{await check(p);const n=await p.evaluate(()=>pancakes().wish(pancakes().target()));await tap(p,'food'+n)};
   await Promise.all(kids.map(order));
   await Promise.all(kids.map(p=>p.waitForFunction(()=>pancakes().meal.phase==='bite'&&pancakes().meal.mask===15)));
   await a.waitForFunction(()=>pancakes().meal.t>=.64);await Promise.all([shot(a,'four-bite'),shot(b,'four-phone-bite')]);
   await tap(a,'exit');
   for(const p of [b,c,d])await p.waitForFunction(()=>pancakes().meal.phase==='pick'&&pancakes().meal.round===1&&pancakes().meal.mask===13);
   assert(await b.evaluate(()=>pancakes().host()));
   await Promise.all([b,c,d].map(order));await b.waitForFunction(()=>pancakes().meal.phase==='bite');
   await Promise.all([b,c,d].map(p=>tap(p,'exit')));
   for(const p of kids)await p.waitForSelector('#cake',{state:'hidden'});
   console.log('PASS · four screens at one table, late cats, synchronised meal and exit mid-bite')
 }
 try{
   if(!part||part==='alone')await play(await page(1024,768));
   if(!part||part==='two'){const [a,b]=await Promise.all([page(1024,768,2),page(390,844,0)]);await play(a,b)}
   if(!part||part==='buddy'){home=room();await buddy()}
   if(!part||part==='four'){home=room();await four()}
   assert.deepEqual(errors,[]);console.log('PASS · pancakes from the kitchen to the table, shared toppings, three courses, help, book and role swap')
 }catch(e){
   for(const p of pages)if(!p.isClosed()){await shot(p,'fail'+pages.indexOf(p));console.log(await p.evaluate(()=>[document.getElementById('cake-title')?.textContent,window.pancakes?.()?.q,liliTest.state.room]).catch(()=>[]))}
   console.error('FAIL '+step,String(e.stack||e).split(home).join('…'),errors.slice(0,2).join(' ').split(home).join('…'));process.exitCode=1
 }finally{await browser.close()}
})()
