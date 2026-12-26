// Who am I? The girl has hands, Lili has a nose: each with her own yellow button all over the
// yard, whole walks for the two of them with one child and with two, a friend who does her half
// by herself, portraits in the middle of everything, and thumbs that know no pause.
import assert from 'node:assert/strict';
import {post,nav,gap,random,to,body,onto,free} from './yard-post.mjs';
import * as L from '../src/yard/layout.js';
import {rolesFilms,rolesLong} from '../src/yard/films-roles.js';
import {kinds,plain} from '../src/yard/antics.js';
import {length} from '../src/yard/films.js';
const {hypot,sin,cos,max,abs}=Math,still={x:0,z:0};
const put=(a,x,z,heading=0)=>Object.assign(a,{x,z,heading,y:L.floorY,floor:L.floorY,air:false,v:0,pace:0,speed:0,way:[],goal:null,stuck:0});
const near=(p,r=1)=>{for(let i=0;i<24;i++){const a=i*2.4,q={x:p.x+sin(a)*r,z:p.z+cos(a)*r};if(nav.valid(q.x,q.z,.3)&&nav.clear(p,q))return q}return null};
const alone=(hero,season='summer')=>{const y=post({season}),p=y.join(hero,'Я');y.run(.2);return {y,p,w:p.walk}};
const names=p=>p.log.map(q=>q[0]);

// ---- The whole yard: her button and mine
for(const season of ['summer','winter']){
  const seen={girl:new Set(),dog:new Set()},full={girl:0,dog:0};let spots=0;
  for(const who of ['girl','dog']){
    const {y,p,w}=alone(who,season);let n=0;
    // Lili sees to nothing by herself here: only what the button says counts.
    for(const t of w.tasks)if(t.id==='sniff'||t.id==='toilet'||t.id==='tree')t.need=99;
    for(let x=-34;x<20;x+=1.7)for(let z=-34;z<66;z+=1.7){
      if(!nav.valid(x,z,.32))continue;const q=near({x,z});if(!q)continue;
      w.stop();Object.assign(w,{toy:null,bowl:null,mess:null,bag:false,fetched:false,asked:null,pouring:false});w.dog.carry=false;
      put(w[who],x,z);put(w[who==='girl'?'dog':'girl'],q.x,q.z);
      y.run(1.1,()=>still,1/10);if(gap(w.girl,w.dog)>2.5)continue;
      n++;const a=w.action();if(!a)continue;full[who]++;if(!a.guest)seen[who].add(a.id.replace(/^car-.*/,'car'))
    }
    spots=n;full[who]/=n
  }
  const both=[...seen.girl].filter(id=>seen.dog.has(id));
  // The snowman is a game for everybody, each has another half of the work: hers is the big ball, Lili's the small one.
  // «Паровозик» is one too: a round, and everybody does the same in it.
  // On the swings and the carousel anybody sits and anybody pushes, the training machine, hide and seek, the hoop and the door bells are for everybody, too.
  // The children in the yard answer to everybody, only a word on the button is another.
  assert(both.every(id=>/^(seesaw|see|car|leave)|^snow-start$|^(worm|statue|potato)-go$|^seek-call$|^hoop-go$|^sleigh-go$|^swing(-push)?$|^spin(-push)?$|^gym(-rival)?$|^bells-ring$|^kids-(hi|boo|tag|peace)$/.test(id)),season+': the same button for both: '+both);
  for(const id of ['serve','toss','pat'])assert(seen.girl.has(id)&&!seen.dog.has(id),id+' belongs to the girl: '+[...seen.girl]);
  for(const id of ['sniff','toilet','ask','roll'])assert(seen.dog.has(id)&&!seen.girl.has(id),id+' belongs to Lili: '+[...seen.dog]);
  if(season==='winter')assert(seen.dog.has('light'));
  for(const who of ['girl','dog'])assert(full[who]>=.25,season+' '+who+' has a button in only '+(100*full[who]).toFixed(0)+'% of the yard');
  console.log(season,spots,'places, a button for the girl in',(100*full.girl).toFixed(0)+'%, for Lili in',(100*full.dog).toFixed(0)+'%; common:',both.join(' ')||'none')
}

// ---- Nothing hangs in the air, nobody is inside a wall, nothing waits for nobody
function sane(p,why){
  const w=p.walk;
  for(const h of ['girl','dog'])if(p.crew.mine(h)){
    const a=w[h];if(w.car.out()||a.perch||w.see&&w.see.has(a))continue;
    assert(a.y>=0&&(h==='dog'||a.y<.1||onto(w,a)&&a.y<3),h+' floats '+a.y.toFixed(2)+' '+why);if(a.y<.1)assert(free(w,a,.12),h+' is inside something '+why)
  }
}
function quiet(p,why){
  const w=p.walk,g=p.crew.mine('girl')&&w.alone(w.girl);
  assert(!w.busy(),'still busy with '+w.act+' '+why);assert(!w.toy,'a ball lies there for nobody '+why);assert(!w.fetched&&(!w.dog.carry||w.treasure),'she carries the ball about '+why);
  assert(!w.pouring,'pours for ever '+why);assert(!w.asked,'asks for ever '+why);if(g)assert(!w.mess&&!w.bag,'the girl does not tidy up '+why);
  for(const k of ['crouch','throw','pet','reachUp'])assert(!w.girl[k],'girl.'+k+' '+why);assert(w.aide.busy('dog')||w.dog.dip<.95&&!w.dog.shake,'her nose is stuck '+why)
}

// ---- What I do and what she does while my stick is free
{
  const {y,p,w}=alone('girl');put(w.girl,-16.5,-19.4);put(w.dog,-15.3,-20);y.run(.3);
  assert.equal(w.action().id,'serve');w.use();y.run(4.6);
  assert(w.bowl&&!w.busy(),'she has not poured');assert.equal(w.aide.name,'lapUp','Lili does not come to drink');
  // My stick is free meanwhile, and her errand is done without me.
  const at={x:w.girl.x,z:w.girl.z};y.run(3.2,()=>({x:0,z:-1}));assert(gap(at,w.girl)>4,'the girl is stuck beside the bowl');
  assert(w.tasks.find(q=>q.id==='water').done,'Lili has not drunk');y.run(2);assert(!w.bowl&&w.aide.name!=='lapUp');
  // She has raced after the girl, and may have found a bush there already: that is not what is asked here.
  w.stop();  put(w.girl,-13,-27,2);put(w.dog,-12,-27.5,2);y.run(4);assert.equal(w.action().id,'toss');w.use();y.run(1.5);
  assert(w.toy&&!w.busy(),'I cannot walk while it flies');const c=w.clip;let brought=0;
  y.each=()=>{if(w.dog.carry)brought=max(brought,1);if(brought&&!w.dog.carry&&!w.fetched)brought=2};y.run(9,()=>({x:.3,z:.2}));y.run(5);y.each=null;
  assert(!c,'she runs for the ball on the strap');assert.equal(brought,2,'she does not bring it to a girl who walks on');assert.equal(w.tasks.find(q=>q.id==='ball').have,1);
  y.run(3);assert(w.clip,'the strap stays off');quiet(p,'girl alone')
}
{
  const {y,p,w}=alone('dog');put(w.dog,-16,-20.3);put(w.girl,-15,-21);y.run(.3);
  const a=w.action();assert.equal(a.id,'ask');assert.equal(a.arg,'water');w.use();y.run(.6);assert.equal(w.antics.acting('dog')||'beg','beg');y.run(5.6);
  assert(!w.busy(),'Lili may not go');assert(w.pouring||w.bowl||w.aide.name==='serve','the girl does not hear her: '+w.aide.name);y.run(5);assert(w.bowl);
  assert.equal(w.wish().icon,'drop');assert.equal(w.action().id,'lapUp');w.use();y.run(6);assert(!w.bowl&&w.tasks.find(q=>q.id==='water').done);
  // Behind the bush: the girl cleans up and takes the bag to the bin, I run about.
  w.play('toilet',{x:-13.4,z:-30.1,fx:-13,fz:-30});put(w.dog,-13.2,-28.6);put(w.girl,-12.4,-27.6);y.run(6);
  let bag=false;y.each=()=>{bag=bag||w.bag};y.run(40,()=>({x:sin(y.t*.7),z:cos(y.t*.7)}));y.each=null;assert(bag&&!w.bag&&!w.mess,'nobody tidies up');assert(w.tasks.find(q=>q.id==='toilet').done);
  // The ball: she throws, I run with my own stick, touch it, and bring it or keep it.
  put(w.dog,-13.3,-26);put(w.girl,-12.6,-27.4);y.run(1.5);assert.equal(w.action().arg,'ball');w.use();y.run(9);
  assert(w.toy||w.fetched,'she does not throw');for(const t of w.tasks)if(t.id==='ball')t.need=9;
  y.run(9,()=>w.toy?to(w.dog,w.toy):null);assert(w.fetched&&w.dog.carry,'touching it is not enough');assert.equal(w.wish().icon,'girl');
  y.run(3,()=>({x:-.4,z:-.9}));assert(w.dog.carry,'she may not keep it');
  y.run(14,()=>w.fetched?to(w.dog,w.girl,.8):null);assert(!w.fetched&&!w.dog.carry,'the girl does not take it');
  // One who does not care for it any more: the girl fetches it herself.
  w.asked={what:'ball',at:w.time};y.run(3);assert(w.toy);y.run(32);quiet(p,'Lili alone')
}
// ---- Two children: the same rules, each does her own half
for(const season of ['summer','winter']){
  const y=post({season}),a=y.join('girl','А'),b=y.join('dog','Б',4);y.run(1);
  put(a.walk.girl,-14,-20.5);put(b.walk.dog,-16,-20.3);y.run(.5);assert.equal(b.walk.action().id,'ask');b.walk.use();y.run(1);
  assert.equal(a.walk.asked&&a.walk.asked.what,'water','the girl does not see what Lili wants');assert.equal(a.walk.wish().icon,'beg-water');assert(a.walk.action().hop>1,'her button does not call');
  a.walk.use();y.run(7);assert(b.walk.bowl&&b.walk.action().id==='lapUp','no water for Lili: '+JSON.stringify(b.walk.action()));
  // The girl is not tied to a full bowl.
  assert.notEqual(a.walk.wish().id,'water');assert.notEqual((a.walk.action()||{}).id,'serve');
  b.walk.use();y.run(6);assert(!a.walk.bowl&&!b.walk.bowl);for(const p of [a,b])assert(p.walk.tasks.find(q=>q.id==='water').done);
  // Whole walks: both follow their bubbles. The other one's half is done by the other child.
  const children=[a,b].map(p=>({p,wait:0}));let presses=0;
  const drive=p=>{
    const c=children.find(q=>q.p===p),w=p.walk;c.wait-=1/30;
    // From the other side of the house she follows her trail, not her nose.
    if(w.who==='dog'&&w.toy&&gap(w.dog,w.toy)<12)return to(w.dog,w.toy);if(w.who==='dog'&&w.fetched)return to(w.dog,w.girl,.8);
    if(c.wait>0||w.busy())return null;
    const q=w.wish(),o=w.action(),lead=w.lead();
    if(q&&q.voice){w.games.voice(w.who);c.wait=1.2;return null}
    // She begs only for what her bubble shows: on the lawn those two would throw and fetch for ever.
    const begs=o&&o.id==='ask'&&!(q&&(q.id==='ball'||q.id==='water'));
    // Nor does she call a round for everybody on her way: it ends by itself after a minute or two, but each
    // costs that much of the ten minutes.
    if(o&&!begs&&(q&&hypot(lead.x-q.at.x,lead.z-q.at.z)<4.5||o.id==='lapUp'||o.hop>1)&&!/^(leave|pat|roll|car|again|kis)/.test(o.id)&&!/^(seek-call|worm-go|statue-go|potato-go|marks-start|kids-tag|round-join)$/.test(o.id)){w.use();presses++;c.wait=1.2;return null}
    if(q&&q.id==='pigeons'&&hypot(lead.x-q.at.x,lead.z-q.at.z)<1.5){w.flock(1);c.wait=1;return null}
    if(!w.ordered()&&q)w.send(q.at);return null
  };
  // Ten minutes: on their way grandma and grandpa keep them for four or five scenes of half a minute each.
  let t=0;while(t<600&&!a.walk.tasks.concat(b.walk.tasks).filter(q=>q.id!=='friends').every(q=>q.done)){y.run(1,drive);t++}
  assert(t<600,season+' two children do not finish: '+[a,b].map(p=>p.walk.tasks.filter(q=>!q.done).map(q=>q.id)+' wish '+JSON.stringify(p.walk.wish())).join(' | '));
  // The jokes of the car need both, but it says hello to each of them.
  const k=a.walk.car.car;y.run(12);put(a.walk.girl,k.x+2,k.z);y.run(.5);assert(!a.walk.car.offers(a.walk.girl).length||a.walk.action()===null||!/^car/.test(a.walk.action().id));
  assert(a.walk.car.hello());y.run(.6);assert(k.blink===2&&k.lights===1&&b.walk.car.car.blink===2,'the car does not say hello to both');y.run(2);assert(!k.blink&&!k.lights&&!k.bounce&&!b.walk.car.car.blink,'the lights stay on');
  // One of them goes: what he has left half done is done by the friend he played.
  b.walk.mess=a.walk.mess={x:a.walk.girl.x+3,z:a.walk.girl.z};y.leave(a);y.run(45);assert(!b.walk.mess&&!b.walk.bag,'the bag stays for nobody');
  console.log(season,'two children, all errands in',t,'s with',presses,'presses')
}
// ---- Another portrait, home, the seesaw, a prank: at every moment of every scene
{
  let cuts=0,went=0;
  const begin={girl:[['serve',[-16.5,-19]],['toss',[-13,-27]],['clean',[-13,-27]],['bin',[-10,-7.4]],['pat',[-13,-27]]],dog:[['ask',[-16,-20],'water'],['ask',[-13,-27],'ball'],['lapUp',[-14.6,-20]],['toilet',[-13.4,-28.6],{x:-13.4,z:-30.1,fx:-13,fz:-30}],['sniff',[-3.4,-3],L.sniffs.find(q=>q.id==='lamp')||L.sniffs[0]],['roll',[-13,-27]],['hand',[-13,-25.4]]]};
  for(const who of ['girl','dog'])for(const [scene,at,arg] of begin[who])for(let cut=.1;cut<6;cut+=.53)for(const how of ['other','cat','stop','car','walk']){
    const {y,p,w}=alone(who,cuts%2?'winter':'summer'),mate=who==='girl'?'dog':'girl';y.run(.4);
    if(scene==='toss'||scene==='ask'||scene==='hand')p.quiet=false;
    put(w[who],...at);const q=near(w[who],1.1);put(w[mate],q.x,q.z);
    if(scene==='clean')w.mess={x:at[0]+1,z:at[1]+1};if(scene==='bin')w.bag=true;if(scene==='lapUp')w.bowl={x:w.bowlAt.x,z:w.bowlAt.z};if(scene==='hand'){w.dog.carry=w.fetched=true}
    const why=who+' '+scene+' at '+cut.toFixed(2)+' → '+how;assert(w.play(scene,arg),why+' does not start');y.run(cut);sane(p,why);
    if(how==='other')w.swap(mate);else if(how==='cat')w.swap('cat');else if(how==='stop')w.stop();else if(how==='walk'){y.run(1.2,()=>({x:.9,z:.3}))}
    else{w.stop();put(w.girl,-28.6,-8.3);put(w.dog,-29.4,-8);w.car.choose('car-beep')}
    if(how==='other'&&w.who===mate)went++;
    y.each=()=>sane(p,why);y.run(1.5);y.each=null;
    // Nobody does anything for a while: the friends put everything in order.
    y.run(how==='other'?46:38,()=>null,1/12);
    if(w.who==='dog'&&w.fetched)w.stop(),w.dog.carry=w.fetched=false;
    if(w.who==='girl'&&(w.mess||w.bag)){w.mess=null;w.bag=false}
    quiet(p,why);cuts++
  }
  assert(went>110,'a portrait is refused too often: '+went);console.log('Broken off',cuts,'times in five ways')
}
// ---- Thumbs
{
  let steps=0,longest=0,answers=0;
  const kinds_=[['every .25 s',.25],['every second',1],['every 2.5 s',2.5],['every 5 s',5],['only steers',0],['does nothing',-1],['at random',-2]];
  for(const team of [['girl'],['dog'],['girl','dog'],['dog','girl','cat']])for(const [name,every] of kinds_)for(const season of ['summer','winter']){
    const y=post({season,lag:[.03,.25]}),all=team.map((h,i)=>y.join(h,'И'+i,i*3)),state=new Map(all.map(p=>[p,{t:0,x:0,z:0,turn:0,busy:0}]));y.run(1);
    for(const p of all)if(p.hero!=='cat'){const at=[[-13,-26],[-15.5,-20.6],[-4,-4]][Math.floor(random()*3)];put(p.crew.body(p.hero),at[0]+random(),at[1]+random())}
    for(let i=0;i<30*45;i++){
      y.run(1/30,p=>{
        const s=state.get(p);if(every===-1||p!==all[0]&&every>0&&i<200)return null;
        if((s.turn-=1/30)<0){s.turn=.4+random()*2.2;const a=random()*7,k=random()<.35?0:.3+random()*.7;s.x=sin(a)*k;s.z=cos(a)*k}
        return every===0||every===-2||every>1?s:null
      });steps++;
      for(const p of all){
        const s=state.get(p),w=p.walk,why=team+' '+name+' '+season;sane(p,why);
        s.t+=1/30;if(every>0&&s.t>=every||every===-2&&random()<.03){
          s.t=0;const o=w.action(),was=w.act+w.time;if(w.use()){answers++;assert(w.act||o.tap||o.hold||w.act+w.time!==was,'no answer to '+o.id)}
          if(every===-2){const k=random();if(k<.12)w.hop();else if(k<.2&&team.length===1)w.swap(['girl','dog','cat'][Math.floor(random()*3)]);else if(k<.3)w.antics.use();else if(k<.36)w.send({x:random()*20-22,z:random()*40-32})}
        }
        s.busy=w.busy()?s.busy+1/30:0;longest=max(longest,w.car.act()||w.car.riding()?0:s.busy);assert(s.busy<40||w.car.riding(),'busy for ever with '+w.act+' '+why)
      }
    }
    for(const p of all){p.walk.games.rounds.quit();p.walk.stop()}
    // The children look at the ceiling. What only a live Lili or a live girl can do is left to them.
    y.run(75,()=>null,1/12);for(const p of all){sane(p,team+' '+name);if(team.length===1&&p.walk.who===team[0]){const w=p.walk;if(w.who==='dog'&&w.fetched)continue;if(w.who==='girl')w.mess=null,w.bag=false;quiet(p,team+' '+name+' '+season)}}
  }
  console.log('Thumbs:',steps,'steps,',answers,'answers, the longest scene',longest.toFixed(0),'s')
}
// ---- What the two games that build on this may use
{
  const {y,p,w}=alone('girl');assert.equal(w.me(),'girl');assert(w.alone(w.dog)&&!w.alone(w.girl)&&!w.alone(w.cat));
  let ended='';const came={x:w.girl.x,z:w.girl.z};
  assert(w.aide.start(function*(k){try{yield* k.bring(w.dog,()=>({x:w.girl.x+.8,z:w.girl.z}),3,.3);k.mime(w.dog,{sit:1});yield* k.wait(2)}finally{ended='yes';k.mime(w.dog,null)}},'dog',{name:'come'}));
  assert(w.aide.busy()&&w.aide.busy('dog')&&w.aide.busy('come')&&!w.aide.busy('girl')&&!w.busy());assert(!w.aide.start(function*(){},'dog'),'two at once');assert(!w.aide.start(function*(){},'girl'),'the girl is mine');
  y.run(1,()=>({x:1,z:0}));assert(gap(came,w.girl)>1.2,'my stick is not free');w.aide.stop();assert(ended&&!w.aide.busy());
  w.aide.start(function*(k){yield* k.wait(9)},'dog',{name:'x'});y.move(p,'dog');assert(!w.aide.busy('x'),'it goes on for a Lili who is me now');assert.equal(w.me(),'dog');assert(w.alone(w.girl));
  const b=y.join('girl','Б');y.run(1);assert(!w.alone(w.girl)&&!w.aide.start(function*(){},'girl'),'she has a player of her own')
}
// ---- The films only fill numbers, within what the models can do
{
  let n=0;
  for(const kind in rolesFilms){
    assert(kinds.includes(kind),kind+' has no number');assert.equal(length[kind],rolesLong[kind]);
    for(const role of ['a','b'])for(const x of [0,1])for(const to of ['','girl','dog'])for(const h of ['girl','dog','cat'])for(let t=0;t<=rolesLong[kind];t+=.05){
      if(h===to)continue;const e={kind,role,t,x,to,eye:t%2<1?1:-1},o={dx:0,dz:0,y:0,f:0,yaw:0,roll:0,pitch:0,pace:0,wave:0,touch:[{},{}]},f=Object.assign({},plain);
      const he=to?{x:0,z:.8,heading:3,pace:0}:null;
      rolesFilms[kind]({e,o,f,me:{x:0,z:0,heading:0,pace:0},he,h,to,t,x,L:rolesLong[kind],a:role==='a',girl:h==='girl',dog:h==='dog',eye:e.eye,near(){},face(){},pivot(){},touch(i,by,k,at){assert(i<2&&by&&at&&k>=0&&k<=1.001,kind+' touches '+at+' '+k)}});
      for(const k in f){assert(k in plain,kind+' invents '+k);assert(Number.isFinite(f[k])&&abs(f[k])<=1.35,kind+' '+role+' '+k+' '+f[k]);n++}for(const k of ['dx','dz','y','yaw','roll'])assert(Number.isFinite(o[k])&&abs(o[k])<2.6,kind+' '+k)
    }
  }
  console.log('Films:',n,'numbers')
}
console.log('PASS · who am I: two heroes with buttons of their own, a friend who does her half, two children, portraits at every moment, thumbs');
