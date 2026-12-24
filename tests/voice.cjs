// Capture an exact sequence of bark cues with the game's Web Audio graph.
const {webkit}=require('./browser.cjs'),fs=require('node:fs'),assert=require('node:assert');
(async()=>{
 const browser=await webkit.launch();
 try{
 const p=await browser.newPage();
 await p.goto('http://127.0.0.1:4175/');
 const result=await p.evaluate(async()=>{
  const clips=[];
  for(let i=0;i<4;i++){
    const ctx=new OfflineAudioContext(1,16800,24000);
    window.AudioContext=function(){return ctx};
    LiliAudio.unlock();LiliAudio.play('bark',i);
    const data=(await ctx.startRendering()).getChannelData(0);
    clips.push(Array.from(data));
  }
  return clips;
 });
 const bytes=Buffer.alloc(result.length*16800*2);
 result.forEach((a,i)=>{
  const peak=Math.max(...a.map(Math.abs));
  const starts=a.findIndex(x=>Math.abs(x)>.025)/24;
  console.log(i,peak,starts);
  assert(peak>.075&&peak<.9&&starts<90);
  a.forEach((v,k)=>bytes.writeInt16LE(Math.round(v*32767),(i*16800+k)*2));
 });
 if(process.argv[2])fs.writeFileSync(process.argv[2],bytes);
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
