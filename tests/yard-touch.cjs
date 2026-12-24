// Pranks are real touch: the tongue is on the cheek, the paw in the hand, the arms round
// the neck. Every film of every pair is stepped through by hand and measured on the models.
// npm run debug && npm start, then node tests/yard-touch.cjs   (SEASON=winter, LIST=lick,hug)
const assert=require('node:assert/strict');
const {chromium,webkit}=require('./browser.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',season=process.env.SEASON||'summer',only=process.env.LIST?process.env.LIST.split(','):null;
const home=Array.from({length:32},()=>'0123456789abcdef'[Math.floor(Math.random()*16)]).join('');
// Which part of the one must meet which part of the other, how near in metres, in which seconds of the film.
const meets={
  lick:[['tongue',['cheek','brow','nose','crown'],.055,.6,2.5]],sniff:[['nose',['nose','palm'],.075,.3,1.4]],tail:[['hands',['tail'],.12,.7,2.3]],
  hug:[['palm',['nape','neck','back'],.2,.9,3]],belly:[['palm',['belly'],.09,1,3.4]],
};
const films=[];
for(const a of ['girl','dog','cat','red'])for(const b of ['girl','dog','cat','red'])if(a!==b){
  const cat=h=>h==='cat'||h==='red';
  for(const k of ['sniff','lick','five','clap','boo','bow','shake','tail','hug','belly','rub','carry','ball','splat']){
    if(a==='girl'&&['sniff','lick','shake','tail','rub'].includes(k)||a!=='girl'&&['hug','belly'].includes(k)||k==='shake'&&a!=='dog'||k==='tail'&&!(cat(a)&&b==='dog')||k==='rub'&&!cat(a)||k==='carry'&&!(a==='girl'&&cat(b)||cat(a)&&b==='girl')||k==='hug'&&b!=='dog')continue;
    if(!only||only.includes(k))films.push([k,a,b])
  }
}
// Films of the games: found again after hide-and-seek, on the grass or on stone.
for(const k of ['tumble','kneel'])if(!only||only.includes(k))films.push([k,'dog','girl']);
(async()=>{
  const browser=await(process.env.ENGINE==='webkit'?webkit.launch():chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})),errors=[];
  try{
    const c=await browser.newContext({viewport:{width:480,height:360},isMobile:true,hasTouch:true}),p=await c.newPage();
    await p.addInitScript(m=>{Date.prototype.getMonth=()=>m;const r=requestAnimationFrame.bind(window);window.requestAnimationFrame=f=>window.stopped?0:r(f)},season==='winter'?11:6);
    p.on('pageerror',e=>errors.push(e.stack||e.message));p.setDefaultTimeout(20000);await p.goto(base+'#yard='+home);
    await p.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);
    await p.fill('#lobby-name','Тест');await p.tap('#lobby-ask .lobby-yellow');await p.waitForFunction(()=>document.querySelectorAll('.lobby-seat')[1].dataset.state==='free');
    await p.locator('#lobby-seats .lobby-seat').nth(1).tap();
    await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.debug()&&liliTest.outing.debug().walk.antics);
    // The second cat is only there when somebody plays him: another page, which stands where it is told.
    const q=await(await browser.newContext({viewport:{width:200,height:160}})).newPage();q.setDefaultTimeout(20000);await q.goto(base+'#yard='+home);
    await q.waitForFunction(()=>window.liliTest&&document.getElementById('loading').hidden);await q.fill('#lobby-name','Два');await q.click('#lobby-ask .lobby-yellow');
    await q.waitForFunction(()=>document.querySelectorAll('.lobby-seat')[3].dataset.state==='free');await q.locator('#lobby-seats .lobby-seat').nth(3).click();
    await q.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.debug()&&liliTest.outing.debug().walk.antics);
    await q.evaluate(()=>{window.at=[1,9.66,Math.PI];setInterval(()=>{Object.assign(liliTest.outing.debug().walk.lead(),{x:at[0],z:at[1],heading:at[2],way:[],goal:null,pace:0,speed:0})},30)});
    const told=async([kind,from,to])=>{const back=kind==='boo'||kind==='tail';await q.evaluate(at=>{window.at=at},to==='red'?[1,9+(back&&kind==='boo'||kind==='shake'?1.05:.66),back?0:Math.PI]:from==='red'?[1,9,0]:[-3.2,11,0]);if(to==='red'||from==='red')await p.waitForTimeout(420)};
    const films2=films.filter(f=>f[1]!=='red'&&f[2]!=='red').concat(films.filter(f=>f[1]==='red'||f[2]==='red')),seen=[];
    for(const film of films2){await told(film);seen.push(...await p.evaluate(async({films,meets})=>{
      window.stopped=true;const o=liliTest.outing,{walk,yard,crew}=o.debug(),all=['girl','dog','cat','red'];
      const kinds=['','sniff','five','clap','lick','tail','shake','boo','hug','belly','heap','ball','splat','bow','brr','rub','carry','drench'];
      const step=()=>o.frame(1/30,{a:0,f:0,yaw:0,drag:false}),spot=(h,part,n)=>{const v=yard.spot(h,part,n);return v?[v.x,v.y,v.z]:null},far=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2]),out=[];
      walk.tom.out=true;Math.random=()=>.99;
      // Carrying him her hands lie on his fur and not inside him: how much of the skin around each
      // palm one can see, and how far the palm is from the fur. A point is inside when a ray from
      // it leaves the coat once more than it enters.
      const onFur=cat=>{
        const girl=yard.scene.getObjectByName('Girl'),root=yard.scene.getObjectByName(cat==='red'?'Ryzhik':'Winter'),v=girl.position.clone(),tri=[],D=[.31,.87,.38];
        root.updateWorldMatrix(true,true);girl.updateWorldMatrix(true,true);
        root.traverse(m=>{
          if(!m.isMesh||!m.geometry.index||m.geometry.index.count<3000)return;
          const P=m.geometry.attributes.position,I=m.geometry.index.array,w=[];for(let i=0;i<P.count;i++)w.push(v.fromBufferAttribute(P,i).applyMatrix4(m.matrixWorld).toArray());
          for(let i=0;i<I.length;i+=3)tri.push([w[I[i]],w[I[i+1]],w[I[i+2]]])
        });
        const sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
        for(const q of tri){q.e=sub(q[1],q[0]);q.g=sub(q[2],q[0]);q.p=cross(D,q.g);q.d=dot(q.e,q.p);q.m=[0,1,2].map(k=>(q[0][k]+q[1][k]+q[2][k])/3)}
        const inside=p=>{let n=0;for(const q of tri){if(Math.abs(q.d)<1e-12)continue;const s=sub(p,q[0]),u=dot(s,q.p)/q.d;if(u<0||u>1)continue;const c=cross(s,q.e),w=dot(D,c)/q.d;if(w<0||u+w>1||dot(q.g,c)/q.d<=0)continue;n+=q.d>0?-1:1}return n!==0};
        const hands=[];girl.traverse(o=>{if(o.isMesh&&o.name==='Forearm')hands.push(o)});
        return hands.map((o,i)=>{
          const palm=spot('girl','palm',i),P=o.geometry.attributes.position;let n=0,seen=0;
          for(let k=0;k<P.count;k+=2){const w=v.fromBufferAttribute(P,k).applyMatrix4(o.matrixWorld).toArray();if(far(w,palm)<.05){n++;if(!inside(w))seen++}}
          return {seen:seen/n,gap:Math.min(...tri.map(q=>far(q.m,palm)))}
        })
      };
      for(const [kind,from,to] of films){
        const A=crew.body(from),B=crew.body(to),put=()=>{let n=0;for(const h of all){const q=crew.body(h),i=h===from?0:h===to?1:2+n++;
          Object.assign(q,{x:i<2?1:-.6-.8*i,z:i===1?9+(/^(boo|shake|tumble|kneel)$/.test(kind)?1.05:.66):i?10.4:9,heading:i===1&&kind!=='boo'&&kind!=='tail'?Math.PI:0,way:[],goal:null,pace:0,speed:0,air:false,y:q.floor||.018})}};
        walk.stop();walk.antics.reset();for(let i=0;i<9;i++){put();step()}
        const res={kind,from,to,near:{},low:9,lowest:'',bad:'',wide:0};
        walk.antics.hear(kinds.indexOf(kind),all.indexOf(from),all.indexOf(to),kind==='shake'?1<<all.indexOf(to):1);
        for(let f=1;f<(kind==='tumble'?250:160)&&(f<6||walk.antics.acting(from)||walk.antics.acting(to));f++){
          step();const t=f/30;
          if(kind==='carry'&&t>=1.4&&t<=3.6&&f%11===0)onFur(from==='girl'?to:from).forEach((q,i)=>{const w=res.fur||(res.fur=[{seen:1,gap:0},{seen:1,gap:0}]);w[i].seen=Math.min(w[i].seen,q.seen);w[i].gap=Math.max(w[i].gap,q.gap)});
          for(const h of [from,to])for(const part of ['nose','crown']){const v=spot(h,part);if(!v)continue;if(!v.every(Number.isFinite))res.bad=h+' '+part;if(v[1]<res.low){res.low=v[1];res.lowest=h+' '+part+' at '+t.toFixed(1)}}
          res.wide=Math.max(res.wide,Math.hypot(A.x-1,A.z-9));
          for(const [mine,his,,a,b] of meets[kind]||[])if(t>=a&&t<=b)for(const n of [0,1])for(const part of his)for(const m of [0,1]){
            const v=spot(from,mine,n),w=v&&spot(to,part,m);if(w){const d=far(v,w);if(!(res.near[mine]<d))res.near[mine]=d}
          }
        }
        res.left=walk.antics.acting(from)||walk.antics.acting(to);out.push(res)
      }
      return out
    },{films:[film],meets}))}
    let wrong=0;
    for(const q of seen){
      const list=[];if(q.bad)list.push('not a number: '+q.bad);if(q.left)list.push('does not end');if(q.low<-.03)list.push(q.lowest+' is '+(-q.low*100).toFixed(0)+' cm under the ground');
      for(const [mine,,most] of meets[q.kind]||[])if(!(q.near[mine]<=most))list.push(mine+' stays '+(q.near[mine]===undefined?'nowhere':(q.near[mine]*100).toFixed(0)+' cm')+' away, '+(most*100).toFixed(0)+' allowed');
      if(q.kind==='carry'&&!q.fur)list.push('her hands were not measured');
      (q.fur||[]).forEach((h,i)=>{const name=i?'left':'right';if(h.seen<.25)list.push('only '+(h.seen*100).toFixed(0)+' % of her '+name+' hand looks out of the fur');if(h.gap>.03)list.push('her '+name+' palm is '+(h.gap*100).toFixed(0)+' cm from the fur')});
      if(list.length){wrong++;console.log(q.kind,q.from+'→'+q.to+':',list.join('; '))}else if(process.env.ALL)console.log(q.kind,q.from+'→'+q.to,JSON.stringify(q.near),q.fur?'hands on the fur '+q.fur.map(h=>(h.seen*100).toFixed(0)+' % '+(h.gap*100).toFixed(1)+' cm').join(', '):'','low',q.low.toFixed(2))
    }
    assert.deepEqual(errors,[]);assert.equal(wrong,0,wrong+' of '+seen.length+' films without real touch');
    console.log('PASS ·',seen.length,'films, tongue on cheek, paw in hand, nobody under the ground,',season)
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)});
