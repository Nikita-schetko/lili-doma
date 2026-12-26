// What the lens shows, in the real page: nobody is cut by snow, a friend before the glass melts
// away and comes back, no portrait lies on a face, the way to a wish behind the lens, the button
// «Домой». Nothing of it compiles a new program.
// npm run debug && npm start, then node tests/yard-lens.cjs   (SEASON=winter, SIZE=phone, ENGINE=webkit)
const assert=require('node:assert/strict');
const {chromium,webkit}=require('./browser.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',season=process.env.SEASON||'summer',phone=process.env.SIZE==='phone';
(async()=>{
  const browser=await(process.env.ENGINE==='webkit'?webkit.launch():chromium.launch({args:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']})),errors=[];
  try{
    const c=await browser.newContext({viewport:phone?{width:390,height:844}:{width:1024,height:768},isMobile:true,hasTouch:true}),p=await c.newPage();
    // The game's own loop on a clock that the test turns by hand.
    await p.addInitScript(m=>{Date.prototype.getMonth=()=>m;const r=requestAnimationFrame.bind(window),pn=performance.now.bind(performance);let cb=[],vt=0,held=false;
      window.requestAnimationFrame=f=>held?cb.push(f):r(f);window.hold=()=>{held=true;vt=pn();performance.now=()=>vt};
      window.run=sec=>{for(let n=Math.round(sec*30);n--;){vt+=1000/30;const q=cb;cb=[];for(const f of q)f(vt)}}},season==='winter'?0:6);
    p.on('pageerror',e=>errors.push(e.stack||e.message));p.setDefaultTimeout(30000);await p.goto(base+'?yard=1&season='+season);
    await p.waitForFunction(()=>window.liliTest&&document.getElementById('hud').classList.contains('yard')&&!liliTest.outing.busy()&&liliTest.outing.debug()&&liliTest.outing.debug().walk);
    await p.evaluate(()=>{hold();const d=liliTest.outing.debug();window.W=d.walk;window.Y=d.yard;window.C=d.crew;window.V=Y.camera.position.clone();
      window.put=(b,x,z,h)=>Object.assign(b,{x,z,heading:h,y:.018,floor:.018,way:[],goal:null,pace:0,speed:0,air:false});
      window.shown=id=>{const e=document.getElementById(id);return !!e&&!e.hidden&&getComputedStyle(e).display!=='none'};
      window.named=n=>Y.scene.getObjectByName(n)});
    await p.waitForTimeout(60);
    // ---- The first seconds: no bubble while the lens is still flying in
    const first=await p.evaluate(()=>{const out=[];for(let i=0;i<40;i++){run(.1);out.push([Y.arriving(),shown('wish')])}return out});
    assert(!first.some(([a,b])=>a&&b),'a bubble before she is in the picture');assert(first.some(([a,b])=>!a&&b),'and never one afterwards');
    const programs=await p.evaluate(()=>{const r=liliTest.world.renderer;return r?r.info.programs.length:0});

    // ---- A friend right before the lens melts away, and comes back
    const melt=await p.evaluate(()=>{
      const girl=named('Girl');W.swap('dog');put(W.dog,1,9,0);run(.5);const e=Y.camera.position,out={least:1,back:false,half:0};
      for(let i=0;i<30;i++){put(W.dog,1,9,W.dog.heading);const k=.3;put(W.girl,e.x+(W.dog.x-e.x)*k,e.z+(W.dog.z-e.z)*k,0);run(1/30);if(!girl.visible)out.least=0;let a=1;girl.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.transparent&&m.blendAlpha<1&&m.blendAlpha>0)a=m.blendAlpha});if(a<1)out.half++}
      for(let i=0;i<40;i++){put(W.girl,W.dog.x+1.2,W.dog.z+.4,0);run(1/30)}
      out.back=girl.visible;girl.traverse(o=>{for(const m of [].concat(o.material||[]))if(m.blendSrc===211)out.back=false});return out
    });
    assert.equal(melt.least,0,'the girl stays before the lens');assert(melt.half>1,'she goes in one jump');assert(melt.back,'she does not come back whole');

    // ---- A close-up belongs to the two: no portrait with «?» over it
    const pets=await p.evaluate(()=>{
      const out=[];W.swap('girl');const marks=()=>Array.from(document.querySelectorAll('#hud *')).filter(e=>/[?]/.test(e.textContent)&&e.children.length<3&&e.offsetWidth>0&&e.offsetWidth<90&&getComputedStyle(e).visibility!=='hidden').length;
      for(const id of ['puf','graf','musya']){
        W.stop();const a=W.guests.find(id),q=a.kind==='cat'?(a.ground||a):a;let at=null;
        for(let r=1.1;r<2.6&&!at;r+=.3)for(let k=0;k<16&&!at;k++){const h=k*Math.PI/8,z={x:q.x+Math.sin(h)*r,z:q.z+Math.cos(h)*r};if(W.nav.valid(z.x,z.z,.35))at=z}
        put(W.girl,at.x,at.z,Math.atan2(q.x-at.x,q.z-at.z));put(W.dog,at.x+.7,at.z,0);run(1);const before=marks();W.use();let most=0,film=0;
        for(let i=0;i<24;i++){run(.15);if(W.act==='guest'){film++;most=Math.max(most,marks())}}
        out.push([id,before,film,most])
      }
      W.stop();return out
    });
    assert(pets.some(q=>q[2]>5),'no film at all '+JSON.stringify(pets));for(const q of pets)assert.equal(q[3],0,'a portrait lies over the film with '+q[0]+' '+JSON.stringify(pets));

    // ---- The wish lies behind the lens: a bow round her, and an arrow at that side
    for(const who of ['dog','girl']){
      const way=await p.evaluate(who=>{
        W.stop();if(W.who!==who)W.swap(who);const l=W.lead(),o=l===W.girl?W.dog:W.girl,out=[],wish=W.wish;
        // Any wish with a place of its own.
        W.wish=()=>({id:'test',icon:'paw',at:{x:-3,z:15},say:''});
        // She may begin a little film of her own meanwhile, that has the lens for itself: once more.
        for(const off of [0,Math.PI-.5,Math.PI+.5])for(let n=0,film=true;film&&n<6;n++){
          W.stop();W.antics.reset();put(l,-3,4,off);put(o,-3+1.2*Math.cos(off),4-1.2*Math.sin(off),off);Y.aim(off);document.getElementById('wish').click();film=false;
          for(let i=0;i<12;i++){run(.1);if(W.busy()||W.antics.acting('girl')||W.antics.acting('dog'))film=true}
          if(film&&n<5)continue;
          // How far behind the lens' back is it really? The lens may have stepped aside for a post.
          const a=named('Turn round'),v=V.setFromMatrixPosition(a.matrixWorld).project(Y.camera),t=named('Trail'),e=Y.camera.position,back=Math.atan2(e.x-l.x,e.z-l.z);
          out.push({off,n,back,shown:a.visible,x:a.visible?v.x:0,dots:t.visible?t.count:0})
        }
        W.wish=wish;return out
      },who);
      assert(!way[0].shown,who+': an arrow although the wish is ahead');assert(way.some(q=>q.shown),who+': nothing says «turn round» '+JSON.stringify(way));
      for(const q of way.slice(1)){if(Math.abs(q.back)<1)assert(q.shown,who+': nothing says «turn round» '+JSON.stringify(way));if(q.shown){assert(Math.abs(q.x)>.5&&Math.abs(q.x)<.98,'the arrow is not at the edge '+q.x);assert(q.x*q.back>0||Math.abs(q.back)<.75,who+': the arrow shows the wrong side '+JSON.stringify(way))}}
      if(who==='girl')assert(way.every(q=>q.dots>2),'no trail '+JSON.stringify(way))
    }

    // ---- «Домой»: cream, before the door only
    const door=await p.evaluate(()=>{
      W.stop();const at=W.games.find('door').things().filter(q=>q.y<1)[0],l=W.lead(),o=l===W.girl?W.dog:W.girl,b=document.getElementById('yard-act'),out={};run(8);
      // Whoever stands keeps the word on the button for a second and a half, see `lit` in walk.js.
      const look=to=>{put(l,at.x+2.1,at.z,0);l.heading=Math.atan2(at.x-l.x,at.z-l.z)+to;put(o,at.x+5,at.z+2,0);run(2);return shown('yard-act')&&/Домой/.test(b.textContent)};
      out.away=look(Math.PI);out.at=look(0);const s=getComputedStyle(b);out.image=s.backgroundImage;out.cls=b.className;out.w=b.offsetHeight;return out
    });
    assert(!door.away,'asked home with her back to the door');assert(door.at,'not asked before the door');assert(/way/.test(door.cls)&&/255, 253, 246/.test(door.image),'the way home looks like a game: '+door.image);assert(door.w>=44);

    // ---- Winter: the banks beside the paths give way, nobody lies cut in two
    if(season==='winter'){
      const snow=await p.evaluate(()=>{
        const out=[];W.stop();if(W.who!=='girl')W.swap('girl');
        // The highest places of the banks all over the yard.
        const tops=[];for(let x=-33;x<17;x+=.25)for(let z=-30;z<40;z+=.25){const h=Y.snow.at(x,z);if(h>.1&&W.nav.valid(x,z,.3))tops.push([h,x,z])}
        tops.sort((a,b)=>b[0]-a[0]);const pick=tops.filter((q,i)=>i%Math.ceil(tops.length/14)===0);
        for(const [h,x,z] of pick){
          put(W.girl,x,z,0);put(W.dog,x+.2,z+.8,Math.PI);Y.aim(0);run(.25);const under=a=>Math.max(0,Y.snow.at(a.x,a.z));
          let worst=0;for(const h of ['girl','dog'])for(const part of ['knee','palm','chest','back','belly','tail','crown','nose'])for(const n of [0,1]){const v=Y.spot(h,part,n);if(v&&v.y<.3)worst=Math.max(worst,Y.snow.at(v.x,v.z)-v.y)}
          out.push([h,under(W.girl),under(W.dog),worst])
        }
        return {tops:tops.length,out}
      });
      assert(snow.tops>200,'hardly a bank '+snow.tops);for(const [h,a,b,c] of snow.out){assert(h>.1&&a<.03&&b<.03,'she stands in the snow up to '+Math.max(a,b).toFixed(2));assert(c<.02,'snow cuts a body by '+c.toFixed(2))}
      // She lies on her back in the middle of a bank: head, back, hands and feet on the snow.
      const lies=await p.evaluate(()=>{
        const tops=[];for(let x=-33;x<17;x+=.3)for(let z=-20;z<30;z+=.3){const h=Y.snow.at(x,z);if(h>.13&&W.nav.valid(x,z,.3)&&W.nav.valid(x,z+.9,.3)&&W.nav.valid(x,z-.9,.3))tops.push([h,x,z])}
        const out=[];for(let i=0;i<3;i++){const [h,x,z]=tops[Math.floor(tops.length*(i+.5)/3)];W.stop();W.antics.reset();put(W.girl,x,z,0);put(W.dog,x,z+.75,Math.PI);run(.1);put(W.girl,x,z,0);put(W.dog,x,z+.75,Math.PI);W.antics.hear(31,1,0,1);let deep=0,low=9,n=0;
          for(let k=0;k<24;k++){run(.12);if(k<14)continue;for(const part of ['knee','palm','chest','neck','crown','shoulder'])for(const m of [0,1]){const v=Y.spot('girl',part,m);if(v){n++;deep=Math.max(deep,Y.snow.at(v.x,v.z)-v.y);if(part==='chest')low=Math.min(low,v.y)}}}
          out.push([h,deep,low,n])}
        W.antics.reset();return out
      });
      for(const [h,deep,low,n] of lies){assert(n>40);assert(deep<.02,'she lies cut by the snow, '+deep.toFixed(2)+' of '+h.toFixed(2));assert(low>.05,'her back is in the ground '+low.toFixed(2))}
    }
    const more=await p.evaluate(()=>{const r=liliTest.world.renderer;return r?r.info.programs.length:0});
    if(process.env.SHOTS)await p.screenshot({path:process.env.SHOTS+'/yard-lens-'+season+'.png'});
    assert.deepEqual(errors,[]);console.log('PASS · the lens, '+season+(phone?', phone':'')+': '+pets.map(q=>q[0]+' '+q[2]).join(', ')+', programs '+programs+' -> '+more)
  }finally{await Promise.race([browser.close(),new Promise(r=>setTimeout(r,3000))])}
  process.exit(0)
})().catch(e=>{console.error(e);process.exit(1)});
