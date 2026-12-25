// Two independent touch browsers, the release bundle and a real relay.
// Observe outbound frames but never change the game's state.
const {webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=new URL(process.env.BASE||'http://127.0.0.1:4175/');
assert(['127.0.0.1','localhost'].includes(base.hostname));
const shots=process.env.WALK_SHOTS;
(async()=>{
  const browser=await webkit.launch();
  const errors=[],players=[];
  const shot=async(p,name)=>{if(shots)await p.screenshot({path:shots+'/'+name+'.jpg',quality:93})};
  async function enter(address,cat){
    const p=await browser.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true});
    const state={page:p,moves:[]};players.push(state);
    p.setDefaultTimeout(14500);
    p.on('pageerror',err=>errors.push(err.message));
    p.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text())});
    p.on('websocket',ws=>{
      ws.on('framesent',({payload})=>{const m=JSON.parse(payload);if(m.t==='move')state.moves.push(m)});
      ws.on('framereceived',({payload})=>{const m=JSON.parse(payload);if(m.t==='full'||m.t==='offline')errors.push(m.t)})
    });
    if(!cat)await p.addInitScript(()=>{
      const get=HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext=function(type,...args){
        return type==='webgl2'?null:get.call(this,type,...args)
      }
    });
    await p.goto(address);
    if(cat){
      // The menu leads a walk to «Кто играет?» now, see meet.cjs; this one has only its own link.
      await p.waitForSelector('#walk[aria-pressed=true]');await shot(p,'stroll');
      await p.tap('#host')
    }else await p.tap('#join');
    return p
  }
  async function map(p,id){
    await p.tap('#atlas');await p.waitForSelector('.lili-map');
    if(id==='wc')await shot(p,p===players[0].page?'cat-map':'dog-map');
    await p.tap('[data-room="'+id+'"]')
  }
  const both=f=>Promise.all(players.map(({page},i)=>f(page,i)));
  const wait=(p,sel,regex)=>p.locator(sel).filter({hasText:regex}).waitFor();
  try{
    const winter=await enter(new URL('/?walk=1',base).href,true);
    await wait(winter,'#connection',/Ждём Лили/);
    const invite=await winter.inputValue('#invite-url');
    assert.equal(new URL(invite).origin,base.origin);
    const dog=await enter(invite,false);
    await both(p=>p.waitForSelector('#hud.stroll'));
    await both(p=>p.waitForSelector('#seconds',{state:'hidden'}));
    await both(p=>p.tap('#jump'));
    await dog.waitForTimeout(1210);
    for(const {moves} of players){
      assert(moves.some(m=>m.j>0&&!m.a),'Missing windup');
      assert(moves.some(m=>m.a&&m.j>0)&&moves.some(m=>m.a&&m.j<0),'Missing rising or falling pose');
      assert(moves.every(m=>m.c===1&&m.ms===60000&&m.n===0));
    }
    console.log('PASS · two-player walk, dog on WebGL 1, both jumps transmitted');
    await both(p=>map(p,'wc'));
    await both(p=>wait(p,'#room',/^Туалет$/));
    await winter.waitForTimeout(820);
    await winter.tap('#play-object');
    await both(p=>wait(p,'#play-object',/^Смотать$/));
    await shot(winter,'winter-paper');await shot(dog,'dog-paper');
    await dog.tap('#play-object');await both(p=>wait(p,'#play-object',/^Размотать$/));
    assert(players.every(row=>row.moves.some(m=>m.paper?.[0]%2===1)));
    console.log('PASS · both saw Winter unroll the paper, Lili wound it up');
    await both(p=>map(p,'bath'));
    await both(p=>wait(p,'#room',/^Ванная$/));
    await dog.waitForTimeout(800);
    await dog.tap('#play-object');await both(p=>wait(p,'#play-object',/\/7/));
    await dog.waitForTimeout(2680);
    await shot(dog,'dog-foam');await shot(winter,'winter-foam');
    await both(p=>p.tap('#jump'));await dog.waitForTimeout(1300);
    await winter.tap('#woof');await wait(dog,'#tip',/Мяу/);
    await dog.waitForTimeout(320);
    const masks=players.map(row=>row.moves.at(-1).foam?.[2]);
    assert(masks[0]>0&&masks[0]===masks[1],'Different popped bubbles '+masks);
    assert(players.every(row=>row.moves.every(m=>m.n===0&&m.ms===60000)));
    assert.deepEqual(errors,[]);
    console.log('PASS · seven bubbles shared, matching pops after jumping, voices and untimed play');
  }catch(error){
    await both(async(p,i)=>{
      console.log(i,await p.evaluate(()=>document.body.innerText.slice(0,200)),players[i].moves.slice(-1));
      await shot(p,'failed'+i)
    });throw error
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
