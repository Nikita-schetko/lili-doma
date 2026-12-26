// Out of the yard in the middle of anything: into the menu or home. Whatever a game had put on the
// page is gone, or a child sits before two furry paws and cannot see the game any more. Each time
// the page is compared with one that left the yard in peace. Debug build.
//   BASE=http://127.0.0.1:4175/ SEASON=winter SHOTS=/folder node tests/yard-leave.cjs
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',season=process.env.SEASON||'summer',shots=process.env.SHOTS,winter=season==='winter';
const only=process.env.LIST?process.env.LIST.split(','):null;
// What goes on when the child has had enough. `at`: hero and his place.
const middles={
  paws:{who:'dog',at:[-7.5,-6,0],go:()=>W.games.find('lili').start(),is:()=>!document.getElementById('yard-paws').hidden},
  peep:{who:'dog',at:[-7.5,-6,0],go:()=>{W.games.find('lili').start();setTimeout(()=>W.games.tap({x:0,z:0}),900)},is:()=>W.games.find('lili').now.peek>.3},
  trail:{who:'dog',at:[-7.5,-6,0],go:()=>W.games.find('lili').start(),is:()=>W.games.find('lili').now.phase==='seek'},
  lap:{who:'girl',at:[-13,-24,3.14],go:()=>W.antics.film('snug','dog','girl',0),is:()=>W.antics.acting('dog')==='snug'},
  call:{who:'girl',at:[-13,-24,3.14],go(){},is:()=>document.getElementById('woof').classList.contains('calls')},
  album:{who:'girl',at:[-13,-24,3.14],go:()=>liliTest.outing.click('friends'),is:()=>!document.getElementById('yard-album').hidden,shut:'album-close'},
  car:{who:'girl',at:null,go(){},is:()=>document.getElementById('hud').classList.contains('car-near')},
  tom:{who:'cat',at:[-13,-24,3.14],go(){},is:()=>document.getElementById('hud').classList.contains('cat')},
  // Grandma and Grandpa: seen for the first time, and in the middle of a scene with its two pictures.
  hello:{who:'girl',at:[-26.4,29.6,3.14],go(){},is:()=>W.games.find('grand').filming()},
  fists:{who:'girl',at:[-26.4,29.6,3.14],go(){const g=W.games.find('grand');g.find('hug').choice=()=>[['Эта','grand-gran'],['Эта','grand-gramps']];setTimeout(()=>W.games.jump(),700);setTimeout(()=>W.use(),1500)},is:()=>{const e=document.getElementById('grand-other');return !!e&&!e.hidden&&document.getElementById('hud').classList.contains('grand-choice')}}
};
// Half way down the hill, and deep in the heap at its bottom.
Object.assign(middles,{sled:{who:'girl',at:[31.2,12.9,.3],go:()=>W.use(),is:()=>{const r=W.games.find('sled').run.ride;return !!r&&r.phase==='ride'&&r.t>2.4}},
  heap:{who:'dog',at:[31.2,12.9,.3],go(){W.games.find('sled').force(0);W.use()},is:()=>{const r=W.games.find('sled').run.ride;return !!r&&r.phase==='end'&&r.e>.5}}});
if(winter)Object.assign(middles,{choice:{who:'girl',at:[-3.4,-10.2,3.1],go(){},is:()=>document.getElementById('hud').classList.contains('snow-choice'),keep:{snowman:7}}});
(async()=>{
  const browser=await(process.env.ENGINE==='webkit'?webkit.launch():chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})),errors=[];let step='start';
  setTimeout(()=>{console.error('TOO LONG at',step);process.exit(1)},+process.env.LIMIT||110000).unref();
  try{
    const c=await browser.newContext({viewport:{width:1024,height:768},isMobile:true,hasTouch:true}),p=await c.newPage();p.setDefaultTimeout(30000);
    p.on('pageerror',e=>errors.push(e.stack||e.message));
    await p.addInitScript(m=>{Date.prototype.getMonth=()=>m},winter?11:6);
    const enter=async(who,keep)=>{
      await p.goto(base);await p.evaluate(k=>{localStorage.clear();if(k)localStorage.setItem('lili.3d.keep',JSON.stringify(k))},keep||null);
      await p.goto(base+'?yard=1&season='+season+(who==='cat'?'&who=cat':''));
      await p.waitForFunction(()=>window.liliTest&&document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&!document.getElementById('yard-fade').classList.contains('on'));
      await p.evaluate(who=>{const d=liliTest.outing.debug();window.W=d.walk;window.Y=d.yard;Y.skipIntro();if(who==='dog')W.swap('dog')},who)
    };
    // Everything one can see, by name, and the classes of the page.
    const page=()=>p.evaluate(()=>{const seen=[];for(const e of document.querySelectorAll('body *')){if(!e.id||e.closest('svg,#panel,#tip'))continue;const r=e.getBoundingClientRect();let o=1;for(let q=e;q&&q!==document.body;q=q.parentElement){const s=getComputedStyle(q);if(s.display==='none'||s.visibility==='hidden'){o=0;break}o*=+s.opacity}if(o>.03&&r.width*r.height>4&&r.right>0&&r.bottom>0&&r.left<innerWidth&&r.top<innerHeight)seen.push(e.id)}
      return {seen:seen.sort(),hud:document.getElementById('hud').className.split(' ').filter(Boolean).sort(),woof:document.getElementById('woof').className}});
    const leave=async way=>{
      await p.tap('#pause');await p.waitForTimeout(250);await p.tap(way==='menu'?'#home':'#yard-leave');
      await p.waitForFunction(()=>!document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy());
      // The flat has buttons of its own, and they come when it has come to rest: later on a busy computer.
      if(way==='home')await p.waitForFunction(()=>{const b=document.getElementById('play-open');return b&&!b.hidden&&b.offsetWidth>0},null,{timeout:14000});
      await p.waitForTimeout(way==='menu'?900:1500);return page()
    };
    const calm={};for(const way of ['menu','home']){step='in peace, '+way;await enter('girl');calm[way]=await leave(way)}
    for(const name of Object.keys(middles)){
      if(only&&!only.includes(name))continue;
      const m=middles[name];
      for(const way of ['menu','home']){
        step=name+', '+way;await enter(m.who,m.keep);
        await p.evaluate(([x,z,h])=>{W.stop();const at=(b,x,z,h)=>Object.assign(b,{x,z,y:.018,floor:.018,heading:h,way:[],goal:null,pace:0,speed:0}),a=W.lead(),b=a===W.girl?W.dog:W.girl;at(a,x,z,h);at(b,x+.5,z+.75,h+3.1);Y.aim(h)},m.at||await p.evaluate(()=>[W.car.car.x+1.6,W.car.car.z+2.9,3]));
        await p.evaluate('('+m.go.toString().replace(/^go\(\)/,'function()')+')()');
        await p.waitForFunction('('+m.is.toString()+')()',null,{timeout:14000}).catch(()=>{throw new Error('did not come to it')});await p.waitForTimeout(500);
        if(shots)await p.screenshot({path:shots+'/leave-'+name+'-'+way+'-1.jpg',type:'jpeg'});
        if(m.shut)await p.evaluate(id=>document.getElementById(id).click(),m.shut);
        const now=await leave(way);if(shots)await p.screenshot({path:shots+'/leave-'+name+'-'+way+'-2.jpg',type:'jpeg'});
        assert.deepEqual(now,calm[way],step+': something of the yard stays on the page');
      }
      console.log('ok',season,name)
    }
    assert.deepEqual(errors,[]);console.log('PASS · nothing of the yard stays on the page,',season)
  }catch(e){console.error('FAIL at',step,(e.stack||e).toString().slice(0,1500),errors.slice(0,3));process.exitCode=1}
  finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,4000))]);process.exit(process.exitCode||0)}
})();
