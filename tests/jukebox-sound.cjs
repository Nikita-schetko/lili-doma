// The toy speaker in real browsers, faster than the clock: every style sounds, none is much louder than another, nothing clips.
//   node tests/jukebox-sound.cjs        no server needed. OUT=/folder keeps the wav files, for ears.
const assert=require('node:assert/strict'),path=require('node:path'),{writeFileSync,mkdirSync}=require('node:fs');
const {build}=require('esbuild'),browsers=require('./browser.cjs'),root=path.join(__dirname,'..');
(async()=>{
  const folk={bpm:104,m:2,g:2,key:'Am',c:'Am Dm,E Am',p:{A:{t:'EEEE|D2CC|B,2A,2|EEGE|DDCC|B,2A,2'},B:{t:'B,3C|D2CC|B,2A,2',c:'E Dm,E Am'}},f:'ABBABBA'};
  // The same tune slow and in long notes, so that the held sounds are heard as well.
  const slow={bpm:76,g:1,key:'Am',c:'Am Dm E Am',p:{A:{t:'E4|D2C2|B,4|A,4'}},f:'AAA'};
  const js=(await build({absWorkingDir:root,stdin:{contents:"export * from './src/jukebox.js';export * from './src/jukebox-sound.js'",resolveDir:root},bundle:true,write:false,format:'iife',globalName:'JB',target:'safari11',loader:{'.ulaw':'binary'}})).outputFiles[0].text;
  for(const name of ['chromium','webkit']){
    const browser=await browsers[name].launch(),page=await browser.newPage();
    try{
      await page.addScriptTag({content:js});const all=[];
      for(const [title,song] of [['folk',folk],['slow',slow]])for(const style of ['box','chip','party','paws']){
        const r=await page.evaluate(async([song,style,keep])=>{
          const s=JB.arrange(song,style),Off=window.OfflineAudioContext||window.webkitOfflineAudioContext,c=new Off(1,Math.ceil((s.length+.2)*44100),44100),box=JB.makeJukebox({context:c,clock:null,ahead:1e9});
          box.volume(1);box.songs([song]);const begun=performance.now();box.start(0,style,0);const bake=performance.now()-begun;
          const b=await new Promise((ok,no)=>{c.oncomplete=e=>ok(e.renderedBuffer);const p=c.startRendering();if(p&&p.catch)p.catch(no)}),x=b.getChannelData(0);
          // A small ear: it hears little below 150 Hz, as a tablet does.
          let peak=0,y=0,l=0,e=0,step=0;for(let i=0;i<x.length;i++){y=.979*(y+x[i]-l);step=Math.max(step,Math.abs(x[i]-l));l=x[i];peak=Math.max(peak,Math.abs(l));e+=y*y}
          let wav='';if(keep){const q=new Int16Array(x.length);for(let i=0;i<x.length;i++)q[i]=x[i]*32767;const u=new Uint8Array(q.buffer);for(let i=0;i<u.length;i+=32768)wav+=String.fromCharCode.apply(null,u.subarray(i,i+32768));wav=btoa(wav)}
          return {peak,step,bake,db:10*Math.log10(e/x.length),wav}
        },[song,style,!!process.env.OUT]);
        if(process.env.OUT){const d=Buffer.from(r.wav,'base64'),h=Buffer.alloc(44);h.write('RIFF');h.writeUInt32LE(36+d.length,4);h.write('WAVEfmt ',8);h.writeUInt32LE(16,16);h.writeUInt16LE(1,20);h.writeUInt16LE(1,22);h.writeUInt32LE(44100,24);h.writeUInt32LE(88200,28);h.writeUInt16LE(2,32);h.writeUInt16LE(16,34);h.write('data',36);h.writeUInt32LE(d.length,40);mkdirSync(process.env.OUT,{recursive:true});writeFileSync(path.join(process.env.OUT,`${name}-${title}-${style}.wav`),Buffer.concat([h,d]))}
        console.log(`${name} ${title} ${style}: ${r.db.toFixed(1)} dB, peak ${r.peak.toFixed(2)}, steepest ${r.step.toFixed(2)}, ready in ${r.bake.toFixed(0)} ms`);
        assert.ok(r.peak>.15&&r.peak<.97,'too quiet or clipped');all.push(r.db)
      }
      assert.ok(Math.max(...all)-Math.min(...all)<6,name+': the styles differ in loudness by '+(Math.max(...all)-Math.min(...all)).toFixed(1)+' dB')
    }finally{await browser.close()}
  }
  console.log('The speaker sounds in both browsers, evenly')
})().catch(e=>{console.error(e);process.exit(1)});
