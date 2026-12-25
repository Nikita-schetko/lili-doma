// Opens the yard like a child would and looks at it. BASE, SEASON, SHOTS and
// ENGINE=webkit are optional. Needs a debug build for the staged views.
const {chromium,webkit}=require('./browser.cjs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
const base=process.env.BASE||'http://127.0.0.1:4175/',season=process.env.SEASON||'summer',shots=process.env.SHOTS;
const kind=process.env.ENGINE==='webkit'?webkit:chromium;
const only=(process.env.ONLY||'').split(',').filter(Boolean);
(async()=>{
  const browser=await kind.launch(kind===chromium?{args:process.env.SOFT?['--enable-unsafe-swiftshader','--use-angle=swiftshader']:['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']}:{});
  const errors=[];
  try{
    const portrait=process.env.PORTRAIT;
    const p=await browser.newPage({viewport:portrait?{width:390,height:844}:{width:1024,height:768},deviceScaleFactor:1,isMobile:true,hasTouch:true});
    p.on('pageerror',e=>errors.push(e.stack||e.message));
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    p.setDefaultTimeout(30000);
    await p.goto(base+'?season='+season+(process.env.QUERY||''));
    await p.waitForFunction(()=>document.getElementById('loading').hidden);
    const shot=async name=>{if(shots)await p.screenshot({path:shots+'/'+season[0]+(portrait?'p':'')+'-'+name+'.jpg',type:'jpeg',quality:88})};
    if(!only.length)await shot('cover');
    await alone(p,'yard-start');
    await p.waitForFunction(()=>document.getElementById('hud').classList.contains('yard')&&!document.getElementById('yard-fade').classList.contains('on'));
    assert(await p.isVisible('#chores'));assert(!await p.isVisible('#counter'));
    const staged=await p.evaluate(()=>Boolean(window.liliTest));
    if(staged){
      const views={
        porch:{girl:[-9.6,-10.2],dog:[-8.8,-9.7],yaw:Math.PI/2},
        home:{girl:[-7.2,-9.6],dog:[-7.9,-10.2],yaw:-Math.PI/2,tilt:-.25},
        facade:{girl:[8.6,3.4],dog:[7.8,4.2],yaw:-2.02,tilt:-.34},
        play:{girl:[2.8,-12.2],dog:[3.4,-13],yaw:1.45},
        sport:{girl:[3.1,.8],dog:[3.4,1.8],yaw:1.75},
        tree:{girl:[-5.8,12.6],dog:[-5,13.4],yaw:2.1,lights:3},
        water:{girl:[-15.2,-19.6],dog:[-14.6,-19],yaw:-2.35},
        meadow:{girl:[-8.2,-23.2],dog:[-9.2,-23.8],yaw:-1.05},
        court:{girl:[2.2,-21.4],dog:[3,-21.7],yaw:.5},
        booth:{girl:[3.1,7.4],dog:[3.4,8.4],yaw:2.3},
        drive:{girl:[-6.1,24.6],dog:[-5.4,23.6],yaw:0},
        // The street side.
        gate:{girl:[-10.4,28.4],dog:[-9.8,27.4],yaw:Math.PI},
        arch:{girl:[-10.5,36.2],dog:[-10,37],yaw:Math.PI},
        front:{girl:[-11,43.2],dog:[-10.2,43.8],yaw:-2.5},
        glade:{girl:[-16.4,49.6],dog:[-15.6,50.4],yaw:-2.75},
        lime:{girl:[-20.6,55.4],dog:[-21.3,56],yaw:-2.2},
        shelter:{girl:[-20.6,49.2],dog:[-21.2,50.2],yaw:-2.05},
        lane:{girl:[-26.4,34],dog:[-25.9,33],yaw:0},
        cars:{girl:[-26.2,8.4],dog:[-26.7,7.4],yaw:-.35},
        corner:{girl:[-26.4,-17.6],dog:[-25.8,-16.6],yaw:Math.PI},
        south:{girl:[8.4,46.3],dog:[7.4,46.1],yaw:-1.45},
        street:{girl:[-20,64.6],dog:[-19,64.4],yaw:2.9}
      };
      for(const [name,v] of Object.entries(views)){
        if(only.length&&!only.includes(name))continue;
        const info=await p.evaluate(v=>{
          const t=liliTest.outing,d=t.debug(),w=d.walk,y=d.yard;
          Object.assign(w.girl,{x:v.girl[0],z:v.girl[1],heading:Math.PI-v.yaw});Object.assign(w.dog,{x:v.dog[0],z:v.dog[1],heading:Math.PI-v.yaw+.5});
          y.view.yaw=v.yaw;y.view.heading=w.girl.heading;y.view.tilt=v.tilt||0;y.follow.reset();y.skipIntro&&y.skipIntro();
          if(v.lights)y.greenery.tree.setLights(v.lights);
          for(let i=0;i<24;i++)t.frame(1/30,{a:0,f:0,yaw:0,drag:true});
          y.view.yaw=v.yaw;t.frame(1/30,{a:0,f:0,yaw:0,drag:true});
          const r=liliTest.world.renderer.info.render;
          return {calls:r.calls,triangles:r.triangles,room:document.getElementById('room').textContent}
        },v);
        await shot(name);console.log(season,name,JSON.stringify(info))
      }
    }else await shot('yard');
    assert.deepEqual(errors,[]);
    console.log('PASS · yard opens, '+season)
  }catch(e){console.error(errors.slice(0,5).join('\n'));throw e}
  finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
