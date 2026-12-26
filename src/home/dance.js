// Dancing from memory, see speaker.js: somebody shows a move, one does it after him; then two, three, one more every time.
// Rules only: no page, no hero, no music. Whoever shows and whoever dances learns it through `cue`:
//   show {m,i,n,last,time}   the i-th of n moves is shown now, for `time` seconds      turn {n}  now it is my turn
//   move {m,i,n,beat}        I did the right one      row {n}   the whole row by heart
//   slip {n,m,last}          the wrong one; `last`: that was the second, it is over     again {nod}  the same row once more
//   end {why,n}              'slip' the wild dance is over, 'top' nobody can show any more, 'quiet' nobody has pressed
// `wait(seconds)` says how long it is until the beat that is nearest to so many seconds from now; `wait(seconds,true)` the same for one
// move of a row: all of them have to be equally long.
export const MOVES=4,TOP=15,NOD=8,BORED=20,HEART=7;
const {max,min,floor}=Math;
export const pace=n=>max(.50,.94-.075*max(0,n-4)),SLIP=1.75,FALL=1.9,WILD=2.5,PAUSE=.62;
// '' nothing, 'in' everybody comes to his place, 'show', 'mine', 'good' a moment of joy, 'slip' on his bottom,
// 'fall' the same for the last time, 'wild' all of them together.
export function makeDance({random=Math.random,cue=()=>{},wait=s=>s}={}){
  const d={st:'',t:0,row:[],i:0,n:0,slips:0,idle:0,next:0,glow:-1,left:0,nod:false,taught:0,won:false,best:0};
  const to=(st,next=0)=>{d.st=st;d.t=0;d.next=next;d.glow=-1;d.left=0};
  function more(){
    const r=d.row,k=r.length,any=()=>floor(random()*MOVES)%MOVES;let m=any();
    // At first mostly one that has not been yet. Never three alike, and the first two are different: one sees at once that it is another one.
    if(k&&k<5&&random()<.7)for(let i=0;i<9&&r.indexOf(m)>=0;i++)m=any();
    if(k===1&&m===r[0]||k>1&&m===r[k-1]&&m===r[k-2])m=(m+1+floor(random()*(MOVES-1)))%MOVES;
    r.push(m)
  }
  function begin(){Object.assign(d,{row:[],i:0,n:0,slips:0,idle:0,nod:false,won:false});more();to('in')}
  const show=s=>{d.i=0;to('show',wait(s))};
  // Everybody stands where he belongs.
  function ready(){if(d.st==='in')show(.35)}
  function step(dt){
    if(!d.st)return;d.t+=dt;d.idle+=dt;if(d.left>0&&(d.left-=dt)<=0)d.glow=-1;
    if(d.st==='show'){
      if((d.next-=dt)>0)return;
      const n=d.row.length;
      if(d.i<n){
        const time=wait(pace(n),true);d.glow=d.row[d.i];d.left=time*(n<10?.80:.40);d.i++;d.next=time;cue('show',{m:d.glow,i:d.i-1,n,last:d.i===n,time});if(d.i===n)d.next*=.86
      }else{d.i=0;to('mine');if(!d.nod&&d.n+d.slips>0)d.idle=0;cue('turn',{n})}
    }else if(d.st==='mine'){
      if(d.idle>BORED){finish('quiet');return}
      if(!d.nod&&d.idle>NOD){d.nod=true;cue('again',{nod:true});show(.5)}
    }else if(d.st==='good'){d.idle=0;
      if(d.t>PAUSE){if(d.n>=TOP){d.won=true;to('fall');cue('top',{n:d.n});return}more();show(.12)}
    }else if(d.st==='slip'){if(d.t>SLIP){cue('again',{nod:false});show(.25)}}
    else if(d.st==='fall'){if(d.t>FALL)to('wild'),cue('wild',{n:d.n})}
    else if(d.st==='wild'&&d.t>WILD)finish(d.won?'top':'slip')
  }
  function finish(why){to('');cue('end',{why,n:d.n})}
  // A big button. True: it was heard. While somebody shows nobody dances.
  function press(m,beat=false){
    if(d.st!=='mine')return false;const n=d.row.length;d.idle=0;d.nod=false;
    if(m===d.row[d.i]){
      d.i++;cue('move',{m,i:d.i-1,n,beat});if(d.i===n){d.n=n;to('good');cue('row',{n})}
    }else{d.slips++;const last=d.slips>1;to(last?'fall':'slip');cue('slip',{n:d.n,m,last})}
    return true
  }
  return Object.assign(d,{begin,ready,step,press,stop(){to('')},
    // Which one comes next: only whoever plays for the first time is told.
    want:()=>d.st==='mine'?d.row[d.i]:-1})
}
export const count=n=>{const a=n%10,b=n%100;return n+(a===1&&b!==11?' движение':a>1&&a<5&&(b<12||b>14)?' движения':' движений')};
