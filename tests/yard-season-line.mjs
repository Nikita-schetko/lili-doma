// The vote on the season over the real line: node tests/yard-season-line.mjs, about ten seconds. No page and
// no real network: yard-link.js, crew.js and season-vote.js as they are, in time that a test turns by
// hand, and a small server with the rules of api/yard.js. A line loses nothing, but it hangs and breaks.
//   ROUNDS=200 SEED=7 node tests/yard-season-line.mjs
import assert from 'node:assert/strict';

let T=1e6,own=null,ids=1,seed=1;const jobs=new Map(),players=[],from=process.hrtime.bigint();
const N=['summer','winter'],other=s=>s==='winter'?'summer':'winter',now=()=>T/1000,random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
// Whose page is it? Every timer and every message belongs to one of them.
const as=(p,fn)=>{const was=own;own=p;try{return fn()}finally{own=was}};
const later=(fn,ms,every)=>{const id=ids++;jobs.set(id,{at:T+Math.max(0,ms||0),every,fn,own,id});return id};
globalThis.setTimeout=(fn,ms)=>later(fn,ms);globalThis.setInterval=(fn,ms)=>later(fn,ms,ms);globalThis.clearTimeout=globalThis.clearInterval=id=>{jobs.delete(id)};
Date.now=performance.now=()=>T;Math.random=random;
globalThis.location={protocol:'http:',host:'x'};globalThis.window={addEventListener(){},removeEventListener(){}};
globalThis.document={hidden:false,addEventListener(){},removeEventListener(){}};
globalThis.sessionStorage={getItem:()=>null,setItem(){},removeItem(){}};

let server=null;
function serve(){
  const places=Array(4).fill(null),lines=new Set();let turned=-1e9,soon=0,said='';
  const s=server={season:0,turns:[],lines,places,
    list:()=>({t:'yards',y:[0,1,2,3].map(n=>n?{s:0,h:[null,null,null,null]}:{s:places.some(Boolean)?s.season:0,h:places.map(p=>p&&p.name)})}),
    send(beat){const m=s.list(),k=JSON.stringify(m);if(!beat&&k===said)return;said=k;for(const c of lines)if(c.ready)c.down(m)},
    changed(){soon=soon||later(()=>{soon=0;s.send()},120)},
    free(i){places[i]=null;s.changed()},
    hear(c,m){
      const mine=places.findIndex(p=>p&&p.peer===(m.peer||c.peer));
      if(m.t==='hi'){c.peer=m.peer;c.name=m.name;if(mine>=0)s.hold(mine,c);c.ready=true;c.down(s.list())}
      else if(m.t==='sit'){
        if(places[m.h]&&m.h!==mine){c.down({t:'no',y:1,h:m.h});return}
        if(!places.some(Boolean)){s.season=m.s;turned=-1e9}if(mine>=0&&mine!==m.h)places[mine]=null;s.hold(m.h,c)
      }else if(mine<0||places[mine].c!==c)return;
      else if(m.t==='up')s.free(mine);
      else if(m.t==='season'){if(s.season!==m.s&&T-turned>=5000){s.season=m.s;turned=T;s.turns.push(now())}s.changed()}
      else if(m.t==='m'){const {t,...d}=m;for(const o of lines)if(o!==c&&places.some(p=>p&&p.c===o))o.down({t:'m',h:mine,d})}
    },
    hold(i,c){places[i]={peer:c.peer,name:c.name,c};s.changed();c.down({t:'in',y:1,h:i,s:s.season})},
    gone(c){lines.delete(c);later(()=>{const i=places.findIndex(p=>p&&p.c===c);if(i>=0)s.free(i)},6000)}
  };
  later(()=>s.send(true),5000,5000)
}
// `lag`: seconds on the way. `hang`: until then nothing gets through, afterwards all at once.
globalThis.WebSocket=class{
  constructor(){
    const me=this.who=own;me.line=this;this.readyState=0;this.bufferedAmount=0;this.up=this.down=0;
    this.c={ready:false,down:m=>this.pass('down',()=>this.onmessage&&this.onmessage({data:JSON.stringify(m)}))};
    this.pass('down',()=>{this.readyState=1;server.lines.add(this.c);if(this.onopen)this.onopen()})
  }
  pass(way,fn){const {who}=this,at=this[way]=Math.max(this[way],T+(who.lag[0]+random()*(who.lag[1]-who.lag[0]))*1000,(who.hang||0)*1000);as(way==='up'?null:who,()=>later(()=>{if(!this.dead)fn()},at-T))}
  send(text){const m=JSON.parse(text);this.pass('up',()=>server.lines.has(this.c)&&server.hear(this.c,m))}
  close(){if(this.readyState>1)return;this.readyState=3;as(null,()=>later(()=>{this.dead=true;server.gone(this.c)},Math.max(this.up-T,0)+30))}
  cut(){this.dead=true;this.readyState=3;as(null,()=>server.gone(this.c));as(this.who,()=>this.onclose&&this.onclose())}
};
const {yardLink}=await import('../src/yard-link.js'),{makeCrew,heroes}=await import('../src/yard/crew.js'),{makeVote}=await import('../src/yard/season-vote.js');
const stand=()=>{
  const a=()=>({x:5,z:7,y:0,floor:0,heading:0,pace:0,speed:0,air:false,v:0,windup:0,impact:0,way:[]}),flat={girl:a(),dog:a(),cat:a(),red:a()};
  return {body:h=>flat[h],handed(){},heard(){},girl:a(),dog:a(),cat:a(),tom:{out:true,on:false,wants:null,den:null},tasks:[],who:'girl',lights:0,mess:null,bag:false,bowl:null,busy:()=>false,stop(){}}
};
// One player: what social.js and outing.js do with the three, in short. `build`: how long his curtain takes.
function join(name,hero,{lag=[.02,.08],build=()=>1.5,wish=0}={}){
  const p={name,lag,season:'',place:null,scene:-1,photo:false,home:false,asleep:false,turned:[],cards:[],now:[]};let list=null,party=null;
  const seats=()=>{const all=list[0].h.slice();all[p.place.h]=name;return all},curtain=(s,fn)=>{p.busy=true;as(p,()=>later(()=>{p.busy=false;fn()},s*1000))};
  p.link=as(p,()=>yardLink({home:'a'.repeat(32),name,on:{
    yards(next){list=next;if(!p.place)return;const at=p.link.place();if(at){p.place.s=at.s;if(p.vote)p.vote.server(N[at.s]);if(!p.on)party=N[at.s]}if(p.crew)p.crew.sit(seats())},
    in(q){const old=p.place;p.place={h:q.h,s:q.s};if(!old)enter();else if(p.crew){if(old.h!==q.h&&!p.home)p.crew.become(heroes[q.h]);p.crew.sit(seats())}},
    out(){p.place=null;p.on=false},move(h,d){if(p.crew)p.crew.take(h,d)}}}));
  function enter(){
    p.home=false;party=N[p.place.s];
    p.crew=makeCrew({send:m=>p.link.move(m),emit(n,d){if(n==='come'&&p.on)p.vote.come(d.hero)},hear(h,n,v){if(n==='season'&&p.vote)p.vote.hear(h,...v)}});p.crew.open(heroes[p.place.h],seats());
    p.vote=makeVote({now,random,me:p.crew.me,season:()=>p.season,here:()=>heroes.filter(p.crew.here),awaited:p.crew.awaited,busy:()=>p.busy||p.scene>now(),tell:(...n)=>p.crew.tell('season',...n),
      keep(s,quiet){if(p.place)p.place.s=N.indexOf(s);p.link.season(N.indexOf(s),quiet)},turn:flip,
      emit(n,d){if((n==='stay'||n==='change'||n==='rest')&&!d.quiet)p.cards.push({n,s:d.season,t:now()})}});
    const go=()=>{p.season=party;curtain(build(),()=>{if(!p.place)return;if(party!==p.season){go();return}p.crew.bind(stand());p.on=true})};go()
  }
  function flip(to){
    if(p.busy||!p.on||p.photo)return false;
    p.scene=-1;p.crew.freeze(false);p.crew.flush(true);p.crew.wait(20);p.turning=true;p.turned.push({t:now(),to});
    curtain(.34+build(),()=>{if(!p.on)return;p.season=to;p.crew.bind(stand());p.turning=false;p.crew.wait(8)})
  }
  const off=()=>{p.on=p.turning=false;p.crew.close();p.crew=p.vote=null};
  Object.assign(p,{
    press:s=>as(p,()=>{if(!p.on||p.busy||p.photo)return '';if(p.vote.running()){p.vote.choose(s);return 'card'}if(s===p.season)return '';const how=p.vote.ask(s);if(how==='now'){p.now.push(now());flip(s)}return how}),
    tap:s=>as(p,()=>{if(p.on&&!p.busy&&!p.photo)p.vote.choose(s)}),
    indoors:()=>as(p,()=>{if(!p.on||p.busy)return;off();p.home=true;p.crew=makeCrew({place:'home',send:m=>p.link.move(m)});p.crew.open(heroes[p.place.h],seats());p.crew.bind(stand())}),
    out:()=>as(p,()=>{if(p.home&&p.place){p.crew.close();p.crew=null;enter()}}),
    leave:()=>as(p,()=>{if(p.crew)off();p.on=p.home=false;p.place=null;p.link.up();p.link.close();players.splice(players.indexOf(p),1)}),
    frame:()=>as(p,()=>{
      if(p.asleep||!p.crew)return;
      if(p.home){p.crew.pose(.05);p.crew.flush();return}
      if(!p.on)return;if(p.turning){p.crew.freeze(true);p.crew.flush();return}
      if(!p.photo)p.crew.pose(.05);p.crew.freeze(p.photo);p.crew.flush();if(!p.photo)p.vote.tick();p.card=p.photo||p.turning?null:p.vote.view()
    })});
  players.push(p);as(p,()=>p.link.sit(1,heroes.indexOf(hero),wish));return p
}
function run(seconds,act){
  for(const end=T+seconds*1000;T<end-1;){
    const to=T+50;
    for(;;){let j=null;for(const q of jobs.values())if(q.at<=to&&(!j||q.at<j.at||q.at===j.at&&q.id<j.id))j=q;if(!j)break;if(j.own&&j.own.asleep){j.at=to+50;continue}T=Math.max(T,j.at);if(j.every)j.at=T+j.every;else jobs.delete(j.id);as(j.own,j.fn)}
    T=to;for(const p of players)p.frame();if(act)act()
  }
}
function yard(n,...who){T=Math.ceil(T/1e6+1)*1e6;seed=n*7919+13;jobs.clear();players.length=0;serve();const all=who.map((h,i)=>{const p=join('АБВГ'[i],h);run(i?.3:3);return p});run(5);return all}
const same=why=>{const s=N[server.season];for(const p of players)if(p.on&&p.place){assert.equal(p.season,s,why+': '+p.name+' and the server');assert(!p.card,why+': a card stays')}return s};
// What the card has said is what comes.
const word=(p,why)=>{const c=p.cards[p.cards.length-1];if(c)assert.equal(c.s,p.season,why+': the card of '+p.name+' has said something else')};

// ---- The line of the first player hangs around the end of the time, and he votes meanwhile: two of them close the vote, each in his own way
for(const n of [2,3])for(let d=-3;d<=1;d+=.5)for(const len of [1.5,2.5,3.5]){
  const all=yard(n*100+d*10+len,...heroes.slice(0,n)),why=n+' players, '+d+' s, the line hangs for '+len,at=now();all[1].press('winter');run(2);if(n===3)all[2].tap(len>3?'summer':'winter');
  run(15+d-(now()-at));all[0].hang=now()+len;run(.2);all[0].tap('summer');run(30);same(why);
  for(const p of all){word(p,why);assert(p.turned.length<2,why+': '+p.name+' has turned twice')}
}

// ---- Alone she turns the weather there and back within five seconds, the server has not taken it yet. Then a friend comes, and they vote.
for(const [first,second] of [['girl','dog'],['dog','girl']])for(let d=0;d<=5;d+=.5){
  const [a]=yard(d*10+3,first),why=first+', a friend after '+d+' s';assert.equal(a.press('winter'),'now');run(3);assert.equal(a.press('summer'),'now');run(d);const b=join('Б',second,{build:()=>.8});run(2.5);
  const to=other(a.season);assert.equal(a.press(to),'vote',why);run(.5);b.tap(to);run(40);assert.equal(same(why),to,why+': the word of before has won over the vote');word(a,why);word(b,why)
}
// ---- The same, but he is silent for a while or for ever. Her word of before reaches the server in the middle of the vote: that is not its end
for(const [first,second] of [['girl','dog'],['dog','girl']])for(let d=0;d<=5;d+=1)for(const wait of [0,3]){
  const [a]=yard(d*10+4,first),why=first+', a silent friend after '+d+' s';a.press('winter');run(3);a.press('summer');run(d);const b=join('Б',second,{build:()=>.8});run(2.5);
  const to=other(a.season);assert.equal(a.press(to),'vote',why);run(3+wait);if(wait)b.tap(to);run(40);assert.equal(same(why),to,why+': the vote was over before its time');for(const p of [a,b]){assert.equal(p.cards.length,1,why+': more than one end');word(p,why)}
}
// ---- And the server takes such a word as soon as it can, not only with its next list.
{
  const [a]=yard(1,'girl');a.press('winter');run(2.1);a.press('summer');const at=now();run(12);assert.equal(server.season,0);assert(server.turns[1]-at<6.5,'only after '+(server.turns[1]-at).toFixed(1)+' s')
}

// ---- A picture is on the screen for a long time, and the weather turns there and back meanwhile: that is not made up for
{
  const [a,b]=yard(5,'girl','dog');a.press('winter');run(1);b.tap('winter');run(1.2);assert.equal(b.cards.length,1);b.photo=true;run(66);assert.equal(a.season,'winter');assert.equal(b.season,'summer');
  assert.equal(a.press('summer'),'vote');run(28);assert.equal(a.season,'summer');b.photo=false;run(12);same('after the picture');assert.equal(b.turned.length,0,'the weather of long ago')
}

// ---- Behind the curtain of the start one hears many words. An old one about a vote is no news.
{
  const [a,b]=yard(8,'girl','dog');a.press('winter');run(.5);const c=join('В','cat',{build:()=>14});run(.6);b.tap('winter');run(7);assert.equal(a.season,'winter');b.leave();run(1);assert.equal(a.press('summer'),'now');run(25);
  same('the newcomer');assert.equal(c.season,'summer');assert.equal(server.turns.length,2,'the newcomer has told the server an old story')
}

// ---- The minute of rest: one who does not know of it asks, and the only other one looks at a picture and answers late
{
  const [a,b]=yard(9,'girl','dog');a.press('winter');run(.5);b.tap('winter');run(5);b.leave();a.photo=true;const c=join('В','cat',{build:()=>.2});run(2);assert.equal(c.press('summer'),'vote');run(4);assert(c.card);a.photo=false;run(3);
  assert(!c.card,'he votes in the minute of rest');assert(c.cards.some(q=>q.n==='rest'),'nobody has told him why');assert(c.vote.resting());run(20);assert.equal(same('a lonely card'),'winter');assert.equal(a.turned.length,1)
}

// ---- Four press everything, come, go, go home, sleep, look at a picture, and their lines hang and break
{
  let turns=0,cards=0,quick=0;const rounds=+process.env.ROUNDS||45,first=+process.env.SEED||1;
  for(let n=first;n<first+rounds;n++){
    yard(n,'girl');const rough=n%3,all=players.slice(),free=()=>heroes.filter((h,i)=>!server.places[i]),pick=l=>l[Math.floor(random()*l.length)];let names=1;
    const more=()=>{const f=free();if(f.length&&players.length<4)all.push(join('И'+names++,pick(f),{wish:+(random()<.5),lag:rough&&random()<.4?[.05,.6]:[.02,.1],build:()=>1+random()*(random()<.2?6:2)}))};
    for(let i=0;i<1+n%3;i++){more();run(random()*2)}run(5);
    for(let i=0;i<110;i++){
      run(.1+random()*1.6);const p=pick(players),k=random();if(!p){more();continue}
      if(p.asleep){p.asleep=random()<.6;continue}
      if(k<.2)p.press(other(p.season));else if(k<.45)p.tap(pick(N));else if(k<.5)p.scene=now()+random()*12;
      else if(!rough)continue;
      else if(k<.54&&players.length>1)p.leave();else if(k<.6)more();else if(k<.63)p.indoors();else if(k<.69)p.out();
      else if(k<.71&&p.on&&!p.busy&&free().length)as(p,()=>p.link.sit(1,heroes.indexOf(pick(free())),0));else if(k<.74)p.photo=!p.photo;
      else if(rough<2)continue;
      else if(k<.77)p.asleep=true;else if(k<.8)p.hang=now()+random()*5;else if(k<.82&&p.line&&p.line.readyState===1)p.line.cut()
    }
    for(const p of players){p.asleep=p.photo=false;p.out()}run(75);same('round '+n);
    // Whoever is not alone sees no weather that the card has denied, and none that flickers.
    const alone=t=>all.some(p=>p.now.some(q=>q<=t&&q>t-32));
    for(const p of all){
      turns+=p.turned.length;cards+=p.cards.length;
      p.turned.forEach((q,i)=>{const c=p.cards.filter(e=>e.t<q.t&&e.n!=='rest').pop();
        if(c&&c.n==='stay'&&c.t>(i?p.turned[i-1].t:0)&&q.t-c.t<40)assert(alone(q.t)||c.s===q.to,'round '+n+': '+p.name+' was told that it stays, and it turns at '+q.t.toFixed(1));
        if(i&&q.t-p.turned[i-1].t<12&&!alone(q.t))quick++})
    }
    if(Number(process.hrtime.bigint()-from)>4e10)break
  }
  assert(quick*60<=turns,'it flickers: '+quick+' of '+turns);
  console.log('Four over real lines:',cards,'cards,',turns,'turns,',quick,'soon after one another')
}
console.log('PASS · the vote on the season over the real line, hanging and broken');process.exit(0);
