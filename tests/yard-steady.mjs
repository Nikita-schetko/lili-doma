// What a small child trips over between the games: a button that changes under the finger, a strap
// that drags, a call that nobody hears, two invitations at once, a bowl under somebody's paws,
// an invitation to hide that leads nowhere, and a hug one cannot run out of.
// node tests/yard-steady.mjs [part]. POST=another yard-post.mjs plays the same with an older game.
import assert from 'node:assert/strict';
import {steady} from '../src/yard/steady.js';
import {heroes} from '../src/yard/crew.js';
const {post,nav,gap}=await import(process.env.POST||'./yard-post.mjs');
const snow=await import('../src/yard/snowman.js'),{toilets}=await import('../src/yard/layout.js'),{bowl}=await import('../src/yard/roles.js');
const {hypot,sin,cos,max,min,abs,atan2}=Math,only=process.argv[2]||'',still={x:0,z:0};
let failed=0;
const part=(name,f)=>{if(only&&!name.startsWith(only))return;try{f()}catch(e){if(!process.env.POST)throw e;failed++;console.log('  '+name+' FAILS: '+e.message.split('\n')[0])}};
const put=(a,x,z,heading=0)=>Object.assign(a,{x,z,heading,y:.018,floor:.018,air:false,v:0,pace:0,speed:0,way:[],goal:null,stuck:0});
const words=(p,n='game')=>p.log.filter(q=>q[0]===n).map(q=>q[1]&&q[1].what);
const towards=(a,b,f=1)=>{const x=b.x-a.x,z=b.z-a.z,l=hypot(x,z);return l<.25?still:{x:x/l*f,z:z/l*f}};

// ---- 1. The button: .7 s at least, and a finger means what the eye saw .25 s ago
part('button',()=>{
  let t=0,gone='';const b=steady(()=>t,{dead:o=>o.id===gone}),A={id:'a',label:'А'},B={id:'b',label:'Б'},C={id:'c',label:'В'};
  assert.equal(b.press(A),A,'without a picture it is simply the best one');
  t=1;assert.equal(b.show(A),A);t=1.3;assert.equal(b.show(B),A,'changes after .3 s');t=1.69;assert.equal(b.show(B),A);t=1.75;assert.equal(b.show(B),B,'never changes');
  t=1.9;assert.equal(b.press(B),A,'the finger was on its way to the old picture');
  t=2.05;assert.equal(b.press(B),null,'the second tap of a double one begins something new');t=2.4;b.show(B);
  // After a press the next picture may come at once: nothing is taken away from anybody.
  t=3;b.show(B);assert.equal(b.press(B),B);t=3.05;assert.equal(b.show(C),C);
  // What is not there any more goes at once, and a scene that begins changes everything at once.
  t=4;b.show(C);t=5;b.show(A);t=5.1;gone='a';assert.equal(b.show(B),B);gone='';t=5.2;assert.equal(b.show(null,'scene'),null);t=5.25;assert.equal(b.show(A),A);
  // Whoever stands still keeps his button for a while, but only as long as it is still offered.
  let u=0,left=true;const c=steady(()=>u,{ripe:()=>1.5,there:()=>left});c.show(A);u=1;c.show(B);u=2;assert.equal(c.show(B),A,'a friend who strolls round changes his button');
  c.show(A);u=3;left=false;assert.equal(c.show(B),B,'the button of something that is gone stays');
  // The same button with other numbers inside: always the newest of them.
  const n={id:'a',label:'А',at:1};t=5.4;assert.equal(b.show(n),n)
});
part('calm',()=>{
  // The girl stands about, Lili strolls. No picture is shorter than .7 s, and few change at all.
  const kinds={};let changes=0,seconds=0,short=9,pressed=0;
  for(const season of ['summer','winter'])for(const [x,z] of [[-13,-24],[-6,-9],[0,4],[-6.4,14],[-14,-20],[-8,40]]){
    const y=post({season}),p=y.join('girl','А'),w=p.walk;put(w.girl,x,z);put(w.dog,x+.9,z+.6);y.run(1);
    for(const [k,ask] of [['yellow',()=>w.button?w.button():w.action()],['pink',()=>w.antics.button?w.antics.button():w.antics.offer()]]){
      let last='',since=0,t=0;
      for(;t<24;){y.run(1/30);t+=1/30;if(w.busy()){last='';continue}const o=ask(),id=o?o.id+o.label+(o.to||''):'';if(id!==last){if(last&&since>.05){const q=k+': '+last+' > '+id;kinds[q]=(kinds[q]||0)+1;changes++;short=min(short,since)}last=id;since=0}since+=1/30}
      seconds+=t
    }
  }
  console.log('buttons of a girl who stands: a change every '+(seconds/max(1,changes)).toFixed(1)+' s, the shortest picture '+short.toFixed(2)+' s');
  if(process.env.LOG)console.log(kinds);assert(short>.66,'a picture of '+short.toFixed(2)+' s');assert(seconds/changes>5,'restless: '+changes+' in '+seconds.toFixed(0)+' s');
});

// ---- 2. The strap drags nobody
part('leash',()=>{
  let worst=0,jump=0;
  for(const [who,at,other,far] of [['girl',[-4.6,9],'dog',[0,0]],['dog',[-3,9],'girl',[-5,-6.6]],['girl',[-13,-24],'dog',[-12,-13.4]],['dog',[-16,-28],'girl',[-3,-6]]])for(const how of ['leave','move']){
    const y=post(),a=y.join(who,'А',3),b=y.join(other,'Б',-4);y.run(1.5);put(a.walk[who],...at);put(b.walk[other],...far);y.run(1.2);
    const me=a.walk[who],it=a.walk[other];if(how==='leave')y.leave(b);else y.move(b,'cat');
    let p={x:me.x,z:me.z},q={x:it.x,z:it.z},slid=0,met=0,t=0;
    y.each=()=>{t+=1/30;slid+=max(0,gap(me,p)-me.pace/30-.002);jump=max(jump,gap(it,q)*30-it.pace);p={x:me.x,z:me.z};q={x:it.x,z:it.z};if(!met&&gap(me,it)<2)met=t};
    y.run(14);assert(slid<.05,who+' standing is dragged '+slid.toFixed(2)+' m when '+other+' '+how+'s');worst=max(worst,met||99);assert(met,other+' does not come');assert(a.walk.clip,'the strap stays off')
  }
  assert(jump<3,'whoever is led flies '+jump.toFixed(1)+' m/s faster than she runs');console.log('leash: nobody is dragged, together again after '+worst.toFixed(1)+' s at most')
});

// ---- 3. «Ко мне!» with Lili on her way behind a bush
part('call',()=>{
  let tried=0,slow=0;
  for(const season of ['summer','winter'])for(let i=0;i<8;i++){
    const y=post({season}),p=y.join('girl','А'),w=p.walk,b=toilets[i%toilets.length];let t=0;
    for(const [x,z] of [[3,1],[-3,1],[1,3],[1,-3]])if(nav.valid(b.x+x,b.z+z,.4)&&nav.valid(b.x+x*1.4,b.z+z*1.4,.4)){put(w.dog,b.x+x,b.z+z);put(w.girl,b.x+x*1.4,b.z+z*1.4);break}
    while(t<60&&w.aide.name!=='toilet'){y.run(.1);t+=.1}
    if(w.aide.name!=='toilet')continue;
    y.run(.4+i*.35);if(w.aide.name!=='toilet'||w.mess)continue;tried++;const far=gap(w.girl,w.dog);
    w.games.find('girl').voice('girl');let s=0;while(s<12&&gap(w.girl,w.dog)>1.6){y.run(.1);s+=.1}slow=max(slow,s-far/3.4);
    assert(s<far/2.2+1.6,'called from '+far.toFixed(1)+' m, there after '+s.toFixed(1)+' s')
  }
  assert(tried>5,'only '+tried);console.log('call: '+tried+' times from behind a bush')
});

// ---- 4. The ball in her mouth: the bubble and the button say the same
part('ball',()=>{
  for(const season of ['summer','winter'])for(const [x,z] of [[-13,-26],[-15.6,-27.5],[-6.4,14],[0,4],[-17,-23]]){
    const y=post({season}),p=y.join('dog','А'),w=p.walk;put(w.dog,x,z);put(w.girl,x+7,z+3);if(!nav.valid(w.girl.x,w.girl.z,.3))put(w.girl,x+1.5,z+1);y.run(.4);
    w.toy=null;w.fetched=true;w.dog.carry=true;y.run(.2);const o=w.action();if(gap(w.girl,w.dog)>16)continue;
    assert(o&&o.id==='hand',season+' '+x+' '+z+': the bubble says «to her», the button «'+(o&&o.label)+'»')
  }
});

// ---- 5. The bowl is not put down under a played Lili
part('bowl',()=>{
  for(let i=0;i<10;i++){
    const y=post({season:i%2?'winter':'summer'}),p=y.join('dog','А'),w=p.walk;put(w.dog,-15.6+.3*sin(i),-19.6+.3*cos(i),i);put(w.girl,-14.5,-19.8);y.run(.5);
    const o=w.action();if(!o||o.id!=='ask')continue;w.use();let t=0,least=9,stood=false;
    // A third of them push the stick as well, on the spot where the bowl will be.
    while(t<14&&!(w.bowl&&w.time>w.bowl.at)){
      // She walks to just where the girl always puts it down, while it is filled.
      if(w.pouring&&!stood){stood=true;put(w.dog,bowl.x+.25*sin(i*2),bowl.z+.25*cos(i*2),i)}
      y.run(.05,()=>i%3===2&&(w.pouring||w.bowl)?towards(w.dog,bowl,.5):still);t+=.05
    }
    assert(w.bowl,'no water');least=gap(w.dog,w.bowl);assert(least>.4,'the bowl is put down '+least.toFixed(2)+' m from the middle of Lili')
  }
});

// ---- 6. «Где моя девочка?»: again at once, and later whenever there is nothing else
part('again',()=>{
  const y=post(),p=y.join('dog','А'),w=p.walk,g=w.games.find('lili'),now=g.now;put(w.dog,-6.4,-9.8,1);put(w.girl,-7.2,-10.6,1);y.run(.3);g.start();let t=0;
  while(now.phase&&t<80){y.run(.1,()=>towards(w.dog,now.trail[min(now.trail.length-1,now.at+3)]||w.girl));t+=.1}
  let first=-1,last=-1;for(t=0;t<16;t+=.1){y.run(.1);const o=w.button?w.button():w.action();if(!w.busy()&&o&&o.id==='shut'&&o.label==='Ещё!'){if(first<0)first=t;last=t}}
  assert(first>=0&&first<9&&last-first>4,'«Ещё!» from '+first.toFixed(1)+' to '+last.toFixed(1)+' s');
  // Everywhere on hard ground beside her, without waiting for a wish of hers.
  let n=0,ok=0;for(const [x,z] of [[-6,-14],[-3,-6.5],[-13,-19.5],[-8,-22],[2,-10],[-6,-19]]){const y=post(),p=y.join('dog','А'),w=p.walk;if(!nav.valid(x,z,.3)||!nav.valid(x+1,z+.4,.3))continue;put(w.dog,x,z);put(w.girl,x+1,z+.4);y.run(9);if(w.busy())continue;n++;if(w.games.offers(w.dog).some(o=>o.id==='shut'))ok++}
  assert(ok>=n-1&&n>3,'offered in '+ok+' of '+n+' places');console.log('again: «Ещё!» '+first.toFixed(1)+'–'+last.toFixed(1)+' s after the round, later in '+ok+' of '+n+' places')
});

// ---- 7. The live girl wants to hide and Lili's child is about something else
part('hide',()=>{
  for(const lag of [[.03,.12],[.2,.6]])for(const how of ['looks on','sniffs','runs about']){
    const y=post({lag}),d=y.join('dog','Л'),h=y.join('girl','Д',4),w=d.walk,v=h.walk,why=how+' '+lag;y.run(1);put(w.dog,-6,-9,1);put(v.girl,-7,-9.8,1);y.run(8);
    const o=v.games.offers(v.girl).filter(q=>q.id==='hide')[0];assert(o,'she cannot ask '+why);
    if(how==='sniffs')w.play('guest',function*(k){k.lock(false,true,9);yield* k.wait(4)});
    o.tap();y.run(.6);const mine=v.games.find('lili').now;assert(mine.her,'she may not run off yet '+why);
    let t=0,began=0,paw=0,ran=0;const at={x:v.girl.x,z:v.girl.z};
    while(t<16){y.run(.1,q=>q===h?t<6?towards(v.girl,{x:-10,z:-20}):still:how==='runs about'?{x:sin(t),z:cos(t)}:still);t+=.1;ran=max(ran,gap(v.girl,at));if(w.games.find('lili').now.phase&&!began)began=t;const a=v.button?v.button():v.action();if(a&&/^girl-|^paw|^spin|^say/.test(a.id)&&t<5)paw++}
    assert(!paw,'«Дай лапу!» while she should run '+why);assert(ran>2,'she stands there '+why);
    if(how==='runs about'){assert(!began&&!mine.her,'she waits for ever '+why);assert(words(h).includes('alone'),'nobody tells her '+why)}
    else assert(began>0&&began<9,'Lili does not close her eyes '+why+' '+began)
  }
});

// ---- 8. Out of the big hug on one's own feet
part('heap',()=>{
  for(const team of [['girl','dog'],['girl','dog','cat','red']])for(const who of team){
    const y=post({season:'winter'}),all=team.map((h,i)=>y.join(h,'И'+i,i*2));y.run(2.6);all.forEach((p,i)=>put(p.crew.body(p.hero),-9+sin(i*1.6)*.7,14+cos(i*1.6)*.7,i));y.run(1.2);
    const lead=all.filter(p=>p.hero!==who)[0];if(!lead.walk.antics.film('heap',lead.hero,who,team.reduce((n,h)=>n+(1<<heroes.indexOf(h)),0)))continue;
    const me=all.filter(p=>p.hero===who)[0],b=me.crew.body(who);y.run(1.8);if(me.walk.antics.acting(who)!=='heap')continue;
    let t=0,sat=0;while(t<3.4){y.run(.1,p=>p===me?{x:0,z:1}:still);t+=.1;if(t>1&&b.pace>1&&me.walk.antics.acting(who)==='heap')sat+=b.pace*.1}
    assert(sat<.9,who+' of '+team.length+' glides '+sat.toFixed(1)+' m sitting')
  }
});

// ---- 9. Whoever is stroked: two faces, not the girl's back
part('lens',()=>{
  let n=0,behind=0;
  for(let i=0;i<28;i++){
    const y=post({season:i%2?'summer':'winter'}),p=y.join('girl','А'),w=p.walk,a=w.guests.find(i%4===3?'puf':'vjuga'),m=a.master;y.run(.5);put(w.girl,a.x+4,a.z-3);put(w.dog,a.x+5,a.z-3);
    for(let t=0;t<2+i*2.1;t+=.5){y.run(.5,undefined,1/10);if(gap(w.girl,m)>7)for(const [u,v] of [[4,-2],[-4,-2],[3,2],[-3,2],[0,-4]])if(nav.valid(m.x+u,m.z+v,.3)){put(w.girl,m.x+u,m.z+v);put(w.dog,m.x+u+.7,m.z+v);break}}
    let at=null;for(let r=1.2;r<3.4&&!at;r+=.3){const k=i*2.4,q={x:m.x+sin(k)*r,z:m.z+cos(k)*r};if(nav.valid(q.x,q.z,.3))at=q}
    if(!at)continue;put(w.girl,at.x,at.z,atan2(m.x-at.x,m.z-at.z));put(w.dog,at.x+.7,at.z+.5);y.run(.3);const o=w.action();if(!o||!/^pet/.test(o.id))continue;w.use();
    for(let t=0;t<24&&w.busy();t+=.1){y.run(.1);const f=w.guests.shot(i*.63-3.1);if(!f||f.film.a!==a||f.yaw===null)continue;n++;if(cos(-f.yaw-atan2(a.x-w.girl.x,a.z-w.girl.z))<-.4)behind++;break}
  }
  assert(n>14,'only '+n);assert.equal(behind,0,'filmed from behind her '+behind+' times of '+n);console.log('lens: '+n+' strokings, always two faces')
});

// ---- 10. Lili's child chooses for the snowman as well, and the live girl builds it
part('choose',()=>{
  const {man,steps}=snow;const y=post({season:'winter'}),d=y.join('dog','Л'),h=y.join('girl','Д',4);y.run(1);
  for(const p of [d,h])for(const k of ['base','second','up'])p.keep.add('snowman',steps[k]);
  put(d.walk.dog,man.x+1.5,man.z+1.2);put(h.walk.girl,man.x-1.2,man.z+1.5);y.run(3);
  const g=d.walk.games.find('snowman').core;assert(g.choice(),'no pictures for Lili');assert(g.pick(0));let t=0;while(t<8&&!h.walk.games.find('snowman').core.film){y.run(.1);t+=.1}
  assert(t<2,'the girl does not begin');while(t<20&&!d.keep.has('snowman',steps.eyes)){y.run(.1);t+=.1}assert(d.keep.has('snowman',steps.eyes),'he has no eyes')
});
console.log(failed?failed+' parts fail':'PASS · steady: the button, the strap, the call, the ball, the bowl, once more, hiding, the hug, the lens, the choice');
if(failed)process.exitCode=1;
