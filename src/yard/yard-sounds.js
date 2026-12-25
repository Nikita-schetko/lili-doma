// Sounds of the walk, synthesised on the spot like the chimes in ../audio.js.
// Nothing here is loud: the voice of Lili and the game cues stay in front.
// The numbers are pauses in seconds, so that a busy moment never turns to noise.
import {gaps,moreRecipes} from './sounds-more.js';
const pause={door:.8,flap:.45,coo:1.2,slurp:.16,pour:1,rustle:.45,bin:.45,throw:.25,catch:.25,leash:.45,bell:.22,crunch:.1,grass:.1,step:.13,sniffs:.6,fanfare:1.8,
  'bark-spitz':.3,'bark-dachshund':.35,'bark-corgi':.35,'bark-labrador':.45,'bark-husky':.6,'bark-bulldog':.45,
  howl:.3,snore:1.6,purr:1.4,cat:.35,hiss:.5,echo:.8,nose:.25,tug:.35,squeak:.16,pass:2.5,bus:3,shutter:.4,friend:1.2,
  // The mirror ball turns for nine seconds and its tune is as long: see kadjar-play.js.
  'car-beep':.35,'car-trunk':.4,'car-honk':.4,'car-tick':.3,'car-reverse':1.4,'car-wipers':.8,'car-splash':.9,'car-sponge':.24,'car-brush':.24,'car-belt':.8,'car-shake':.9,'car-disco':8.6,
  quack:.5,balloon:.35,surprise:1,
  // Winter in the spruce: claws on the bark, and what comes down.
  climb:.3,plop:.3,
  // The pranks with each other, see antics.js.
  snuffle:.4,sneeze:.8,clap:.25,boing:.3,whirl:.7,fluff:.3,brr:.8,whoosh:.2,splat:.16,splash:.2,giggle:.7,swoop:.5,creak:.35,flutter:.4,
  lap:.09,smooch:.4,flaps:1,patter:.5,dizzy:1.2,thump:.1,rub:.4,gasp:.5,oof:.35};
// The husky sings three notes of one chord, so any order is a tune.
const song=[392,523.25,659.25];
// One voice for each cat of front.js: the ginger, grey, black, calico and white.
const cats=[{hz:500,dur:.44,v:1},{hz:405,dur:.58,v:.95},{hz:810,dur:.25,v:.72},{hz:590,dur:.3,v:.95,twice:true},{hz:690,dur:.5,v:.8}];
// Three notes for each of the four friends, all of one chord: a heap of them may
// giggle at once and it still is a tune. The girl, Lili, Winter, Ryzhik.
const giggles=[[784,988,1175],[659,784,988],[988,1175,1568],[587,784,988]];
const level=.36;
// The tune of the mirror ball, made up for it: [beat, note, length in beats].
// Two beats a second, four bars of a round and a 'ta-dam!'.
const hz=n=>440*Math.pow(2,(n-69)/12);
const ballad=[[0,76,.5],[.75,79,.25],[1,81,.5],[1.75,79,.25],[2,76,.5],[2.5,74,.5],[3,72,.5],[3.5,74,.5],
  [4,76,.5],[4.75,76,.25],[5,81,.75],[6,84,.5],[6.5,83,.5],[7,81,.5],[7.5,79,.5],
  [8,77,.5],[8.75,81,.25],[9,84,.5],[9.75,81,.25],[10,77,.5],[10.5,79,.5],[11,81,.95],
  [12,79,.25],[12.5,79,.25],[12.75,79,.25],[13,83,.5],[13.5,86,.5],[14,83,.5],[14.5,81,.5],[15,79,.25],[15.25,81,.25],[15.5,83,.5],
  [16,84,.4],[16.5,79,.25],[17,84,.95]];
const roots=[48,45,41,43],chords=[[64,67,72],[64,69,72],[65,69,72],[65,67,71]];
const clock=()=>(typeof performance!=='undefined'?performance:Date).now()/1000;
const rnd=(a,b)=>a+Math.random()*(b-a);

Object.assign(pause,gaps);
export function makeYardSounds(){
  let ctx,master,noise,last={},waiting=0;
  let enabled=null,wanted=false,season='summer',street=false,timer=0,flows={},revs=null,dance=null;
  // Until the walk says so, trust the speaker button of the page: the first
  // sound is the front door, and it opens before the first frame.
  const button=typeof document!=='undefined'&&document.getElementById?document.getElementById('sound'):null;
  const hidden=()=>typeof document!=='undefined'&&document.hidden===true;
  const audible=()=>!hidden()&&(enabled===null?!(button&&button.classList.contains('off')):enabled);

  // ---- The context. Safari starts it only inside a gesture, and may take it
  // away for a phone call, so every touch offers to continue.
  function wake(){
    if(!ctx||ctx.state==='running'||ctx.state==='closed'||!audible())return;
    try{const p=ctx.resume();if(p&&p.catch)p.catch(()=>{})}catch(_){}
  }
  function ready(){
    if(!audible())return false;
    try{
      if(!ctx||ctx.state==='closed'){
        const Audio=typeof window!=='undefined'&&(window.AudioContext||window.webkitAudioContext);
        if(!Audio)return false;
        ctx=new Audio();master=noise=null;flows={};waiting=0
      }
      if(ctx.state==='running')waiting=0;else wake();
      if(!master){master=ctx.createGain();master.gain.value=level;master.connect(ctx.destination)}
      return true
    }catch(_){return false}
  }

  // ---- Two brushes: a gliding note and a breath of noise
  function voice(source,out,t,dur,vol,attack){
    const env=ctx.createGain();
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(Math.max(.0002,vol),t+attack);
    env.gain.exponentialRampToValueAtTime(Math.max(.0001,vol*.02),t+dur*.9);
    env.gain.linearRampToValueAtTime(0,t+dur);
    out.connect(env);env.connect(master);source.stop(t+dur+.01)
  }
  function tone(t,hz,dur,vol,{to=hz,type='sine',attack=.008,trill=0}={}){
    const osc=ctx.createOscillator();
    osc.type=type;osc.frequency.setValueAtTime(hz,t);
    if(to!==hz)osc.frequency.exponentialRampToValueAtTime(to,t+dur*.8);
    if(trill){
      const lfo=ctx.createOscillator(),depth=ctx.createGain();
      lfo.frequency.value=trill;depth.gain.value=hz*.045;lfo.connect(depth);depth.connect(osc.frequency);
      lfo.start(t);lfo.stop(t+dur+.01)
    }
    osc.start(t);voice(osc,osc,t,dur,vol,Math.min(attack,dur*.6))
  }
  function white(){
    if(noise)return noise;
    const n=Math.ceil(ctx.sampleRate*2),data=(noise=ctx.createBuffer(1,n,ctx.sampleRate)).getChannelData(0);
    for(let i=0;i<n;i++)data[i]=Math.random()*2-1;
    // Fade the end into the beginning: the wind plays this in a circle.
    const m=Math.floor(n*.1);
    for(let i=0;i<m;i++){const k=i/m;data[i]=data[i]*Math.sqrt(k)+data[n-m+i]*Math.sqrt(1-k)}
    for(let i=n-m;i<n;i++)data[i]=data[i-n+m];
    return noise
  }
  function puff(t,hz,dur,vol,{to=hz,q=1,type='bandpass',attack=.01}={}){
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter();
    src.buffer=white();src.loop=true;
    filter.type=type;filter.Q.value=q;filter.frequency.setValueAtTime(hz,t);
    if(to!==hz)filter.frequency.exponentialRampToValueAtTime(to,t+dur*.85);
    src.connect(filter);src.start(t,Math.random()*1.5);
    // White noise spreads over the whole band: keep it as loud at 48 kHz as at 24.
    voice(src,filter,t,dur,vol*1.7*Math.sqrt(ctx.sampleRate/48000),Math.min(attack,dur*.6))
  }
  // A throat: a buzzing string behind a mouth that opens and closes. `pitch`
  // and `mouth` are [moment 0..1, Hz]; `rough` adds breath, `growl` a rattle and
  // `rasp` shakes the string itself: without it a bark is a toy trumpet.
  function glide(param,points,t,dur){
    points.forEach(([k,hz],i)=>i?param.exponentialRampToValueAtTime(hz,t+k*dur):param.setValueAtTime(hz,t))
  }
  function throat(t,dur,vol,{pitch,mouth,rough=.2,rasp=0,growl=0,hold=.35,attack=.014,type='sawtooth',q=2.2,sway=0,top=2600}){
    const osc=ctx.createOscillator(),env=ctx.createGain(),fur=ctx.createBiquadFilter(),end=t+dur;
    // Fur and distance take the edge off: nobody should wince.
    fur.type='lowpass';fur.frequency.value=top;fur.Q.value=.5;env.connect(fur);
    osc.type=type;glide(osc.frequency,pitch,t,dur);
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(vol,t+attack);
    env.gain.linearRampToValueAtTime(vol*.8,t+Math.max(attack+.004,dur*hold));
    env.gain.exponentialRampToValueAtTime(vol*.012,end-.004);env.gain.linearRampToValueAtTime(0,end);
    // The second resonance makes a vowel of the first one.
    [[1,1],[2.35,.42]].forEach(([k,v])=>{
      const f=ctx.createBiquadFilter(),g=ctx.createGain();
      f.type='bandpass';f.Q.value=q*k**.4;glide(f.frequency,mouth.map(([m,hz])=>[m,hz*k]),t,dur);
      g.gain.value=v;osc.connect(f);f.connect(g);g.connect(env)
    });
    const extra=[];
    if(sway){
      // The voice begins to tremble only once the note stands.
      const lfo=ctx.createOscillator(),depth=ctx.createGain();
      lfo.frequency.value=5.4;depth.gain.setValueAtTime(0,t);depth.gain.linearRampToValueAtTime(sway*.3,t+dur*.4);depth.gain.linearRampToValueAtTime(sway,t+dur*.8);
      lfo.connect(depth);depth.connect(osc.frequency);extra.push(lfo)
    }
    if(rough){
      const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),g=ctx.createGain();
      src.buffer=white();src.loop=true;f.type='bandpass';f.Q.value=.9;glide(f.frequency,mouth.map(([m,hz])=>[m,hz*1.7]),t,dur);
      g.gain.value=rough*1.6*Math.sqrt(ctx.sampleRate/48000);src.connect(f);f.connect(g);g.connect(env);
      if(rasp){const shake=ctx.createGain();shake.gain.value=rasp*pitch[0][1];src.connect(shake);shake.connect(osc.frequency)}
      src.start(t,Math.random()*1.5);src.stop(end+.01)
    }
    let out=fur;
    if(growl){
      const lfo=ctx.createOscillator(),depth=ctx.createGain();
      out=ctx.createGain();out.gain.value=.62;lfo.type='triangle';lfo.frequency.value=growl;depth.gain.value=.38;
      lfo.connect(depth);depth.connect(out.gain);fur.connect(out);extra.push(lfo)
    }
    out.connect(master);
    extra.forEach(o=>{o.start(t);o.stop(end+.01)});
    osc.start(t);osc.stop(end+.01)
  }
  // Breath chopped by something soft that flutters: a purr or a snore.
  function flutter(t,dur,vol,{hz,to=hz,rate,q=1,attack=dur*.3}){
    const src=ctx.createBufferSource(),f=ctx.createBiquadFilter(),chop=ctx.createGain(),lfo=ctx.createOscillator(),depth=ctx.createGain();
    src.buffer=white();src.loop=true;f.type='bandpass';f.Q.value=q;f.frequency.setValueAtTime(hz,t);
    if(to!==hz)f.frequency.exponentialRampToValueAtTime(to,t+dur*.8);
    chop.gain.value=.5;depth.gain.value=.5;lfo.type='sawtooth';lfo.frequency.value=rate;
    lfo.connect(depth);depth.connect(chop.gain);src.connect(f);f.connect(chop);
    lfo.start(t);lfo.stop(t+dur+.01);src.start(t,Math.random()*1.5);
    voice(src,chop,t,dur,vol*2.6*Math.sqrt(ctx.sampleRate/48000),attack)
  }
  // A whole tune on one string: the note changes while the string is silent, so
  // nine seconds of music take ten nodes and not three hundred.
  function string(t,type,notes,vol,out,{fall=.3,slide=1,q=.8}={}){
    const hiss=type==='noise',src=hiss?ctx.createBufferSource():ctx.createOscillator(),f=hiss?ctx.createBiquadFilter():null,env=ctx.createGain();
    if(hiss){src.buffer=white();src.loop=true;f.type='bandpass';f.Q.value=q;src.connect(f);f.connect(env)}else{src.type=type;src.connect(env)}
    const pitch=hiss?f.frequency:src.frequency;let end=t;
    env.gain.setValueAtTime(0,t);
    notes.forEach(([at,tone,dur,v=1])=>{
      const a=t+at,b=end=a+dur*.94,loud=vol*v;
      pitch.setValueAtTime(tone*slide,a);if(slide!==1)pitch.exponentialRampToValueAtTime(tone,a+dur*.45);
      env.gain.setValueAtTime(0,a);env.gain.linearRampToValueAtTime(loud,a+.007);
      env.gain.exponentialRampToValueAtTime(loud*fall,b-.012);env.gain.linearRampToValueAtTime(0,b)
    });
    env.connect(out);src.start(t);src.stop(end+.02);return src
  }
  // A steel spring: the note leaps up and then trembles, slower and slower.
  function spring(t,hz,to,dur,vol,{fast=25,slow=9,deep=.3}={}){
    const osc=ctx.createOscillator(),lfo=ctx.createOscillator(),depth=ctx.createGain();
    osc.type='triangle';osc.frequency.setValueAtTime(hz,t);osc.frequency.exponentialRampToValueAtTime(to,t+dur*.2);
    lfo.frequency.setValueAtTime(fast,t);lfo.frequency.exponentialRampToValueAtTime(slow,t+dur);
    depth.gain.setValueAtTime(to*deep,t);depth.gain.exponentialRampToValueAtTime(to*.02,t+dur);
    lfo.connect(depth);depth.connect(osc.frequency);lfo.start(t);lfo.stop(t+dur+.01);
    osc.start(t);voice(osc,osc,t,dur,vol,.014)
  }
  function chime(t,hz,dur,vol){
    tone(t,hz,dur,vol);tone(t,hz*2.006,dur*.5,vol*.25);tone(t,hz*2.98,dur*.26,vol*.11)
  }

  // A sound that a game has counted by itself: `data` samples at `rate`. What comes back ends it: (when, how softly).
  function sample(t,data,rate,vol){
    const src=ctx.createBufferSource(),env=ctx.createGain();
    if(data.of!==ctx){data.of=ctx;data.clip=ctx.createBuffer(1,data.length,rate);data.clip.getChannelData(0).set(data)}
    src.buffer=data.clip;env.gain.setValueAtTime(vol,t);src.connect(env);env.connect(master);src.start(t);
    return (at,soft)=>{try{env.gain.setTargetAtTime(0,at,soft);src.stop(at+soft*7)}catch(_){}}
  }

  let peal=0;
  const recipes={
    // The entry phone sings, the lock clicks, the heavy door sighs shut.
    door(t,g){
      [0,.13,.26].forEach((d,i)=>tone(t+d,[988,988,1319][i],.12,.13*g,{type:'triangle'}));
      puff(t+.44,2600,.035,.3*g,{q:2});tone(t+.44,310,.06,.13*g,{to:190,type:'triangle'});
      puff(t+.5,520,.3,.11*g,{to:900,attack:.12});
      puff(t+.84,260,.2,.42*g);tone(t+.84,105,.24,.32*g,{to:56})
    },
    // Wings clap fast and then settle into a glide.
    flap(t,g){
      for(let i=0;i<9;i++){
        const at=t+i*.062+.0016*i*i,v=g*(.5-.042*i);
        puff(at,820+rnd(-90,90)+i*35,.062,v,{to:430,q:1.2,attack:.012});
        puff(at,2900,.028,v*.28)
      }
    },
    coo(t,g){
      [[0,.2,.6],[.26,.17,.5],[.5,.52,1]].forEach(([d,dur,v],i)=>{
        tone(t+d,i===2?452:415,dur,.2*v*g,{to:i===2?372:398,attack:dur*.34,trill:23});
        puff(t+d,460,dur,.05*v*g,{attack:dur*.3})
      })
    },
    // Water from the bowl. {voice:1} is a tongue across somebody's face.
    slurp(t,g,{voice:lick}){
      if(lick){
        // One long wet stroke that climbs, bubbles under it, and the tip lets go: 'sluuurp-plip'.
        flutter(t,.62,.17*g,{hz:480,to:2300,rate:21,q:2,attack:.16});puff(t+.03,900,.56,.13*g,{to:3100,q:1.7,attack:.26});
        tone(t+.02,170,.58,.15*g,{to:760,type:'triangle',attack:.12,trill:17});
        for(let i=0;i<6;i++){const a=360+i*95+rnd(-40,40);tone(t+.1+i*.075+rnd(0,.02),a,.055,(.05+.008*i)*g,{to:a*1.8,attack:.014})}
        tone(t+.6,430,.075,.21*g,{to:1500,attack:.012});puff(t+.615,2000,.04,.13*g,{q:1.8,attack:.004});
        tone(t+.8,940,.06,.06*g,{to:1560,attack:.012});return
      }
      [0,.105].forEach((d,i)=>{
        tone(t+d,330+60*i,.065,.17*g,{to:920+90*i,attack:.02});
        puff(t+d+.012,1700,.055,.13*g,{to:2700,q:1.6})
      })
    },
    // The bowl fills up, therefore the tone climbs.
    pour(t,g){
      puff(t,620,1.25,.2*g,{to:1350,q:.9,attack:.12});puff(t,2600,1.15,.045*g,{to:3300,attack:.16});
      for(let i=0;i<13;i++)tone(t+.05+i*.085+rnd(0,.03),rnd(420,620)+i*34,.07,rnd(.05,.1)*g,{to:rnd(760,980)+i*40,attack:.016})
    },
    rustle(t,g){
      for(let i=0;i<9;i++)puff(t+i*.052+rnd(0,.022),rnd(2900,5200),rnd(.03,.075),rnd(.16,.32)*g,{q:1.4,attack:.006})
    },
    // The bag lands softly and the lid rings.
    bin(t,g){
      puff(t,420,.11,.34*g);tone(t,150,.12,.22*g,{to:84});
      [[318,.13],[534,.09],[871,.05]].forEach(([hz,v],i)=>tone(t+.13,hz,.34-.07*i,v*g,{to:hz*.985}));
      puff(t+.13,1500,.05,.18*g)
    },
    throw(t,g){puff(t,480,.27,.42*g,{to:1900,q:1.1,attack:.11});tone(t,240,.2,.04*g,{to:520,attack:.08})},
    catch(t,g){
      puff(t,780,.06,.3*g,{q:1.3});tone(t,290,.09,.22*g,{to:150,type:'triangle'});
      tone(t+.065,620,.12,.11*g,{to:930})
    },
    // A snap hook: spring, tongue, ring.
    leash(t,g){
      puff(t,3400,.024,.3*g,{q:3});tone(t,1850,.04,.07*g,{to:1500,type:'triangle'});
      puff(t+.1,2500,.035,.36*g,{q:2.500});
      [[2480,.075],[3710,.045],[5230,.02]].forEach(([hz,v],i)=>tone(t+.105,hz,.32-.07*i,v*g,{attack:.002}))
    },
    // Three presses climb a chord: one for each row of lights.
    bell(t,g){
      const hz=[784,988,1175][peal++%3];
      [[1,.17,1],[2.01,.07,.7],[2.76,.04,.45],[5.4,.016,.2]].forEach(([k,v,d])=>tone(t,hz*k,.95*d,v*g,{attack:.003}));
      tone(t+.09,hz*2,.4,.035*g)
    },
    climb(t,g){
      for(let i=0;i<5;i++)puff(t+.075*i+rnd(0,.02),rnd(1500,2300),.06,.05*g,{q:2.2});
      puff(t+.1,3100,.42,.035*g,{to:1700,q:.7,attack:.1})
    },
    plop(t,g){
      // Soft and heavy: a pillow, not a blow.
      tone(t,150,.2,.22*g,{to:62,attack:.012});puff(t,620,.26,.17*g,{to:210,q:.6,attack:.012});
      for(let i=0;i<4;i++)puff(t+.09+.06*i,rnd(900,1700),.09,.03*g,{q:1.4})
    },
    crunch(t,g){
      puff(t,340,.08,.32*g);
      for(let i=0;i<5;i++)puff(t+i*.02+rnd(0,.009),rnd(1700,3300),.034,rnd(.3,.5)*g,{q:1.8,attack:.003})
    },
    grass(t,g){
      puff(t,1250,.12,.3*g,{to:2100,q:.8,attack:.035});puff(t+.04,3300,.07,.1*g,{attack:.02});puff(t,300,.05,.14*g)
    },
    step(t,g){tone(t,152,.065,.26*g,{to:82,attack:.003});puff(t,rnd(560,720),.05,.26*g,{attack:.003})},
    sniffs(t,g){
      [0,.13,.26,.52,.65].forEach((d,i)=>puff(t+d,1250+(i%3)*170,.105,(i>2?.36:.46)*g,{to:2300,q:1.5,attack:.06}))
    },
    fanfare(t,g){
      [[0,523],[.14,659],[.28,784],[.44,1047],[.72,880],[.88,1047]].forEach(([d,hz],i)=>{
        const long=i===5;
        chime(t+d,hz,long?.95:.36,.17*g);tone(t+d,hz/2,long?.7:.24,.07*g,{type:'triangle',attack:.015})
      });
      [262,330,392].forEach(hz=>tone(t+.88,hz,1,.065*g,{type:'triangle',attack:.03}));
      [1568,2093,2637].forEach((hz,i)=>chime(t+1.05+i*.09,hz,.4,.04*g))
    },

    // ---- The dogs in front of the house. Size is heard as pitch, temper as rhythm.
    // The Spitz fires three yaps before one can say hello.
    'bark-spitz'(t,g){
      [[0,1,.8],[.125,1.06,.85],[.27,1.17,1]].forEach(([d,k,v])=>throat(t+d,.1,.66*v*g,
        {pitch:[[0,880*k],[.3,1380*k],[1,760*k]],mouth:[[0,1300],[.35,2300],[1,1250]],rough:.2,rasp:.5,hold:.4,attack:.008,top:3600}))
    },
    // The dachshund is all chest: lower than one expects, a little hoarse.
    'bark-dachshund'(t,g){
      [[0,1,.85],[.25,.94,1]].forEach(([d,k,v])=>throat(t+d,.17,.68*v*g,
        {pitch:[[0,400*k],[.25,590*k],[1,330*k]],mouth:[[0,620],[.3,1250],[1,600]],rough:.5,rasp:.8,growl:74,hold:.36}))
    },
    // The corgi winds up and then lets go: 'rr-arf! arf!'.
    'bark-corgi'(t,g){
      throat(t,.1,.3*g,{pitch:[[0,230],[1,330]],mouth:[[0,520],[1,760]],rough:.2,growl:46,hold:.7});
      [[.11,1,1],[.33,1.12,.75]].forEach(([d,k,v])=>throat(t+d,.135,.74*v*g,
        {pitch:[[0,560*k],[.28,930*k],[1,500*k]],mouth:[[0,850],[.35,1850],[1,900]],rough:.28,rasp:.55,top:3000}))
    },
    // Round and kind, from a big barrel.
    'bark-labrador'(t,g){
      [[0,1,1],[.36,.93,.85]].forEach(([d,k,v])=>{
        throat(t+d,.25,.58*v*g,{pitch:[[0,225*k],[.2,345*k],[1,170*k]],mouth:[[0,430],[.25,900],[1,400]],rough:.36,rasp:.8,hold:.3,top:1700});
        tone(t+d,190*k,.17,.17*v*g,{to:110,attack:.012})
      })
    },
    // Huskies do not bark, they argue: 'a-woo-roo?'.
    'bark-husky'(t,g){
      throat(t,.17,.44*g,{pitch:[[0,400],[.6,560],[1,520]],mouth:[[0,700],[.5,1150],[1,620]],rough:.12,hold:.6,attack:.03});
      throat(t+.16,.3,.56*g,{pitch:[[0,500],[.35,760],[1,560]],mouth:[[0,560],[.4,980],[1,520]],rough:.1,hold:.6,attack:.04});
      throat(t+.45,.34,.52*g,{pitch:[[0,540],[.3,650],[.65,600],[1,880]],mouth:[[0,520],[.4,880],[1,820]],rough:.1,hold:.55,attack:.04})
    },
    // One deep 'bruff' and a snort through the flat nose.
    'bark-bulldog'(t,g){
      throat(t,.27,.74*g,{pitch:[[0,125],[.2,205],[1,98]],mouth:[[0,360],[.25,760],[1,330]],rough:.6,rasp:1.1,growl:41,hold:.36,top:1500});
      tone(t,120,.16,.2*g,{to:72,attack:.012});
      flutter(t+.36,.2,.2*g,{hz:700,to:430,rate:38,attack:.04})
    },
    // Up to the note, a long 'oo', and a sigh at the end. The far wall answers.
    // Lili sings along an octave higher, with a shorter breath.
    howl(t,g,{note,lili}){
      const hz=song[note%song.length]*(lili?2:1),long=lili?1.25:1.6,way=[[0,hz*.67],[.14,hz*.985],[.24,hz],[.74,hz],[1,hz*.76]];
      const lips=[[0,430],[.2,760],[.6,640],[1,400]];
      throat(t,long,.4*Math.pow(392/hz,.8)*g,{type:'triangle',pitch:way,mouth:lips.map(([k,q])=>[k,q*(.6+.4*hz/392)]),rough:.05,hold:.7,attack:.12,q:1.1,sway:hz*.016,top:lili?2400:1500});
      tone(t+.16,hz,long-.3,.07*g,{attack:.3});
      [[.21,.055],[.4,.026]].forEach(([d,v])=>tone(t+d+.12,hz*1.003,long-.55,v*g,{attack:.3}))
    },
    snore(t,g){
      flutter(t,.85,.42*g,{hz:300,to:470,rate:27,attack:.5});flutter(t+.05,.78,.08*g,{hz:1250,to:1600,rate:27,attack:.5});
      puff(t+.98,760,.7,.1*g,{to:420,attack:.2});tone(t+1,590,.6,.045*g,{to:470,attack:.16,trill:9})
    },
    purr(t,g){
      [[0,.78,25,1],[.8,.86,22,.8]].forEach(([d,dur,rate,v])=>{
        flutter(t+d,dur,.56*v*g,{hz:230,to:260,rate,q:.8,attack:dur*.4});flutter(t+d,dur,.17*v*g,{hz:760,rate,attack:dur*.4})
      })
    },
    // 'Mrr' with a closed mouth, then the mouth opens: 'miaow'.
    cat(t,g,{voice:who}){
      const {hz,dur,v,twice}=cats[who%cats.length],mew=(at,k,len,loud)=>throat(at,len,.4*loud*v*g,
        {pitch:[[0,hz*.86*k],[.22,hz*1.2*k],[.55,hz*1.08*k],[1,hz*.72*k]],mouth:[[0,hz*1.5],[.35,hz*2.7],[.7,hz*2],[1,hz*1.25]],rough:.05,hold:.55,attack:.03,q:1.7,top:4200});
      tone(t,hz*.72,.14,.2*v*g,{to:hz*.92,type:'triangle',attack:.02,trill:25});
      mew(t+.12,1,dur,1);
      if(twice)mew(t+.12+dur*.96,.9,dur*1.25,.8)
    },
    // A warning, not a fright: soft and short.
    hiss(t,g){
      puff(t,3600,.13,.2*g,{to:4600,q:.7,attack:.03});puff(t+.12,4700,.42,.25*g,{to:3000,q:.6,attack:.05})
    },
    // The passage gives a bark back three times, each time from farther away.
    echo(t,g){
      [[.2,1],[.43,.52],[.66,.27],[.88,.13]].forEach(([d,v],i)=>throat(t+d,.2+.03*i,.5*v*g,
        {pitch:[[0,620],[.25,790],[1,560]],mouth:[[0,760-120*i],[.3,1350-210*i],[1,700-110*i]],rough:.12,hold:.3,attack:.02+.012*i,q:1.5,top:2000-380*i}))
    },
    // Two noses touch: a small wet kiss and a smile.
    nose(t,g){
      tone(t,480,.075,.2*g,{to:1500,attack:.03});puff(t+.062,2300,.03,.34*g,{q:1.8,attack:.003});
      tone(t+.07,900,.05,.14*g,{to:420});
      chime(t+.17,1319,.26,.075*g);chime(t+.27,1760,.4,.085*g)
    },
    // A playful growl on both ends of a creaking stick.
    tug(t,g){
      throat(t,.62,.5*g,{pitch:[[0,150],[.4,215],[.7,180],[1,235]],mouth:[[0,420],[.5,640],[1,560]],rough:.4,rasp:.6,top:1800,growl:33,hold:.75,attack:.06});
      [0,.17,.36].forEach((d,i)=>tone(t+d,330+50*i,.12,.055*g,{to:410+60*i,type:'triangle',attack:.03,trill:31}))
    },
    // Air goes out of the rubber ball and comes back in.
    squeak(t,g){
      tone(t,1250,.1,.24*g,{to:2150,type:'triangle',attack:.012,trill:42});puff(t,2700,.08,.05*g,{q:2});
      tone(t+.13,1900,.12,.18*g,{to:1180,type:'triangle',attack:.016,trill:38})
    },
    // Behind the lawn and the fence: tyres first, hardly any engine.
    pass(t,g){
      puff(t,330,3.4,.24*g,{to:210,q:.6,attack:1.5});puff(t+.35,1050,2.7,.06*g,{to:560,q:.7,attack:1.25});
      tone(t+.1,118,3,.05*g,{to:92,type:'triangle',attack:1.5})
    },
    // The bus hums to the stop, lets its air out and opens the doors.
    bus(t,g){
      puff(t,240,2.2,.27*g,{to:150,q:.7,attack:1.1});tone(t,132,2.1,.09*g,{to:74,type:'triangle',attack:.9,trill:13});
      puff(t+2.05,3000,.5,.1*g,{to:1700,q:.6,attack:.03});
      [1047,784].forEach((hz,i)=>chime(t+2.65+i*.2,hz,.5,.05*g))
    },
    shutter(t,g){
      puff(t,4300,.022,.4*g,{q:1.4,attack:.002});tone(t,1500,.025,.1*g,{to:700,type:'triangle',attack:.002});
      puff(t+.085,2500,.035,.42*g,{q:1.3,attack:.002});tone(t+.085,820,.04,.12*g,{to:380,type:'triangle',attack:.002});
      puff(t+.13,1500,.16,.05*g,{to:2300,q:2,attack:.05})
    },
    // A question, a hop and two voices that end together.
    friend(t,g){
      [[0,784],[.13,988],[.26,1175],[.45,988],[.58,1568]].forEach(([d,hz],i)=>{
        const long=i===4;
        chime(t+d,hz,long?.85:.3,.15*g);tone(t+d,hz*(long?.75:.5),long?.7:.2,.07*g,{type:'triangle',attack:.012})
      });
      [392,494,587].forEach(hz=>tone(t+.58,hz,.85,.05*g,{type:'triangle',attack:.03}));
      [2349,3136].forEach((hz,i)=>chime(t+.76+i*.1,hz,.4,.03*g))
    },

    // ---- The Kadjar, see kadjar-play.js. A friendly car: round tones, no iron.
    // 'Peep-peep!', the locks jump and the mirrors fold with a tiny whirr.
    'car-beep'(t,g){
      [0,.15].forEach((d,i)=>{tone(t+d,1568+i*197,.1,.2*g,{attack:.005});tone(t+d,784+i*98,.1,.09*g,{type:'triangle',attack:.005})});
      puff(t+.29,700,.05,.32*g);tone(t+.29,190,.08,.22*g,{to:110,attack:.004});
      flutter(t+.34,.32,.1*g,{hz:820,to:1150,rate:64,q:3,attack:.05})
    },
    // The latch clicks and the door sighs up on its struts; down it lands softly.
    'car-trunk'(t,g,{shut}){
      if(shut){
        puff(t,1100,.24,.12*g,{to:420,attack:.1});puff(t+.22,300,.13,.46*g);tone(t+.22,128,.2,.36*g,{to:62});puff(t+.25,2100,.03,.12*g,{q:2});return
      }
      puff(t,2300,.03,.32*g,{q:2});tone(t,340,.05,.16*g,{to:210,type:'triangle',attack:.004});
      puff(t+.08,480,.66,.24*g,{to:1500,q:.8,attack:.24});tone(t+.1,210,.5,.045*g,{to:420,attack:.2,trill:14});puff(t+.72,360,.08,.16*g)
    },
    // 'Bee-beep!' Two notes together, as real horns have, but played by a toy.
    'car-honk'(t,g){
      [[0,.13],[.2,.34]].forEach(([d,dur])=>[[415,.17],[523,.15],[831,.045],[1047,.035]].forEach(([k,v])=>string(t+d,'triangle',[[0,k,dur]],v*g,master,{fall:.7})))
    },
    'car-tick'(t,g){
      const k=(tock=!tock)?1:.76;
      puff(t,2500*k,.024,.3*g,{q:2.4,attack:.002});tone(t,1050*k,.034,.13*g,{to:620*k,type:'triangle',attack:.002})
    },
    // Three round beeps for whoever stands behind.
    'car-reverse'(t,g){string(t,'sine',[0,.48,.96].map(d=>[d,1047,.24]),.15*g,master,{fall:.8});string(t,'triangle',[0,.48,.96].map(d=>[d,523.5,.24]),.05*g,master,{fall:.8})},
    'car-wipers'(t,g){
      [[0,780,1500],[.4,1450,820]].forEach(([d,a,b])=>{puff(t+d,a,.34,.2*g,{to:b,q:1.1,attack:.15});puff(t+d+.33,420,.05,.2*g)});
      tone(t+.14,610,.12,.035*g,{to:720,type:'triangle',attack:.04,trill:36})
    },
    // A puddle in summer, a cloud of snow in winter.
    'car-splash'(t,g){
      if(season==='winter'){
        puff(t,520,.6,.34*g,{to:260,q:.6,attack:.05});puff(t+.03,2600,.75,.17*g,{to:1300,q:.6,attack:.12});
        for(let i=0;i<7;i++)puff(t+.05+i*.05+rnd(0,.03),rnd(2200,3900),.035,rnd(.08,.17)*g,{q:1.8,attack:.003});
        return
      }
      puff(t,430,.42,.44*g,{to:1250,q:.7,attack:.03});puff(t+.1,2300,.6,.2*g,{to:1200,q:.7,attack:.08});tone(t,170,.2,.2*g,{to:80});
      for(let i=0;i<11;i++){const a=rnd(620,1300);tone(t+.2+i*.06+rnd(0,.04),a,.06,rnd(.03,.08)*g,{to:a*1.7,attack:.012})}
    },
    // Foam between the fingers, and a few bubbles that got away.
    'car-sponge'(t,g){
      puff(t,900,.26,.26*g,{to:1900,q:1.3,attack:.09});tone(t+.03,390,.2,.07*g,{to:720,type:'triangle',attack:.05,trill:28});
      for(let i=0;i<4;i++){const a=rnd(700,1250);tone(t+.13+i*.055+rnd(0,.02),a,.04,rnd(.05,.09)*g,{to:a*1.6,attack:.01})}
    },
    'car-brush'(t,g){
      flutter(t,.27,.27*g,{hz:2300,to:3400,rate:58,q:.8,attack:.09});puff(t+.02,900,.25,.12*g,{to:1500,attack:.1});puff(t+.24,480,.16,.13*g,{to:300,attack:.03})
    },
    // The belt runs off its reel, then one good click: ready.
    'car-belt'(t,g){
      flutter(t,.42,.24*g,{hz:1500,to:2500,rate:44,q:1.6,attack:.1});
      puff(t+.52,2700,.03,.42*g,{q:2});tone(t+.52,640,.06,.2*g,{to:380,type:'triangle',attack:.003});tone(t+.545,1245,.16,.08*g,{attack:.003})
    },
    // Ears and coat fly from side to side.
    'car-shake'(t,g){
      flutter(t,.8,.34*g,{hz:620,to:1000,rate:15,q:.8,attack:.12});
      for(let i=0;i<7;i++)puff(t+.12+i*.08+rnd(0,.03),rnd(2400,3800),.04,rnd(.06,.13)*g,{q:1.6,attack:.004})
    },
    'car-disco'(t,g){
      fade();
      const b=.5,bus=ctx.createGain(),soft=ctx.createBiquadFilter(),on=(list,k=1)=>list.map(([at,n,dur,v])=>[at*b,hz(n)*k,dur*b,v]);
      bus.gain.setValueAtTime(.7*g,t);soft.type='lowpass';soft.frequency.value=5200;soft.Q.value=.4;bus.connect(soft);soft.connect(master);
      const bass=[],drum=[],hats=[],stab=[[],[],[]];
      roots.forEach((n,bar)=>{
        for(let i=0;i<8;i++){
          const at=bar*4+i/2;
          bass.push([at,i===7&&bar<3?roots[bar+1]+(bar===2?-1:2):n+(i%2?12:0),.42,i%2?.75:1]);
          // The clap falls on the second and the fourth beat, the hat between them.
          if(i%2)hats.push([at*b,6200,.07,.4]);else{drum.push([at*b,56,.2]);if(i%4===2)hats.push([at*b,1700,.13,1])}
          if(i%2)chords[bar].forEach((c,j)=>stab[j].push([at,c,.3]))
        }
      });
      bass.push([16,48,.42],[16.5,43,.4],[17,36,.9]);drum.push([8,56,.2],[8.5,56,.24]);hats.push([8,1700,.13,1],[8.25,6200,.07,.4],[8.5,1700,.2,1]);
      [64,67,72].forEach((c,j)=>stab[j].push([16,c,.4],[17,c,.95]));
      const all=[string(t,'triangle',on(ballad),.17,bus,{fall:.34}),string(t,'sine',on(ballad,2),.045,bus,{fall:.12}),string(t,'triangle',on(bass,2),.13,bus,{fall:.3}),
        string(t,'sine',on(bass),.13,bus,{fall:.4}),string(t,'sine',drum,.34,bus,{fall:.05,slide:3.2}),string(t,'noise',hats,.2,bus,{fall:.05}),...stab.map(l=>string(t,'triangle',on(l),.045,bus,{fall:.25}))];
      dance={env:bus,all}
    },
    // Mother says 'quack', the little ones agree. {voice:1} is only the children.
    quack(t,g,{voice:who}){
      if(!who)[[0,1,1],[.21,.95,.85],[.4,.9,.7]].forEach(([d,k,v])=>throat(t+d,.17,.62*v*g,
        {pitch:[[0,300*k],[.25,365*k],[1,255*k]],mouth:[[0,820],[.3,1500],[1,780]],rough:.3,rasp:.45,growl:62,hold:.45,attack:.012,q:2.6,top:3200}));
      const from=who?0:.6;
      [0,.1,.24,.33].forEach((d,i)=>{const a=2300+(i*37%5)*130;tone(t+from+d,a,.07,.075*g,{to:a*1.24,attack:.018})})
    },
    // Rubber squeaks against rubber, then something light goes up.
    balloon(t,g){
      tone(t,560,.1,.13*g,{to:930,type:'triangle',attack:.02,trill:47});tone(t+.12,880,.09,.1*g,{to:600,type:'triangle',attack:.02,trill:52});
      puff(t,1700,.2,.07*g,{q:2.4,attack:.03});tone(t+.22,420,.5,.1*g,{to:1080,attack:.12,trill:7})
    },
    // A little drum roll, 'ta-daa!' and glitter.
    surprise(t,g){
      for(let i=0;i<5;i++)puff(t+i*.05,900+i*130,.045,(.12+.04*i)*g,{q:1.2,attack:.004});
      [[.28,587],[.42,880]].forEach(([d,k],i)=>{chime(t+d,k,i?.95:.2,.17*g);tone(t+d,k*.75,i?.75:.16,.08*g,{type:'triangle',attack:.012})});
      tone(t+.42,440,.8,.07*g,{type:'triangle',attack:.02});
      [1760,2217,2637,3520].forEach((k,i)=>chime(t+.6+i*.075,k,.35,.035*g))
    },

    // ---- Pranks with each other. All of it is fur, paws and water: nothing bangs.
    // Two quick sniffs, the second one is a question.
    snuffle(t,g){
      [0,.16].forEach((d,i)=>{puff(t+d,1050+i*220,.125,(.42+.08*i)*g,{to:2300+i*400,q:1.6,attack:.055});tone(t+d+.03,310+i*60,.08,.05*g,{to:480+i*190,attack:.03})})
    },
    // 'Ap-chi!', as small as the nose it comes from.
    sneeze(t,g){
      [[0,1],[.2,1.18]].forEach(([d,k])=>throat(t+d,.13,.25*k*g,{type:'triangle',pitch:[[0,560*k],[1,760*k]],mouth:[[0,820],[1,1350*k]],rough:.35,hold:.6,attack:.04,q:1.3}));
      puff(t+.42,3300,.17,.27*g,{to:4300,q:.8,attack:.022});
      throat(t+.47,.17,.32*g,{type:'triangle',pitch:[[0,1320],[.3,1180],[1,620]],mouth:[[0,2300],[1,1300]],rough:.25,hold:.4,attack:.02,q:1.4,top:3400})
    },
    // Two soft paws and the spark between them.
    clap(t,g){
      puff(t,1050,.08,.37*g,{to:520,q:.8,attack:.009});tone(t,250,.1,.2*g,{to:125,attack:.009});
      chime(t+.045,1568,.3,.06*g);chime(t+.12,2093,.34,.05*g)
    },
    boing(t,g){
      spring(t,150,370,.62,.25*g);spring(t,300,740,.4,.07*g);puff(t,520,.06,.14*g,{to:300})
    },
    // Round and round after the own tail, a little higher every time.
    whirl(t,g){
      for(let i=0;i<4;i++){puff(t+i*.17,560+i*110,.23,(.24+.03*i)*g,{to:1500+i*260,q:1.3,attack:.1});tone(t+i*.17,392+i*88,.2,.06*g,{to:588+i*130,attack:.07})}
    },
    fluff(t,g){
      puff(t,1300,.19,.24*g,{to:3300,q:.7,attack:.06});puff(t+.11,2900,.24,.14*g,{to:1500,q:.7,attack:.06});puff(t+.02,420,.12,.16*g,{attack:.03})
    },
    // Lips and ears flap, the drops fly after them.
    brr(t,g){
      flutter(t,.72,.34*g,{hz:560,to:980,rate:18,q:.8,attack:.1});flutter(t+.04,.62,.1*g,{hz:2100,to:2900,rate:18,attack:.14});
      throat(t,.62,.22*g,{pitch:[[0,150],[.4,205],[1,140]],mouth:[[0,420],[.5,720],[1,460]],rough:.2,growl:18,hold:.75,attack:.07,top:1500});
      for(let i=0;i<8;i++){const a=rnd(760,1500);tone(t+.2+i*.07+rnd(0,.03),a,.05,rnd(.035,.07)*g,{to:a*1.6,attack:.012})}
    },
    // Past the ear and away.
    whoosh(t,g){
      puff(t,520,.22,.34*g,{to:1900,q:1.1,attack:.1});puff(t+.14,1700,.28,.24*g,{to:560,q:1,attack:.07})
    },
    splat(t,g){
      puff(t,820,.14,.42*g,{to:300,q:.6,attack:.008});tone(t,180,.11,.2*g,{to:84,attack:.01});
      for(let i=0;i<5;i++)puff(t+.05+i*.04+rnd(0,.02),rnd(1700,3000),.035,rnd(.07,.14)*g*(1-.13*i),{q:1.7,attack:.005})
    },
    // The rubber gives way with a small 'plip' and the water runs off.
    splash(t,g){
      tone(t,640,.06,.16*g,{to:210,attack:.006});puff(t+.01,620,.28,.34*g,{to:1700,q:.7,attack:.025});puff(t+.07,2600,.38,.12*g,{to:1300,q:.7,attack:.06});
      for(let i=0;i<8;i++){const a=rnd(680,1350);tone(t+.12+i*.05+rnd(0,.03),a,.055,rnd(.04,.085)*g,{to:a*1.7,attack:.012})}
    },
    // Three hops of a small xylophone: one hears a smile, not a voice.
    giggle(t,g,{voice:who}){
      giggles[who%giggles.length].forEach((k,i)=>{
        const at=t+i*.115;
        tone(at,k*.9,.14,.23*g,{to:k,type:'triangle',attack:.012});tone(at+.012,k*2,.11,.06*g,{attack:.01});tone(at+.055,k*1.12,.07,.09*g,{to:k*1.26,attack:.014})
      })
    },
    // Up, up, and for a moment nothing weighs anything.
    swoop(t,g){
      puff(t,480,.62,.3*g,{to:2500,q:1,attack:.2});tone(t,290,.6,.13*g,{to:1240,attack:.08});tone(t+.02,435,.56,.045*g,{to:1860,attack:.1});
      [1568,1976].forEach((k,i)=>chime(t+.56+i*.09,k,.3,.045*g))
    },
    // The plank goes down on its old bolt and lands on the tyre.
    creak(t,g){
      [[0,300,430,.27],[.29,410,310,.2]].forEach(([d,a,b,dur],i)=>{tone(t+d,a,dur,(.13-.03*i)*g,{to:b,type:'triangle',attack:.05,trill:29-i*4});tone(t+d,a*2.02,dur*.9,.035*g,{to:b*2.02,type:'triangle',attack:.05,trill:33})});
      tone(t+.5,165,.13,.24*g,{to:88,attack:.01});puff(t+.5,430,.1,.2*g,{to:260,attack:.008})
    },
    // Not the whole flock: one bird in a hurry, and a feather that takes its time.
    flutter(t,g){
      for(let i=0;i<7;i++)puff(t+i*.05+rnd(0,.006),1500+rnd(-120,120)+i*70,.052,(.43-.04*i)*g,{to:900+i*50,q:1.1,attack:.014});
      [0,.24].forEach((d,i)=>puff(t+.36+d,2300-i*300,.28,.09*g,{to:1500-i*200,q:2,attack:.11}))
    },

    // ---- Closer still: tongues, ears and paws that really touch.
    // The tongue of a cat is a small file. {n} says which lick it is, and no two are alike.
    lap(t,g,{n}){
      const k=[1,1.12,.93,1.2,1.05][n%5];
      flutter(t,.15,.24*g,{hz:1500*k,to:2700*k,rate:58,q:1,attack:.045});puff(t+.01,700*k,.12,.08*g,{to:1300*k,attack:.05});
      tone(t+.02,330*k,.11,.07*g,{to:620*k,type:'triangle',attack:.04});tone(t+.125,760*k,.035,.075*g,{to:1250*k,attack:.008})
    },
    // 'M-wah!' Lips close, pop, and an open mouth.
    smooch(t,g){
      tone(t,620,.13,.07*g,{to:1250,type:'triangle',attack:.05,trill:36});puff(t+.03,1900,.11,.07*g,{to:3000,q:2.2,attack:.06});
      tone(t+.13,520,.05,.17*g,{to:1500,attack:.008});puff(t+.135,1500,.035,.14*g,{q:1.4,attack:.003});
      throat(t+.165,.24,.165*g,{type:'triangle',pitch:[[0,392],[.25,494],[1,370]],mouth:[[0,420],[.3,1050],[1,760]],rough:.12,hold:.4,attack:.02,q:1.4,top:2400})
    },
    // Two long ears slap round the head, once with every half turn of the shake (4.3 a
    // second, see antic-props.js), and the tag on the collar rings along.
    flaps(t,g){
      for(let i=0;i<11;i++){
        const at=t+.05+i*.1163,v=g*Math.sin(Math.PI*(i+1.2)/12.4),k=i%2?1.12:1;
        puff(at,330*k,.075,.5*v,{to:190,q:.9,attack:.01});puff(at+.012,1250*k,.05,.24*v,{to:700,q:.8,attack:.008});tone(at,150*k,.06,.15*v,{to:92,attack:.01});
        tone(at+.04,i%2?3140:2790,.05,.02*v,{attack:.003})
      }
    },
    // What has flown off comes down: on the grass in summer, on the snow in winter.
    patter(t,g){
      const snow=season==='winter';
      for(let i=0;i<14;i++){
        const at=t+.045*i+.0016*i*i+rnd(0,.035),v=g*rnd(1.1,1.8)*(1-.055*i);
        if(snow){puff(at,rnd(620,1300),.05,.24*v,{to:380,q:.8,attack:.008});if(i%3===0)puff(at+.01,rnd(2300,3400),.03,.07*v,{q:1.6,attack:.004})}
        else{const a=rnd(720,1500);tone(at,a,.045,.066*v,{to:a*1.65,attack:.01});puff(at,rnd(2200,3600),.028,.075*v,{q:1.3,attack:.003})}
      }
    },
    // A slide whistle that sits down, and three little birds go round and round.
    dizzy(t,g){
      tone(t,1180,.62,.072*g,{to:392,attack:.04,trill:6.5});tone(t,590,.6,.04*g,{to:196,type:'triangle',attack:.05,trill:6.5});
      tone(t+.62,392,.1,.08*g,{to:523,attack:.02});
      for(let i=0;i<7;i++){const a=[2350,2790,2490][i%3];tone(t+.76+i*.115,a,.07,(.044-.004*i)*g,{to:a*1.2,attack:.016});if(i%3===1)tone(t+.815+i*.115,a*1.12,.045,.026*g,{to:a,attack:.012})}
    },
    // A hind leg drums because it feels so good. One beat, the film counts them.
    thump(t,g){tone(t,165,.13,.21*g,{to:78,attack:.007});tone(t,330,.06,.06*g,{to:170,type:'triangle',attack:.006});puff(t,520,.07,.24*g,{to:260,attack:.006});puff(t+.012,1500,.04,.07*g,{attack:.006})},
    // Cheek along cheek, there and back.
    rub(t,g){
      puff(t,620,.4,.17*g,{to:1350,q:.6,attack:.17});puff(t+.04,2300,.34,.04*g,{to:3300,q:.6,attack:.16});puff(t+.36,1200,.36,.11*g,{to:560,q:.6,attack:.14})
    },
    // 'Hh-a!' More air than voice.
    gasp(t,g){
      puff(t,850,.2,.16*g,{to:2500,q:1.1,attack:.12});
      throat(t+.13,.13,.13*g,{type:'triangle',pitch:[[0,520],[.5,740],[1,700]],mouth:[[0,900],[1,1500]],rough:.4,hold:.5,attack:.03,q:1.2,top:2800})
    },
    // Somebody lands on his bottom, and it is soft there.
    oof(t,g){
      puff(t,460,.2,.25*g,{to:190,q:.6,attack:.012});tone(t,142,.17,.18*g,{to:70,attack:.012});
      throat(t+.03,.2,.22*g,{type:'triangle',pitch:[[0,330],[.3,300],[1,205]],mouth:[[0,560],[1,330]],rough:.25,hold:.35,attack:.02,q:1.2,top:1500})
    }
  };
  Object.assign(recipes,moreRecipes({tone,puff,throat,flutter,spring,chime,sample}));
  // Old Safari has no createStereoPanner, but this one everywhere.
  function aside(x){
    let p;if(ctx.createStereoPanner){p=ctx.createStereoPanner();p.pan.value=x}
    else{p=ctx.createPanner();p.panningModel='equalpower';p.distanceModel='linear';p.rolloffFactor=0;p.setPosition(x,0,-Math.sqrt(1-x*x))}
    p.connect(master);return p
  }
  let tock=false;
  // `options` picks one of several voices: {note:0..2,lili} of the howl, {voice:0..4}
  // of a cat, {voice:0..3} of a giggle, {voice:1} of the ducklings and of the slurp
  // that is a lick, {n:0,1,2…} which lick of a cat it is, {open:false} of the car door.
  function play(name,gain=1,options){
    if(!Object.prototype.hasOwnProperty.call(recipes,name))return;
    const pick=key=>Math.max(0,Math.floor(options&&Number(options[key]))||0),note=pick('note'),voice=pick('voice'),n=pick('n'),lili=!!(options&&options.lili),shut=!!options&&options.open===false;
    // Two cats may answer at once; one cat may not talk over itself.
    const now=clock(),g=Math.max(0,Math.min(1.5,Number(gain)||0)),who=[name,note,voice,n,lili,shut].join();
    if(!g||now-(last[who]||-9)<pause[name]||!ready())return;
    // A sleeping context keeps everything for later. Two sounds are a greeting,
    // twenty at once would be a crash.
    if(ctx.state!=='running'&&++waiting>2)return;
    last[who]=now;
    // `pan` -1 left … 1 right: for as long as the recipe lays its notes out the way to the ear leads over there.
    const pan=options&&Number(options.pan)||0,ear=master;
    try{if(Math.abs(pan)>.03)master=aside(pan);recipes[name](ctx.currentTime+.006,g,{note,voice,n,lili,shut})}catch(_){/* Sound is optional. */}finally{master=ear}
  }

  // Only the music is long enough to be cut short: when the dance is called off.
  function stop(name){
    if(name!=='car-disco')return;
    delete last[[name,0,0,0,false,false].join()];fade()
  }
  function fade(){
    if(!dance)return;
    const {env,all}=dance;dance=null;
    try{const t=ctx.currentTime;env.gain.setTargetAtTime(0,t,.07);all.forEach(o=>o.stop(t+.5))}catch(_){}
  }

  // ---- The engine: one set of nodes for the whole ride, however often it is
  // called. The speed only leans on the knobs, and never faster than they glide.
  function start(){
    const t=ctx.currentTime,env=ctx.createGain(),chug=ctx.createGain(),mute=ctx.createBiquadFilter(),low=ctx.createOscillator(),high=ctx.createOscillator(),mix=ctx.createGain();
    const beat=ctx.createOscillator(),depth=ctx.createGain(),road=ctx.createBufferSource(),tyre=ctx.createBiquadFilter(),roll=ctx.createGain();
    env.gain.setValueAtTime(0,t);env.gain.setTargetAtTime(.55,t,.22);
    low.type='sawtooth';low.frequency.value=66;high.type='triangle';high.frequency.value=199;mix.gain.value=.55;
    mute.type='lowpass';mute.frequency.value=330;mute.Q.value=.6;
    // A slow flutter in the loudness is what makes a hum an engine.
    chug.gain.value=.13;beat.type='sine';beat.frequency.value=14.5;depth.gain.value=.04;beat.connect(depth);depth.connect(chug.gain);
    low.connect(mute);high.connect(mix);mix.connect(mute);mute.connect(chug);chug.connect(env);
    road.buffer=white();road.loop=true;tyre.type='bandpass';tyre.Q.value=.6;tyre.frequency.value=420;roll.gain.value=0;
    road.connect(tyre);tyre.connect(roll);roll.connect(env);env.connect(master);
    const all=[low,high,beat,road];all.forEach(o=>o.start(t));
    flows.engine={env,all,v:0,at:-1,knobs:v=>[[low.frequency,66+v*9],[high.frequency,199+v*27],[beat.frequency,14.5+v*2.2],[mute.frequency,330+v*62],[depth.gain,.04-v*.004],[roll.gain,v*.021],[tyre.frequency,420+v*48]]}
  }
  function rev(){
    if(!revs||!audible()){still('engine');return}
    if(!ready())return;
    if(!flows.engine)start();
    const m=flows.engine,t=ctx.currentTime,v=revs.speed;
    if(Math.abs(v-m.v)<(v?.12:.01)||t-m.at<.09)return;
    m.v=v;m.at=t;m.knobs(v).forEach(([param,to])=>param.setTargetAtTime(to,t,.16))
  }
  function engine(on,speed=0){
    revs=on?{speed:Math.min(9,Math.abs(Number(speed)||0))}:null;
    try{rev()}catch(_){/* Sound is optional. */}
  }

  // ---- The air of the yard. One timer, one wind and one street, whatever is asked.
  const far=t=>recipes.pass(t,.55);
  function bird(t){
    const far=rnd(.35,1),hz=rnd(2500,3500),kind=Math.random();
    if(kind<.4)for(let i=0,n=2+Math.floor(rnd(0,3));i<n;i++)tone(t+i*.17,hz,.1,.1*far,{to:hz*1.28,attack:.03});
    else if(kind<.75){tone(t,hz*1.12,.19,.09*far,{to:hz*.9,attack:.05});tone(t+.27,hz*.86,.26,.09*far,{to:hz*.8,attack:.06})}
    else for(let i=0;i<7;i++)tone(t+i*.062,hz*(i%2?1.16:1),.05,.07*far*(1-i*.09),{to:hz*(i%2?1.05:1.13),attack:.015})
  }
  function bells(t){
    const tune=[[1568,1319,1568],[1319,1568,1760],[1760,1568,1319,1047]][Math.floor(rnd(0,3))],v=rnd(.022,.042);
    tune.forEach((hz,i)=>{const at=t+i*rnd(.27,.31);tone(at,hz,.9,v,{attack:.006});tone(at,hz*2.76,.3,v*.2,{attack:.004})})
  }
  // What never stops: the winter wind and, in front of the house, the street.
  const airs={
    wind:{on:()=>season==='winter',rate:.7,hz:330,q:.9,vol:.1,waves:[.11,130,.073,.05]},
    street:{on:()=>street,rate:.5,hz:250,q:.6,vol:.075,waves:[.061,60,.047,.028]}
  };
  function blow(name){
    const {rate,hz,q,vol,waves:[slow,sweep,slower,swell]}=airs[name];
    const src=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),env=ctx.createGain(),t=ctx.currentTime;
    src.buffer=white();src.loop=true;src.playbackRate.value=rate;
    filter.type='bandpass';filter.frequency.value=hz;filter.Q.value=q;
    env.gain.setValueAtTime(0,t);env.gain.linearRampToValueAtTime(vol,t+2.2);
    // Two slow waves that never meet make gusts without a pattern.
    const waves=[[slow,sweep,filter.frequency],[slower,swell,env.gain]].map(([hz,depth,to])=>{
      const o=ctx.createOscillator(),k=ctx.createGain();
      o.frequency.value=hz;k.gain.value=depth;o.connect(k);k.connect(to);o.start(t);return o
    });
    src.connect(filter);filter.connect(env);env.connect(master);src.start(t);
    flows[name]={env,all:[src,...waves]}
  }
  function still(name){
    if(!flows[name])return;
    const {env,all}=flows[name];delete flows[name];
    try{
      const t=ctx.currentTime;
      env.gain.cancelScheduledValues(t);env.gain.setTargetAtTime(0,t,.12);
      all.forEach(o=>o.stop(t+.7))
    }catch(_){}
  }
  function breathe(){for(const name in airs)if(!airs[name].on())still(name);else if(!flows[name])blow(name)}
  function calm(){
    if(timer){clearTimeout(timer);timer=0}
    for(const name in airs)still(name)
  }
  function next(first){
    clearTimeout(timer);
    timer=setTimeout(()=>{
      timer=0;
      if(!wanted||!audible())return;
      if(ready()&&ctx.state==='running')try{
        // Now and then a car goes by.
        breathe();(street&&Math.random()<.4?far:season==='winter'?bells:bird)(ctx.currentTime+.01)
      }catch(_){}
      next()
    },1000*(first?rnd(1.2,2.6):season==='winter'?rnd(8,17):rnd(4,10)));
    // Node waits for timers; a browser does not know this method.
    if(timer&&timer.unref)timer.unref()
  }
  // Brings the air in line with what is wanted right now.
  function settle(){
    if(!wanted||!audible()){calm();return}
    if(ready())try{breathe()}catch(_){}
    if(!timer)next(true)
  }
  // The side of the house: only 'front' hears the street, the wind blows on.
  function ambience(on,when,side){
    const s=when==='winter'?'winter':when==='summer'?'summer':season;
    if(s!==season||!on)calm();
    if(!on){engine(false);stop('car-disco')}
    season=s;street=side==='front';wanted=!!on;settle()
  }
  function silence(){
    calm();still('engine');stop('car-disco');
    if(!master)return;
    // Notes already on their way stay on the muted bus and cannot come back.
    try{master.gain.setTargetAtTime(0,ctx.currentTime,.012)}catch(_){}
    master=null
  }
  function settleAll(){
    if(audible()){settle();engine(!!revs,revs?revs.speed:0)}else silence()
  }
  function setEnabled(on){
    enabled=!!on;
    settleAll()
  }
  if(typeof document!=='undefined'&&document.addEventListener){
    for(const name of ['pointerup','touchend','keydown'])document.addEventListener(name,wake,{capture:true,passive:true});
    document.addEventListener('visibilitychange',settleAll)
  }
  // Where a player of long music (jukebox-sound.js) may pour its sound: {ctx,out}, null while it is silent here.
  const wire=()=>ready()?{ctx,out:master}:null;
  return {play,stop,engine,ambience,setEnabled,wire}
}
