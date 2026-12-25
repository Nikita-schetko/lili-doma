// The songs of the toy speaker without a browser: the notation, the four arrangements, the instruments, and the clock on a made-up WebAudio.
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {fileURLToPath} from 'node:url';
import {STYLES,VOICES,BAND,line,chord,harmony,strokes,parse,check,arrange} from '../src/jukebox.js';

// «Во поле берёза стояла», a folk song that belongs to nobody.
export const folk={bpm:104,m:2,g:2,key:'Am',c:'Am Dm,E Am',p:{A:{t:'EEEE|D2CC|B,2A,2|EEGE|DDCC|B,2A,2'},B:{t:'B,3C|D2CC|B,2A,2',c:'E Dm,E Am'}},f:'ABBABBA'};

// Notes.
{
  assert.deepEqual(line('C2^F,_b/z2c\'3').notes.map(n=>[n.at,n.len,n.p]),[[0,2,60],[2,1,54],[3,.5,82],[5.5,3,84]]);
  assert.deepEqual(line('C3-|C2z3',4).notes,[{at:0,len:5,p:60}],'a tie makes one note');assert.equal(line('C3-|C2z3',4).wrong.length,2,'short bars are told');
  const up=line('[E2F2]G4|A4',4);assert.equal(up.up,4);assert.deepEqual(up.notes.map(n=>n.at),[-4,-2,0,4]);assert.equal(up.wrong.length,0);
  assert.equal(line('(C2E2)3|',12).notes.length,6);assert.ok(line('C2 H2').wrong.length);assert.equal(line('C3/2').notes[0].len,1.5);
}
// Chords and drums.
{
  assert.deepEqual(chord('F#m7').tones,[6,9,1,4]);assert.equal(chord('C/G').low,7);assert.equal(chord('Bb').root,10);assert.equal(chord('Hm'),null);
  const h=harmony('Am C,,,G % -',4);assert.equal(h.bars.length,4);assert.deepEqual(h.bars[1].map(c=>[c.name,c.at,c.len]),[['C',0,3],['G',3,1]]);assert.equal(h.bars[3][0].tones.length,0);assert.ok(harmony('Q',4).wrong.length);
  assert.deepEqual(strokes('K.s.',4).bars[0],[{at:0,k:'k'},{at:0,k:'h'},{at:2,k:'s'}]);
}
// A whole song: the upbeat takes the end of the part before, a loop fills its part, a part may climb.
{
  const s=parse({bpm:100,c:'C G',b:'C,8G,8',p:{A:{t:'[G2]c8z8|d16'},B:{t:'e16|(e4)4',c:'Am'}},f:'AAB+2'});
  assert.deepEqual(s.wrong,[]);assert.equal(s.lead,.5);assert.equal(s.beats,24.5);assert.deepEqual(s.parts.map(p=>p.at),[.5,8.5,16.5]);
  const d=s.melody.filter(n=>n.p===74&&n.at<8);assert.equal(d[0].at+d[0].len,8,'the long note makes room for the upbeat');
  assert.equal(s.melody[s.melody.length-1].p,78);assert.equal(s.chords[s.chords.length-1].root,11);assert.equal(s.bass.filter(n=>n.at<8.5).length,4);
  assert.ok(check({bpm:10,p:{A:{t:'C3'}},f:'AX'}).wrong.length>=3);assert.deepEqual(check(folk).wrong,[]);assert.ok(check(folk).bytes<220);
}
// Every style: in time, in range, never too many voices, the melody complete, about equally loud, always the same.
const songs=[folk,{bpm:128,key:'Em',c:'Em G D C',r:'e2z2e2z2(e2)4',p:{A:{t:'G4^F2E2z4E4|D8z8|D2D2^F4A4G4|E12z4'},B:{t:'B8A4G4|(G2)8|^F6E2D8|E16',b:'E,4E,,4E,4E,,4'}},f:'ABAB'},
  {bpm:72,m:3,g:2,sw:.6,key:'F',c:'F Bb C7 F',p:{A:{t:'[C]F2A2c2|_B4G2|EGBGEC|F5C'}},f:'AAAAAA'},{bpm:168,c:'CM7 Am7 Dm9 G9',p:{A:{t:'(c)16|(e)16'}},f:'AAAA'}];
songs[3].c='CM7 Am7 Dm7 G9';
for(const song of songs)for(const style of STYLES){
  const a=arrange(song,style),s=parse(song);assert.deepEqual(s.wrong,[]);assert.deepEqual(a,arrange(song,style));
  let last=0;for(const n of a.notes){assert.ok(n.t>=last&&n.d>0&&n.v>0&&n.v<=1&&BAND[n.i],style);last=n.t;if(!BAND[n.i].hit)assert.ok(n.p>=BAND[n.i].lo&&n.p<=BAND[n.i].hi)}
  assert.ok(last<a.length);assert.ok(Math.abs(a.length-s.beats*60/s.bpm-1.6)<.01);assert.ok(a.gain>.25&&a.gain<3);
  const edges=[];for(const n of a.notes){edges.push([n.t,1],[n.t+(BAND[n.i].hit||n.d+BAND[n.i].ring)-.0001,-1])}
  edges.sort((x,y)=>x[0]-y[0]||x[1]-y[1]);let on=0,top=0;for(const [,d] of edges){on+=d;top=Math.max(top,on)}assert.ok(top<=VOICES,style+' plays '+top);
  const singers={box:['tine'],chip:['chip'],party:['lead'],paws:['cat','dog']}[style],own=a.notes.filter(n=>singers.includes(n.i));
  for(const n of s.melody)assert.ok(own.some(x=>(x.p-n.p)%12===0&&Math.abs(x.t-n.at*60/s.bpm)<.35),style+' lost a note');
}

// The instruments and the clock: the module with its recordings, bundled in memory.
const root=fileURLToPath(new URL('..',import.meta.url));
const bundle=await build({absWorkingDir:root,entryPoints:['src/jukebox-sound.js'],bundle:true,write:false,format:'esm',target:'safari11',loader:{'.ulaw':'binary'}});
const code=bundle.outputFiles[0].text;for(const no of ['.flatMap(','.flat(','.at(','.replaceAll(','fromEntries','structuredClone','AudioWorklet'])assert.ok(!code.includes(no),'Safari 11 does not know '+no);
const {makeJukebox,cat,dog,CAT,DOG,GAP}=await import('data:text/javascript;base64,'+Buffer.from(code).toString('base64'));
// How periodic a sound is with the period of its note, and a semitone beside it.
function pitch(a,from,to,p){
  const x=a.subarray(from*24000|0,to*24000|0);let best=[-1,0];
  for(let c=-300;c<=300;c+=10){const lag=24000/(440*2**((p+c/100-69)/12)),i=Math.floor(lag),f=lag-i;let s=0,e=0,g=0;for(let n=0;n+i+1<x.length;n++){const y=x[n+i]*(1-f)+x[n+i+1]*f;s+=x[n]*y;e+=x[n]*x[n];g+=y*y}const r=s/Math.sqrt(e*g);if(r>best[0])best=[r,c]}
  return best
}
{
  const c=cat();for(const [a,b] of [[.06,.16],[.2,.3],[.3,.42]]){const [r,off]=pitch(c,a,b,CAT);assert.ok(r>.9&&Math.abs(off)<=20,`the cat is ${off} cents off at ${a}, ${r.toFixed(2)}`)}
  for(const p of [58,DOG,68]){const [r,off]=pitch(dog(p),.07,.2,69+12*Math.log2(dog(p).hz/440));assert.ok(r>.75&&Math.abs(off)<=20,`the dog is ${off} cents off, ${r.toFixed(2)}`)}
  // Held notes go round without a seam: the step from the end of the loop to its beginning is like any other.
  for(const y of [c,dog(58,true),dog(68,true)]){const a=Math.round(y.loop[0]*24000),b=Math.round(y.loop[1]*24000);let step=0;for(let i=a+1;i<b;i++)step=Math.max(step,Math.abs(y[i]-y[i-1]));assert.ok(b-a>3000&&Math.abs(y[a]-y[b-1])<=step,'a click in a held note')}
}
// A made-up AudioContext that only keeps the books.
function stage(){
  const born=[],param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},setTargetAtTime(v,t){assert.ok(isFinite(v)&&isFinite(t)&&t>=0)},cancelScheduledValues(){}});
  const node=()=>({connect(){},disconnect(){},gain:param(),frequency:param(),detune:param(),Q:param(),playbackRate:param(),threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()});
  const source=()=>{const n=node();n.start=t=>{n.from=t;born.push(n)};n.stop=t=>{n.to=Math.min(n.to===undefined?1e9:n.to,t)};n.setPeriodicWave=()=>{};return n};
  const c={currentTime:0,state:'running',destination:node(),createGain:node,createBiquadFilter:node,createDynamicsCompressor:node,createOscillator:source,createBufferSource:source,createPeriodicWave:()=>({}),createBuffer:(_,n)=>({duration:n/24000,getChannelData:()=>new Float32Array(n)})};
  let job=null;const clock={setInterval:f=>{job=f;return 1},clearInterval(){job=null},setTimeout(){}};
  const run=sec=>{for(let i=0;i<sec/.22;i++){c.currentTime+=.22;for(const n of born)if(n.onended&&n.to<=c.currentTime){n.onended();n.onended=null}if(job)job()}};
  return {c,clock,born,run}
}
for(const style of STYLES){
  const w=stage(),box=makeJukebox({context:()=>w.c,clock:w.clock}),heard=[];box.songs(songs);box.onsong=n=>heard.push(n);
  assert.ok(box.start(0,style,0));w.run(box.length(0,style)+GAP+3);assert.deepEqual(heard,[1],'the next song follows by itself');assert.equal(box.place().song,1);
  assert.ok(Math.max(...w.born.map(n=>n.to-n.from))<9);
  let top=0;for(const n of w.born)top=Math.max(top,w.born.filter(x=>x.from<=n.from&&x.to>n.from).length);assert.ok(top<=VOICES+4,style+' has '+top+' nodes at once');
  const before=w.born.length;box.stop();w.run(4);assert.equal(w.born.length,before,'silent after stop');assert.equal(box.place(),null)
}
// Four players hear the same place, whoever comes late too; a word that says nothing new changes nothing.
{
  const a=stage(),b=stage(),A=makeJukebox({context:a.c,clock:a.clock}),B=makeJukebox({context:b.c,clock:b.clock});A.songs(songs);B.songs(songs);
  A.start(0,'box',0);a.run(A.length(0,'box')+GAP+8);const p=A.place();
  B.start(0,'box',a.c.currentTime-.06);const q=B.place();assert.equal(q.song,p.song);assert.ok(Math.abs(q.at-p.at)<.2);
  const n=b.born.length;B.sync(p.song,'box',B.place().at+.05);assert.equal(b.born.length,n);B.sync(p.song,'box',B.place().at+3);assert.ok(b.born.length>n);assert.ok(Math.abs(B.place().at-q.at-3)<.2);
  b.c.state='suspended';const m=b.born.length;assert.equal(B.sync(p.song,'box',99),false);assert.equal(b.born.length,m);b.c.state='running';
  B.style('paws');assert.equal(B.place().style,'paws');assert.ok(Math.abs(B.place().at-q.at-3)<.3);B.next();assert.ok(B.place().at<.1)
}
// Without WebAudio nothing breaks.
{const box=makeJukebox({context:()=>null,clock:stage().clock});box.songs(songs);assert.equal(box.start(0,'box'),false);box.stop();box.volume(.3);assert.equal(box.next(),false)}
console.log('The songs of the speaker: notation, four styles, the cat and the dog in tune, one place for everybody');
