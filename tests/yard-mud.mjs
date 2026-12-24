// Dirty paws, without a page and without polygons. How long an ordinary walk takes until one sees
// it, what everybody in the yard sees of it on a bad line, who goes on when Lili changes hands, the
// look at the paw under thumbs, and then the flat: the chain of prints, the tub, the way out again.
// Half a minute. LOG=1 tells more, ONLY=grow|share|look|home|prints plays one part.
import assert from 'node:assert/strict';
import * as T from 'three';
import {post,nav,random,gap,body} from './yard-post.mjs';
import {makeMud,makeShare,stages,dusty,surface,lookFor} from '../src/yard/mud.js';
import {makeTrack,makeSteps} from '../src/paw-prints.js';
import {makeHomeMud,chain,bath} from '../src/home-mud.js';
import {makeHousehold,paces} from '../src/home-crew.js';
import {navigation} from '../src/navigation.js';
import {resetJump,settle,leapStep,driveScale,settleTimers} from '../src/leap.js';
import {heroes,signs} from '../src/yard/crew.js';
import {list} from '../src/yard/games.js';
import {floorY} from '../src/yard/layout.js';
import {blocks} from './home-floor.mjs';
const {hypot,sin,cos,abs,min,max,PI}=Math,part=async(name,f)=>{if(!process.env.ONLY||name===process.env.ONLY)await f()},report=(...v)=>{if(process.env.LOG)console.log(...v)};
assert.equal(list[list.length-1][0]==='mud'||list.some(g=>g[0]==='mud'),true);assert(signs.includes('mud'));
const G=p=>p.walk.games.find('mud'),M=p=>p.walk.mud,fill=(p,v)=>{const m=M(p);for(let i=0;i<4;i++)m.legs[i]=v;m.body=v;m.known=true};
const place=(a,x,z,h=0)=>Object.assign(a,{x,z,heading:h,y:floorY,floor:floorY,air:false,v:0,pace:0,speed:0,way:[],goal:null});

// ---- By the way she runs, not by the clock
await part('grow',()=>{
  // The child runs to one place after another and stops now and then, as children do.
  for(const season of ['summer','winter'])for(const hero of ['dog','girl']){
    const y=post({season}),p=y.join(hero,'А'),at=[0,0,0,0];let to=null,rest=0,t=0;
    while(t<560&&!at[3]){
      const me=p.walk.lead();
      if(!to||gap(me,to)<.8||(rest+=1/30)>14){rest=0;for(let i=0;i<60;i++){to={x:random()*42-28,z:random()*70-30};if(nav.valid(to.x,to.z,.4))break}}
      const go=(t%11)<8.2,l=gap(me,to)||1;y.run(1/30,()=>go?{x:(to.x-me.x)/l,z:(to.z-me.z)/l}:null);t+=1/30;
      const s=M(p).stage;for(let i=1;i<=s;i++)if(!at[i])at[i]=t
    }
    console.log(season,hero+': dust after',at[1].toFixed(0)+' s, socks after',at[2].toFixed(0)+' s, boots after',at[3].toFixed(0)+' s');
    assert(at[1]>12&&at[1]<110,'dust '+at[1]);assert(at[2]>75&&at[2]<230,'socks '+at[2]);assert(at[3]>170&&at[3]<430,'boots '+at[3])
  }
  // Who stands still or is carried off stays as clean as he was. Paving hardly counts.
  const y=post(),p=y.join('dog','А');y.run(60);assert(M(p).level<.02,'she gets dirty while she stands: '+M(p).level);
  assert(surface(14,0,false)>surface(-20,-20,false)||surface(14,0,false)>.005,'sand is not dirtier than grass');
  p.walk.dog.x+=9;p.walk.dog.z-=6;y.run(.2);assert(M(p).level<.03,'a leap of the network makes her dirty');
  const m=makeMud();m.soil(5);assert.equal(m.level,1);for(let i=0;i<400;i++)m.lose(.02);assert.equal(m.level,dusty);assert.equal(m.stage,1);
  m.clean();m.frame(1);m.frame(9);assert.equal(m.seen.legs[2],0)
});

// ---- Everybody sees the same
await part('share',()=>{
  const same=(y,why,far=.045)=>{const v=y.players.map(p=>M(p).level);assert(max(...v)-min(...v)<=far,why+': '+v.map(q=>q.toFixed(2)))};
  for(const lag of [[.03,.12],[.3,1.4]])for(const season of ['summer','winter']){
    const y=post({lag,season}),d=y.join('dog','Л');y.run(2);fill(d,.5);d.walk.mud.looked=true;y.run(1);
    // They come one after another: each of them knows it at once.
    const g=y.join('girl','Т',7);y.run(3+lag[1]);same(y,'the girl has come');
    const c=y.join('cat','В',-30);y.run(3+lag[1]);same(y,'the cat has come');const r=y.join('red','Р',3);y.run(3+lag[1]);same(y,'all four');
    y.run(20,p=>p===d?{x:sin(y.t*.3),z:cos(y.t*.23)}:null);y.run(4+2*lag[1]);same(y,'after a run');
    assert(M(g).level>.5,'nothing has grown');
    const said=d.heard.length+g.heard.filter(q=>q[1]==='game'&&q[2][0]===list.findIndex(o=>o[0]==='mud')).length;report('words about the mud in 30 s:',said);
    // Lili's player leaves: whoever leads her now goes on from there.
    const was=M(d).level;y.leave(d);y.run(6,p=>p===g?{x:.5,z:.5}:null);same(y,'without her player');assert(abs(M(g).level-was)<.12,'it jumps to '+M(g).level+' from '+was);
    // A new one takes her portrait and knows nothing yet.
    const e=y.join('dog','Н',11);y.run(4+2*lag[1]);same(y,'a new Lili');assert(M(e).level>was-.1,'she is clean on the screen of the new player: '+M(e).level);
    // The girl becomes nobody else, the cat takes over Lili after the new one has gone.
    y.leave(e);y.run(1);y.move(c,'dog');y.run(4+2*lag[1]);same(y,'another portrait');assert(M(c).level>was-.1);
    // Washed on one screen, washed on all of them.
    M(c).clean();y.run(3+2*lag[1]);for(const p of y.players)assert.equal(M(p).level,0,p.hero+' still sees dirty paws')
  }
  // Late, lost, twice, nonsense: it never throws and it comes right again.
  let t=0;const a=makeMud(),b=makeMud(),box=[];let mineA=true;
  const post2=(to)=>(...n)=>{const k=random();if(k<.3)return;box.push([t+random()*2,to,n]);if(k>.8)box.push([t+random()*3,to,n])};
  const A=makeShare({mud:a,mine:()=>mineA,company:()=>true,tell:post2('b')}),B=makeShare({mud:b,mine:()=>!mineA,company:()=>true,tell:post2('a')});
  a.known=true;
  for(;t<400;t+=1/30){
    if(random()<.002)mineA=!mineA;(mineA?a:b).soil(random()*.0006);
    A.tick(1/30);B.tick(1/30);for(let i=box.length;i--;)if(box[i][0]<t){const [,to,n]=box.splice(i,1)[0];(to==='a'?A:B).hear(random()<.97,...n)}
    if(random()<.004)(random()<.5?A:B).hear(true,...[[1],[1,2,3],[1,NaN,0,0,0,0],[2,-4,0,0,0,0],[9,1,1,1,1,1],[1,900,1,1,1,1]][random()*6|0]);
    for(const v of a.legs.concat(b.legs,a.body,b.body))assert(v>=0&&v<=1)
  }
  for(let i=0;i<900;i++){t+=1/30;A.tick(1/30);B.tick(1/30);for(let k=box.length;k--;)if(box[k][0]<t){const [,to,n]=box.splice(k,1)[0];(to==='a'?A:B).hear(random()<.97,...n)}}
  assert(abs(a.level-b.level)<.08,'they disagree for good: '+a.level+' '+b.level)
});

// ---- She looks at her paw: once, short, and nobody is held by it
await part('look',()=>{
  const free=(p,why)=>{const w=p.walk;for(const q of [w.girl,w.dog])assert(!q.fun||!q.fun.k||q.fun.k<.02,why+': a face is left');assert(!w.hushed&&!G(p).now.look&&!G(p).view(),why);assert(nav.valid(w.dog.x,w.dog.z,.12),why+': in a wall')};
  const open=(p,season)=>{place(p.walk.girl,-11.8,-26);place(p.walk.dog,-11,-25.4)};
  for(const season of ['summer','winter'])for(const hero of ['dog','girl','cat']){
    const y=post({season}),p=y.join(hero,'А');y.run(8);open(p);if(hero==='cat')place(p.walk.cat,-10.4,-26);fill(p,.95);
    let seen=0,longest=0,filmed=0,laugh=0;
    y.each=()=>{const n=G(p).now.look;if(n&&!seen)seen=y.t;longest=max(longest,n);if(G(p).view())filmed++;if(p.walk.girl.fun&&p.walk.girl.fun.laugh>.3)laugh++};
    y.run(14);assert(seen,season+' '+hero+': she never looks at her paw');assert(longest<lookFor+.1);assert(hero==='cat'||filmed>20,'nobody films it');free(p,season+' '+hero);
    if(hero!=='cat')assert(laugh>10,'the girl does not laugh');
    const once=seen;seen=0;y.run(20);assert(!seen,'she looks again and again');y.each=null;
    const w=p.walk.games.find('mud').wish();assert(hero==='cat'?w===null:w&&w.icon==='mud','no bubble for '+hero)
  }
  // Off she runs in the middle of it, or somebody presses everything.
  for(let n=0;n<24;n++){
    const y=post({season:n%2?'winter':'summer'}),p=y.join('dog','А');y.run(2);open(p);fill(p,.95);let k=0;while(!G(p).now.look&&k++<200)y.run(.05);assert(G(p).now.look,'it does not begin');
    y.run(random()*1.8);const from={x:p.walk.dog.x,z:p.walk.dog.z};
    if(n%3===0){y.run(.5,()=>({x:1,z:.3}));assert(!G(p).now.look&&gap(from,p.walk.dog)>.25,'she does not run off at once '+gap(from,p.walk.dog))}
    else if(n%3===1){for(let i=0;i<40;i++){p.walk.use();p.walk.hop();y.run(.07)}y.run(9)}
    else{p.walk.stop();free(p,'stopped')}
    y.run(3);free(p,'after '+n)
  }
  // Two screens: the same moment on both, and the player goes away in the middle of it.
  const y=post(),d=y.join('dog','Л'),g=y.join('girl','Т');y.run(3);place(d.walk.dog,-11,-25.4);place(g.walk.girl,-11.8,-26);y.run(1);fill(d,.95);let both=0;y.each=()=>{if(G(d).now.look&&G(g).now.look)both++};y.run(5);y.each=null;assert(both>25,'only one of them sees it');free(d,'two');free(g,'two');
  M(d).looked=M(g).looked=false;let k=0;while(!G(d).now.look&&k++<200)y.run(.05);y.run(.4);y.leave(d);y.run(6);free(g,'he has gone')
});

// ---- The prints as a list
await part('prints',()=>{
  const t=makeTrack({most:10,life:20,fade:1}),step=makeSteps(),feet=[0,1,2,3].map(i=>({x:i%2?.07:-.07,z:i>1?.17:-.17,y:.03}));
  for(let i=0;i<30;i++){t.add(i,0,0,0);t.tick(.1)}assert(t.list.filter(p=>!p.end).length<=10,'too many');
  assert.equal(t.wipe(29,0,.2,0),1);assert.equal(t.wipe(29,0,.2,0),0);t.vanish();let n=0,last=99;for(let i=0;i<400;i++){t.tick(1/30);for(const p of t.news){n++;assert(p.x<last,'not one after another');last=p.x}}assert(n>=8&&!t.size&&!t.sweeping,'left: '+t.size);
  // A straight run: left and right in turn, no print twice.
  const put=[];for(let i=0;i<600;i++){const s=i/600*6;for(let k=0;k<4;k++)feet[k].y=.03+.05*max(0,sin(s*2*PI/.62+(k===0||k===3?0:PI)));step(feet,0,s,0,(x,z,a,flip)=>put.push([x,z,flip]))}
  assert(put.length>14&&put.length<26,'prints in six metres: '+put.length);for(let i=1;i<put.length;i++)assert(put[i][2]!==put[i-1][2],'the same paw twice')
});

// ---- At home
const flat=navigation(blocks());
function home({lag=[.03,.12],season='summer'}={}){
  let t=50;const seats=[null,null,null,null],players=[],mail=[];
  const h={players,get t(){return t},join(hero,{mud=makeMud(),alone=false}={}){
    const i=heroes.indexOf(hero);seats[i]=hero;const s={mode:alone?'free':'chase',stroll:true,p:{x:0,y:.018,z:4.4},heading:PI,speed:0,room:'hall',activity:0,mud,wash:null,role:hero==='dog'?'dog':'cat'},p={hero,s,route:[],walked:0,sizes:[]};
    Object.assign(s,{floor:.018});resetJump(s);
    const send=m=>{const text=JSON.stringify({t:'m',...m});p.sizes.push(text.length);assert(text.length<1000);assert(!m.e||m.e.every(r=>r.length<=10&&r.every(Number.isFinite)),text);for(const q of players)if(q!==p){const at=max(q.last||0,t+lag[0]+random()*(lag[1]-lag[0]));q.last=at;mail.push({at,to:q,h:i,m:JSON.parse(text)})}return true};
    if(!alone){p.house=s.house=makeHousehold({s,nav:flat,hero,seats,send,random,now:()=>t+i*9,emit:(n,d)=>{if(n==='come')mud.greet&&mud.greet()},hear:(a,n,v)=>{if(n==='mud')mud.hear(a,v)},held:a=>!!mud.holds&&mud.holds(a),toys:{pack:m=>m,receive(){},reset(){},help(){}}});Object.assign(s.p,{x:p.house.start.x,z:p.house.start.z})}
    const feet=[0,1,2,3].map(k=>({x:k%2?.07:-.07,z:k>1?.17:-.17,y:.03})),root=new T.Object3D(),noise=[];
    p.noise=noise;p.world={scene:new T.Scene(),camera:new T.PerspectiveCamera(),dog:{feet,root},project:()=>({x:100,y:100,front:true}),sees:()=>true};
    p.home=makeHomeMud({s,world:p.world,nav:flat,fun:{wash:{waiting:()=>!!s.wash,start(){}}},sound:{play(){},unlock(){}},noise:n=>noise.push(n),season:()=>season});
    players.push(p);if(!alone)for(const q of players)q.house.seats(seats);return p},
    leave(p){seats[heroes.indexOf(p.hero)]=null;p.house.close();p.s.house=null;p.s.mode='menu';p.home.frame(.03);players.splice(players.indexOf(p),1);for(const q of players)q.house.seats(seats)},
    send(p,x,z){p.route=flat.path(p.s.p,[{x,z}]);assert(p.route.length,'no way to '+x+' '+z)},
    run(sec,dt=1/30){for(let n=Math.round(sec/dt);n--;){t+=dt;
      for(let i=0;i<mail.length;)if(mail[i].at<=t){const {to,h:a,m}=mail.splice(i,1)[0];if(players.includes(to))to.house.take(a,m)}else i++;
      for(const p of players){
        const {s}=p;if(p.house)p.house.frame(dt);settleTimers(s,dt);
        while(p.route.length&&hypot(p.route[0].x-s.p.x,p.route[0].z-s.p.z)<.12)p.route.shift();
        const q=p.route[0];s.speed+=((q?1:0)-s.speed)*min(1,dt*9);if(!q&&s.speed<.02)s.speed=0;
        if(q){const x=q.x-s.p.x,z=q.z-s.p.z,l=hypot(x,z)||1,w=min(l,paces[p.hero]*dt);s.heading=Math.atan2(x,z);for(let k=0;k<2;k++)s.floor=flat.move(s.p,x/l*w/2,z/l*w/2);s.p.y=s.floor}
        // Lili as the stage would draw her.
        const d=p.house?p.house.body('dog'):Object.assign({x:s.p.x,y:s.p.y,z:s.p.z,heading:s.heading,speed:s.speed}),root=p.world.dog.root;
        p.walked+=hypot(d.x-root.position.x,d.z-root.position.z);root.position.set(d.x,d.y,d.z);root.rotation.y=d.heading;for(let k=0;k<4;k++)p.world.dog.feet[k].y=.03+(d.speed>.05?.05*max(0,sin(p.walked*2*PI/.62+(k===0||k===3?0:PI))):0);
        s.mud.frame(dt);p.home.frame(dt);
        for(const b of p.house?p.house.present():[]){const a=p.house.body(b);assert(Number.isFinite(a.x+a.z+a.y+a.heading),b);if(b!==p.hero&&p.house.crew.mine(b)&&a.floor<.05)assert(flat.valid(a.x,a.z,.2),b+' stands in the furniture')}
      }
      if(h.each)h.each()}},
    // What wash.js makes of a bath, on every screen a little later.
    wash(ps,part=4){for(const p of ps){p.s.wash={id:7,focus:true,paw:-1,rinse:0,mask:0,dry:0,winter:false};p.s.speed=0;p.route=[]}
      for(const i of [2,3,0,1].slice(0,part)){for(const p of ps)Object.assign(p.s.wash,{paw:i,rinse:0,mask:p.s.wash.mask|1<<i});for(let k=0;k<44;k++){for(const p of ps)p.s.wash.rinse+=1/30;h.run(1/30)}for(const p of ps)p.s.wash.paw=-1}
      if(part===4)for(let k=0;k<90;k++){for(const p of ps)p.s.wash.dry+=1/30;h.run(1/30)}
      for(const p of ps)p.s.wash=null}};
  return h
}
const dirty=(v=1)=>{const m=makeMud();m.soil(v);m.known=m.looked=true;return m};
await part('home',()=>{
  // Alone. The chain leads from the door through the flat, she gets cleaner with every print.
  for(const level of [1,.6]){
    const h=home(),p=h.join('dog',{alone:true,mud:dirty(level)});assert.equal(p.home.enter(),true);h.send(p,0,-2.6);h.run(6);
    const first=p.home.track.size;assert(first>6,'no chain: '+first);assert(p.s.mud.level<level-.05,'the paws stay as dirty as they were');assert(p.home.shown&&p.home.trail().length>1,'nobody shows the way');
    for(const [x,z] of [[4.4,-1.5],[8.2,-3.2],[0,3.2],[0,-2.6],[4.4,-1.5]]){h.send(p,x,z);h.run(8)}
    assert(p.home.track.size<=44&&p.s.mud.stage===1&&p.s.mud.level>=dusty-.001,'she never stops: '+p.s.mud.level.toFixed(2)+' '+p.home.track.size);assert(!p.home.shown,'the bubble hangs there for ever');
    assert(p.home.track.list.every(q=>Number.isFinite(q.x+q.z)));h.run(170);assert.equal(p.home.track.size,0,'the prints never dry up')
  }
  // Clean paws: not one print, and main.js may say so.
  {const h=home(),p=h.join('dog',{alone:true});assert.equal(p.home.enter(),false);h.send(p,0,-2.6);h.run(6);assert.equal(p.home.track.size,0);assert(!p.home.shown)}
  // The tub: what has been under the water is clean, the rest not. All four: the prints go.
  {const h=home(),p=h.join('dog',{alone:true,mud:dirty()});p.home.enter();h.send(p,bath.x,bath.z);h.run(7);const m=p.s.mud;h.wash([p],2);assert(m.legs[2]===0&&m.legs[3]===0&&m.legs[0]>.3&&m.legs[1]>.3,'half a bath: '+m.legs);assert(p.home.track.size>5,'the prints go too early');
    h.wash([p]);assert.equal(m.level+m.body,0);h.run(.4);assert(p.home.track.sweeping);h.run(8);assert.equal(p.home.track.size,0,'prints are left');
    // Out into the yard with the same paws, and in again.
    h.run(1);m.soil(.5);assert.equal(p.home.enter(),true)}
  // One to four at home: everybody sees the same, whoever washes, washes for all.
  for(const crew of [['girl'],['cat'],['dog','girl'],['girl','cat'],['dog','cat','girl'],['girl','dog','cat','red']])for(const lag of [[.03,.12],[.2,1.1]]){
    const h=home({lag}),ps=crew.map((q,i)=>{const p=h.join(q,{mud:i?makeMud():dirty(.95)});p.home.enter();h.run(.4);return p}),why=crew+' '+lag[1];
    h.run(4+2*lag[1]);const lead=ps.find(p=>p.house.crew.mine('dog')),seen=()=>ps.map(p=>p.s.mud.level);assert(max(...seen())-min(...seen())<.06,why+': '+seen());assert(min(...seen())>.6);
    h.send(lead,0,-2.6);h.run(7+lag[1]);h.send(lead,4.4,-1.5);h.run(7+2*lag[1]);
    assert(max(...seen())-min(...seen())<.12,why+' on the way: '+seen());for(const p of ps)assert(p.home.track.size>8,why+': '+p.hero+' sees '+p.home.track.size+' prints');
    // Friends the game leads find it funny, and then they are free again.
    if(!crew.includes('girl')&&crew.length===1)assert(ps[0].noise.includes('gasp')||ps[0].noise.includes('snuffle')||ps[0].noise.includes('lap'),why+': nobody cares');
    h.wash([lead]);h.run(3+2*lag[1]);for(const p of ps){assert.equal(p.s.mud.level,0,why+': still dirty for '+p.hero);}h.run(8);for(const p of ps)assert.equal(p.home.track.size,0,why+': prints are left for '+p.hero);
    // A cat whom nobody plays does not live here: nobody sniffs at a print but who is really there.
    for(const p of ps)for(const b of ['cat','red'])assert.equal(p.house.here(b),crew.includes(b),why+': '+b+' at the prints of '+p.hero);
    h.run(12);for(const p of ps){for(const b of heroes)assert(!p.home.acts()[b],why+': '+b+' is still busy with the mud');for(const b of p.house.present())if(p.house.crew.mine(b))assert(!p.house.body(b).fun,why+': a face is left on '+b)}
    if(ps.length>1){const gone=ps.find(p=>p!==lead);h.leave(gone);h.run(2);assert.equal(gone.home.track.size,0)}
    assert(max(...ps.map(p=>max(0,...p.sizes)))<512,'a long word')
  }
  // Somebody comes in late, and the one who has Lili leaves in the middle of the chain.
  {const h=home(),d=h.join('dog',{mud:dirty(.95)});d.home.enter();h.send(d,0,-2.6);h.run(5);const g=h.join('girl');g.home.enter();h.run(2);assert(abs(g.s.mud.level-d.s.mud.level)<.06,'the late one sees her clean');const was=d.s.mud.level;h.leave(d);h.run(8);assert(g.s.mud.level>was-.35&&g.s.mud.level<=was+.05,'it jumps: '+was+' '+g.s.mud.level)}
});
console.log('PASS · dirty paws: how they grow, four who see the same on a bad line, the look at the paw, prints, the tub, in and out again')
