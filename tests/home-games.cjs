// The socket for the games of the flat with real fingers: a toy of this test (never in the game itself) is put
// in through window.liliTest. Lili alone: button, window, card, scene, held button, scale, lens, darkness, the old
// buttons, the menu in the middle. Then two in the flat of the common yard: a round, its banner, its end.
//   BASE=http://127.0.0.1:4175/ SHOTS=/folder PART=alone|two SIZE=390x844 ENGINE=webkit LEGACY=1 node tests/home-games.cjs   (debug build)
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict'),{alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,part=process.env.PART||'',kind=process.env.ENGINE==='webkit'?webkit:chromium,wait=ms=>new Promise(r=>setTimeout(r,ms));
// ---- The toy. The first two functions run in the page.
function rules({w,rounds,emit,tell,heroOf}){
  const at={x:-1.2,z:-2.2},order=['girl','dog','cat','red'],g={up:{},dark:0,hops:0};window.toy=g;const on=()=>!!g.up[w.me()];
  const off=h=>{if(!g.up[h])return;delete g.up[h];const b=w.body(h);if(b&&!w.away(b)){b.y=b.floor=.018;b.fun=null}};
  return {g,has:b=>!!g.up[heroOf(b)],busy:on,
    offers:b=>[{id:'toy-on',label:'Качаться!',icon:'heart',at,range:1.2,bias:0,soft:true,scene:function*(k){yield* k.bring(w.lead(),at,2.2,.08,5);yield* k.look(w.lead(),{x:3,z:-2.2});g.up[w.me()]=.4;tell(1,order.indexOf(w.me()));emit('on',{h:w.me()})}}]
      .concat(rounds.now()&&rounds.now().key==='run'?[{id:'toy-hop',label:'Прыг!',icon:'heart',at:b,range:2,bias:-3,tap(){g.hops++;w.leap(b);tell(3)}}]:[]),
    prompt:()=>on()?{id:'toy-push',label:'Держи!',icon:'heart',at,hold:{down(){g.dark=1;emit('dark',{k:1})},up(t){g.dark=0;g.held=t;emit('dark',{k:0});if(t>.5)emit('medal',{id:'toy'})}}}:null,
    gauge:()=>on()&&w.hold.on?{value:w.hold.t%1,from:.4,to:.6}:null,
    tick(dt){for(const h in g.up){const b=w.body(h);if(!b){delete g.up[h];continue}if(!w.away(b)){b.x=at.x;b.z=at.z;b.y=g.up[h];b.heading=1.57;b.air=false}}},
    jump(){if(!on())return false;off(w.me());tell(2,order.indexOf(w.me()));return true},
    view:()=>on()?{x:.6,y:1.2,z:-1.1,tx:at.x,ty:.75,tz:at.z,fov:52}:null,
    menu:()=>[{id:'toy',title:'Качели',icon:'balloon',at,then(){g.there=1}}],things:()=>[{x:-1.9,y:.6,z:-3.2,r:40,tap(){g.touched=1}}],
    release(){const h=w.me();if(g.up[h]){off(h);tell(2,order.indexOf(h))}},gone:off,hear(h,n,i){if(n===1)g.up[order[i]]=.4;else if(n===2)delete g.up[order[i]];else g.heard=(g.heard||0)+1},
    round:{title:'Беготня',icon:'balloon',words:'Бегай и прыгай!',min:2,max:4,bots:true,pranks:false,phases:[['run',9]],begin(){g.begun=1},end(){g.ended=1},awards:r=>r.players().map(h=>({hero:h,title:'Самый быстрый хвост',icon:'heart'}))}}
}
function parts({scene,world,lightDevice}){
  const root=new world.scene.constructor();root.type='Group';root.visible=false;window.toyParts={events:[],root};
  return {root,update(dt,t,g,w){toyParts.t=t;root.visible=!!g&&Object.keys(g.g.up).length>0},event(what,d,q){toyParts.events.push(what);if(what==='dark')q.dim(d.k,{seconds:.35,windows:true});if(what==='on')q.play('thump',{x:0,z:0},1)},clear(){toyParts.cleared=(toyParts.cleared||0)+1}}
}
(async()=>{
  const watch=setInterval(()=>{if(process.env.LOUD)console.log(step)},4000);watch.unref();const browser=await kind.launch(kind===chromium?{args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{}),errors=[];let step='';
  async function page(width,height,url){
    const c=await browser.newContext({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await c.newPage();
    // An old iPad: WebGL 1 and two cores.
    if(process.env.LEGACY)await p.addInitScript(()=>{Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>2});const get=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(name,...more){return name==='webgl2'?null:get.call(this,name,...more)}});
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    p.on('pageerror',e=>errors.push(e.stack||e.message));p.setDefaultTimeout(15000);await p.goto(url);await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.evaluate(([r,q])=>{const make=s=>(0,eval)('('+s+')');liliTest.games.plug('toy',make(r),make(q))},[String(rules),String(parts)]);return p
  }
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/'+name+'.jpg',type:'jpeg',quality:86})};
  const put=(p,x,z,k=Math.PI/2)=>p.evaluate(([x,z,k])=>{const s=liliTest.state;Object.assign(s.p,{x,z,y:.018});s.floor=.018;s.heading=k;s.yaw=Math.PI-k;s.resetCamera=true;liliTest.location()},[x,z,k]);
  // '' if it is there, big enough, in the screen, with nothing over it.
  const free=(p,id)=>p.evaluate(id=>{const e=document.getElementById(id),r=e.getBoundingClientRect();if(e.hidden||!r.width)return id+' is not there';const top=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);
    return r.height>=42&&r.left>=0&&r.right<=innerWidth&&r.top>=0&&r.bottom<=innerHeight&&e.contains(top)?'':id+' '+Math.round(r.left)+','+Math.round(r.top)+' is under '+(top&&(top.id||top.tagName))},id);
  // No two buttons on each other.
  const clash=p=>p.evaluate(()=>{const all=Array.from(document.querySelectorAll('#hud button')).filter(e=>e.offsetWidth&&getComputedStyle(e).visibility!=='hidden'&&!e.closest('#trick-list')).map(e=>[e.id,e.getBoundingClientRect()]),bad=[];
    all.forEach(([a,r],i)=>all.slice(i+1).forEach(([b,q])=>{const x=Math.min(r.right,q.right)-Math.max(r.left,q.left),y=Math.min(r.bottom,q.bottom)-Math.max(r.top,q.top);if(x>5&&y>5)bad.push(a+' and '+b+' '+Math.round(x)+'x'+Math.round(y))}));return bad});
  const until=(p,f,why)=>p.waitForFunction(f,null,{timeout:9000}).catch(()=>{throw Error(why)});
  try{
    if(part!=='two')for(const [width,height] of [[1024,768],[390,844],[844,390]].filter(v=>!process.env.SIZE||process.env.SIZE===v.join('x'))){
      const p=await page(width,height,base),name=width+'-';step=width+' alone';await alone(p,'free');await wait(900);
      assert.equal(await free(p,'play-open'),'');assert.deepEqual(await clash(p),[]);
      step=width+' the window';await p.tap('#play-open');await wait(250);await shot(p,name+'window');
      const titles=await p.evaluate(()=>Array.from(document.querySelectorAll('#play-cards button')).map(e=>e.textContent+(e.classList.contains('off')?'!':'')));assert(titles.includes('Беготня!'),titles.join());assert(titles.includes('Качели')&&titles[titles.length-1]==='Гулять во дворе',titles.join());
      await p.locator('#play-cards button',{hasText:'Беготня'}).tap();assert(/друзья/.test(await p.textContent('#tip')));
      await put(p,1,-3.9);await p.tap('#play-open');await p.locator('#play-cards button',{hasText:'Качели'}).tap();await until(p,'window.toy.there','the card does not lead there');
      step=width+' the button';await wait(700);assert.equal(await free(p,'yard-act'),'');assert.deepEqual(await clash(p),[]);await shot(p,name+'button');await p.tap('#yard-act');await until(p,'!!toy.up.dog','she does not get on');await wait(1000);
      assert.equal(await p.evaluate(()=>liliTest.state.p.y),.4);assert.equal(await free(p,'yard-act'),'');assert(!(await p.isVisible('#play-open')));await shot(p,name+'up');
      const lens=await p.evaluate(()=>liliTest.world.camera.position.toArray());assert(Math.hypot(lens[0]-.6,lens[1]-1.2,lens[2]+1.1)<.06,'the lens is elsewhere '+lens);
      step=width+' hold';const b=await p.locator('#yard-act').boundingBox();await p.mouse.move(b.x+b.width/2,b.y+b.height/2);await p.mouse.down();await wait(620);
      assert(await p.isVisible('#play-gauge'));assert(await p.evaluate(()=>liliTest.world.scene.getObjectByName('Night').visible),'it does not get dark');await shot(p,name+'dark');await p.mouse.up();await wait(600);
      assert(await p.evaluate(()=>toy.held>.5&&!liliTest.world.scene.getObjectByName('Night').visible&&document.getElementById('play-gauge').hidden),'the light does not come back');
      step=width+' down again';await p.tap('#jump');await wait(300);assert(await p.evaluate(()=>!toy.up.dog&&liliTest.state.p.y<.05&&!liliTest.games.busy()));
      await put(p,-.6,-3.2,-Math.PI/2);await wait(700);const w=await p.evaluate(()=>{const v=liliTest.world.project(-1.9,.6,-3.2);return [v.x,v.y]});await p.touchscreen.tap(...w);await wait(100);assert(await p.evaluate(()=>toy.touched===1),'a finger on the thing does nothing');
      step=width+' the front door';await put(p,.1,4,0);await wait(500);assert.equal(await free(p,'go-out'),'');assert.deepEqual(await clash(p),[]);
      step=width+' the menu in the middle';await put(p,-.3,-2.2);await wait(700);await p.tap('#yard-act');await until(p,'!!toy.up.dog','she does not get on again');await p.tap('#pause');await p.tap('#home');await wait(300);
      assert(await p.evaluate(()=>!liliTest.games.rules&&!document.getElementById('hud').classList.contains('flat-play')&&!!toyParts.cleared&&!liliTest.state.fun),'something is left in the menu');
      await alone(p,'start');await wait(700);assert.equal(await free(p,'play-open'),'');await p.keyboard.press('g');await wait(150);assert(await p.isVisible('#play-window'));await p.keyboard.press('Escape');await wait(100);assert(!await p.isVisible('#play-window'));
      await put(p,-.3,-2.2);await wait(700);await p.keyboard.press('x');await until(p,'!!toy.up.dog','the key X does nothing');
      step=width+' a film alone, and out into the yard by the card';await p.keyboard.press('Space');await wait(400);await p.evaluate(()=>liliTest.games.rules.w.film('dig','dog'));await wait(120);assert.equal(await p.evaluate(()=>liliTest.antics.antics.acting('dog')),'dig');await until(p,'!liliTest.antics.on()&&!liliTest.state.antics','the film does not end');
      await put(p,.1,1.2,0);await wait(300);await p.tap('#play-open');await p.locator('#play-cards button',{hasText:'Гулять во дворе'}).tap();await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy());
      assert(await p.evaluate(()=>!document.getElementById('hud').classList.contains('flat-play')&&!liliTest.games.rules),'a trace of the flat in the yard');await p.waitForSelector('#play-open',{state:'visible'});
      await p.context().close();console.log(width+'x'+height+' OK')
    }
    if(part!=='alone'){
      const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
      const guest=async(who,seat,w,h)=>{const p=await page(w,h,base+'#yard='+home);await p.fill('#lobby-name',who);await p.tap('#lobby-ask .lobby-yellow');await p.waitForFunction(i=>document.querySelectorAll('.lobby-seat')[i].dataset.state==='free',seat);await p.locator('#lobby-seats .lobby-seat').nth(seat).tap();
        await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.party());await p.tap('#pause');await p.tap('#yard-leave');await p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy());return p};
      step='two come home';const [a,b]=await Promise.all([guest('Соня',2,1024,768),guest('Папа',0,390,844)]),both=[a,b];await Promise.all(both.map(p=>until(p,'!!liliTest.games.rules&&liliTest.party.house().crew.view().filter(q=>q.here).length>1','they do not meet at home')));await wait(1800);
      await put(a,.4,-1.3);await put(b,-.7,-2.2);await wait(900);for(const p of both){assert.equal(await free(p,'play-open'),'');assert.deepEqual(await clash(p),[])}
      step='on the swing, seen by the other one';await b.tap('#yard-act');await until(a,'!!toy.up.dog','she is not seen up there');await wait(700);assert(Math.abs(await a.evaluate(()=>liliTest.party.house().body('dog').y)-.4)<.03);await shot(a,'two-sees-'+'swing');await b.tap('#jump');await wait(500);
      step='a round';await a.tap('#play-open');await wait(200);await shot(a,'two-window');const list=await b.evaluate(()=>liliTest.games.rules.menu().length);assert(list>1);await a.locator('#play-cards button',{hasText:'Беготня'}).tap();await wait(900);await shot(b,'two-call');
      assert.equal(await free(b,'yard-act'),'');assert(/Играю/.test(await b.textContent('#yard-act')));await b.tap('#yard-act');await Promise.all(both.map(p=>until(p,'liliTest.games.only()==="toy"','the round does not begin')));await wait(700);
      for(const p of both){assert(await p.isVisible('#play-round')&&!await p.isVisible('#play-open')&&!await p.isVisible('#yard-prank')&&!await p.isVisible('#toybox'));assert.equal(await free(p,'yard-act'),'');assert.deepEqual(await clash(p),[])}
      await shot(a,'two-round-girl');await shot(b,'two-round-lili');await a.tap('#yard-act');await until(b,'toy.heard>0','a hop is not told');
      // The floor is still for running, the pause of one does not stop the others.
      const from=await b.evaluate(()=>({...liliTest.state.p}));const goal=await b.evaluate(()=>{const L=liliTest,p=L.state.p;for(let r=1.2;r>.5;r-=.1)for(let i=0;i<24;i++){const x=p.x+Math.sin(i*.262)*r,z=p.z+Math.cos(i*.262)*r,v=L.world.project(x,.02,z);if(L.nav.valid(x,z,.3)&&v.front&&document.elementFromPoint(v.x,v.y)===document.getElementById('world'))return [v.x,v.y]}});await b.touchscreen.tap(...goal);await wait(500);const to=await b.evaluate(()=>({...liliTest.state.p}));assert(Math.hypot(to.x-from.x,to.z-from.z)>.15,'the floor is dead in a round');
      await a.tap('#pause');await Promise.all(both.map(p=>until(p,'liliTest.games.rules.rounds.now()&&liliTest.games.rules.rounds.now().key==="end"','no end')));await a.tap('#resume');await wait(500);await shot(b,'two-awards');assert(await b.isVisible('#play-awards'));
      step='after it';await Promise.all(both.map(p=>until(p,'!liliTest.games.rules.rounds.now()&&toy.ended===1','the round stays')));await wait(300);for(const p of both){assert(await p.isVisible('#play-open'));assert(!await p.isVisible('#play-round'))}
      step='the old toys';await b.tap('#play-open');await b.locator('#play-cards button',{hasText:'Шалости'}).tap();await wait(200);assert(await b.isVisible('#trick-list')&&!await b.isVisible('#yard-act'));await b.tap('#trick-close');await wait(200);assert(await b.isVisible('#play-open'));
      step='another hero in the middle';await put(a,-.7,-2.2);await wait(900);await a.tap('#yard-act');await until(b,'!!toy.up.girl','the girl is not up there');const i=await a.evaluate(()=>['yard-swap','yard-cat','yard-red'].findIndex(id=>/Винтера/.test(document.getElementById(id).getAttribute('aria-label'))));await a.tap(['#yard-swap','#yard-cat','#yard-red'][i]);
      await until(a,'liliTest.party.house()&&liliTest.party.house().hero==="cat"&&!!liliTest.games.rules','no other hero');await until(b,'!toy.up.girl','she is left up there');await wait(400);assert(!await a.evaluate(()=>liliTest.games.busy()));
      console.log('two OK')
    }
    assert.deepEqual(errors,[]);console.log('PASS · games of the flat with real fingers, '+(kind===webkit?'WebKit':'Chromium'))
  }catch(e){console.error('FAIL at «'+step+'»',e.stack||e,'\n'+errors.slice(0,4).join('\n'));if(shots)for(const c of browser.contexts?browser.contexts():[])for(const q of c.pages())await shot(q,'fail').catch(()=>{});process.exitCode=1}
  finally{await Promise.race([browser.close(),wait(4000)]);process.exit()}
})();
