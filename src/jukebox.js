// The songs of the toy speaker: tiny scores, a few hundred bytes each, that the browser plays itself.
// Nothing here knows the page or WebAudio, so Node can check a song and the tools can read one.
// The notation is written down in docs-parts/music-engine.md. In short, close to ABC:
//   C D E F G A B  from middle C up, c d e an octave higher, C, lower, c' higher still, ^F sharp, _B flat, z a rest
//   C4 = four steps long, C = one step, C/ = half a step, C4-|C2 = one note over the bar line, (C2E2)3 = three times
//   [E2F2] at the very start of a melody = the upbeat, it sounds before the bar line
const LETTER={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
export const CHORDS={'':[0,4,7],m:[0,3,7],'7':[0,4,7,10],m7:[0,3,7,10],M7:[0,4,7,11],'6':[0,4,7,9],m6:[0,3,7,9],'9':[0,4,10,14],
  s4:[0,5,7],s2:[0,2,7],'5':[0,7,12],dim:[0,3,6],aug:[0,4,8],m7b5:[0,3,6,10]};
// One letter of a drum line may strike two things: capitals bring the hat along, X is kick with clap.
const STRIKES={k:'k',s:'s',h:'h',o:'o',c:'c',t:'t',K:'kh',S:'sh',C:'ch',T:'th',X:'kc'};
export const STYLES=['box','chip','party','paws'];
export const GAP=1.2;                                        // seconds of silence between two songs

function repeats(text){
  for(let i=0;i<9&&/\([^()]*\)/.test(text);i++)text=text.replace(/\(([^()]*)\)(\d*)/g,(_,inner,n)=>inner.repeat(+n||1));
  return text
}
// A line of notes in steps: {notes:[{at,len,p}], up: steps of the upbeat, length, wrong:[...]}. Upbeat notes have a negative `at`.
export function line(text,bar){
  const notes=[],wrong=[];let at=0,up=0,start=0,open=false,tie=false,bars=0,rest=repeats(text||'').replace(/\s+/g,'');
  while(rest){
    let m=/^[\[\]|]/.exec(rest);
    if(m){
      rest=rest.slice(1);
      if(m[0]==='['){if(at||notes.length)wrong.push('an upbeat has to stand first');open=true}
      else if(m[0]===']'){open=false;up=at;for(const n of notes)n.at-=up;at=start=0}
      else if(at>start){bars++;if(bar&&Math.abs(at-start-bar)>.01)wrong.push('bar '+bars+' has '+(at-start)+' steps, not '+bar);start=at}
      continue
    }
    m=/^([\^_]?)([A-Ga-gz])([,']*)(\d*)(\/2?)?(-?)/.exec(rest);
    if(!m){wrong.push('cannot read "'+rest.slice(0,8)+'"');break}
    rest=rest.slice(m[0].length);
    const len=(+m[4]||1)/(m[5]?2:1);
    if(m[2]!=='z'){
      let p=LETTER[m[2].toUpperCase()]+(m[2]<'a'?60:72)+(m[1]==='^'?1:m[1]==='_'?-1:0);
      for(const c of m[3])p+=c===','?-12:12;
      const last=notes[notes.length-1];
      if(tie&&last&&last.p===p)last.len+=len;else notes.push({at,len,p})
    }
    tie=!!m[6];at+=len
  }
  if(at>start){bars++;if(bar&&Math.abs(at-start-bar)>.01)wrong.push('bar '+bars+' has '+(at-start)+' steps, not '+bar)}
  return {notes,up,length:at,wrong}
}
export function chord(name){
  const m=/^([A-G])([#b]?)([^/]*)(?:\/([A-G])([#b]?))?$/.exec(name);
  if(!m||!CHORDS[m[3]])return null;
  const pc=(l,s)=>(LETTER[l]+(s==='#'?1:s==='b'?11:0))%12,root=pc(m[1],m[2]);
  return {name,root,low:m[4]?pc(m[4],m[5]):root,tones:CHORDS[m[3]].map(t=>(root+t)%12)}
}
// "Am F C,G %": a bar each; commas share a bar, an empty place holds the chord (C,,,G = three beats and one); % = the bar before; - = silence.
export function harmony(text,m){
  const bars=[],wrong=[];
  for(const word of (text||'').split(/[\s|]+/).filter(Boolean)){
    if(word==='%'&&bars.length){bars.push(bars[bars.length-1]);continue}
    const cells=word.split(','),bar=[];
    cells.forEach((name,i)=>{
      const len=m/cells.length;
      if(!name&&bar.length){bar[bar.length-1].len+=len;return}
      const c=name==='-'?{name,tones:[]}:chord(name);
      if(!c){wrong.push('no such chord: '+(name||word));return}
      bar.push(Object.assign({at:i*len,len},c))
    });
    bars.push(bar)
  }
  return {bars,wrong}
}
export function strokes(text,m){
  const bars=[],wrong=[];
  for(const bar of repeats(text||'').replace(/\s+/g,'').split('|').filter(Boolean)){
    const hits=[];
    for(let i=0;i<bar.length;i++){const k=STRIKES[bar[i]];if(k)for(const one of k)hits.push({at:i*m/bar.length,k:one});else if(bar[i]!=='.')wrong.push('no such drum: '+bar[i])}
    bars.push(hits)
  }
  return {bars,wrong}
}

// The whole song in beats: {bpm,bar,beats,swing,parts,melody,riff,bass,chords,drums,wrong}. `lead`: beats of the first upbeat.
export function parse(song){
  const m=song.m||4,g=song.g||4,wrong=[],out={bpm:song.bpm,bar:m,swing:song.sw||0,lead:0,parts:[],melody:[],riff:null,bass:null,chords:[],drums:null,wrong};
  if(!(song.bpm>=40&&song.bpm<=220))wrong.push('bpm has to be 40 to 220');
  const names=Object.keys(song.p||{}),read={},own=(part,k)=>part[k]===undefined?song[k]:part[k];
  for(const name of names){
    const part=song.p[name],one={t:line(part.t,m*g),r:line(own(part,'r'),m*g),b:line(own(part,'b'),m*g),c:harmony(own(part,'c'),m),d:strokes(own(part,'d'),m)};
    for(const k of ['t','r','b','c','d'])for(const w of one[k].wrong)wrong.push(name+'.'+k+': '+w);
    one.bars=Math.max(1,part.n||Math.ceil(one.t.length/(m*g)-.01)||one.c.bars.length);read[name]=one
  }
  let at=0,first=true;
  (song.f||names.join('')).replace(/\s+/g,'').replace(/(.)([+-]\d+)?/g,(_,name,shift)=>{
    const one=read[name],up=+shift||0;if(!one){wrong.push('no part '+name);return ''}
    const size=one.bars*m;
    if(first)at=out.lead=one.t.up/g;
    first=false;
    // The upbeat takes the end of the part before.
    if(one.t.up){const from=at-one.t.up/g;out.melody=out.melody.filter(n=>n.at<from-.001);for(const n of out.melody)n.len=Math.min(n.len,from-n.at)}
    for(const n of one.t.notes)out.melody.push({at:at+n.at/g,len:n.len/g,p:n.p+up});
    for(const [k,to] of [['r','riff'],['b','bass']])if(one[k].notes.length){
      const list=out[to]||(out[to]=[]),loop=one[k].length/g;
      for(let q=0;q<size-.001;q+=loop)for(const n of one[k].notes)if(q+n.at/g<size-.001)list.push({at:at+q+n.at/g,len:Math.min(n.len/g,size-q-n.at/g),p:n.p+up})
    }
    for(let b=0;b<one.bars;b++){
      const c=one.c.bars.length?one.c.bars[b%one.c.bars.length]:[],d=one.d.bars.length?one.d.bars[b%one.d.bars.length]:null;
      for(const x of c)out.chords.push({at:at+b*m+x.at,len:x.len,name:x.name,root:x.tones.length?(x.root+up+120)%12:-1,low:x.tones.length?(x.low+up+120)%12:-1,tones:x.tones.map(t=>(t+up+120)%12)});
      if(d){if(!out.drums)out.drums=[];for(const x of d)out.drums.push({at:at+b*m+x.at,k:x.k})}
    }
    out.parts.push({name,at,bars:one.bars,quiet:!one.t.notes.length,drums:!!one.d.bars.length,bass:!!one.b.notes.length});at+=size;return ''
  });
  out.beats=at;
  if(!out.melody.length&&!out.riff)wrong.push('no melody');
  return out
}
// What a person who writes a song wants to hear: every slip in it, and whether it is small and short enough.
export function check(song){
  const s=parse(song),r=s.wrong.slice(),sec=s.beats*60/s.bpm,bytes=JSON.stringify(song).length;
  for(const n of s.melody)if(n.p<43||n.p>96){r.push('a note far out of a voice: '+n.p+' at beat '+n.at);break}
  if(!s.chords.length)r.push('no chords');
  if(sec<15||sec>60)r.push('it lasts '+sec.toFixed(1)+' s, wanted 25 to 45');
  if(bytes>1200)r.push(bytes+' bytes, wanted at most 900');
  return {wrong:r,seconds:sec,bytes}
}

// ---------------------------------------------------------------- a score for four little bands
// What an instrument can play without squeaking or growling, how long it rings after its note, and how much sound comes out of it at
// full strength, to the ear: of a struck note once, of a held one per second. Measured in the browser; it keeps all songs equally loud.
export const BAND={
  tine:{lo:55,hi:98,ring:1.1,once:.2},stab:{lo:55,hi:84,ring:.25,once:.045},pluck:{lo:52,hi:84,ring:.4,once:.05},plunk:{lo:36,hi:60,ring:.3,once:.05},
  chip:{lo:55,hi:88,ring:.05,each:.11},arp:{lo:55,hi:84,ring:.03,each:.15},tri:{lo:33,hi:60,ring:.04,each:.3},
  lead:{lo:55,hi:88,ring:.12,each:.14},pad:{lo:50,hi:76,ring:.25,each:.4},bass:{lo:33,hi:58,ring:.06,each:.17},
  cat:{lo:67,hi:91,ring:.06,each:.4},dog:{lo:52,hi:79,ring:.05,each:.5},
  kick:{hit:.22,once:.012},snare:{hit:.18,once:.006},clap:{hit:.18,once:.009},hat:{hit:.06,once:.0004},open:{hit:.2,once:.002},tom:{hit:.25,once:.028},
  bkick:{hit:.14,once:.018},bsnare:{hit:.12,once:.007},bhat:{hit:.04,once:.0007},claw:{hit:.05,once:.001},woof:{hit:.4,once:.026}
};
export const VOICES=22;
const KITS={
  chip:{k:'bkick',s:'bsnare',c:'bsnare',h:'bhat',o:'bhat',t:'bkick'},
  party:{k:'kick',s:'snare',c:'clap',h:'hat',o:'open',t:'tom'},
  paws:{k:'plunk',s:'claw',c:'claw',h:'claw',o:'claw',t:'claw'}
};
const fit=(p,name)=>{const b=BAND[name];while(p<b.lo)p+=12;while(p>b.hi)p-=12;return p};
const near=(tones,lo)=>tones.map(t=>lo+((t-lo)%12+12)%12).sort((a,b)=>a-b);
const middle=list=>{const l=list.slice().sort((a,b)=>a-b);return l.length?l[l.length>>1]:72};
// Eighths off the beat come later by the swing, up to a triplet.
const swung=(b,s)=>{if(!s)return b;const f=Math.floor(b),x=b-f,h=.5+s/6;return f+(x<.5?x*h/.5:h+(x-.5)*(1-h)/.5)};
// The pitch class a bass may strike second: the fifth of the chord.
const fifth=c=>c.tones.length>2?c.tones[2]:c.low;

function drumsOf(m,bpm){
  if(m===3)return [[0,'k'],[1,'h'],[2,'h']];
  if(m===2)return [[0,'k'],[.5,'h'],[1,'s'],[1.5,'h']];
  const r=[[0,'k'],[1,'s'],[3,'s'],[2,'k']];
  for(let i=0;i<8;i++)r.push([i/2,'h']);
  if(bpm>=112)r.push([1,'k'],[3,'k']);else r.push([2.5,'k']);
  return r
}
// Notes for the browser: {length, notes:[{t,d,p,v,i}]} in seconds, sorted; the same on every screen, there is no dice in it.
export function arrange(song,style){
  const s=parse(song),sec=60/s.bpm,m=s.bar,notes=[],at=b=>swung(b,s.swing)*sec,end=s.beats;
  const put=(i,b,len,p,v,rank=1)=>{if(b<-.001||b>end+.001||!(v>0))return;const t=at(b);notes.push({t,d:Math.max(.05,at(b+len)-t),p:BAND[i].hit?0:fit(p,i),v,i,rank})};
  const accent=b=>{const x=b-s.lead,q=((x%m)+m)%m;return Math.abs(q)<.02||m-q<.02?1:Math.abs(q-Math.round(q))<.02?.93:.85};
  const partAt=b=>{let r=0;s.parts.forEach((p,i)=>{if(p.at<=b+.001)r=i});return r},full=b=>s.parts.length<2||partAt(b)>0;
  const sings=(a,b)=>s.melody.some(n=>n.at<b-.01&&n.at+n.len>a+.01);
  const tune=s.melody.length?s.melody:s.riff||[],home=middle(tune.map(n=>n.p));
  const lift=target=>12*Math.round((target-home)/12);
  const second=s.melody.length&&s.riff?s.riff:[],up2=target=>12*Math.round((target-middle(second.map(n=>n.p)))/12);
  const own=b=>s.bass&&s.parts[partAt(b)].bass;
  // The accompaniment, chord by chord.
  const each=(step,fn)=>{for(const c of s.chords)if(c.tones.length)for(let q=0;q<c.len-.01;q+=step)fn(c,c.at+q,Math.min(step,c.len-q),Math.round(q/step))};
  const eighth=30/s.bpm;

  if(style==='box'){
    const o=lift(80);for(const n of tune){put('tine',n.at,n.len,n.p+o,.62*accent(n.at),3);if(n.len*sec>1.1&&n.p+o<=86)put('tine',n.at+Math.min(1,n.len/2),n.len/2,n.p+o+12,.12,0)}
    const r=up2(72);for(const n of second)put('tine',n.at,n.len,n.p+r,sings(n.at,n.at+.1)?.2:.4,2);
    const step=m===3?1:eighth<.2?1:.5;
    each(step,(c,b,len,k)=>{
      if(!k){put('tine',b,c.len,near([c.low],55)[0],.34,2);return}
      if(second.length&&k%2)return;
      const l=near(c.tones,62),p=l[[0,1,2,1][k%4]%l.length];put('tine',b,len,p,.15,0)
    })
  }else if(style==='chip'){
    const o=lift(74);for(const n of tune)put('chip',n.at,Math.max(.12,n.len*.92),n.p+o,.6*accent(n.at),3);
    const r=up2(67);for(const n of second)put('arp',n.at,n.len*.8,n.p+r,sings(n.at,n.at+.1)?.3:.5,2);
    if(!second.length)each(.25,(c,b,len,k)=>{const l=near(c.tones,60);if(full(b)||k%2===0)put('arp',b,.2,l[k%l.length],.15,0)});
    if(!s.bass)each(.5,(c,b,len,k)=>put('tri',b,.42,near([c.low],36)[0]+(k%2&&full(b)?12:0),.33,1))
  }else if(style==='party'){
    const o=lift(72);for(const n of tune)put('lead',n.at,n.len*.96,n.p+o,.52*accent(n.at),3);
    const r=up2(67);for(const n of second)put('stab',n.at,n.len,n.p+r,sings(n.at,n.at+.1)?.34:.55,2);
    const quick=s.bpm>=100&&m!==3;
    for(const c of s.chords)if(c.tones.length)near(c.tones,57).slice(0,4).forEach(p=>put('pad',c.at,c.len,p,.12,1));
    if(quick&&!second.length)each(.5,(c,b,len,k)=>{if(k%2&&full(b))near(c.tones,64).slice(0,3).forEach(p=>put('stab',b,.3,p,.17,0))});
    if(!s.bass)each(.5,(c,b,len,k)=>{const low=near([c.low],36)[0];if(quick)put('bass',b,.42,low+(k%2?12:0),k%2?.25:.33,1);else if(k===0||k===3)put('bass',b,k?.5:1.4,low,.38,1)})
  }else{
    // The cat and the dog share the song: two bars each, or a phrase to its breath. She sings above, he an octave lower.
    const o=lift(79);let who=0,from=-1;
    for(const n of tune){
      const b=Math.floor((n.at-s.lead+.26)/(m*2));if(b!==from){from=b;who=((b%2)+2)%2}
      const i=who?'dog':'cat';put(i,n.at,Math.max(.2,n.len*.95),n.p+o-(who?12:0),(who?.62:.55)*accent(n.at),3)
    }
    const r=up2(67);for(const n of second)put('pluck',n.at,n.len,n.p+r,sings(n.at,n.at+.1)?.35:.55,2);
    const beat=eighth>.36?.5:1;
    each(beat,(c,b,len,k)=>{
      const x=Math.round((b-s.lead)/beat),strong=m===3&&beat===1?x%3===0:x%2===0;
      if(strong){if(!own(b))put('plunk',b,len,near([k%4===2?fifth(c):c.low],40)[0],.5,1)}
      else near(c.tones,60).slice(0,3).forEach(p=>put('pluck',b,.4,p,.2,0))
    });
    if(!s.drums)for(let b=s.lead;b<end-.01;b+=.5)put('claw',b,.05,0,(b-s.lead)%1?.35:.2,0);
    s.parts.forEach((p,i)=>{const b=p.at+p.bars*m-.5;if(i<s.parts.length-1&&!sings(b,b+.5))put('woof',b,.4,0,.5,1)})
  }
  // A bass line of the song's own.
  if(s.bass){const i={box:'tine',chip:'tri',party:'bass',paws:'plunk'}[style],o=12*Math.round(({box:60,chip:43,party:43,paws:46}[style]-middle(s.bass.map(n=>n.p)))/12);for(const n of s.bass)put(i,n.at,n.len*.92,n.p+o,{box:.26,chip:.33,party:.36,paws:.5}[style],style==='box'?1:2)}
  // Drums: the song's own pattern, or what the measure asks for. Quieter in the first part, a roll before the next.
  const kit=KITS[style];
  if(kit){
    const own=s.drums||[],loud={k:.6,s:.45,c:.4,h:.3,o:.3,t:.5};
    const hit=(k,b,v=1)=>{const i=kit[k];if(i==='plunk')return;put(i,b,.1,0,loud[k]*v*(k==='h'&&(b*2)%2?1.15:1),k==='k'||k==='s'||k==='c'?1:0)};
    for(const d of own)hit(d.k,d.at);
    s.parts.forEach((p,i)=>{
      if(p.drums||style==='paws'&&!s.drums)return;
      for(let b=0;b<p.bars;b++)for(const [q,k] of drumsOf(m,s.bpm)){
        const x=p.at+b*m+q,last=b===p.bars-1&&i<s.parts.length-1&&q>=m-1;
        if(!i&&s.parts.length>1&&k==='h'&&q%1===0)continue;
        hit(m===4&&k==='s'&&style==='party'&&s.bpm>=112?'c':k,x);if(last&&k==='s'&&m!==3)for(const e of [.25,.5,.75])hit('s',x+e,.45+.4*e)
      }
    })
  }
  // The last chord, so that a song ends and does not just stop.
  const c=s.chords.filter(x=>x.tones.length).pop();
  if(c)near(c.tones,style==='box'?67:60).slice(0,3).forEach((p,k)=>notes.push({t:at(end)+.05*k,d:1.1,p,v:style==='box'?.3:.32,i:{box:'tine',chip:'arp',party:'stab',paws:'pluck'}[style],rank:1}));
  notes.sort((a,b)=>a.t-b.t||b.rank-a.rank);
  const kept=thin(notes),length=end*sec+1.6;
  // Equal loudness: what the band puts out on average is brought to one measure.
  let e=0;for(const n of kept){const b=BAND[n.i];e+=n.v*n.v*(b.once||b.each*n.d)}
  const g=Math.max(.25,Math.min(3,Math.sqrt(LEVEL/(e/(end*sec)))));
  return {style,length,gain:g,notes:kept.map(n=>({t:n.t,d:n.d,p:n.p,v:n.v,i:n.i}))}
}
const LEVEL=.055;
// Old tablets must not choke: where too many notes sound at once the least important are left out.
function thin(list){
  const on=[],out=[];
  for(const n of list){
    for(let k=on.length-1;k>=0;k--)if(on[k].end<=n.t)on.splice(k,1);
    const b=BAND[n.i];n.end=n.t+(b.hit||n.d+b.ring);
    if(on.length>=VOICES){let w=-1;on.forEach((x,k)=>{if(x.rank<n.rank&&(w<0||x.rank<on[w].rank||x.rank===on[w].rank&&x.t<on[w].t))w=k});if(w<0)continue;const x=on[w];x.d=Math.max(.05,n.t-x.t-b0(x));x.end=n.t;on.splice(w,1)}
    on.push(n);out.push(n)
  }
  return out
}
const b0=n=>BAND[n.i].hit?0:Math.min(.05,BAND[n.i].ring);
