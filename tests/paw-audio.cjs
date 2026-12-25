// Test the release bundle in mobile WebKit, including the actual Web Audio mix.
const {webkit}=require('./browser.cjs'),fs=require('node:fs'),assert=require('node:assert/strict');
const {alone}=require('./menu.cjs');
(async()=>{
 const browser=await webkit.launch();
 try{
  const p=await browser.newPage({viewport:{width:1024,height:768},isMobile:true,hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  await p.addInitScript(()=>{
    const old=HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext=function(type,...a){
      return type==='webgl2'?null:old.call(this,type,...a)
    }
  });
  await p.goto(process.env.BASE||'http://127.0.0.1:4175/');
  const clips=await p.evaluate(async()=>{
    const list=[];
    for(let i=0;i<10;i++){
      const ctx=new OfflineAudioContext(1,3840,24000);
      window.AudioContext=function(){return ctx};
      LiliAudio.unlock();
      if(i===9)LiliAudio.setEnabled(false);
      LiliAudio.play('step',i%8,1,i===8);
      list.push(Array.from((await ctx.startRendering()).getChannelData(0)))
    }
    return list;
  });
  const peak=a=>Math.max(...a.map(Math.abs)),peaks=clips.map(peak);
  for(const a of clips.slice(0,8)){
    assert(peak(a)>.032&&peak(a)<.14);
    assert(peak(a.slice(0,950))>.03);
    assert.equal(peak(a.slice(3000)),0);
  }
  assert.equal(peaks[9],0);
  assert(peaks[8]>0&&peaks[8]<.02);
  console.log('PASS · eight short nail sounds, soft paw and mute',peaks.map(x=>+x.toFixed(3)));
  if(process.argv[2]){
    const data=[];
    [0,2,6,7,1,4,3,5,8,8,8,8,2,4,0,1,3,2,7,5].forEach((id,i)=>{
      data.push(...clips[id].map(v=>v*(i%2?.79:1)));
    });
    const pcm=Buffer.alloc(data.length*2);
    data.forEach((v,i)=>pcm.writeInt16LE(Math.round(v*32767),i*2));
    fs.writeFileSync(process.argv[2],pcm);
  }
  await p.reload();
  await p.evaluate(()=>{
    window.steps=[];
    const play=LiliAudio.play;
    LiliAudio.play=function(name,...a){
      if(name==='step')steps.push({soft:a[2],t:performance.now()});
      return play(name,...a)
    }
  });
  await alone(p,'start');
  await p.keyboard.down('w');
  await p.waitForFunction(()=>steps.some(a=>a.soft)&&steps.some(a=>!a.soft),null,{timeout:4500});
  await p.keyboard.up('w');
  await p.waitForTimeout(250);
  const n=await p.evaluate(()=>steps.length);
  await p.waitForTimeout(350);
  assert.equal(await p.evaluate(()=>steps.length),n);
  assert.deepEqual(errors,[]);
  console.log('PASS · WebGL 1, animated dog crossed the rug edge, stopped and fell silent');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
