// A whole evening of four friends, as it will be played: four browsers (one of them WebKit; two tablets, two phones)
// come one after the other through «Играть вместе», and each of them is held by a child with dice. Mostly it does what a child
// does: runs about, presses the yellow button when it hops, says «Играю!», takes a card, taps the face of a friend, holds a
// button; sometimes nonsense. Somebody calls one round for all after the other, first in the yard, then in the flat.
// In between one page is loaded anew in the middle of a round, one line is cut for 20 s, one goes for good and comes
// back as somebody else, one changes his hero, and they vote on the season.
// Every second the four pages are compared: errors, somebody who cannot walk, a hero who stands at another place, another
// round or phase, a pose that only one screen shows, what a round leaves behind, a yellow button that does nothing, a dark or
// empty picture. At the end: words, waiting, memory, draw calls.
//   BASE=http://127.0.0.1:4175/ MINUTES=6 SEED=1 SHOTS=/folder LOUD=1 node tests/evening.cjs    (debug build)
// MINUTES=30 plays every round to its own end, with less time the boss ends it early. ONLY=seek,tag: these rounds only.
// A fault names the second and the last things the hands have done. `known` below: what is told but does not count.
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const base=process.env.BASE||'http://127.0.0.1:4175/',shots=process.env.SHOTS,loud=!!process.env.LOUD,minutes=+process.env.MINUTES||6,seed0=+process.env.SEED||1,only=(process.env.ONLY||'').split(',').filter(Boolean);
const wait=ms=>new Promise(r=>setTimeout(r,ms)),heroes=['girl','dog','cat','red'],seatOf={dog:0,cat:1,girl:2,red:3};
const began=Date.now(),sec=()=>(Date.now()-began)/1000,clock=()=>{const s=Math.floor(sec());return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')},say=(...v)=>console.log(clock(),...v),whisper=(...v)=>{if(loud)say(...v)};
const dice=n=>{let s=(seed0*7919+n*104729)>>>0;const f=()=>((s=Math.imul(s,1664525)+1013904223>>>0)/4294967296);f();f.pick=l=>l[Math.floor(f()*l.length)];f.in=(a,b)=>a+(b-a)*f();return f};
const luck=dice(99),faults=new Map(),notes=new Map(),count=(m,k,n=1)=>m.set(k,(m.get(k)||0)+n);
for(const n of ['SIGINT','SIGTERM'])process.on(n,()=>process.exit(1));
const all=[];let over=false,step='start',scene={name:'',from:0};

// ---- In the page: a pair of eyes that looks four times a second
function eyes(){
  if(window.eve)return;
  const L=window.liliTest,H=['girl','dog','cat','red'],el=id=>document.getElementById(id),seen=e=>!!e&&!e.hidden&&e.offsetWidth>0&&getComputedStyle(e).visibility!=='hidden',near=(a,b)=>Math.hypot(a[0]-b[0],a[2]-b[2]);
  const E=window.eve={held:'',stuck:0,from:null,ways:{},words:[],tip:'',rounds:[],at:{},ends:{},faults:[],calls:0,frames:0,luma:-1,spread:-1,dark:0,trail:[],waits:[],gather:0,idle:0,left:0,since:0,H};
  // Who is where, in the yard and in the flat: the same words for both.
  E.here=()=>{
    const s=L.state;
    if(s.mode==='yard'){
      const o=L.outing.debug(),w=o.walk;if(!w||!o.crew||!w.games)return null;const c=o.crew,g=w.games,me=c.me(),b=w.lead();
      return {place:'yard',me,crew:c,g,rounds:g.rounds,body:h=>c.body(h),here:h=>h===me||c.here(h),mine:h=>c.mine(h),own:b,curtain:L.outing.busy()||!!o.mode,
        busy:g.busy()||w.busy()||w.see.riding()||w.car.riding()||!!w.tom.on&&(me==='cat'||me==='red')||!!w.tom.den&&(me==='cat'||me==='red')||!!w.antics&&!!w.antics.acting(me),has:g.has(b),act:w.act||'',only:g.only(),light:0,project:(a,y)=>o.yard&&o.yard.project(a.x,a.y+y,a.z),season:o.season}
    }
    const h=s.house,g=L.games.rules;if(!h||!g)return null;const b=h.body(h.hero);
    return {place:'home',me:h.hero,crew:h.crew,g,rounds:g.rounds,body:q=>h.body(q),here:q=>h.here(q),mine:q=>q===h.hero||h.crew.mine(q),own:b,curtain:L.outing.busy()||s.door.busy(),
      busy:g.busy()||L.nooks.busy()||!!s.activity||!!s.wash||L.fun.busy()||!!(s.antics&&s.antics.held(b)),has:g.has(b),act:'',only:g.only(),light:L.games.light.k,project:(a,y)=>L.world.project(a.x,a.y+y,a.z),room:s.room,season:L.outing.season()}
  };
  const covered=()=>!el('overlay').hidden||!!el('play-window')&&!el('play-window').hidden||!!document.querySelector('#yard-over:not([hidden]),#yard-album:not([hidden]),#study:not([hidden])');
  // A sound is an answer as well, only steps are not.
  E.sounds=0;const noises=L.outing.debug().noises,play=noises.play;noises.play=function(name){if(!/step|crunch|rustle|tick/.test(name))E.sounds++;return play.apply(this,arguments)};
  E.covered=covered;const pose=b=>b&&b.fun&&(b.fun.k===undefined||b.fun.k>.06)?Object.keys(b.fun).filter(k=>typeof b.fun[k]!=='number'||Math.abs(b.fun[k])>.05).slice(0,7).join()||'k':'';
  let last=Date.now();
  setInterval(()=>{
    const now=Date.now(),dt=Math.min(1,(now-last)/1000);last=now;E.calls=Math.max(E.calls,L.world.renderer.info.render.calls);
    const tip=el('tip').textContent;if(tip!==E.tip){E.tip=tip;const n=(tip.match(/[А-Яа-яЁё]+/g)||[]).length;if(n)E.words.push([now,n,tip])}
    const c=E.here();if(!c){E.trail=[];E.since=now;return}
    const b=c.own;E.trail.push([b.x,b.y,b.z]);if(E.trail.length>16)E.trail.shift();
    if(E.place!==c.place+c.me){E.place=c.place+c.me;E.since=now}
    // He pushes and pushes, and nothing has him.
    if(!E.held||c.busy||c.has||c.curtain||covered()||c.only==='statue'||c.only==='sums')  {if(c.busy||c.has||c.curtain)E.stuck=0,E.from=null}
    else{if(!E.from||near(E.from,[b.x,b.y,b.z])>.2){E.from=[b.x,b.y,b.z];E.stuck=0;E.ways={}}else if(E.ways[E.held]=1,(E.stuck+=dt)>8&&Object.keys(E.ways).length>2){E.stuck=0;E.faults.push(['stuck',c.place+' '+c.me+' '+E.from.map(v=>v.toFixed(2))+' '+c.act+' only='+c.only+' '+el('hud').className])}}
    const r=c.rounds.now(),key=r?r.id+r.key:'';
    if(key!==E.key){
      E.key=key;if(r){
        const was=E.at[r.id];if(was!==undefined&&r.at<was)E.faults.push(['a round goes back',r.name+' '+was+' -> '+r.at+' '+r.key+' host='+r.host+' in='+r.in(c.me)]);E.at[r.id]=r.at;
        if(r.key==='end'&&r.in(c.me)){E.ends[r.id]=(E.ends[r.id]||0)+1;if(E.ends[r.id]>1)E.faults.push(['a round ends twice',r.name+' host='+r.host])}
        E.rounds.push([now,r.id,r.name,r.key,r.host,r.in(c.me)])
      }else E.rounds.push([now,0,'','',''])
    }
    if(r&&r.at===0&&r.in(c.me)){if(!E.gather)E.gather=now}else if(E.gather){if(r&&r.at>0&&r.in(c.me))E.waits.push([r.name,(now-E.gather)/1000]);E.gather=0}
    // Somebody calls, and there is no «Играю!» anywhere: he cannot say yes.
    if(r&&c.rounds.open()&&!c.curtain&&!covered()&&!['yard-act','yard-prank','play-join'].some(id=>seen(el(id))&&/Играю!/.test(el(id).textContent))){if((E.mute=(E.mute||0)+dt)>4){E.mute=-30;E.faults.push(['nobody can say «Играю!» in '+c.place,r.name+' '+r.key+' '+c.me+' '+(c.act||c.only)+' '+el('hud').className])}}else E.mute=0;
    if(!r||r.key==='gather')E.left+=dt;else E.left=0;
    // What a round must not leave behind, four seconds after it is over.
    if(!r&&E.left>4&&!c.curtain&&!covered()){
      const more=[];for(const id of ['play-round','play-count'])if(seen(el(id)))more.push(id);if(seen(el('play-gauge'))&&!c.busy&&!c.has)more.push('play-gauge');if(E.left>14&&seen(el('play-awards')))more.push('play-awards');
      if(pose(b)&&!c.busy&&!c.has&&!b.air&&!b.fun.hoop)more.push('pose '+pose(b));if(c.light>.05&&!c.busy&&!c.g.find('hall').lights.bits)more.push('darkness');
      E.after=more.length?(E.after||0)+dt:0;const same=more.join();if(same.slice(0,16)!==E.same){E.same=same.slice(0,16);E.after=0}if(E.after>(/^pose/.test(same)?12:3)){E.after=-20;E.faults.push(['left behind: '+more.join(' + ').replace(/ [a-z,A-Z]+$/,m=>m.length>30?m.slice(0,30):m),c.place+' '+c.me+' '+el('hud').className])}
    }else E.after=0
  },250);
  const tiny=document.createElement('canvas');tiny.width=16;tiny.height=12;const ink=tiny.getContext('2d');let looked=0;
  const frame=()=>{
    requestAnimationFrame(frame);E.frames++;const now=Date.now();if(now-looked<1000||document.hidden)return;looked=now;
    try{ink.drawImage(L.world.renderer.domElement,0,0,16,12);const d=ink.getImageData(0,0,16,12).data;let n=0,q=0;for(let i=0;i<d.length;i+=4){const v=(d[i]+d[i+1]+d[i+2])/3;n+=v;q+=v*v}n/=192;/* In a pause every second frame is not drawn: nothing to see there does not mean that it is dark. */if(!n&&(covered()||(E.blind=(E.blind||0)+1)<40)){E.luma=-1;looked=now-960;return}E.blind=0;E.luma=n;E.spread=Math.sqrt(Math.max(0,q/192-n*n))}catch(e){E.luma=-1}
  };requestAnimationFrame(frame);
  // What the one who compares wants to know.
  E.look=()=>{
    const c=E.here(),f=E.faults;E.faults=[];const out={t:Date.now(),faults:f,mode:L.state.mode,calls:E.calls,loading:!el('loading').hidden,frames:E.frames,luma:E.luma,spread:E.spread,tip:E.tip};
    if(!c)return out;const r=c.rounds.now(),b={},w=innerWidth,h=innerHeight;let together=0;
    for(const q of H){const a=c.body(q);if(!a||!c.here(q))continue;b[q]=[a.x,a.y,a.z,pose(a),a.air?1:0];const v=c.project(a,q==='girl'?1.1:.5);if(v&&v.front&&v.x>w*.08&&v.x<w*.92&&v.y>h*.16&&v.y<h*.86)together++}
    return Object.assign(out,{place:c.place,me:c.me,curtain:c.curtain,covered:covered(),busy:!!c.busy,has:!!c.has,only:c.only,act:c.act,season:c.season,room:c.room,for:(Date.now()-E.since)/1000,round:r?{id:r.id,name:r.name,key:r.key,at:r.at,left:r.left,host:r.host,in:r.in(c.me),list:r.players().slice().sort().join()}:null,
      bodies:b,trail:E.trail.map(q=>q.map(v=>+v.toFixed(2))),others:c.crew.view().filter(q=>q.here).map(q=>q.hero),live:c.crew.view().filter(q=>q.live).map(q=>q.hero),together,hud:el('hud').className})
  };
  // What a child sees that it could press.
  E.buttons=()=>{
    const list=[],shut=!!document.querySelector('#yard-fade.on,#door-light.on');
    if(!shut)for(const e of document.querySelectorAll('button')){
      if(!e.offsetWidth)continue;const r=e.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2;if(x<0||y<0||x>innerWidth||y>innerHeight)continue;
      const t=document.elementFromPoint(x,y);if(!t||!(e===t||e.contains(t)))continue;
      list.push({id:e.id,in:e.id?'':e.closest('[id]')?e.closest('[id]').id:'',hud:!!e.closest('#hud')||e.id==='sound',x,y,hop:/hop[123]|calls|offered/.test(e.className),all:/\ball\b/.test(e.className),free:e.dataset.state==='free',text:(e.textContent.trim()||e.getAttribute('aria-label')||'').slice(0,24)})
    }
    const c=E.here();return {shut:shut||!c||c.curtain,list,only:c?c.only:'',busy:!!c&&!!c.busy,round:c&&c.rounds.now()?c.rounds.now().key:'',me:c?c.me:'',menu:L.state.mode==='menu',lobby:L.social.showing(),vote:!!document.querySelector('#season-card:not([hidden]):not(.away):not(.done)')}
  };
  // Everything a press could have changed.
  E.sign=()=>{
    const c=E.here();if(!c)return 'gone';const b=c.own,a=el('yard-act'),r=c.rounds.now(),f=b.fun||{};
    return JSON.stringify([c.place,a.hidden?'':a.textContent+a.className,E.tip,c.busy,c.has,c.act,r?r.id+r.key+r.players().join()+r.extra:'',el('play-gauge').hidden,el('play-window').hidden,el('yard-prank').hidden?'':el('yard-prank').textContent,[b.x,b.y,b.z].map(v=>Math.round(v*12)),Math.round(b.heading*6),!!b.air,!!b.low,Math.round((b.wiggle||0)*6),Math.round((b.creep||0)*6),Object.keys(f).map(k=>typeof f[k]==='number'?Math.round(f[k]*12):0),covered(),el('woof').innerHTML.length,el('play-medal').hidden,L.outing.busy(),E.sounds])
  }
}

// ---- The hands
const leads=/^(home|yard-leave|go-out|yard-crew|duo|spectate|sound|viewer|viewer-share|view-start|camera-mode|walk|race|hide-seek|together|in-yard|hall-back|study-parent|play-quit|lobby.*|play-tickets|yard-season|parent.*)$/;
const keys=['KeyW','KeyA','KeyD','KeyS'];
async function hold(q,key,ms){await q.p.evaluate(k=>{if(window.eve)eve.held=k},key).catch(()=>{});await q.p.keyboard.down(key);await wait(ms);await q.p.keyboard.up(key);await q.p.evaluate(()=>{if(window.eve)eve.held=''}).catch(()=>{})}
const did=(q,what)=>{q.did.push(what);if(q.did.length>14)q.did.shift()};
const tap=(q,b,what)=>{did(q,what||(b.id||b.in)+(b.text?'«'+b.text+'»':''));return q.p.touchscreen.tap(b.x,b.y)};
async function act(q){
  const {r,p}=q,s=await p.evaluate(()=>window.eve?eve.buttons():null);
  // Without a line for so long that somebody else has his hero by now: he takes another one, as any child would.
  if(s&&(s.lobby||s.menu)){
    const seats=s.list.filter(b=>b.free),b=s.lobby?seats.length&&(s.menu||q.cut||!s.me||r()<.1)?r.pick(seats):r()<.2&&!s.menu&&s.list.find(b=>b.id==='lobby-close'):s.list.find(b=>b.id==='duo');
    if(b){await tap(q,b,s.lobby?'a face in «Кто играет?»':'');q.calm=Date.now()+9000;count(notes,'back into the yard through the list')}await wait(900);return
  }
  if(!s||s.shut){await wait(250);return}
  const by=id=>s.list.find(b=>b.id===id),windows=s.list.filter(b=>!b.hud);
  if(s.vote){const b=s.list.filter(b=>b.in==='season-card');if(b.length&&r()<.4){await tap(q,(q.wants==='winter'?b[b.length-1]:b[0]),'votes');return}}
  // Something lies over the picture: a card now and then, mostly away with it.
  if(windows.length){
    const shut=windows.find(b=>/^(play-close|resume|close|study-close)$/.test(b.id))||windows.find(b=>/Дальше|Хорошо|Закрыть|Потом|Гулять|×/.test(b.text)),cards=windows.filter(b=>b.in==='play-cards'&&!/Гулять во дворе/.test(b.text)&&(!b.all||s.round||r()<.1&&!scene.calls));
    if(cards.length&&r()<.6&&!scene.quiet)await tap(q,r.pick(cards));else if(shut&&r()<.85)await tap(q,shut);else{const l=windows.filter(b=>!leads.test(b.id)&&!/Домой|В меню|Кто играет/.test(b.text)&&!/season/.test(b.in));if(l.length)await tap(q,r.pick(l))}
    await wait(r.in(200,700));return
  }
  const yellow=by('yard-act'),pink=by('yard-prank'),come=[by('play-join'),yellow,pink].find(b=>b&&/Играю!/.test(b.text));
  if(come&&r()<.8){await tap(q,come);q.said=(q.said||0)+1;await wait(300);return}
  if(yellow&&/Начали!/.test(yellow.text)&&r()<.9){await wait(300);return}
  const play=!!s.only,n=r();
  if(yellow&&n<(yellow.hop?.7:play?.4:.3)){
    if(r()<.3){did(q,'holds «'+yellow.text+'»');await p.keyboard.down('KeyX');await wait(r.pick([150,500,900,1500]));await p.keyboard.up('KeyX')}
    else if(r()<.3&&!/Играю/.test(yellow.text)){
      const was=await p.evaluate(()=>eve.sign());await tap(q,yellow);let same=true;for(let i=0;i<7&&same;i++){await wait(220);same=was===await p.evaluate(()=>eve.sign())}
      count(notes,'yellow presses watched');if(same)fault('the yellow button does nothing: «'+yellow.text+'»'+(s.only?' in '+s.only:''),q,'')
    }else await tap(q,yellow);
    await wait(r.in(150,600));return
  }
  if(n<(play?.86:.74)){
    // Mostly on in the same direction, two at a time as with a stick.
    if(r()<.4)q.key=r.pick(keys);const ms=play?r.in(500,1700):r.in(300,1600);did(q,q.key);await hold(q,q.key,ms);if(play&&r()<.25&&by('jump'))await tap(q,by('jump'));return
  }
  if(n<.9){
    const l=[by('woof'),by('jump'),pink,by('yard-swap'),by('yard-cat'),by('yard-red'),pink].filter(Boolean);if(l.length)await tap(q,r.pick(l));await wait(r.in(150,700));return
  }
  if(n<.94){const x=r.in(.2,.8)*q.size[0],y=r.in(.35,.7)*q.size[1];if(!s.list.some(b=>Math.abs(b.x-x)<50&&Math.abs(b.y-y)<50)){did(q,'a finger on the ground');await p.touchscreen.tap(x,y)}await wait(400);return}
  // Nonsense.
  const l=s.list.filter(b=>!leads.test(b.id)&&!(play&&b.id==='pause')&&!/toss/.test(b.id));
  if(r()<.5&&l.length)await tap(q,r.pick(l));else{const k=r.pick(['KeyM','KeyC','Space','KeyB','Escape','Enter','KeyZ']);did(q,k);await p.keyboard.press(k)}
  await wait(r.in(100,500))
}
async function child(q){while(!over){if(q.rest||!q.in){q.idle=true;await wait(120);continue}q.idle=false;q.acts=(q.acts||0)+1;try{await act(q)}catch(e){if(over)break;if(!/closed|navigation|Target|destroyed|eve is not/.test(e.message))fault('the hands got stuck',q,e.message.slice(0,160));await wait(500)}}q.idle=true}
// The director wants the hands for himself.
async function mine(q){q.rest=true;for(let i=0;i<60&&!q.idle;i++)await wait(100);for(const k of keys)await q.p.keyboard.up(k).catch(()=>{});return q}

// ---- Faults
let pictures=0;
function fault(key,q,text){
  const f=faults.get(key);if(f){f.n++;f.last=clock();return}
  faults.set(key,{n:1,text:clock()+' '+scene.name+' '+(q?q.who+'('+q.hero+'): ':'')+text+(q?'\n        '+q.did.slice(-7).join(' · '):''),last:clock()});whisper('FAULT',key,'|',q?q.hero:'',text);
  if(shots&&q&&pictures<40){pictures++;q.p.screenshot({path:shots+'/fault-'+String(pictures).padStart(2,'0')+'-'+q.hero+'.jpg',type:'jpeg',quality:70}).catch(()=>{})}
}

// ---- Every second: the four pages beside each other
const since={},long=(key,on,seconds,then)=>{if(!on){delete since[key];return}if(!since[key]){since[key]=Date.now();return}if(Date.now()-since[key]>seconds*1000){since[key]=Date.now()+9000;then()}};
let framed=0,looks=0;const speeds={};
async function watch(){
  const live=all.filter(q=>q.in&&!q.loads),got=await Promise.all(live.map(q=>Promise.race([q.p.evaluate(()=>window.eve?eve.look():null).catch(()=>null),wait(4000)])));looks++;
  live.forEach((q,i)=>{
    const s=got[i];if(s===undefined){fault('a page does not answer for four seconds',q,'');return}if(!s)return;
    for(const [k,t] of s.faults)fault(k,q,t);
    if(q.seen&&s.t>q.seen.t){const n=(s.frames-q.seen.frames)/(s.t-q.seen.t)*1000;(speeds[q.hero]=speeds[q.hero]||[]).push(n);q.fps=n}
    q.seen=s;if(s.me)q.hero=s.me;q.calls=Math.max(q.calls||0,s.calls);const calm=s.place&&!s.curtain&&!s.loading;
    long(q.who+'black',calm&&s.luma>=0&&s.luma<13,4,()=>fault('a black picture in '+(s.only||s.place),q,'luma '+s.luma.toFixed(1)));
    long(q.who+'blank',calm&&s.luma>=0&&s.spread<2,4,()=>fault('an empty picture in '+(s.only||s.place),q,'luma '+s.luma.toFixed(1)));
    long(q.who+'curtain',!calm,25,()=>fault('the curtain does not go up',q,s.mode+' '+s.hud))
  });
  // Two screens. Whoever has just come, or whose line is cut, is not asked yet.
  for(let i=0;i<live.length;i++)for(let j=0;j<live.length;j++){
    const a=live[i],b=live[j],s=got[i],t=got[j],k=a.who+'>'+b.who;if(i===j)continue;
    const ok=!!s&&!!t&&!!s.place&&s.place===t.place&&!s.curtain&&!t.curtain&&s.for>7&&t.for>7&&!a.cut&&!b.cut&&Date.now()>(a.calm||0)&&Date.now()>(b.calm||0);
    long(k+'unseen',ok&&!t.others.includes(s.me),5,()=>fault('a friend is not there on another screen',b,b.hero+' does not see '+a.hero+' in '+s.place));
    const p=ok&&t.bodies[s.me],d=p&&s.trail.length?Math.min(...s.trail.map(q=>Math.hypot(q[0]-p[0],q[2]-p[2]))):0;
    long(k+'far',d>2,4,()=>fault('a hero stands at another place'+(s.only?' in '+s.only:s.busy?' in '+(s.act||'a game'):''),b,a.hero+' is '+d.toFixed(1)+' m beside on the screen of '+b.hero+', '+JSON.stringify(s.trail[s.trail.length-1])+' '+p+' '+s.act+'/'+t.act));
    const his=p&&s.bodies[s.me];
    long(k+'pose',!!his&&!!p[3]&&!his[3],5,()=>fault('a pose only on the screen of others'+(s.only?' in '+s.only:''),b,a.hero+' has none, '+b.hero+' sees '+p[3]+', '+s.act+'/'+t.act+' busy='+s.busy+' only='+s.only+'/'+t.only));
    if(i<j){
      const r=s&&s.round,q=t&&t.round,other=ok&&(!r!==!q||r&&q&&(r.id!==q.id||r.key!==q.key))&&!(r&&r.key==='end'&&!q)&&!(q&&q.key==='end'&&!r);
      long(k+'round',other,4.5,()=>fault('two screens play another round or phase: '+(r?r.name+'/'+r.key:'none')+' and '+(q?q.name+'/'+q.key:'none'),a,JSON.stringify(r)+' | '+b.hero+' '+JSON.stringify(q)));
      const list=ok&&r&&q&&r.id===q.id&&r.key===q.key&&r.key!=='end'&&r.list!==q.list;long(k+'list',list,5,()=>fault('two screens have other players in '+r.name,a,r.list+' | '+q.list))
      const more=ok&&s.season!==t.season;long(k+'season',more,6,()=>fault('summer on one screen, winter on the other',a,s.season+' '+t.season))
    }
  }
  // A picture with all four of them in it.
  if(shots&&Date.now()>framed&&live.length===4)for(let i=0;i<4;i++)if(got[i]&&got[i].together===4&&!got[i].curtain&&!got[i].covered&&!live[i].busyShot){
    framed=Date.now()+(got[i].only?5000:14000);const q=live[i];q.busyShot=true;q.p.screenshot({path:shots+'/all-'+String(Math.floor(sec())).padStart(4,'0')+'-'+(got[i].only||got[i].place)+'-'+q.hero+'-'+q.size[0]+'.jpg',type:'jpeg',quality:84}).catch(()=>{}).then(()=>{q.busyShot=false});break
  }
}

// ---- The evening
const room=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
async function guest(browser,engine,who,size,n){
  const context=await browser.newContext({viewport:{width:size[0],height:size[1]},deviceScaleFactor:1,isMobile:true,hasTouch:true}),p=await context.newPage(),q={who,size,engine,context,p,r:dice(n),did:[],in:false,rest:false,hero:'',key:'KeyW',wants:n%4?'summer':'winter',calls:0};
  p.on('pageerror',e=>fault('ERROR '+(e.message||'').slice(0,120),q,(e.stack||'').split('\n').slice(0,6).join('\n          ')));p.on('crash',()=>fault('the page has crashed',q,''));
  p.on('console',m=>{if(m.type()==='error'&&!(q.cut&&/ERR_INTERNET|WebSocket|Failed to load/.test(m.text())))fault('CONSOLE '+m.text().slice(0,140),q,'')});
  p.setDefaultTimeout(40000);all.push(q);return q
}
async function open(q){await q.p.goto(base+'#yard='+room);await ready(q)}
async function ready(q){await q.p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden,null,{timeout:60000});await q.p.evaluate(eyes)}
const inYard=q=>q.p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on')&&!liliTest.outing.busy()&&liliTest.outing.party(),null,{timeout:60000});
async function join(q,hero){
  const p=q.p,t=Date.now();if(!await p.evaluate(()=>liliTest.social.showing()))await p.tap('#duo');
  if(await p.locator('#lobby-ask').isVisible()){await p.fill('#lobby-name',q.who);await p.tap('#lobby-ask .lobby-yellow')}
  // Meanwhile another child may have become the one he wants to be, and the list says so a moment later.
  const wanted=hero;for(let i=0;i<6;i++){
  hero=await until(()=>p.evaluate(([o,h])=>{const f=q=>document.querySelectorAll('.lobby-seat')[o[q]].dataset.state==='free';return f(h)?h:Object.keys(o).find(f)||''},[seatOf,wanted]),30);
  if(await p.locator('#lobby-seats .lobby-seat').nth(seatOf[hero]).tap({timeout:2500}).then(()=>true,()=>false))break;await wait(400)
  }
  await inYard(q);q.hero=hero;q.in=true;q.calm=Date.now()+6000;q.seen=null;say(q.who+' is '+hero+' after '+((Date.now()-t)/1000).toFixed(1)+' s')
}
const now=q=>q.p.evaluate(()=>{const c=window.eve&&eve.here(),r=c&&c.rounds.now();return r?{id:r.id,name:r.name,key:r.key,at:r.at,left:r.left,host:r.host,in:r.in(c.me),n:r.players().filter(h=>r.live(h)).length}:null}).catch(()=>null);
const players=()=>all.filter(q=>q.in&&!q.loads);
async function until(f,seconds,every=400){const end=Date.now()+seconds*1000;while(Date.now()<end){const v=await f();if(v)return v;await wait(every)}return null}

const played={},tried={};
// Somebody opens the window «Во что поиграем?» and takes this card. `kind`: 'round:seek' or 'cinema'.
async function call(kind,first,again=true){
  const name=kind.replace('round:',''),reasons=[],order=(first?[first]:[]).concat(players().sort(()=>luck()-.5).filter(q=>q!==first));let why='';
  for(const q of order){
    await mine(q);const p=q.p;let done=false;
    try{
      await until(async()=>!await now(q),4);
      // Off whatever he sits on, as a child: he walks away.
      for(let i=0;i<14;i++){
        const s=await p.evaluate(()=>eve.buttons());if(s.round&&s.round!=='gather'&&s.round!=='end')break;
        const b=s.list.find(b=>b.id==='play-open'),shut=s.list.find(b=>/^(play-close|resume|close|study-close|trick-close|lobby-close)$/.test(b.id));
        if(s.list.some(b=>b.in==='play-cards'))break;
        if(shut)await tap(q,shut);else if(b){await tap(q,b);await wait(500)}else if(i%3===2){await p.keyboard.press('Escape');await wait(200)}else await hold(q,keys[i%4],900);await wait(250)
      }
      const card=await p.evaluate(k=>{const c=eve.here(),q=c&&c.g.menu().find(c=>c.id===k);return q?{title:q.title,off:q.off||''}:null},kind);
      if(!card){why=q.hero+': no such card';continue}if(card.off){why=q.hero+': '+card.off;continue}
      const spot=await p.evaluate(t=>{const b=Array.from(document.querySelectorAll('#play-cards button')).find(b=>b.lastChild.textContent===t);if(!b)return null;b.scrollIntoView({block:'center'});const r=b.getBoundingClientRect();return {x:r.left+r.width/2,y:r.top+r.height/2,id:'',in:'play-cards',text:t}},card.title);
      if(!spot){why=q.hero+': the window does not open';count(notes,'the window of games did not open at once');continue}
      await tap(q,spot);if(!/^round/.test(kind)){whisper(q.hero,'takes',kind);done=true;return q}
      done=!!await until(async()=>{const r=await now(q);return r&&r.name===name},3,150);if(done)return q;why=q.hero+': the card was pressed and nobody was called'
    }catch(e){why=q.hero+': '+e.message.slice(0,120)}
    finally{q.rest=false;if(why){reasons.push(why);why=''}}
  }
  // One of them was quicker with «Ещё раз!»: that one first.
  if(again){await settle();return call(kind,first,false)}
  // A finger on the face of a friend who is out in the yard leads out as well: then there is no such card any more.
  if(reasons.length&&reasons.every(w=>/no such card/.test(w))){count(notes,'all had gone somewhere else before '+name);return null}
  fault('nobody could begin '+kind,null,reasons.join('; '));return null
}
// The children have begun one by themselves: it is played as well, before the next one is called.
async function settle(seconds=9){
  const end=Date.now()+(minutes>=12?Math.max(20,Math.min(150,seconds)):6)*1000;let own='';
  while(true){
    const l=(await Promise.all(players().map(now))).filter(Boolean);if(!l.length)break;if(!own&&l[0].key!=='end'){own=l[0].name;count(notes,'rounds the children have begun by themselves');whisper('they play '+own+' by themselves')}
    if(Date.now()>end)await hurry();if(Date.now()>end+45000){fault('a round of their own does not end',null,JSON.stringify(l));break}
    await wait(500)
  }
}
const hurry=()=>Promise.all(players().map(q=>q.p.evaluate(()=>{const c=eve.here(),r=c&&c.rounds.now();if(r&&r.boss()&&r.key!=='end'){if(r.at)r.next();else c.rounds.stop('off')}}).catch(()=>{})));
// One round, from the call to the kind words, or as long as we have time.
async function round(name,seconds,{middle,first}={}){
  if(only.length&&!only.includes(name))return;
  await settle(seconds);
  step=name;scene={name,from:sec(),calls:true};const host=await call('round:'+name,first);scene.calls=false;if(!host)return;const t=Date.now();
  const r=await until(async()=>{const r=await now(host);return r&&r.at>0?r:null},22);if(!r){fault('the round does not begin: '+name,host,JSON.stringify(await now(host)));return}
  const joined=r.n,at=(Date.now()-t)/1000;say(name+': '+host.hero+' has called, '+joined+' play, it begins after '+at.toFixed(1)+' s');(tried[name]=tried[name]||[]).push(joined);
  if(middle){await wait(Math.min(seconds*300,14000));await middle()}
  const end=Date.now()+Math.max(4,seconds)*1000;let cut=false,quiet=0;
  while(true){
    const l=await Promise.all(players().map(now)),run=l.filter(q=>q&&q.name===name);
    if(!run.length||run.every(q=>q.key==='end')){if(++quiet>1)break}else quiet=0;
    if(Date.now()>end&&run.length){cut=true;await hurry()}
    if(Date.now()>end+60000){fault('a round does not end: '+name,host,JSON.stringify(l));for(const q of players())await q.p.evaluate(()=>{const c=eve.here();if(c)c.rounds.stop('off')}).catch(()=>{});break}
    await wait(500)
  }
  played[name]=(played[name]||0)+1;whisper(name+' is over after '+((Date.now()-t)/1000).toFixed(0)+' s'+(cut?', cut short':''));
  scene={name:'after '+name,from:sec(),quiet:true};await until(async()=>(await Promise.all(players().map(now))).every(r=>!r),12)
}
// Everybody does what he likes for a while, all the other games too.
async function free(seconds,name='free'){step=name;scene={name,from:sec()};await wait(seconds*1000)}
async function reload(q){
  await mine(q);q.in=false;q.loads=true;const t=Date.now(),hero=q.hero;did(q,'RELOAD');await q.p.reload();await ready(q);await join(q,hero);q.loads=false;q.rest=false;
  const r=await until(async()=>{const r=await now(q);return r&&r.in?r:null},14);say(q.who+' has loaded the page anew, back after '+((Date.now()-t)/1000).toFixed(1)+' s, '+(r?'plays '+r.name+' again':'not in the round again'))
}
async function cut(q,seconds){
  did(q,'LINE CUT');q.cut=true;await q.context.setOffline(true);await wait(seconds*1000);await q.context.setOffline(false);const t=Date.now();
  const ok=await until(()=>q.p.evaluate(()=>{const c=eve.here();return !!c&&c.crew.view().some(q=>q.live&&!q.me)}).catch(()=>false),45);q.calm=Date.now()+7000;q.cut=false;
  if(!ok)fault('no way back after the line was cut',q,'');else say(q.who+' was without a line for '+seconds+' s, sees the others again after '+((Date.now()-t)/1000).toFixed(1)+' s')
}
async function vote(to){
  step='vote for '+to;scene={name:step,from:sec(),quiet:true};await settle();for(const q of players())q.wants=to;const order=players().sort(()=>luck()-.5);
  for(const q of order){
    await mine(q);let asked=false;
    try{for(let i=0;i<6&&!asked;i++){await q.p.keyboard.press('Escape');await wait(400);const s=await q.p.evaluate(()=>eve.buttons()),b=s.list.find(b=>b.in==='yard-season'&&(to==='winter'?/Зима/:/Лето/).test(b.text));if(b){await tap(q,b);asked=true}else if(!s.list.some(b=>b.id==='resume'))await hold(q,keys[i%4],600)}}catch(e){}
    q.rest=false;if(!asked)continue;
    const ok=await until(async()=>(await Promise.all(players().map(q=>q.p.evaluate(()=>{const c=eve.here();return c&&!c.curtain?c.season:''}).catch(()=>'')))).every(s=>s===to),40);
    for(const q of players()){q.calm=Date.now()+8000}
    if(ok){say('the season is '+to+' for all, asked by '+q.hero);return}
  }
  fault('they could not change to '+to,null,JSON.stringify(await Promise.all(players().map(q=>q.p.evaluate(()=>{const c=eve.here();return c?[c.me,c.season,c.curtain,c.busy,c.act]:null}).catch(()=>null)))))
}
async function pauseTap(q,id){
  await mine(q);const p=q.p;for(let i=0;i<10;i++){if(await p.isVisible(id))break;if(await p.isVisible('#pause')&&!await p.isVisible('#break'))await p.tap('#pause',{timeout:2500}).catch(()=>{});await wait(400);if(await p.isVisible(id))break;await p.keyboard.press('Escape');await wait(300)}
  await p.tap(id,{timeout:9000})
}
async function goIn(){
  step='all go home';scene={name:step,from:sec(),quiet:true};await settle();
  for(const q of players()){const t=Date.now();try{await pauseTap(q,'#yard-leave');await q.p.waitForFunction(()=>liliTest.chase.visiting()&&!liliTest.outing.busy()&&!document.getElementById('yard-fade').classList.contains('on'),null,{timeout:45000});q.calm=Date.now()+6000;whisper(q.hero+' is at home after '+((Date.now()-t)/1000).toFixed(1)+' s')}catch(e){fault('the way home',q,e.message.slice(0,140))}q.rest=false}
}
async function goOut(){
  step='all go out';scene={name:step,from:sec(),quiet:true};await settle();
  await Promise.all(players().map(async q=>{
    await mine(q);let ok=false;
    try{for(let i=0;i<14&&!ok;i++){
      if(await q.p.evaluate(()=>liliTest.state.mode==='yard')){ok=true;break}
      const s=await q.p.evaluate(()=>eve.buttons()),card=s.list.find(b=>b.in==='play-cards'&&/Гулять во дворе/.test(b.text)),b=s.list.find(b=>b.id==='go-out')||s.list.find(b=>b.id==='play-open'),shut=s.list.find(b=>/^(resume|close|trick-close|study-close)$/.test(b.id)||/strings|speaker|study/.test(b.id+b.in)&&/×|Закрыть/.test(b.text));
      if(s.list.some(b=>b.in==='play-cards')){await q.p.locator('#play-cards button').last().tap();await wait(6000)}else if(card)await tap(q,card);else if(shut)await tap(q,shut);else if(b)await tap(q,b);else{if(i%4===3)await q.p.keyboard.press('Escape');await hold(q,keys[i%4],1200)}
      await wait(900)
    }
    await inYard(q);q.calm=Date.now()+6000}catch(e){fault('the way out into the yard',q,e.message.slice(0,140)+' '+await q.p.evaluate(()=>document.getElementById('hud').className).catch(()=>''))}q.rest=false
  }))
}
async function leave(q){step=q.who+' goes for good';await pauseTap(q,'#home');q.in=false;q.rest=true;say(q.who+' ('+q.hero+') has gone')}
// The portrait of a hero nobody plays: a finger on it and one is him.
async function become(q,hero){
  step=q.hero+' becomes '+hero;await settle();await mine(q);const was=q.hero;
  try{
    const free=await q.p.evaluate(()=>{const h=eve.here(),c=(h?h.crew.view():[]).filter(q=>!q.busy&&!q.me);return c.length?c[0].hero:''});if(!free){say('nobody is free, the children have changed by themselves');q.rest=false;return}hero=free;
    const label={girl:'girl-icon',dog:'lili-icon',cat:'winter-icon',red:'cat-ryzhik'}[hero];
    const ok=await until(async()=>{const s=await q.p.evaluate(()=>eve.buttons());if(s.lobby||s.menu)return false;const id=await q.p.evaluate(l=>{const b=['yard-swap','yard-cat','yard-red'].map(i=>document.getElementById(i)).find(b=>b.innerHTML.includes(l)&&!b.classList.contains('taken'));return b?b.id:''},label),b=s.list.find(b=>b.id===id);if(b)await tap(q,b);else await hold(q,'KeyS',500);await wait(1500);return s.me===hero},25,300);
    if(ok){q.hero=hero;q.calm=Date.now()+6000;say(q.who+' was '+was+' and is '+hero+' now')}else fault('one cannot become '+hero,q,'')
  }catch(e){fault('one cannot become '+hero,q,e.message.slice(0,120))}q.rest=false
}
async function heap(){
  const out={};for(const q of players()){const v=await q.p.evaluate(()=>{if(window.gc)gc();const i=liliTest.world.renderer.info;return {heap:performance.memory?Math.round(performance.memory.usedJSHeapSize/1048576):0,geometries:i.memory.geometries,textures:i.memory.textures,programs:i.programs?i.programs.length:0,nodes:document.querySelectorAll('*').length}}).catch(()=>null);q.calls=0;await q.p.evaluate(()=>{eve.calls=0}).catch(()=>{});out[q.who]=v}
  await wait(2500);for(const q of players())if(out[q.who])out[q.who].calls=await q.p.evaluate(()=>eve.calls).catch(()=>0);return out
}

(async()=>{
  const gl=['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist','--enable-precise-memory-info','--js-flags=--expose-gc','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'];
  const chrome=await chromium.launch({args:gl}),safari=await webkit.launch();let timer=0,looking=false;
  try{
    const total=minutes*60,full=minutes>=25||only.length&&minutes>=12,yardRounds=['seek','battle','marks','worm'],summer=['statue','potato','kids','sums'],flat=['tag','hide'];
    // What is left after the ways, the vote and the loading is shared by twelve games.
    const each=full?400:Math.max(9,(total-150)/(only.length||14)),pause=full?14:Math.min(8,each*.35);
    const girl=await guest(chrome,'Chromium','Аня',[1024,768],1),dog=await guest(safari,'WebKit','Папа',[1024,768],2),cat=await guest(chrome,'Chromium','Соня',[390,844],3),red=await guest(chrome,'Chromium','Мама',[390,844],4);
    step='they come';scene={name:'coming',from:0};
    await open(girl);await girl.p.locator('#lobby-season [data-season=winter]').tap({timeout:3000}).catch(()=>count(notes,'no winter in the lobby'));await join(girl,'girl');for(const q of all)child(q);
    timer=setInterval(()=>{if(looking)return;looking=true;watch().catch(e=>whisper('watch',e.message)).then(()=>{looking=false})},1000);
    for(const [q,h] of [[dog,'dog'],[cat,'cat'],[red,'red']]){await open(q);await join(q,h)}
    if(!await girl.p.evaluate(()=>eve.here().season==='winter'))await vote('winter');
    await free(pause+4,'the first minute');const first=await heap();
    await round('seek',each,{first:girl});await free(pause);
    await round('battle',each);await free(pause);
    await round('marks',each,{middle:()=>reload(red)});await free(pause);
    await round('worm',each,{first:cat});await free(pause);
    await vote('summer');await free(pause);
    await round('statue',each);await free(pause);
    await round('potato',each,{first:dog,middle:()=>cut(cat,20)});await free(pause);
    // Мама goes, Соня takes her hero, Мама comes back as the one who is free now.
    if(!only.length||only.includes('change')){await leave(red);await free(5,'three of them');await become(cat,'red');await free(5,'three of them');await red.p.waitForFunction(()=>document.getElementById('loading').hidden);await red.p.evaluate(eyes);await join(red,'cat');red.rest=false;await free(4)}
    await round('kids',each,{first:red});await free(pause);
    await round('sums',each);await free(pause);
    if(!only.length||flat.concat('cinema','bunk').some(n=>only.includes(n))){
      await goIn();await free(pause,'at home');
      await round('tag',each);await free(pause,'at home');
      await round('hide',each);await free(pause,'at home');
      for(const name of ['cinema','bunk'])if(!only.length||only.includes(name)){await settle();step=name;scene={name,from:sec()};await call(name);await wait(Math.min(75,each)*1000);played[name]=1}
      await goOut();await free(pause)
    }
    // The rest of the evening: once more, in another order.
    let names=summer.concat(['seek','marks','worm']).filter(n=>!only.length||only.includes(n)),turn=0;
    while(sec()<total-20&&names.length){
      if(turn&&turn%5===0)await vote(turn%2?'winter':'summer');
      await round(names[Math.floor(luck()*names.length)],Math.min(each,total-sec()));await free(Math.min(pause,8));turn++
    }
    step='the end';scene={name:'the end',from:sec(),quiet:true};await settle();await free(5,'the end');for(const q of all)await mine(q);const last=await heap();
    // ---- What it was like
    say('played: '+Object.keys(played).map(n=>n+' '+played[n]+(tried[n]?' ('+tried[n].join()+' players)':'')).join(', '));
    const words=[],waits=[];for(const q of players()){const v=await q.p.evaluate(()=>[eve.words,eve.waits]);words.push([q,v[0]]);for(const w of v[1])waits.push(w)}
    for(const [q,w] of words){let most=0,at='';for(let i=0;i<w.length;i++){let n=0;for(let j=i;j<w.length&&w[j][0]-w[i][0]<10000;j++)n+=w[j][1];if(n>most){most=n;at=w.slice(i,i+7).filter(x=>x[0]-w[i][0]<10000).map(x=>x[2]).join(' | ')}}const n=w.reduce((s,x)=>s+x[1],0),t=w.length?(w[w.length-1][0]-w[0][0])/1000:1;console.log('  words '+q.who+': '+(n/t).toFixed(2)+' a second, at most '+(most/10).toFixed(1)+' in ten seconds: '+at)}
    if(waits.length){const l=waits.map(w=>w[1]).sort((a,b)=>a-b);console.log('  from «Играю!» to the start: '+l[Math.floor(l.length/2)].toFixed(1)+' s in the middle, '+l[l.length-1].toFixed(1)+' s at most, '+l.length+' times')}
    for(const q of players()){const a=first[q.who],b=last[q.who],s=(speeds[q.hero]||[0]).slice().sort((x,y)=>x-y);console.log('  '+q.who+' '+q.engine+' '+q.size.join('x')+': '+(a&&b?Object.keys(b).map(k=>k+' '+a[k]+' → '+b[k]).join(', '):'')+', pictures a second '+s[Math.floor(s.length/2)].toFixed(0))}
    for(const [k,n] of notes)console.log('  '+k+': '+n);
    const bad=Array.from(faults);for(const [k,q] of bad)console.log('  · '+k+' ×'+q.n+(q.n>1?' (till '+q.last+')':'')+'\n      '+q.text);
    assert.equal(bad.length,0,bad.length+' kinds of faults in one evening');say('PASS · an evening of four, seed '+seed0+', '+looks+' looks')
  }catch(e){
    if(!/kinds of faults/.test(e.message)){console.error('FAIL at «'+step+'» '+(e.stack||e).toString().slice(0,900));for(const [k,q] of faults)console.log('  · '+k+' ×'+q.n+'\n      '+q.text)}else console.error('FAIL '+e.message);
    if(shots)await Promise.all(all.map(q=>q.p.screenshot({path:shots+'/fail-'+q.who+'.jpg',type:'jpeg',quality:70,timeout:5000}).catch(()=>{})));process.exitCode=1
  }finally{over=true;clearInterval(timer);await Promise.race([Promise.all([chrome.close(),safari.close()]),wait(5000)]);process.exit()}
})();
