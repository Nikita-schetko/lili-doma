// How to get to the best moment of each game in a second, see films.cjs. `go` runs in the page: `W` the
// walk, `Y` the yard, `G(name)` a game, `run(seconds)`, `until(f)`; at home `st` is the state and `L` liliTest.
const S=module.exports={};
const swing=(n,friend)=>[({n,friend})=>{
  const g=G('swing');put(W.lead(),7.6,-4.4,Math.PI);run(.4);g.sit(0);until(()=>g.seats[0].stage==='on',9);
  if(friend){until(()=>g.seats[1].stage==='on',25);return}
  const s=g.seats[0];s.A=1.1;s.a=-1.05;s.v=0;until(()=>s.a>.5&&s.v>0,6);g.launch(s,n>8?0:1,n>8?-1:n);const f=g.air[W.who==='cat'?'cat':W.who];return f&&[f.kind,f.T,f.end]
},{n,friend}];
for(const [i,who] of ['girl','dog','cat'].entries())S['swing-'+who]={who,go:swing(i)[0],arg:{n:i},n:16,dt:.2};
S['swing-snow']={who:'girl',season:'winter',go:swing(1)[0],arg:{n:1},n:16,dt:.2};
S['swing-jump']={who:'girl',go:swing(9)[0],arg:{n:9},n:12,dt:.17};
S['swing-pair']={who:'girl',go:swing(0,1)[0],arg:{friend:1},n:12,dt:.25};
// The four tumbles off the sledge, 3 is the angel.
for(const k of [0,1,2,3])S['sleigh-'+k]={who:k===2?'dog':'girl',season:'winter',n:16,dt:k===3?.32:.24,arg:k,go:k=>{
  const g=G('sleigh'),T=g.run.team;put(W.girl,T.x+.95,T.z+.1,0);put(W.dog,T.x+.9,T.z+.9,0);run(.6);W.use();until(()=>['girl','dog'].every(h=>g.run.acts[h]&&g.run.acts[h].stage==='on'),12);
  g.my.auto=1.5;until(()=>{g.my.auto=1;const a=W.action();if(a&&/go|hup/.test(a.id||''))a.tap();return Math.hypot(T.ux,T.uz)>3},9);g.tip(1,k,T.x,T.z,T.h,Math.max(2.6,Math.hypot(T.ux,T.uz)));run(1/30);return [T.x,T.z,Math.hypot(T.ux,T.uz)]}};
const ball=(out,x,z)=>[([out,x,z])=>{const g=G('hoop');put(W.lead(),x,z,-1.5);run(.3);g.fetch();until(()=>g.holder()===(W.who==='cat'?'cat':W.who),8);put(W.lead(),x,z,-1.5);run(1.3);g.force(out);run(.25);const s=g.core.shot,p=g.core.path;return s&&[s.out,g.core.t,p.ring,p.tip,p.goal,p.free,p.T]},[out,x,z]];
S['hoop-goal']={who:'girl',go:ball()[0],arg:['swish',2.4,-27.4],n:16,dt:.2};
S['hoop-dance']={who:'dog',go:ball()[0],arg:['dance',2.4,-27.4],n:16,dt:.24};
S['hoop-head']={who:'girl',go:ball()[0],arg:['bonk',2.4,-27.4],n:16,dt:.2};
S['hoop-cat']={who:'cat',go:ball()[0],arg:['swish',2.4,-27.4],n:20,dt:.2};
const bike=what=>({who:'girl',n:16,dt:.2,arg:what,go:what=>{
  const g=G('bike'),r=()=>g.run.ride;put(W.girl,g.b.x+.8,g.b.z+.5,0);run(.4);W.use();until(()=>r()&&g.my.on==='ride',8);g.my.fresh=9;
  const at={topple:[13.9,17,Math.PI],crash:[-7.9,24.6,-Math.PI/2],slide:[7.0,25.7,Math.PI/2]}[what];Object.assign(g.b,{x:at[0],z:at[1],h:at[2]});key('ArrowUp',true);run(.7);key('ArrowUp',false);r().v=3;
  if(what==='topple')g.topple();else if(what==='slide')g.slipDown(1,{x:7.6,z:25.7});else{Object.assign(g.b,{x:-8.5,z:24.6,h:-Math.PI/2});g.crash({x:-9.4,z:24.6,r:.52,hay:0})}
  run(1/30);return [r().stage,g.b.x,g.b.z]}});
S['bike-topple']=bike('topple');S['bike-crash']=bike('crash');S['bike-slide']=bike('slide');
S['spin-off']={who:'girl',n:20,dt:.2,go:()=>{const g=G('spin'),t={x:6.2,z:-2.4};put(W.girl,t.x-1.2,t.z+1.9,0);run(.5);g.sit();until(()=>g.on.girl&&g.on.girl.stage==='on',9);until(()=>Object.keys(g.on).filter(h=>g.on[h].stage==='on').length>1,12);until(()=>{g.disc.w=5.4;return Object.keys(g.on).some(h=>g.on[h].grip<.25)},9);return Object.keys(g.on)}};
S['spin-cat']=Object.assign({},S['spin-off'],{who:'cat',go:()=>{const g=G('spin'),t={x:6.2,z:-2.4};put(W.cat,t.x-1.2,t.z+1.9,0);run(.5);g.sit();until(()=>g.on.cat&&g.on.cat.stage==='on',9);until(()=>{g.disc.w=5.4;return !g.on.cat||g.on.cat.grip<.3},9);return Object.keys(g.on)}});
S['climb-off']={who:'girl',n:16,dt:.2,go:()=>{const g=G('climb'),t={x:10.6,z:2.6};put(W.girl,t.x,t.z+1.6,Math.PI);run(.5);g.come();auto(()=>g.on.girl&&g.on.girl.stage==='hang',20);g.on.girl.pos=g.on.girl.go=3;run(.5);g.launch('girl',1,2);return g.air.girl&&g.air.girl.end}};
S['climb-bat']={who:'girl',n:16,dt:.25,go:()=>{const g=G('climb'),t={x:10.6,z:2.6};put(W.girl,t.x,t.z+1.6,Math.PI);put(W.dog,t.x+.6,t.z+2,Math.PI);run(.5);g.come();auto(()=>g.on.girl&&g.on.girl.stage==='hang',20);g.on.girl.pos=g.on.girl.go=3;run(.7);g.flip();run(.3);return g.on.girl.stage}};
S['climb-shoe']={who:'dog',n:16,dt:.2,go:()=>{const g=G('climb'),t={x:10.6,z:2.6};put(W.dog,t.x,t.z+1.8,Math.PI);put(W.girl,t.x+1.6,t.z+1.4,Math.PI);run(.4);g.callGirl();const u=until(()=>g.on.girl&&g.on.girl.stage==='hang',40);g.come();const v=until(()=>{const q=g.on.dog;if(q&&q.stage==='snap'&&q.t>.3&&Math.abs(q.eye-q.x)<.12)g.press();return g.shoe.by==='dog'||q&&q.stage==='leap'&&q.got},20);return [u,v,g.on.dog&&g.on.dog.stage,g.shoe.by]}};
// On the trainer a thumb presses the foot that glows, every `gap` seconds, until it has made `n` steps; then what is to be seen.
const gym=(who,n,then,more)=>Object.assign({who,arg:[n,then],n:12,dt:.09,go:([n,then])=>{
  const g=G('gym'),t={x:6.4,z:2.6};put(W.lead(),t.x-.2,t.z+1.5,0);run(.4);g.come(0);const me=()=>g.own();until(()=>me(),9);let cool=1;window.feet=(stop,gap)=>until(()=>{if(stop())return true;if((cool-=1/30)<0&&g.glows()>=0){cool=gap;g.press(g.glows())}return false},60);
  if(then==='pull'||then==='won'||then==='lost'){feet(()=>g.m.rep>5,.45);g.m.next=5;feet(()=>Object.keys(g.on).filter(h=>g.on[h].stage==='on').length>1,.45);if(then==='pull'){feet(()=>g.m.fight>2,.3);return [g.m.pull,Object.keys(g.on)]}const way=then==='lost'?-1:1,was=g.m.duels;feet(()=>{g.m.pull=way*Math.min(1,way*g.m.pull+.012);return g.m.duels>was},.3);return [g.m.pull,Object.keys(g.on)]}
  if(n>30)g.m.next=1e3;feet(()=>g.m.rep>=n,then==='run'?.27:.4);if(then==='run')run(.1);
  if(then==='slip')g.press(1-g.steps.want);if(then==='knot'){g.press(1-g.steps.want);until(()=>g.glows()>=0,2);g.press(1-g.steps.want);run(1/30)}
  if(then==='bored')until(()=>g.my.on==='fly',15);
  return [g.m.rep,g.m.pace,g.my.on,Object.keys(g.air)]}},more);
for(const who of ['girl','dog','cat']){S['gym-run-'+who]=gym(who,14,'run',{n:8,dt:.07});S['gym-slip-'+who]=gym(who,9,'slip',{n:8,dt:.09});S['gym-knot-'+who]=gym(who,9,'knot',{n:16,dt:.18})}
S['gym-knot-snow']=gym('girl',9,'knot',{n:16,dt:.18,season:'winter'});S['gym-run-snow']=gym('girl',45,'run',{n:8,dt:.07,season:'winter'});S['gym-medal']=gym('girl',20,'run',{n:12,dt:.25});S['gym-won']=gym('girl',9,'won',{n:14,dt:.2});S['gym-lost']=gym('girl',9,'lost',{n:16,dt:.2});for(const who of ['girl','dog','cat'])S['gym-pull-'+who]=gym(who,9,'pull',{n:4,dt:.3});S['gym-bored']=gym('girl',4,'bored',{n:12,dt:.18});
// The games for everybody. `best` jumps to the picture at the end.
const round=(name,then,wait=40)=>({name,then,wait});
const play=({name,then,wait})=>{
  R.start(name);const took=until(()=>R.now()&&['run','fight','seek','play'].indexOf(R.now().key)>=0,60),g=G(name),r=R.now();run(.4);const note=[r&&r.key,took,Object.keys(g)];
  if(then==='best'){r.t=r.len-.3;until(()=>R.now()&&['best','cheer','bow','end'].indexOf(R.now().key)>=0,9);return [R.now().key]}
  if(then==='boom')return [until(()=>g.now.stage===1,60),g.now.holder];
  if(then==='caught'){key('ArrowRight',true);const c=g.kids.find(c=>c.body===W.lead());const t=until(()=>c.what==='back',40);key('ArrowRight',false);return [t]}
  if(then==='bump'){const w=g.worms.find(w=>w.body===W.lead());run(6);const o=g.worms.find(o=>o.on&&o!==w&&o.len>1);w.safe=0;put(W.lead(),o.px[o.len-1]+.5,o.pz[o.len-1],-Math.PI/2);const t=until(()=>w.stun>0&&w.kind==='bump',30);return [t,w.kind,o.hero]}
  if(then==='found'){const t=until(()=>Object.keys(g.now.st).some(h=>g.now.st[h].found),70);return [t,g.now.seeker,Object.keys(g.now.st).filter(h=>g.now.st[h].found)]}
  if(then==='feast'){g.now.men[0].units=99;g.now.men[1].units=99;const t=until(()=>g.now.party>0,60);return [t]}
  return note};
for(const [id,name,then,season,n,dt] of [['potato-boom','potato','boom','summer',16,.22],['potato-best','potato','best','summer',12,.3],['statue-caught','statue','caught','summer',14,.22],['statue-best','statue','best','summer',12,.3],
  ['worm-bump','worm','bump','summer',12,.22],['worm-best','worm','best','summer',12,.3],['seek-found','seek','found','summer',16,.22],['battle-feast','battle','feast','winter',16,.35],['battle-best','battle','best','winter',12,.3],
  ['marks-best','marks','best','summer',12,.3],['kids-best','kids','best','summer',12,.3]])S[id]={who:'girl',season,n,dt,go:play,arg:round(name,then)};
S['snow-man']={who:'girl',season:'winter',n:16,dt:.2,go:()=>{put(W.girl,1,9,0);put(W.dog,1.2,11.2,Math.PI);run(.6);W.antics.show('frosty','girl','dog',0);run(1/30);return W.antics.acting('girl')}};
S['snow-splat']={who:'dog',season:'winter',n:12,dt:.15,go:()=>{put(W.dog,1,9,0);put(W.girl,1.2,11.6,Math.PI);run(.6);W.antics.show('splat','girl','dog',0);run(1/30);return W.antics.acting('girl')}};
S['slip-tumble']={who:'girl',season:'winter',n:20,dt:.3,go:()=>{const g=G('slip');put(W.girl,g.home.x,g.home.z,0);put(W.dog,g.home.x+1,g.home.z,0);run(.5);g.call();until(()=>g.run.acts.girl&&g.run.acts.girl.stage==='slide',14);run(.6);g.run.acts.girl.o.bal=.99;return g.run.acts.girl.stage}};
S['slip-boom']={who:'girl',season:'winter',n:20,dt:.25,go:()=>{const g=G('slip');put(W.girl,g.home.x,g.home.z,0);put(W.dog,g.home.x+1,g.home.z,0);run(.5);g.call();until(()=>g.run.acts.girl&&g.run.acts.girl.stage==='man',30);run(1.4);return g.run.acts.girl.stage}};
S['cats-fade']={who:'cat',n:12,dt:.25,go:()=>{put(W.cat,1,9,0);put(W.dog,2.2,10,-2);put(W.girl,0,10.6,2.8);run(1.6);return G('cats').T.ghost.cat}};
S['marks-lift']={who:'dog',n:12,dt:.2,go:()=>{const g=G('marks'),p=g.posts[0];put(W.dog,p.x+.6,p.z+.5,0);put(W.cat,p.x+1.8,p.z+1.4,-2);run(.8);return [g.press(),p.x,p.z]}};
// At home. Without `crew` it is Lili alone, else `who` and Lili, who is led by the game.
const push=([i,who,at])=>{
  const g=G('shelf'),o=g.all[i],other=L.games.rules.w.body(who==='dog'?'girl':'dog');put(o.land.x-.6,o.land.z+.2,Math.PI/2);run(.6);g.things().filter(t=>Math.abs(t.x-o.x)<.1&&Math.abs(t.z-o.z)<.1)[0].tap();
  const up=until(()=>g.up[who]&&g.up[who].mode==='sit',14);if(at&&other)Object.assign(other,{x:o.land.x,z:o.land.z,way:[],goal:null});const t=auto(()=>g.now[i].kind>0,20);return [up,t,g.now[i].kind]};
S['shelf-flour']={home:'kitchen',n:20,dt:.17,go:push,arg:[3,'dog']};
S['shelf-cat']={home:1,crew:1,who:'cat',n:20,dt:.17,go:push,arg:[3,'cat',1]};
S['bunk-slide']={home:1,crew:1,who:'girl',n:16,dt:.2,go:()=>{const g=G('bunk');put(9.35,-1.8,0);run(.5);g.begin('girl','up',0);run(1.2);g.begin('girl','slide',0);run(.1);return g.riders.girl&&g.riders.girl.act}};
S['bunk-pillow']={home:1,crew:1,who:'girl',n:16,dt:.17,go:()=>{const g=G('bunk');put(9.35,-1.8,0);run(.5);g.begin('girl','up',1);run(1.2);const d=B('dog');Object.assign(d,{x:8.9,z:-2.6,heading:0,way:[],goal:null});run(.2);key('KeyX',true);run(.5);const a=g.aim.on;Object.assign(g.aim,{x:d.x,z:d.z});key('KeyX',false);run(.1);return [a,g.items.map(i=>i.st).join('')]}};
S['cinema-hit']={home:'kitchen',n:16,dt:.2,go:()=>{const c=card('Кино');const g=G('cinema'),t=auto(()=>g.now.inn,70);const u=auto(()=>g.film&&g.film.count>0,30);return [c,t,u,g.film&&g.film.count]}};
S['hall-dream']={home:'playroom',n:16,dt:.25,go:()=>{const c=card('Сны'),g=G('hall');const t=auto(()=>g.dream?g.dream.n>=2:false,40);return [c,t,Object.keys(g)]}};
S['hall-umbrella']={home:'playroom',n:16,dt:.2,go:()=>{const c=card('зонтик'),g=G('hall');const t=auto(()=>g.umb&&g.umb.phase===3,30);return [c,t,g.umb&&g.umb.phase]}};
S['tag-caught']={home:1,crew:1,who:'girl',n:16,dt:.2,go:()=>{R().start('tag');const g=G('tag').g;until(()=>g.phase==='run'||R().now()&&R().now().key==='run',12);if(g.it==='girl'){run(1);const d=B('dog');put(d.x+.45,d.z+.1,-Math.PI/2)}const it=g.it,t=until(()=>g.it!==it,40);return [it,g.it,t]}};
S['strings-duet']={home:1,crew:1,who:'girl',n:14,dt:.3,go:()=>{const c=card('Гитара'),g=G('strings'),t=until(()=>g.busy&&g.busy(),12);auto(()=>false,3);return [c,t]}};
S['tunes-play']={home:1,crew:1,who:'girl',n:14,dt:.3,go:()=>{const c=card('Ксилофон'),g=G('tunes'),t=until(()=>g.busy&&g.busy(),12);auto(()=>false,3);return [c,t]}};
S['music-dance']={home:1,crew:1,who:'girl',n:16,dt:.28,go:()=>{
  // Three rows by heart, then twice the wrong button: she falls, and they all dance together.
  const c=card('Музыка'),g=G('speaker'),t=until(()=>g.now(),12);run(1.5);put(4.4,-1.2,0);run(.6);g.dance();const press=()=>{const i=g.game.want();g.pads().down(g.game.n<3?i:(i+1)%4)},u=until(()=>{if(g.game.st==='mine'&&g.game.t>.2){press();if(g.game.st==='mine')run(.35)}return g.game.st==='fall'},60);run(1/30);return [c,t,u,g.game.st,g.game.n]}};
S['bells-window']={who:'girl',n:14,dt:.4,go:()=>{
  // She rings, the cat stands beside her, and somebody looks out.
  const g=G('bells'),e=g.doors.filter(d=>d.id===4)[0],at=(b,u,v)=>e.side==='x'?put(b,e.x+v,e.z-u):put(b,e.x-u,e.z-v);at(W.girl,1.3,1.2);at(W.dog,-.4,2.4);at(W.cat,.4,2.9);run(.6);g.core.next=37;const t=auto(()=>g.core.lines[4]&&g.core.lines[4].verdict,40);return [t,W.action()&&W.action().id]}};
S['hide-found']={home:1,crew:1,who:'girl',n:18,dt:.2,go:()=>{
  // Lili seeks, and the girl stands in the open: she runs into her.
  const A=L.antics.antics,F=A.film,log=[];A.film=(...a)=>{const r=F(...a);log.push([a[0],r]);return r};
  R().start('hide');const g=G('hide').g;until(()=>R().now()&&g.phase,12);const r=R().now();r.share(2);if(r.card.extra)r.card.extra(r,0);const u=until(()=>r.key==='seek',70),d=B('dog');put(d.x+Math.sin(d.heading)*1.2,d.z+Math.cos(d.heading)*1.2,d.heading+Math.PI);
  const t=until(()=>g.st.girl.found,50);run(1/30);return [g.seeker,u,t,log,L.antics.on(),A.acting('girl')]}};
S['seek-look']={who:'girl',n:18,dt:.2,go:()=>{
  R.start('seek');const g=G('seek');until(()=>R.now()&&R.now().key==='hide',12);const r=R.now();r.share(1);if(r.card.extra)r.card.extra(r,0);until(()=>r.key==='seek',60);run(1);
  const who=()=>Object.keys(g.now.st).filter(h=>h!=='girl'&&g.now.st[h].mode==='place'&&!g.now.st[h].found)[0];const w=until(()=>who(),12),h=who();if(!h)return ['nobody hides',g.now.seeker,Object.keys(g.now.st).map(h=>h+g.now.st[h].mode)];
  const q=g.now.places[g.now.st[h].i];for(let a=0;a<6.3;a+=.3){const x=q.x+Math.sin(a)*(q.reach-.2),z=q.z+Math.cos(a)*(q.reach-.2);if(W.nav.valid(x,z,.27)){put(W.girl,x,z,Math.atan2(q.x-x,q.z-z));break}}
  Y.aim(W.girl.heading);run(.3);const id=(W.action()||{}).id;key('KeyX',true);run(.1);key('KeyX',false);const t=until(()=>g.now.st[h].found,6);return [h,q.id,id,t]}};
S['hunt-pounce']={who:'cat',n:16,dt:.16,go:()=>{
  const f=W.birds.flocks[0];let done=0;for(let k=0;k<48&&!done;k++){const a=k*Math.PI/24,c={x:f.x+Math.sin(a)*3.4,z:f.z+Math.cos(a)*3.4},q={x:c.x+Math.sin(a)*1.5,z:c.z+Math.cos(a)*1.5};if(!W.nav.valid(c.x,c.z,.4)||!W.nav.clear(c,f)||!W.nav.valid(q.x,q.z,.5))continue;put(W.girl,q.x,q.z,a+Math.PI);put(W.dog,q.x+.7*Math.cos(a),q.z-.7*Math.sin(a),a+Math.PI);put(W.cat,c.x,c.z,a+Math.PI);Y.aim(a+Math.PI);done=1}
  run(.4);const t=auto(()=>W.hunt&&W.hunt.phase&&/leap|pounce|jump|fly/.test(W.hunt.phase),30);return [done,t,W.hunt&&W.hunt.phase,W.hunt&&W.hunt.kind,W.hunt&&W.hunt.how]}};
// The tower of the nursery: up to `n` storeys with an honest hand, then what a crooked hand does, or two cubes beside it.
const pile=(who,n,then,more)=>Object.assign({home:1,crew:1,who,n:20,dt:.2,arg:[n,then],go:([n,then])=>{
  const g=G('blocks'),let_=u=>{if(until(()=>g.mayDrop(),12)<0)return;const x=()=>(g.hanging({}).x-g.top())/.125*18-u;let was=x();until(()=>{const v=x(),hit=v*was<=0&&Math.abs(v-was)<14;was=v;return hit},12);g.press();run(.4)};
  g.thief.next=1e9;put(8.4,-3.9,Math.PI);run(1);key('KeyX',true);key('KeyX',false);until(()=>g.build.on,6);
  for(let i=0;i<n;i++)let_([0,3,-3,2,-2,0,1][i%7]);if(then==='fall')for(let i=0;i<9&&!g.tw.mode;i++)let_(7);if(then==='beside'){until(()=>g.mayDrop(),9);let_(14)}if(then==='thief'){g.thief.next=0;until(()=>g.thief.near,20)}
  return [g.tw.n,g.tw.mode,g.build.i]}},more);
for(const who of ['girl','cat','dog','red'])S['tower-fall-'+who]=pile(who,5,'fall');
S['tower-build-girl']=pile('girl',0,'',{n:12,dt:.35});S['tower-beside-girl']=pile('girl',3,'beside',{n:12,dt:.16});S['tower-beside-cat']=pile('cat',3,'beside',{n:12,dt:.16});S['tower-thief']=pile('girl',5,'thief',{n:16,dt:.3});
