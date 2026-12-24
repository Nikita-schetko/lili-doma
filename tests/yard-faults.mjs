// Things that once went wrong on a walk. Each one is played, not inspected.
// SRC may point at another copy of src/yard to see the checks fail there.
import assert from 'node:assert/strict';
const src=process.env.SRC||new URL('../src/yard',import.meta.url).pathname;
const {makeWalk}=await import(src+'/walk.js'),{yardNavigation}=await import(src+'/nav.js'),{makeFriends}=await import(src+'/friends.js');
const L=await import(src+'/layout.js');
const nav=yardNavigation(),still={x:0,z:0},dt=1/30;
let seed=5;const random=()=>(seed=(Math.imul(seed,48271)>>>0)%2147483647)/2147483647;
const far=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const walkAt=(season,girl,dog,emit)=>{
  const w=makeWalk({nav,season,random,emit});
  Object.assign(w.girl,girl);Object.assign(w.dog,dog);return w
};
const play=(w,seconds,input=still,each)=>{for(let t=0;t<seconds;t+=dt){w.tick(dt,input);each&&each(t)}};
const failed=[];
const check=(name,fn)=>{try{fn();console.log('ok   '+name)}catch(e){failed.push(name);console.log('FAIL '+name+': '+e.message.split('\n')[0])}};

check('Lili never jumps across the yard when she steps off a bench or over a fence',()=>{
  let worst=0;
  for(const p of L.props.filter(p=>['bench','sandbox','picket'].includes(p.kind)))for(let round=0;round<14;round++){
    const a=random()*7,k=.35+random()*.65,x=p.x-Math.sin(a)*1.4,z=p.z-Math.cos(a)*1.4;
    if(!nav.valid(x,z,.26))continue;
    const w=walkAt('summer',{x,z},{x,z});w.swap();
    let ox=w.dog.x,oz=w.dog.z;
    play(w,2.4,{x:Math.sin(a)*k,z:Math.cos(a)*k},t=>{
      if(random()<.08)w.hop();
      worst=Math.max(worst,Math.hypot(w.dog.x-ox,w.dog.z-oz));ox=w.dog.x;oz=w.dog.z
    })
  }
  assert(worst<.35,'moved '+worst.toFixed(2)+' m in one frame')
});
check('nobody runs on the spot while a scene plays',()=>{
  for(const [season,scene,at] of [['summer','serve',{x:-16.5,z:-19.6}],['winter','light',{x:L.spruce.x-3.6,z:L.spruce.z}],['summer','pat',{x:-6,z:-5}]]){
    const w=walkAt(season,at,{x:at.x+.9,z:at.z});
    // Arrive at full speed, then press the button.
    Object.assign(w.girl,{pace:2.4});Object.assign(w.dog,{pace:2.4});
    assert(w.play(scene),scene);
    for(const who of ['girl','dog']){
      const a=w[who];let idle=0,x=a.x,z=a.z;
      const v=walkAt(season,at,{x:at.x+.9,z:at.z}),b=v[who];Object.assign(v.girl,{pace:2.4});Object.assign(v.dog,{pace:2.4});v.play(scene);
      play(v,9,still,()=>{if(v.busy()&&b.pace>.5&&Math.hypot(b.x-x,b.z-z)<.1*b.pace*dt)idle+=dt;x=b.x;z=b.z});
      assert(idle<.7,scene+': '+who+' ran on the spot for '+idle.toFixed(1)+' s')
    }
  }
});
check('a thumb still on the stick does not call the scene off',()=>{
  const log=[],w=walkAt('summer',{x:-16.5,z:-20.6},{x:-15.6,z:-20.6},n=>log.push(n));
  play(w,.3,{x:0,z:1});assert(w.use(),'the water button works');
  play(w,1.6,{x:0,z:1});play(w,12);
  assert(!log.includes('cancel'),'cancelled');assert(w.tasks.find(t=>t.id==='water').done,'water not finished');
  // A fresh push still means: not now.
  const v=walkAt('summer',{x:-16.5,z:-21.3},{x:-15.6,z:-21.3},n=>log.push(n));
  v.play('serve');play(v,.2);play(v,.5,{x:0,z:-1});assert(!v.busy(),'a new push is ignored')
});
check('a pat across a bench does not freeze the game',()=>{
  let worst=0;
  for(const b of L.props.filter(p=>p.kind==='bench'))for(const s of [-1,1])for(const [ox,oz] of [[s,0],[0,s]]){
    const g={x:b.x+ox*.95,z:b.z+oz*.95},d={x:b.x-ox*.95,z:b.z-oz*.95};
    if(!nav.valid(g.x,g.z,.26)||!nav.valid(d.x,d.z,.26))continue;
    const w=walkAt('summer',g,d);w.play('pat');let time=0;
    play(w,20,still,()=>{if(w.busy())time+=dt});worst=Math.max(worst,time)
  }
  // Places from real play: a bench, or a trunk, between the two.
  for(let i=0;i<400;i++){
    const p=L.props[i%L.props.length],a=random()*7,r=Math.max(p.w,p.d)/2+.45;
    const g={x:p.x+Math.sin(a)*r,z:p.z+Math.cos(a)*r},d={x:p.x-Math.sin(a)*r,z:p.z-Math.cos(a)*r};
    if(!nav.valid(g.x,g.z,.26)||!nav.valid(d.x,d.z,.26)||far(g,d)>2.8)continue;
    const w=walkAt('summer',g,d);w.play('pat');let time=0;
    play(w,18,still,()=>{if(w.busy())time+=dt});worst=Math.max(worst,time)
  }
  assert(worst>1&&worst<6.8,'took '+worst.toFixed(1)+' s')
});
check('a hop does not leave her hands up for the whole scene',()=>{
  const w=walkAt('summer',{x:-12,z:-26},{x:-11,z:-26});w.play('toss');play(w,1);w.hop();let up=0;
  play(w,6,still,()=>{if(w.girl.cheer>.02)up+=dt});assert(up<1.3,'hands up for '+up.toFixed(1)+' s')
});
check('Lili lifts her nose when the walk goes on',()=>{
  for(let i=0;i<60;i++){
    const w=walkAt('summer',{x:-6,z:-5},{x:-5.4,z:-5});play(w,3+random()*3);
    play(w,2,{x:0,z:1});assert(w.dog.dip<.03,'dip '+w.dog.dip.toFixed(2))
  }
});
check('both friends stand still in the last picture',()=>{
  const w=walkAt('summer',{...w0()},{...w0(.9)});w.over=true;w.girl.heading=w.dog.heading=1;
  play(w,8);assert(Math.abs(w.dog.heading-1)<.05&&Math.abs(w.girl.heading-1)<.05,'somebody turned away')
});
function w0(d=0){return {x:L.home.x+.8,z:L.home.z+d}}
check('a tap on the ground works while Lili runs for the ball',()=>{
  const w=walkAt('summer',{x:-12,z:-26},{x:-11,z:-26});w.play('toss');play(w,1.2);
  const from={x:w.girl.x,z:w.girl.z};assert(w.send({x:-14.5,z:-26}),'refused');play(w,1.2);
  assert(far(from,w.girl)>1,'she did not move');assert(w.aide.busy('dog')||w.tasks.find(t=>t.id==='ball').have===1,'the game was lost')
});
check('the first yellow button does not end the walk',()=>{
  const w=makeWalk({nav,season:'summer',random});w.tick(dt,still);
  assert(!w.action()||w.action().id!=='leave','it says home at once');
  w.send({x:-6,z:-10.2});play(w,4);w.send(w.threshold);play(w,5);
  assert.equal(w.action()&&w.action().id,'leave','no way home at the door')
});
check('Lili stays on the same side of the fence',()=>{
  // One lucky or unlucky stroll says little, so five are averaged. Without the
  // look-out for fences in walk.js this comes to about a fifth of the time.
  let apart=0,total=0,run=0,worst=0;const kept=seed;
  for(let round=1;round<=5;round++){
    seed=round*7919;run=0;let a=0;
    const c=L.court,w=walkAt('summer',{x:(c.x0+c.x1)/2,z:(c.z0+c.z1)/2},{x:(c.x0+c.x1)/2+.8,z:(c.z0+c.z1)/2});
    const inside=p=>p.x>c.x0&&p.x<c.x1&&p.z>c.z0&&p.z<c.z1;
    for(let i=0;i<30*60*8;i++){
      if(i%40===0)a=random()*7;
      // Hug the mesh and walk in and out.
      const x=Math.sin(a),z=Math.cos(a);w.tick(dt,random()<.02?still:{x,z});total++;
      if(!inside(w.girl)&&(w.girl.x<c.x0-3||w.girl.x>c.x1+3||w.girl.z>c.z1+3||w.girl.z<c.z0-3))Object.assign(w.girl,{x:(c.x0+c.x1)/2,z:(c.z0+c.z1)/2}),Object.assign(w.dog,{x:(c.x0+c.x1)/2+.8,z:(c.z0+c.z1)/2});
      if(inside(w.girl)!==inside(w.dog)){apart++;run+=dt;worst=Math.max(worst,run)}else run=0
    }
  }
  seed=kept;
  assert(apart/total<.1,'apart '+(100*apart/total).toFixed(1)+'% of the time, up to '+worst.toFixed(1)+' s')
});
check('nobody shivers when the leader slides along a wall or walks slowly',()=>{
  const stops=(w,who,input)=>{
    let n=0,was=0,x=w[who].x,z=w[who].z;play(w,1.5,input);
    play(w,6,input,()=>{const a=w[who],v=Math.hypot(a.x-x,a.z-z)/dt;x=a.x;z=a.z;if(was>.4&&v<.02)n++;was=v});return n/6
  };
  for(const k of [.8,1.6])assert(stops(walkAt('summer',{x:-11.9,z:8},{x:-11,z:8}),'dog',{x:-Math.sin(k)*.99,z:Math.cos(k)*.99})<1,'Lili stops and starts by the wall');
  for(const k of [.2,.35]){const w=walkAt('summer',{x:-6,z:-4},{x:-6,z:-3});w.swap();assert(stops(w,'girl',{x:0,z:k})<1,'the girl stops and starts at '+k)}
});
check('Lili does not run through the girl',()=>{
  const w=walkAt('summer',{x:-6,z:0},{x:-6,z:1});let near=0,time=0;
  for(let i=0;i<40;i++){const a=random()*7;for(const [s,k] of [[1.6,1],[1.2,0]])play(w,s,{x:Math.sin(a)*k,z:Math.cos(a)*k},()=>{time+=dt;if(!w.dog.air&&far(w.girl,w.dog)<.3)near+=dt})}
  assert(near/time<.01,'inside her '+(100*near/time).toFixed(1)+'% of the time')
});
check('when Lili leads, the girl does not stand between her and the camera',()=>{
  const w=walkAt('summer',{x:-6.1,z:-6},{x:-6.1,z:-5});w.swap();let hidden=0,time=0;play(w,1.5,{x:0,z:1});
  play(w,6,{x:0,z:1},()=>{time+=dt;if(w.girl.z<w.dog.z&&Math.abs(w.girl.x-w.dog.x)<.35)hidden+=dt});
  assert(hidden/time<.1,'hidden '+Math.round(100*hidden/time)+'% of the time')
});
// ---- The neighbours. A child stands, taps, barks and walks among them.
const turn=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a)),bodies={puf:[.27,.2],bonya:[.4,.3],baton:[.37,.28],graf:[.52,.45],vjuga:[.52,.45],borya:[.4,.3]};
// How close a point comes to a dog from its nose to its tail.
const along=(a,p)=>{const [n,b]=bodies[a.id],x=Math.sin(a.heading),z=Math.cos(a.heading),u=Math.max(-b,Math.min(n,(p.x-a.x)*x+(p.z-a.z)*z));return Math.hypot(a.x+x*u-p.x,a.z+z*u-p.z)};
const company=(round,girl,known=[],log=[])=>{
  seed=round*7919+13;
  const w=walkAt('summer',girl,{x:girl.x+.6,z:girl.z},(n,d)=>log.push({n,d}));w.guests=makeFriends({walk:w,nav,random,known,emit:(n,d)=>log.push({n,d})});w.log=log;return w
};
// Both next to somebody, in the open and with a clear way to him.
const beside=(w,p,r=2.4)=>{
  for(let k=0;k<36;k++){
    const a=random()*7,q={x:p.x+Math.sin(a)*r,z:p.z+Math.cos(a)*r};
    if(nav.valid(q.x,q.z,.3)&&nav.valid(q.x+.6,q.z,.3)&&nav.clear(q,{x:p.x+Math.sin(a)*.8,z:p.z+Math.cos(a)*.8})){w.stop();Object.assign(w.girl,q);Object.assign(w.dog,{x:q.x+.6,z:q.z,y:.018});return true}
  }
  return false
};
// Walks up and presses the button that belongs to this very neighbour.
// It is Lili who greets with her nose: the girl asks and strokes, see yard-girl.mjs.
const greet=(w,a)=>{
  if(w.who==='girl')w.swap('dog');
  const at=a.ground||a;
  for(let t=0;t<14;t+=dt){const o=w.action();if(o&&o.at===at)return w.use();if(!w.ordered())w.send(w.guests.beside(at));w.tick(dt,still)}
  return false
};
check('a bush by the rail does not push the girl through it',()=>{
  let out=0;
  for(let round=0;round<60;round++){
    const w=company(round,{x:-11,z:63.2});let a=1.4;
    for(let i=0;i<60*15;i++){if(i%20===0)a+=(random()-.5)*1.6;w.tick(1/60,{x:Math.sin(a),z:Math.cos(a)});if(w.girl.x>-7.4&&w.girl.z>52){out++;break}}
  }
  assert.equal(out,0,'behind the rail in '+out+' walks of 60')
});
check('dogs walk round each other nose first',()=>{
  let wrong=0,time=0;
  for(const id of ['puf','graf','vjuga','baton'])for(let round=0;round<4;round++){
    const w=company(round,{x:-20,z:44.8}),a=w.guests.find(id);if(!beside(w,a)||!greet(w,a))continue;let p={x:a.x,z:a.z},q={x:w.dog.x,z:w.dog.z},on=false;
    play(w,11,still,()=>{
      if(w.log.some(e=>e.n==='nose'))on=true;
      if(on&&w.busy())for(const [c,o] of [[a,p],[w.dog,q]]){const v=far(c,o)/dt;if(v>.5){time+=dt;if(Math.abs(turn(c.heading,Math.atan2(c.x-o.x,c.z-o.z)))>1.3)wrong+=dt}}
      p={x:a.x,z:a.z};q={x:w.dog.x,z:w.dog.z}
    })
  }
  assert(time>8,'no circles seen');assert(wrong/time<.25,'backwards '+Math.round(100*wrong/time)+'% of the time')
});
check('neighbours neither shiver nor spin, and keep out of their people\'s legs',()=>{
  let shaking=0,seconds=0,legs=0,fast=0,places={puf:[-24.7,12],bonya:[-10,47.7],graf:[-17,57],vjuga:[-18,61.8]};
  for(const id in places)for(let round=0;round<4;round++){
    const w=company(round,{x:places[id][0]+random()*2-1,z:places[id][1]}),a=w.guests.find(id),m=a.master;
    let h=a.heading,mh=m.heading,last=0,flips=0,clock=0;
    play(w,75,still,()=>{
      const v=turn(h,a.heading)/dt,s=Math.sign(v);if(Math.abs(v)>1.5&&s!==last){last=s;flips++}
      fast=Math.max(fast,Math.abs(turn(mh,m.heading))/dt);h=a.heading;mh=m.heading;if(along(a,m)<.15)legs+=dt;
      if((clock+=dt)>=1){seconds++;if(flips>3)shaking++;flips=clock=0}
    })
  }
  assert(shaking/seconds<.01,'shivers '+(100*shaking/seconds).toFixed(1)+'% of the time');
  assert(legs/seconds<.012,'in the legs '+(100*legs/seconds).toFixed(1)+'% of the time');
  assert(fast<4.2,'a person spins at '+fast.toFixed(1)+' rad/s')
});
check('people wait a little and then walk round the girl',()=>{
  for(const [id,x,z] of [['puf',-26.5,10],['bonya',-10,46.3],['vjuga',-18,63.2]])for(let round=0;round<3;round++){
    const w=company(round,{x,z}),m=w.guests.find(id).master;let px=m.x,pz=m.z,quiet=0,worst=0;
    play(w,120,still,()=>{if(Math.hypot(m.x-px,m.z-pz)>.3){px=m.x;pz=m.z;quiet=0}else quiet+=dt;if(far(m,w.girl)<2)worst=Math.max(worst,quiet)});
    assert(worst<25,id+' stood before her for '+worst.toFixed(0)+' s')
  }
});
check('Baton is never stuck at his bench',()=>{
  let worst=0,slip=0;
  for(let round=0;round<14;round++){
    const w=company(round,{x:-16.5,z:55}),a=w.guests.find('baton');let px=a.x,pz=a.z,quiet=0,ox=a.x,oz=a.z;
    for(let i=0;i<30*150;i++){
      if(i%120===0&&i<30*90){const q={x:-14.4+random()*5-2.5,z:54.6+random()*5-2.5};if(nav.valid(q.x,q.z,.3))w.send(q)}
      w.tick(dt,still);if(Math.hypot(a.x-px,a.z-pz)>.25){px=a.x;pz=a.z;quiet=0}else quiet+=dt;worst=Math.max(worst,quiet);
      if(a.speed>.5&&Math.hypot(a.x-ox,a.z-oz)<.002)slip+=dt;ox=a.x;oz=a.z
    }
  }
  assert(worst<55,'in one place for '+worst.toFixed(0)+' s');assert(slip/14<2,'runs on the spot '+(slip/14).toFixed(1)+' s a walk')
});
check('nothing stands between the lens and two noses',()=>{
  let bench=0,trunk=0,shots=0;
  for(const id of ['borya','snezhok'])for(let round=0;round<(id==='borya'?70:30);round++){
    const w=company(round,{x:-20,z:50}),a=w.guests.find(id),p=a.ground||a;if(!beside(w,p,3+random())||!greet(w,a))continue;
    let s=null;const yaw=Math.PI-Math.atan2(p.x-w.girl.x,p.z-w.girl.z);for(let t=0;t<9&&!(s=w.guests.shot(yaw));t+=dt)w.tick(dt,still);if(!s)continue;
    shots++;const cx=s.x-Math.sin(s.yaw)*s.far,cz=s.z+Math.cos(s.yaw)*s.far;
    for(const q of [p,w.dog]){
      // The back of the bench is .93 m high, the lens hangs at 1.5.
      const k=(61.03-q.z)/(cz-q.z),x=q.x+(cx-q.x)*k;if(id==='borya'&&k>0&&k<1&&x>-21.25&&x<-19.55&&.45+1.07*k<.93)bench++;
      const l=Math.hypot(q.x-cx,q.z-cz),ux=(q.x-cx)/l,uz=(q.z-cz)/l;
      for(const c of L.front.trees){const f=(c.x-cx)*ux+(c.z-cz)*uz;if(f>.3&&f<l&&Math.abs((c.x-cx)*uz-(c.z-cz)*ux)<c.r+.16)trunk++}
    }
  }
  assert(shots>60,'only '+shots+' shots');assert.equal(bench+trunk,0,'the bench is in the way '+bench+' times, a trunk '+trunk)
});
check('barking at shy Bonya ends the scene, the buttons come back',()=>{
  for(const every of [1,1.6,3]){
    const w=company(3,{x:-12,z:48.6}),b=w.guests.find('bonya');assert(beside(w,b)&&greet(w,b),'no meeting');
    let t=0,next=every;for(;t<60&&w.busy();t+=dt){if(t>next){next+=every;w.guests.hear()}w.tick(dt,still)}
    assert(t<25,'still busy after '+t.toFixed(0)+' s, a bark every '+every+' s');assert(w.girl.crouch<.05&&w.dog.sit<.05,'left crouching')
  }
});
check('a tap at the feet of a neighbour does not make her run for ever',()=>{
  let worst=0;
  for(const id of ['puf','bonya','graf','vjuga'])for(let round=0;round<14;round++){
    const w=company(round,{x:-20,z:44.8}),m=w.guests.find(id).master;if(!beside(w,m,2.6))continue;play(w,random()*9);
    const a=random()*7,k=random()*.5;w.send({x:m.x+Math.sin(a)*k,z:m.z+Math.cos(a)*k});let t=0;for(;t<30&&w.ordered();t+=dt)w.tick(dt,still);worst=Math.max(worst,t)
  }
  assert(worst<9,'ran for '+worst.toFixed(0)+' s')
});
check('while Baton waits to be caught the others are not dumb, and he does not wait for ever',()=>{
  const w=company(5,{x:-16.6,z:54.6}),b=w.guests.find('baton');beside(w,b);greet(w,b);for(let t=0;t<12&&!w.guests.playing();t+=dt)w.tick(dt,still);
  assert.equal(w.guests.playing(),'baton');const g=w.guests.find('graf');beside(w,g,1.7);
  let o=null;for(let t=0;t<6&&!(o&&o.at===g);t+=dt){w.tick(dt,still);o=w.action()}
  assert(o&&o.at===g,'no button next to Graf');
  Object.assign(w.girl,{x:-20.4,z:55});Object.assign(w.dog,{x:-20.9,z:55});let t=0;for(;t<90&&w.guests.playing();t+=dt)w.tick(dt,still);
  assert(t<60,'the chase never ends');
  // Called back on his way home he does not fly.
  let top=0,p={x:b.x,z:b.z};b.joy=0;b.known=true;w.guests.greeted.add('baton');beside(w,b,1.6);
  for(let i=0;i<30*20;i++){const q=w.action();if(q&&q.id==='again'&&q.at===b)w.use();w.tick(dt,still);top=Math.max(top,far(b,p)/dt);p={x:b.x,z:b.z}}
  assert(top<6.6,'he runs at '+top.toFixed(1)+' m/s')
});
check('a cat in the air lands before it is frightened again',()=>{
  let worst=0;
  for(const id of ['dymka','musya'])for(let round=0;round<16;round++){
    const w=company(round,{x:-26,z:8}),c=w.guests.find(id);if(!beside(w,c.ground,2))continue;let next=1,y=0,hang=0;
    for(let t=0;t<50;t+=dt){if(t>next){next=t+.7+random()*10;w.guests.hear()}w.tick(dt,still);if(c.leap>.02&&c.y===y)hang+=dt;else hang=0;y=c.y;worst=Math.max(worst,hang)}
  }
  assert(worst<.6,'hung in the air for '+worst.toFixed(1)+' s')
});
check('a cat on a stroll along the roof still answers',()=>{
  for(const id of ['ryzhik','snezhok']){
    let none=0,run=0;
    for(let round=0;round<4;round++){
      const w=company(round,{x:-20,z:50}),c=w.guests.find(id);if(!beside(w,c.ground,1.6))continue;
      play(w,120,still,()=>{if(w.guests.offers(w.girl).some(o=>o.at===c.ground))run=0;else run+=dt;none=Math.max(none,run)})
    }
    assert(none<1,id+' has no button for '+none.toFixed(0)+' s')
  }
});
check('the picture of a cat on a roof is wide enough for its leap',()=>{
  const w=company(2,{x:-19,z:50}),c=w.guests.find('ryzhik');assert(beside(w,c.ground)&&greet(w,c));let wide=0,down=9;
  for(let t=0;t<14&&w.busy();t+=dt){w.tick(dt,still);const s=w.guests.shot(0);if(s){if(c.y>1)wide=Math.max(wide,s.far);else if(c.place==='ground')down=s.far}}
  assert(wide>3.8,'only '+wide.toFixed(1)+' m');assert(down<3.2,'does not come closer')
});
check('pulling the stick Lili does not back into sleeping Borya',()=>{
  let near=9,seen=0;
  for(let round=0;round<10;round++){
    const w=company(round,{x:-19,z:58}),g=w.guests.find('graf'),b=w.guests.find('borya');
    Object.assign(g.master,{x:-19.4,z:56.4});Object.assign(g,{x:-19.6,z:57.4,known:true,joy:0,hold:1});w.guests.greeted.add('graf');
    Object.assign(w.girl,{x:-20.9,z:58.2});Object.assign(w.dog,{x:-20.4,z:58.4});w.tick(dt,still);
    const o=w.guests.offers(w.girl).find(o=>o.at===g&&o.scene);if(!o||!w.play('guest',o.scene))continue;
    play(w,14,still,()=>{if(w.guests.pulling()){seen++;near=Math.min(near,along(b,w.dog),along(b,{x:w.dog.x-Math.sin(w.dog.heading)*.36,z:w.dog.z-Math.cos(w.dog.heading)*.36}))}if(w.action()&&w.action().id==='pull'&&random()<.05)w.use()})
  }
  assert(seen,'nobody pulled');assert(near>.7,near.toFixed(2)+' m from Borya')
});
if(failed.length){console.error('FAILED '+failed.length);process.exitCode=1}else console.log('PASS · 26 old faults stay away');
