import {people,aloud} from './bells-words.js';
// The voices of the neighbours. If the device itself can speak Russian, without the network, it reads the
// sentence, each neighbour in his own pitch. If not, somebody mumbles: one syllable for every vowel, high
// at a question and low at the end, so that one hears the tune of it. Both stop at once with stop().
const vowels='аоуиеыэюяё',place={'а':0,'я':0,'о':1,'ё':1,'у':2,'ю':2,'и':3,'ы':3,'е':4,'э':4};
export function syllables(text,p){
  // [seconds from the beginning, note in quarter tones over 80 Hz, vowel]
  const out=[],s=text.toLowerCase(),step=.135/p.rate;let t=.06,k=0;
  const ends=[];for(let i=0;i<s.length;i++)if('.!?…'.indexOf(s[i])>=0)ends.push(i);
  for(let i=0;i<s.length;i++){
    const c=s[i];
    if(vowels.indexOf(c)>=0){
      const end=ends.find(e=>e>=i),left=(end===undefined?s.length:end)-i,ask=end!==undefined&&s[end]==='?';
      const wave=p.sing*(.55*Math.sin(k*1.9+p.base)+.35*Math.sin(k*.7)),close=left<7?(ask?5+p.sing*.4:-3-p.sing*.3):0;
      out.push([t,Math.max(0,Math.round(24*Math.log2(p.base/80)+2*(wave+close))),place[c]]);t+=step*(left<3?1.5:1);k++
    }else if(c===' ')t+=.045;else if(',—:„'.indexOf(c)>=0)t+=.10;else if('.!?…'.indexOf(c)>=0)t+=.20;else if(c==='р')t+=.02
  }
  return out
}
export function makeVoice(){
  let row=null,at=0,who=0,gain=1,speech=null,heard=false,wait=0,warm=false,spoken=null;
  // A test must not talk in the middle of the night.
  const desk=()=>typeof window!=='undefined'&&window.speechSynthesis&&window.SpeechSynthesisUtterance&&!(navigator.webdriver&&!window.liliAloud)?window.speechSynthesis:null;
  function russian(){
    const d=desk();if(!d)return null;
    let list=[];try{list=d.getVoices()||[]}catch(_){/* No voices then. */}
    let best=null;for(let i=0;i<list.length;i++){const v=list[i];if(/^ru/i.test(v.lang)&&v.localService!==false&&(!best||v.default&&!best.default))best=v}
    return best
  }
  function utter(text,volume,p){
    const v=russian(),u=new window.SpeechSynthesisUtterance(text);u.lang='ru-RU';if(v)u.voice=v;u.volume=volume;if(p){u.pitch=p.pitch;u.rate=p.rate}return u
  }
  return {
    // In the middle of a touch: an iPad lets nobody speak before that.
    warm(){const d=desk();if(!d||warm)return;warm=true;try{d.speak(utter(' ',0))}catch(_){/* Then he mumbles. */}},
    say(person,text,volume){
      this.stop();who=person;gain=volume;at=0;const p=people[person],mumble=syllables(text,p);
      if(warm&&russian())try{
        const d=desk();spoken=speech=utter(aloud(text),Math.min(1,volume),p);heard=false;wait=0;speech.onstart=()=>{heard=true};speech.onerror=()=>{};d.speak(speech);row=mumble;return
      }catch(_){speech=null}
      row=mumble
    },
    // `play(note,vowel,person,gain)`: one syllable. `on`: is sound switched on, and is he still here?
    update(dt,on,play){
      if(!row)return;if(!on){this.stop();return}
      if(speech){if(heard){if(!desk().speaking){speech=null;row=null}return}
        // Nothing comes out of the device: somebody mumbles after all.
        if((wait+=dt)<1.1)return;try{desk().cancel()}catch(_){/* Never mind. */}speech=null}
      at+=dt;while(row.length&&row[0][0]<=at){const [,note,vowel]=row.shift();play(note,vowel,who,gain)}
      if(!row.length)row=null
    },
    stop(){row=null;if(speech||spoken){speech=spoken=null;const d=desk();try{if(d&&(d.speaking||d.pending))d.cancel()}catch(_){/* Never mind. */}}},
    get talking(){return !!row}
  }
}

// ---- What else one hears, cooked in the kitchen of yard-sounds.js.
export const gaps={'bells-talk':.02,'bells-key':.05,'bells-dial':.4,'bells-pick':.3,'bells-thud':.2,'bells-scratch':.3,'bells-window':.2,'bells-throw':.3,'bells-plop':.2,'bells-got':.2,'bells-alarm':.5,'bells-tick':.3,'bells-aha':.5,'bells-hm':.5,'bells-creak':.3,'bells-met':.5,'bells-hello':.3};
const rnd=(a,b)=>a+Math.random()*(b-a);
export const cook=({tone,puff,throat,chime})=>({
  // One syllable. {note}: quarter tones over 80 Hz, {n}: the vowel, {voice}: who.
  'bells-talk'(t,g,{note=20,n=0,voice=0}){
    const f=80*Math.pow(2,note/24),m=[820,520,360,300,480][n]||600,id=(people[voice]||people[0]).id,type=id==='robot'||id==='machine'?'square':id==='ghost'||id==='baby'?'triangle':'sawtooth',long=id==='opera'?.26:id==='sleepy'?.24:.15;
    throat(t,long,(type==='square'?.17:.32)*g,{type,pitch:[[0,f*.95],[.3,f],[1,f*.93]],mouth:[[0,m*.55],[.35,m*(f>260?1.35:1)],[1,m*.6]],rough:id==='sleepy'||id==='drill'?.3:.06,hold:.6,attack:.018,q:1.6,top:2600,sway:id==='opera'||id==='ghost'?f*.03:0})
  },
  'bells-key'(t,g){[[0,880],[.09,1109],[.20,1397]].forEach(([a,k])=>tone(t+a,k,.08,.10*g,{type:'triangle',attack:.004}));tone(t,220,.04,.12*g,{to:140,attack:.003})},
  // «Дин-дон», soft and a little crooked.
  'bells-dial'(t,g){[[0,659],[.26,523],[.52,587]].forEach(([a,k])=>{chime(t+a,k,.55,.10*g);tone(t+a,k/2,.22,.05*g,{type:'triangle',attack:.01})})},
  'bells-pick'(t,g){puff(t,2100,.04,.16*g,{to:900,attack:.003});tone(t+.03,170,.06,.12*g,{to:110,attack:.004});puff(t+.06,1500,.18,.05*g,{q:.6,attack:.04})},
  'bells-thud'(t,g){tone(t,150,.12,.22*g,{to:80,attack:.006});puff(t,700,.09,.14*g,{to:300,attack:.005})},
  'bells-scratch'(t,g){for(let i=0;i<7;i++)puff(t+i*.075,rnd(2400,3400),.045,.09*g,{to:1500,q:2,attack:.006})},
  'bells-window'(t,g){tone(t,310,.22,.06*g,{to:520,type:'triangle',attack:.03,trill:17});puff(t+.2,900,.10,.16*g,{to:350,attack:.006});tone(t+.2,190,.09,.13*g,{to:120,attack:.006})},
  'bells-throw'(t,g){tone(t,1180,1.6,.050*g,{to:420,attack:.08,trill:5});puff(t,1300,.22,.12*g,{to:600,attack:.03})},
  // {n}: sock, cookie, duck, bolt.
  'bells-plop'(t,g,{n=0}){if(n===2){tone(t,620,.10,.12*g,{to:1150,type:'triangle',attack:.01});tone(t+.12,1100,.14,.10*g,{to:560,type:'triangle',attack:.01})}else if(n===3)[0,.13,.21,.26].forEach((a,i)=>chime(t+a,2100-i*70,.25,.05*g/(i+1)));else{puff(t,420,.14,.24*g,{to:170,attack:.006});tone(t,130,.10,.16*g,{to:70,attack:.006})}},
  'bells-got'(t,g,{n=0}){
    if(n===1)for(let i=0;i<4;i++)puff(t+.12+i*.17,rnd(1500,2300),.07,.16*g,{to:700,attack:.005,q:.8});else if(n===2)this['bells-plop'](t,g,{n:2});else{tone(t,240,.14,.16*g,{to:130,attack:.01});puff(t,500,.16,.14*g,{to:240,attack:.01})}
    [784,1047].forEach((k,i)=>chime(t+.05+i*.08,k,.4,.07*g))
  },
  // On tiptoe: «та-да-да-дам».
  'bells-alarm'(t,g){[[0,196],[.16,233],[.32,262],[.52,247]].forEach(([a,k])=>{tone(t+a,k,.13,.17*g,{type:'triangle',attack:.012});puff(t+a,700,.03,.05*g,{attack:.004})})},
  'bells-tick'(t,g,{n=1}){tone(t,n===1?988:740,.07,.12*g,{type:'triangle',attack:.004});puff(t,1900,.03,.08*g,{attack:.003})},
  'bells-aha'(t,g){[[0,262,392],[.18,392,523]].forEach(([a,f,to])=>throat(t+a,.2,.17*g,{pitch:[[0,f],[.5,to],[1,to*.96]],mouth:[[0,500],[.4,1000],[1,700]],rough:.06,hold:.6,attack:.02,q:1.5}))},
  'bells-hm'(t,g){throat(t,.4,.14*g,{pitch:[[0,170],[.5,150],[1,205]],mouth:[[0,320],[1,360]],rough:.08,hold:.6,attack:.04,q:1.6,top:1100})},
  'bells-creak'(t,g){for(let i=0;i<9;i++)tone(t+i*.045,260+i*22+rnd(-14,14),.04,.06*g,{type:'triangle',attack:.006})},
  'bells-met'(t,g){[1047,1319,1568,2093].forEach((k,i)=>chime(t+i*.075,k,.5,.06*g))},
  // The girl: «Э-то я!»
  'bells-hello'(t,g){[[0,440,470,480],[.16,470,500,520],[.32,590,640,820]].forEach(([a,f,to,m],i)=>throat(t+a,i===2?.3:.13,.20*g,{type:'triangle',pitch:[[0,f],[.4,to],[1,f*.95]],mouth:[[0,m*.8],[.4,m*1.3],[1,m]],rough:.03,hold:.6,attack:.02,q:1.3,top:3200}))}
});
