// What both games of hide and seek share (src/hide-senses.js), and that a sound has a side: Node, no page.
import assert from 'node:assert/strict';
import {makeSteps,makeTickle,makeTrail,leaveTrail,follow,fresh,bearing,lost,lungs,loudness} from '../src/hide-senses.js';
import {makeYardSounds} from '../src/yard/yard-sounds.js';
// Whoever runs is heard, whoever creeps is not, whoever is put somewhere else is not either.
{
  const walk=(v,seconds)=>{const s=makeSteps(),b={x:0,z:0};let n=0;for(let t=0;t<seconds;t+=.02){b.z+=v*.02;if(s.move('girl',b,.02))n++}return n};
  assert.equal(walk(1.21,6),0,'half a stick is quiet');const n=walk(2.42,6);assert(n>18&&n<26,'steps of a run: '+n);assert.equal(loudness(1.2),0);assert.equal(loudness(3),1);
  const s=makeSteps(),b={x:0,z:0};s.move('dog',b,.02);b.x=9;assert.equal(s.move('dog',b,.02),0)
}
// The giggle: out after two or three seconds right before him, never as long as he breathes and holds in turn, but
// nobody can hold for ever.
{
  const run=(near,hand,seconds)=>{const q=makeTickle();let n=0,first=0;for(let t=0;t<seconds;t+=.02)if(q.tick(.02,near,hand(q,t))){n++;first=first||t}return [n,first]};
  const [n,first]=run(1,()=>false,20);assert(n>6&&first>1.8&&first<3.2,'giggles '+n+', the first after '+first);
  assert.equal(run(1,(q,t)=>t%3>.9,30)[0],0,'two seconds held, one to breathe');assert(run(1,()=>true,20)[0]>2,'one can hold for ever');assert.equal(run(0,()=>false,9)[0],0);
  assert(run(.3,()=>false,20)[1]>first,'further off it tickles less');assert(lungs<4)
}
// The trail: from the nearest print on, to where it breaks off, and a second sniff finds the next piece.
{
  const q=makeTrail(),b={x:0,z:0,heading:0};let t=0,broken='';
  for(let i=0;i<900;i++){t+=.02;b.z+=.04;const wet=b.z>9&&b.z<10.6;broken=leaveTrail(q,b,t,wet?'wet':'')||broken}
  assert.equal(broken,'wet');const l=q.l,cut=l.findIndex((p,i)=>i&&p.cut);assert(cut>0);assert(l[cut].z-l[cut-1].z>lost,'no gap behind the puddle');
  const a=follow(l,{x:0,z:.2},6);assert(a.length>10&&a[a.length-1].z<9.1&&a[a.length-1].z>8);const c=follow(l,{x:0,z:9.2},6);assert(c.length&&c[0].z>11&&c[c.length-1].z>30,'at its end she does not find the next piece');
  assert.deepEqual(follow(l,{x:40,z:0},6),[]);assert(fresh(0)>.99&&fresh(60)<.4&&fresh(1e4)>.25);
  const j=makeTrail(),d={x:0,z:0,heading:0};for(let i=0;i<90;i++){d.x+=.1;leaveTrail(j,d,i,i>30&&i<34?'high':'')}assert(j.l.some((p,i)=>i&&p.cut),'a jump leaves the trail whole')
}
// Left is left: the lens looks to -Z, then to +X.
{
  const e=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1],o={x:0,z:0},at=(m,x,z)=>Object.assign({},bearing(m,o,{x,z}));
  assert(at(e,4,0).pan>.8&&at(e,-4,0).pan<-.8);assert(Math.abs(at(e,0,-4).a)<1e-6&&Math.abs(Math.abs(at(e,0,4).a)-Math.PI)<1e-6);
  const f=[0,0,1,0,0,1,0,0,-1,0,0,0,0,0,0,1];assert(Math.abs(at(f,4,0).a)<1e-6,'ahead');assert(at(f,0,4).pan>.8,'on the right')
}
// The way to the ear leads over a panner, also in an old Safari that has only the big one, and it is gone afterwards.
{
  const now=globalThis.performance.now();for(const old of [false,true]){
    const made=[];const param=()=>({value:0,setValueAtTime(){},linearRampToValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime(){}});
    const node=kind=>{const n={kind,to:[],gain:param(),frequency:param(),Q:param(),playbackRate:param(),pan:param(),connect(q){n.to.push(q)},start(){},stop(){},setPosition(...v){n.at=v}};made.push(n);return n};
    class Fake{constructor(){this.state='running';this.currentTime=0;this.sampleRate=8000;this.destination={kind:'out'};if(!old)this.createStereoPanner=()=>node('stereo')}
      createGain(){return node('gain')}createOscillator(){return node('osc')}createBiquadFilter(){return node('filter')}createBufferSource(){return node('source')}createPanner(){return node('panner')}createBuffer(c,n){const d=new Float32Array(n);return {getChannelData:()=>d}}resume(){}}
    globalThis.window={AudioContext:Fake};const s=makeYardSounds();s.setEnabled(true);s.play('hush-boot',1,{pan:-.8});
    const p=made.filter(n=>n.kind===(old?'panner':'stereo'));assert.equal(p.length,1);assert(old?p[0].at[0]===-.8&&p[0].at[2]<0:p[0].pan.value===-.8);assert(made.filter(n=>n.to.includes(p[0])).length>1,'nothing is led over it');
    const n=made.length;s.play('hush-claws',1);assert(made.slice(n).every(q=>!q.to.includes(p[0])),'the next sound still comes from the left');assert(made.length>n)
  }
  delete globalThis.window;assert(now>=0)
}
console.log('PASS · steps, giggles, scent and sides of hide and seek');
process.exit();
