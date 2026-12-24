import woof from './woof.ulaw';
import yip from './yip.ulaw';
import meow from './meow.ulaw';
import paws from './paws.ulaw';

(() => {
  'use strict';

  const cooldown = { rinse:.21, towel:.4, splatter:.54, volley:.12, mouse:.16, block:.14, crumble:.42, spring:.28, leap:.28, land:.2, paper:.3, rewind:.3, pop:.032, dash:.7, sniff:.7, box:.55, tap: .07, found: .11, bark: .6, meow: .64, guitar:1.92, bass:.12, treble:.12, duck:.23, bunny:.23, rope:.23, win: 1.5, hint: .5, step: .07 };
  const last = new Map();
  const scale = [523.25, 587.33, 659.25, 784, 880, 1046.5, 1174.66];
  let ctx, master, noise, clips;
  // The first number is the recording, then offset, pitch and relative gain.
  // Animation uses the same timing when the speaker is switched off.
  // Winter's short mew and trill share one 24 kHz asset. The second
  // recording begins at sample 13936. Both views share the original bytes.
  const sources=[woof,yip,meow.subarray(0,13936),meow.subarray(13936)];
  // Eight isolated 100 ms paw contacts, shared by the local and remote dog.
  const pawStart=sources.length;
  for(let i=0;i<8;i++)sources.push(paws.subarray(i*2400,(i+1)*2400));
  const meows=[
    [[2,0,1,.89]],
    [[3,0,.965,.95]],
    [[2,0,1.092,.83]],
    [[3,0,1.081,.88]]
  ];
  const calls=[
    [[0,0,1.055,.94],[1,.315,1.16,.65]],
    [[0,0,1.17,.94]],
    [[1,0,1.09,.66],[0,.19,1.035,.95]],
    [[0,0,1.12,.87],[1,.28,1.24,.54]]
  ];
  // Interpolate a handful of mouth positions in unpitched clip time.
  // The trill starts with a closed mouth and opens on the last syllable.
  const mouths=[
    [[0,0],[.017,0],[.069,1],[.166,.75],[.249,.92],[.359,.48],[.427,.6],[.536,0]],
    [[0,0],[.027,0],[.076,.26],[.21,.16],[.315,.25],[.397,.85],[.438,.77],[.49,0]]
  ];
  function pulse(n,age,name='bark') {
    if(age<0||age>.71||n<0)return 0;
    if(name==='meow'){
      const [id,,rate]=meows[(n|0)%meows.length][0];
      const shape=mouths[id-2], t=age*rate;
      for(let i=1;i<shape.length;i++){
        const [end,b]=shape[i];
        if(t<=end){
          const [start,a]=shape[i-1];
          return a+(b-a)*(t-start)/(end-start);
        }
      }
      return 0;
    }
    let strength=0;
    for(const [id,offset,rate] of calls[n%calls.length]){
      const t=(age-offset)*rate;
      if(t<0)continue;
      strength=Math.max(strength,Math.min(1,t/(id?.043:.066))*Math.exp(-Math.max(0,t-(id?.099:.145))*(id?26:18)));
    }
    return strength;
  }
  // Decode each mono mu-law clip on first use. No fetch or async codec
  // needed on the first gesture in mobile Safari.
  function decode(bytes) {
    const b=ctx.createBuffer(1,bytes.length,24000),a=b.getChannelData(0);
    for(let i=0;i<a.length;i++){
      const u=255-bytes[i];
      const value=(((u&15)*8+132)<<((u>>>4)&7))-132;
      a[i]=(u&128?-value:value)/32768;
    }
    return b;
  }
  let enabled = true;

  function unlock() {
    if (!enabled) return;
    try {
      const Audio = window.AudioContext || window.webkitAudioContext;
      if (!Audio) return;
      const fresh = !ctx || ctx.state === 'closed';
      if (fresh) {
        ctx = new Audio();
        master = noise = clips = null;
        last.clear();
      }
      if (!fresh && ctx.state === 'running') return;
      // Start a silent buffer inside the gesture, before awaiting anything on iOS.
      if (ctx.state !== 'running') { const resumed = ctx.resume(); if (resumed && resumed.catch) resumed.catch(() => {}); }
      const silent = ctx.createBufferSource();
      silent.buffer = ctx.createBuffer(1, 1, ctx.sampleRate);
      silent.connect(ctx.destination);
      silent.start();
    } catch (_) {
      // Audio is optional, including in restricted WebViews.
    }
  }

  function setEnabled(value) {
    enabled = Boolean(value);
    if (enabled || !master) return;
    // Leave scheduled notes on the muted bus so they cannot return on unmute.
    master.gain.setTargetAtTime(0, ctx.currentTime, .005);
    master = null;
    last.clear();
  }

  function sound(source, start, duration, volume, attack, output = source) {
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(volume, start + attack);
    env.gain.exponentialRampToValueAtTime(.0001, start + duration);
    output.connect(env);
    env.connect(master);
    source.start(start);
    source.stop(start + duration + .002);
  }

  function tone(start, hz, duration, volume, end = hz, peak = hz, type = 'sine') {
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(hz, start);
    osc.frequency.exponentialRampToValueAtTime(peak, start + .025);
    osc.frequency.exponentialRampToValueAtTime(end, start + duration * .7);
    sound(osc, start, duration, volume, .009);
  }

  function chime(start, hz, duration = .48, volume = .22) {
    tone(start, hz, duration, volume);
    tone(start, hz * 2.006, duration * .45, volume * .23);
  }

  // C6 voicings keep both parts consonant even when a friend joins
  // off the beat. The short, slightly sharp overtones die away first.
  const bass=[[131,196,165,196],[165,196,110,131],[110,165,196,131]];
  const treble=[[330,392,440,523,659,523,392,330],
    [523,659,784,659,523,440,392,523],[440,523,659,784,880,784,659,523]];
  function pluck(at,hz,level){
    tone(at,hz,.85,.21*level,hz*.998,hz*1.003);
    tone(at,hz*2.005,.38,.085*level);
    tone(at,hz*3.008,.21,.043*level);
    puff(at,1440+hz,.041*level)
  }

  function puff(start, hz, volume) {
    if (!noise) {
      noise = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .15), ctx.sampleRate);
      const data = noise.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    }
    const breath = ctx.createBufferSource();
    breath.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = hz;
    breath.connect(filter);
    sound(breath, start, .14, volume, .012, filter);
  }

  // `muffled`: from under a sofa or a blanket.
  function sample(id,start,rate,volume,muffled) {
    if(!clips) clips=[];
    if(!clips[id]) clips[id]=decode(sources[id]);
    const voice=ctx.createBufferSource(),level=ctx.createGain();
    voice.buffer=clips[id];voice.playbackRate.value=rate;level.gain.value=volume;
    voice.connect(level);
    if(muffled){const cloth=ctx.createBiquadFilter();cloth.type='lowpass';cloth.frequency.value=720;level.gain.value*=1.25;level.connect(cloth);cloth.connect(master)}
    else level.connect(master);
    voice.start(start);
  }

  function play(name, variant = 0, gain = 1, soft = false) {
    if (!enabled || !ctx || ctx.state === 'closed' ||
        !Object.prototype.hasOwnProperty.call(cooldown, name)) return;
    const now = ctx.currentTime;
    if (last.has(name) && now - last.get(name) < cooldown[name]) return;
    last.set(name, now);
    const n = Math.abs(variant | 0);
    const t = now + .005;
    try {
      if (!master) {
        master = ctx.createGain();
        master.gain.value = .35;
        master.connect(ctx.destination);
      }
      switch (name) {
        case 'rinse':
          for(let i=0;i<23;i++){
            const f=1620+465*Math.sin(i*1.36+n),level=Math.min(1,(i+1)/5,(23-i)/6);
            puff(t+.19+i*.042,f,.101*gain*level);
            if(i%3===1)tone(t+.21+i*.042,445+47*((n+i)%5),.086,.027*gain,1040+i*29,731+i*10)
          }break;
        case 'towel':
          for(let i=0;i<4;i++){
            puff(t+.365*i,520,.105*gain);puff(t+.074+.365*i,1100,.068*gain);
            puff(t+.136+.365*i,760,.073*gain)
          }break;
        case 'splatter':
          for(let i=0;i<9;i++){
            puff(t+.103*i,i%2?870:1690,(.16-i*.009)*gain);
            tone(t+.027+.103*i,360+71*(i%4),.092,.068*gain,1200+50*i,625+80*i)
          }break;
        case 'spring':
          puff(t,470,.094);tone(t,167,.133,.065,106,131,'triangle');break;
        case 'leap':
          puff(t,n?1560:1250,.11);
          tone(t,n?374:294,.155,.104,n?723:593,n?494:389,'triangle');
          break;
        case 'land':
          puff(t,540,.135*gain);
          tone(t,n?222:186,.125,.155*gain,n?92:77,n?129:109,'triangle');
          break;
        case 'paper':
        case 'rewind': {
          const rewind=name==='rewind';
          for(let i=0;i<13;i++){
            const k=rewind?12-i:i;
            const at=t+i*(rewind?.092:.065)+.003*i*i;
            puff(at,2360+560*Math.sin(k*2.4),gain*(.15-.005*k));
            tone(at,420+27*k,.067,gain*.041,229,385,'triangle')
          }
          if(rewind)chime(t+1.45,988,.26,.11*gain);
          break;
        }
        case 'volley': {
          const base=226+25*(n%5);
          tone(t,base*.54,.185,.22*gain,base*.92,base*2.6);
          puff(t,815,.115*gain);tone(t+.076,base*2,.09,.061*gain,base*3.2);
          break;
        }
        case 'mouse': {
          const f=850+60*(n%3);
          tone(t,f,.107,.133*gain,f*.94,f*1.9,'triangle');
          tone(t+.115,f*1.19,.095,.094*gain,f*.73,f*1.67);
          puff(t+.15,2230,.062*gain);break;
        }
        case 'block': {
          const f=scale[n%6];
          for(const offset of [0,.088]){
            tone(t+offset,f*.46,.1,.235*gain,f*.41,f*.49,'triangle');
            puff(t+offset,1030,.22*gain)
          }
          chime(t+.118,f,.31,.093*gain);break;
        }
        case 'crumble':
          for(let i=0;i<10;i++){
            const a=t+.061*i+.002*i*i;
            tone(a,272-i*12,.123,.20*gain,92+i*4,242-i*8,'triangle');
            puff(a,i%2?840:1840,.21*gain);
          }
          break;
        case 'pop': {
          const f=scale[n%7];
          tone(t,f*.62,.135,.25*gain,f*1.62,f*1.99);
          tone(t+.023,f*2,.21,.071*gain);
          puff(t,2400,.065*gain);
          break;
        }
        case 'dash':
          puff(t,1080,.15);puff(t+.085,1920,.11);
          tone(t,225,.24,.085,880,334,'triangle');
          chime(t+.17,1174,.23,.068);
          break;
        case 'sniff':
          puff(t,870,.32);puff(t+.17,1200,.29);
          chime(t+.3,740,.22,.1);chime(t+.4,987,.32,.08);
          break;
        case 'box':
          tone(t,178,.15,.17,94,220,'triangle');puff(t,640,.115);
          chime(t+.1,587,.26,.14);chime(t+.2,880,.35,.11);
          break;
        case 'tap':
          tone(t, 480, .115, .145, 620, 680);
          break;
        case 'step':
          if(soft) puff(t,490,.047*gain);
          else sample(pawStart+n%8,t,.95+.1*Math.random(),.3*gain);
          break;
        case 'found':
          chime(t, scale[n % 5]);
          chime(t + .085, scale[n % 5 + 2], .55);
          break;
        case 'hint':
          chime(t, scale[3], .38, .15);
          chime(t + .18, scale[5], .55, .16);
          break;
        case 'bark':
        case 'meow': {
          const variants=name==='meow' ? meows : calls;
          for(const [id,delay,rate,volume] of variants[n%variants.length])
            sample(id,t+delay,rate,volume,soft);
          break;
        }
        case 'bass': {
          const hz=bass[Math.floor(n/4)%bass.length][n%4];
          pluck(t,hz,gain);
          pluck(t+.026,hz*2,.55*gain);
          break;
        }
        case 'treble': {
          const notes=treble[Math.floor(n/4)%treble.length],i=(n%4)*2;
          pluck(t,notes[i],.85*gain);
          pluck(t+.21,notes[i+1],.63*gain);
          break;
        }
        case 'guitar': {
          // Four open-string chords, staggered downstrokes and a descending lick.
          const chords=[[196,247,294,392],[220,262,330,440],[165,247,330,392],[196,294,392,494]];
          chords.forEach((notes,i)=>{
            notes.forEach((hz,j)=>{
              const at=t+i*.51+j*.018;
              tone(at,hz,1.13,.147,hz*.997,hz);
              tone(at,hz*2.004,.51,.046);
              tone(at,hz*3.009,.32,.021);
              puff(at,1450,.023);
            });
            chime(t+i*.51+.236,[784,880,660,587][i],.49,.1);
          });
          break;
        }
        case 'duck':
          tone(t,704,.17,.17,560,1390,'triangle');
          tone(t+.10,960,.16,.115,830,1210,'triangle');
          puff(t,1630,.12);
          break;
        case 'bunny':
          chime(t,690,.32,.12);chime(t+.07,930,.32,.12);chime(t+.14,1380,.42,.08);
          break;
        case 'rope':
          for(let j=0;j<3;j++){puff(t+j*.08,720+j*320,.19);tone(t+j*.08,224,.12,.094,104,276)}
          break;
        case 'win':
          [0, 2, 3, 5, 4, 3].forEach((note, i) => chime(t + i * .13, scale[note], .46, .18));
          chime(t + .84, scale[0] / 2, .95, .14);
          chime(t + .88, scale[2], .82, .115);
          chime(t + .92, scale[5], .88, .18);
          break;
      }
    } catch (_) {
      // Some browsers may interrupt the context when the app loses focus.
    }
  }

  window.LiliAudio = { unlock, setEnabled, play, pulse };
})();
