// The sounds of the toy glockenspiel, counted once and played by the brush `sample` of yard-sounds.js. A steel bar that
// is struck in the middle and lies on two strings: the keynote, and far above it two overtones that die at once.
export const rate=24000;
const {sin,exp,PI,max,abs,pow,min}=Math,TAU=2*PI;
export const hertz=p=>440*pow(2,(p-69)/12);
export function steel(p){
  const f=hertz(p),w=TAU*f,ring=.55*pow(2,(84-p)/18),n=Math.floor(rate*min(1.9,ring*3.2)),a=new Float32Array(n);let top=0;
  for(let i=0;i<n;i++){
    const t=i/rate,y=(1-exp(-t*1400))*(exp(-t/ring*1.7)*sin(w*t)+(f*2.76<10500?.34*exp(-t*13)*sin(w*2.756*t):0)+(f*5.4<10500?.16*exp(-t*34)*sin(w*5.404*t):0)+.10*exp(-t*70)*sin(TAU*1850*t));
    a[i]=y*min(1,(n-i)/600);top=max(top,abs(a[i]))
  }
  for(let i=0;i<n;i++)a[i]*=.9/top;return a
}
const made={},bar=p=>made[p]||(made[p]=steel(p)),voices={};
// The voices of the band in jukebox-sound.js: a mew of one clean note, a bark that sings. They come with the page (`lend`),
// Node knows no recordings. The girl calls «ля!», made here.
let band=null;export const lend=b=>{band=b};
function la(p){
  const f=hertz(p),n=Math.floor(rate*.34),a=new Float32Array(n);let top=0;
  for(let i=0;i<n;i++){const t=i/rate,w=TAU*f*(t+.0016*sin(TAU*5.5*t));let y=0;for(let h=1;h*f<4200;h++){const k=h*f,form=exp(-pow((k-780)/260,2))+.6*exp(-pow((k-1250)/300,2))+.22*exp(-pow((k-2900)/500,2))+.05;y+=form*sin(w*h)}
    a[i]=y*min(1,t/.03)*min(1,(n-i)/(rate*.12));top=max(top,abs(a[i]))}
  for(let i=0;i<n;i++)a[i]*=.8/top;return a
}
export const voice=(who,p)=>voices[who+p]||(voices[who+p]=who==='girl'||!band?la(p):who==='dog'?band.dog(p):band.cat());
export const tunesGaps={'tunes-bar':.02,'tunes-drum':.03,'tunes-voice':.05,'tunes-bass':.05,'tunes-hat':.03,'tunes-chord':.05,'tunes-spark':.05,'tunes-tick':.1,'tunes-oops':.4,'tunes-star':.3,'tunes-feast':1,'tunes-sit':.3};
// `note`: how high, `n`: thousandths of a second until its moment.
export function tunesRecipes({tone,puff,chime,sample}){
  const ringing={};
  return {
    'tunes-bar'(t,g,{note=0,n=0}={}){if(!sample)return;const at=t+n/1000;if(ringing[note])ringing[note](at,.012);ringing[note]=sample(at,bar(note),rate,.42*g)},
    'tunes-drum'(t,g,{n=0}={}){const at=t+n/1000;tone(at,150,.22,.62*g,{to:74,attack:.003});tone(at,300,.09,.16*g,{to:180,type:'triangle',attack:.003});puff(at,900,.07,.34*g,{to:420,attack:.003})},
    // `voice` 0 the girl, 1 Lili, 2 Winter, 3 Ryzhik: a cat is one note, read faster or slower. Never slower than 24 kHz: old Safari has no such buffer.
    'tunes-voice'(t,g,{note=72,voice:v=0,n=0}={}){if(!sample)return;const at=t+n/1000;
      if(v>1){const p=84+((note%12)+12)%12+(v===3?0:0),a=voice('cat',0);sample(at,p===84?a:shift(a,p-84),rate,(v===3?.44:.52)*g)}
      else sample(at,voice(v?'dog':'girl',note),rate,(v?.62:.36)*g)},
    'tunes-bass'(t,g,{note=48,n=0}={}){const at=t+n/1000,hz=hertz(note);tone(at,hz,.42,.30*g,{type:'triangle',attack:.012});tone(at,hz*2,.2,.09*g,{attack:.008})},
    'tunes-hat'(t,g,{n=0}={}){puff(t+n/1000,6800,.045,.11*g,{attack:.002})},
    'tunes-chord'(t,g,{note=60}={}){tone(t,hertz(note),.7,.09*g,{type:'triangle',attack:.02})},
    'tunes-spark'(t,g,{n=0}={}){chime(t+.03,[1568,1760,2093,2349,2637][min(4,n)],.22,.028*g)},
    'tunes-tick'(t,g,{n=0}={}){puff(t,n?2600:1700,.03,.16*g,{attack:.002});tone(t,n?900:620,.035,.05*g,{attack:.002})},
    'tunes-oops'(t,g){tone(t,330,.16,.08*g,{to:262,type:'triangle',attack:.02});tone(t+.15,262,.22,.08*g,{to:196,type:'triangle',attack:.02})},
    'tunes-star'(t,g){[1047,1319,1568,2093].forEach((k,i)=>chime(t+.1+i*.08,k,.45,.05*g))},
    'tunes-feast'(t,g){for(let i=0;i<9;i++)puff(t+i*.05,500+i*300,.06,.16*g,{attack:.004});tone(t+.5,130,.5,.4*g,{to:70,attack:.004});puff(t+.5,5200,1.1,.2*g,{to:2600,attack:.004});[1047,1319,1568,2093,2637].forEach((k,i)=>chime(t+.5+i*.07,k,.8,.055*g))},
    'tunes-sit'(t,g){puff(t,480,.14,.12*g,{to:300,attack:.02});chime(t+.12,1568,.3,.03*g)}
  }
}
// A mew some half tones higher, read faster by hand.
function shift(a,n){
  const key='s'+n;if(voices[key])return voices[key];const k=pow(2,n/12),out=new Float32Array(Math.floor(a.length/k)-1);
  for(let i=0;i<out.length;i++){const q=i*k,j=q|0;out[i]=a[j]+(a[j+1]-a[j])*(q-j)}
  return voices[key]=out
}
