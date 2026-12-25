import {plain} from '../yard/antics.js';
import {sit} from '../yard/poses.js';
import {tunes,read,under,chords,code,string,sound,place,pitch} from './strings-tunes.js';

// The guitar one can really play: on the sofa, a big neck over the lower half of the screen. Rules only: no
// three, no page, no sound, Node plays them. The notes are in strings-tunes.js, what one sees in strings-parts.js.
//
// Whoever sits there is in `on[hero]={role,spot,t,k,…}`, the same on every screen. Role 0 has the guitar, 1 helps on
// the open strings, 2 is a friend whom nobody plays and who listens. `desk` is mine alone: what the neck shows
// me and what I am doing with it. Paws only reach the open strings: in a tune they keep the bass, and every right
// string lets a piece of the melody ring out. Over the network go places on the neck, five in one message.
export const stringsMedals=[
  {id:'strings-tune',name:'Гитарист',hint:'Выучи мелодию на гитаре!',icon:'strings'},
  {id:'strings-ear',name:'Чуткое ухо',hint:'Гитара: повтори пять ноток подряд!',icon:'strings-ear'},
  {id:'strings-duo',name:'Дуэт',hint:'Сыграйте на гитаре вдвоём!',icon:'strings-duo'}
];
const {sin,cos,abs,min,max,hypot,atan2,exp,round,floor,PI}=Math,heroes=['girl','dog','cat','red'],none=[];
const smooth=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k,gap=(a,b)=>hypot(a.x-b.x,a.z-b.z);
export const LEAD=0,BASS=1,EAR=2,modes=['free','echo','tune','own'];
// Where they sit: in the middle of the sofa, beside, and one on the rug. `x` on the sofa for hands and for paws.
export const spots=[{z:-3.05},{z:-2.28},{z:-3.84},{z:-1.78,x:.62,rug:true}],front=1.08,ground=.018,seat=.57;
export const pictures=['sun','fish','star','flower','house','moon','boat','cloud'],longest=30,most=8;
const share=.6,late=1.1,close=.95;
const store={read(){try{return JSON.parse(localStorage.getItem('lili.3d.strings'))}catch(e){return null}},write(v){try{localStorage.setItem('lili.3d.strings',JSON.stringify(v))}catch(e){}}};
// What comes out of the browser may be anything: only whole notes stay.
export function clean(got){
  const v=got&&typeof got==='object'?got:{},out={flip:!!v.flip,learned:{},own:[]};
  for(const t of tunes)if(v.learned&&v.learned[t.id])out.learned[t.id]=1;
  for(const s of Array.isArray(v.own)?v.own:none){
    if(!s||!Array.isArray(s.notes))continue;let last=0;
    const notes=s.notes.filter(n=>Array.isArray(n)&&Number.isInteger(n[0])&&n[0]>=last&&n[0]<=longest*100&&Number.isInteger(n[1])&&n[1]>=0&&n[1]<24&&((last=n[0]),true)).map(n=>[n[0],n[1]]);
    if(notes.length&&out.own.length<most)out.own.push({pic:max(0,pictures.indexOf(pictures[s.pic])),notes})
  }
  return out
}
// The ear learns with few notes: first these, later all of them.
const few=['G3','B3','C4','D4','E4'].map(n=>place(pitch(n))),many=['E3','G3','A3','B3','C4','D4','E4','F4','G4'].map(n=>place(pitch(n))),bare=[5,4,3,2,1,0].map(s=>code(s,0));

export function makeStrings({w,rounds,random=Math.random,emit=()=>{},tell=()=>{},taken=()=>false,heroOf,tickets,pro,memory=store}){
  const on={},queue=[],now={aspect:1.33,notes:0},have=clean(memory.read()),save=()=>memory.write(have);
  let time=0,desk=null,out=[],outAt=0,base=0,said=0,alone=0,howl=9,duo=[0,0],clocks={};
  const me=()=>w.me(),mine=h=>{const b=w.body(h);return !!b&&!w.away(b)},paws=h=>h!=='girl',idx=h=>heroes.indexOf(h);
  const lead=()=>heroes.find(h=>on[h]&&on[h].role===LEAD&&on[h].out===0)||'',my=()=>on[me()];

  // ---- Who sits where
  function seatFor(role,h){
    if(role===LEAD)return 0;
    const used=n=>heroes.some(q=>q!==h&&on[q]&&on[q].spot===n);
    return used(1)?used(2)?used(3)?-1:3:2:1
  }
  function begin(h,spot,role){
    const b=w.body(h),p=spots[spot];if(!b||!p)return null;
    const q=on[h]={h,spot,role,t:0,k:0,out:0,hit:9,c:0,mode:0,tune:-1,bar:0,heard:time,lost:0,from:{x:b.x,y:b.y,z:b.z,heading:b.heading},f:Object.assign({},plain),sway:heroes.indexOf(h)*1.3};
    if(role===LEAD)emit('take',{h,x:1.6,z:p.z});
    return q
  }
  // The pose goes, also from a body that is not here just now.
  const crowd=h=>heroes.some(o=>o!==h&&on[o]&&!on[o].out&&on[o].role===BASS);
  const free=q=>{if(q.body&&q.body.fun===q.f)q.body.fun=null};
  const sits=h=>paws(h)?1.84:1.58;
  const report=(h,to)=>{const q=on[h];tell(1,idx(h),q&&!q.out?q.spot:-1,q?q.role:0,q?q.mode:0,q?q.tune:-1,q?q.bar:0)};
  function enter(h,role){
    const s=seatFor(role,h);if(s<0||!mine(h))return false;
    if(!begin(h,s,role))return false;
    if(h===me())openDesk(role);
    report(h);return true
  }
  // Out of it at once, back where one can stand.
  function off(h,told=true){
    const q=on[h];if(!q)return;delete on[h];free(q);
    if(h===me()||desk&&desk.h===h)closeDesk();
    for(let i=queue.length;i--;)if(queue[i].h===h)queue.splice(i,1);
    const b=w.body(h);if(b){if(!w.away(b)){const p=down(q);b.x=p.x;b.z=p.z;b.y=b.floor=ground;b.air=false;b.v=0;b.windup=0;b.speed=b.pace=0}}
    if(told)tell(1,idx(h),-1,0,0,-1,0)
  }
  function down(q){
    // Whoever leaves a friend alone with the guitar steps aside, or he would stand in the picture.
    const aside=q.role===LEAD&&crowd(q.h),p=aside?{x:.95,z:-1.62}:spots[q.spot],x=p.rug||aside?p.x:front;
    for(let d=0;d<1.6;d+=.08)for(let i=0;i<(d?12:1);i++){const a=i*PI/6,o={x:x-abs(sin(a))*d,z:p.z+cos(a)*d};if(w.nav.valid(o.x,o.z,.252))return o}
    return {x:0,z:-1.3}
  }
  // The usual way: he gets up, that takes a moment.
  function leave(h=me()){const q=on[h];if(!q||q.out)return;q.out=1e-6;q.slow=q.role===LEAD&&crowd(h)?.62:.32;q.from=Object.assign({},down(q),{y:ground,heading:-PI/2});if(h===me())closeDesk();tell(1,idx(h),-1,0,0,-1,0);if(q.role===LEAD)emit('back',{h,x:1.6,z:-2.2})}

  // ---- What the bodies do
  function pose(q,b,dt){
    const f=q.f,h=q.h,p=spots[q.spot],e=smooth(q.k),kid=!paws(h),beat=now.beat||0,ring=exp(-q.hit*5),leader=lead(),plays=q.role!==EAR||q.teach>0;
    for(const n in plain)f[n]=0;
    f.k=e;const huh=smooth((now.huh||0)*3),yay=smooth((now.yay||0)*3);const swing=sin(time*2.3+q.sway),stir=min(1,(now.warm||0));
    if(kid){
      sit(f,{seat:p.rug?.13:seat+.018,loose:p.rug?0:1,lean:.04+.03*swing*stir});
      f.hz=.09*swing*stir;f.hx=plays?.20:.02;f.mouth=.25*stir;
      if(q.role===LEAD){
        // Left hand on the neck, where the note is; right hand over the strings.
        const fr=q.c&3,s=q.c>>2;f.left=1;f.lx=.335-.035*fr;f.ly=.905-.012*fr;f.lz=.185;f.grip=-.6;
        f.right=1;f.rx=-.075;f.ry=.845-.008*s-.05*ring;f.rz=.265+.02*sin(min(1,q.hit*6)*PI);f.hy=.24*(1-ring)
      }else if(plays){f.right=1;f.rx=(p.z>spots[0].z?.24:-.24);f.ry=.80-.05*ring;f.rz=.28;f.hy=p.z>spots[0].z?.45:-.45;f.left=1;f.lx=.10;f.ly=.72;f.lz=.22}
      else{f.right=f.left=1;const c=abs(sin(time*4.6));f.rx=-.03-.05*c;f.lx=.03+.05*c;f.ry=f.ly=.86;f.rz=f.lz=.26;f.hy=p.z>spots[0].z?.4:-.4}
      f.toe=.2;f.hz+=.14*huh;f.laugh=.8*yay;f.mouth=max(f.mouth,.5*yay);f.puff=.35*huh
    }else{
      const dog=h==='dog';f.sit=1;f.wag=dog?1:.3*stir;f.hz=.10*swing*stir;f.squash=-.05*abs(swing)*stir;
      if(plays){
        // A paw comes down on the string.
        const s=q.c>>2,up=min(1,q.hit*5);f.paw=1;f.lefty=0;f.px=(dog?-.07:-.05)+.012*(s-2.5);f.py=(dog?.27:.21)+(dog?.13:.10)*up*(1-.35*smooth((q.hit-1.2)*2));f.pz=dog?.40:.31;f.hx=.28*(1-.6*smooth((q.hit-1.4)));f.wide=.5*ring;f.tongue=dog?.4*smooth(q.hit-1.6):0
      }else{f.hx=-.06;f.hy=q.spot===3?0:p.z>spots[0].z?.35:-.35;if(!dog)f.shut=.8*stir;if(dog)f.tongue=.4*stir}
      // A wrong note: heads on one side. The end of a tune: everybody is beside himself.
      f.hz+=.34*huh*(q.spot===1?-1:1);if(!plays){f.wide=max(f.wide,.6*huh);f.shut*=1-huh}
      f.whee=.75*yay;f.wag=max(f.wag,yay);f.paw*=1-yay;if(yay>0)f.shut=0;
      // Ryzhik sings along, and never the right note. Winter hears it.
      const sing=smooth(howl*6)*smooth((1.15-howl)*5);
      if(sing>0&&h==='red'){f.hx=-.5*sing;f.neck=.7*sing;f.mouth=.9*sing;f.shut=sing;f.paw*=1-sing;f.squash=.12*sing}
      if(sing>0&&h==='cat'){f.droop=sing;f.shut=0;f.wide=sing;f.hy=(on.red&&spots[on.red.spot].z>p.z?.6:-.6)*sing*(plays?.4:1)}
    }
    b.fun=f;q.body=b;
    if(w.away(b))return;
    const x=p.rug?p.x:sits(h),y=p.rug||kid?ground:seat+.01,face=p.rug?atan2(1.5-p.x,spots[0].z-p.z):-PI/2+(q.role===EAR?p.z>spots[0].z?-.3:.3:0);
    const a=q.from,hop=kid||p.rug?0:.30*sin(PI*e);let turn=face-a.heading;turn-=2*PI*round(turn/(2*PI));
    b.x=mix(a.x,x,e);b.z=mix(a.z,p.z,e);b.y=mix(a.y,y,e)+hop+(kid?0:.07*yay*abs(sin(time*9+q.sway)));b.heading=a.heading+turn*e;b.floor=p.rug?ground:max(b.y,seat);
    b.tilt=b.bank=b.tumble=0;b.air=false;b.v=0;b.windup=b.impact=0;b.speed=b.pace=0
  }

  // ---- A string sounds. `how`: '' a finger, 'show' the teacher, 'song' the melody over a bass, 'own' a saved one.
  function ring(h,c,how='',gain=1,told=true){
    const q=on[h],p=q?spots[q.spot]:spots[0];
    // While something is shown it is Lili who shows it, if she sits there.
    const L=how==='show'&&h!=='dog'&&on.dog&&on.dog.role===EAR?on.dog:q;if(L){L.hit=0;L.c=c;if(L!==q)L.teach=1.1}
    now.warm=min(1,(now.warm||0)+.22);now.notes++;
    emit('pluck',{h,c,how,x:1.5,z:p.z,mine:h===me(),gain});
    if(now.notes%11===0&&on.red&&on.red.k>.9&&on.red.role!==LEAD&&howl>6){howl=0;emit('howl',{h:'red',x:1.6,z:spots[on.red.spot].z})}
    if(now.notes%5===0&&on.dog&&on.dog.role===EAR&&on.dog.k>.9)emit('tail',{x:1.7,z:spots[on.dog.spot].z});
    if(h===me())duo[0]++;else duo[1]++;
    if(duo[0]>=10&&duo[1]>=10&&duo[0]<900&&my()&&heroes.some(x=>x!==me()&&on[x]&&on[x].role!==EAR&&w.live(x))){duo[0]=900;emit('medal',{id:'strings-duo'})}
    if(told&&mine(h)&&how!=='show'){if(!out.length){outAt=time;base=floor(time*100)%600000}out.push(min(400,floor((time-outAt)*100))*32+c);if(out.length>=5)flush(h)}
  }
  function flush(h=me()){if(!out.length)return;const list=out;out=[];if(on[h])tell(2,idx(h),base,...list)}
  const later=(at,h,c,how,gain=1,told=true)=>queue.push({at,h,c,how,gain,told});
  const hush=(how)=>{for(let i=queue.length;i--;)if(queue[i].h===me()&&(!how||queue[i].how===how))queue.splice(i,1)};

  // ---- My own neck
  function openDesk(role){
    duo=[0,0];desk={h:me(),role,mode:'free',paws:paws(me()),chord:-1,echo:null,task:null,rec:null,good:0,oops:0,t:0};
  }
  function closeDesk(){if(!desk)return;flush();desk=null;out=[];hush()}
  function mode(name){
    if(!desk||desk.role!==LEAD||modes.indexOf(name)<0)return;
    if(desk.rec&&desk.rec.on)record();
    hush();desk.mode=name;desk.chord=-1;desk.echo=desk.task=desk.rec=null;desk.playing=-1;
    const q=my();if(q){q.mode=modes.indexOf(name);q.tune=-1;q.bar=0;report(me())}
    if(name==='echo')ask(2)
  }
  // «Повтори»: two notes, then three, always one more.
  function ask(n,list){
    const e=desk.echo={n,list:list||[],i:0,phase:'wait',t:0,slow:false,wrong:0,light:-1};
    const pool=desk.paws?bare:n<4?few:many;
    while(e.list.length<n){
      const last=e.list.length?pool.indexOf(e.list[e.list.length-1]):-1;let k;
      if(last<0)k=floor(random()*pool.length);else{k=last+(random()<.5?-1:1)*(random()<.7?1:2);if(k<0||k>=pool.length)k=last+(k<0?1:-1)}
      e.list.push(pool[max(0,min(pool.length-1,k))])
    }
  }
  function echoTick(dt){
    const e=desk.echo;e.t+=dt;const step=e.slow?.95:.62;
    if(e.phase==='wait'&&e.t>.7){e.phase='show';e.t=0;e.k=-1}
    if(e.phase==='show'){
      const k=floor(e.t/step);
      if(k!==e.k&&k<e.list.length){e.k=k;ring(me(),e.list[k],'show',.9)}
      e.light=k<e.list.length&&e.t-k*step<step*.8?e.list[k]:-1;
      if(e.t>e.list.length*step+.15){e.phase='play';e.i=0;e.light=-1;e.t=0;emit('turn',{})}
    }
    if(e.phase==='good'&&e.t>1.25)ask(min(8,e.n+1),e.n<8?e.list:null);
    if(e.phase==='oops'&&e.t>1.1){e.phase='show';e.t=0;e.k=-1;e.slow=true}
  }
  function echoTouch(c){
    const e=desk.echo;if(e.phase!=='play')return;
    if(c!==e.list[e.i]){e.wrong++;e.phase='oops';e.t=0;desk.oops=1;now.huh=1.1;emit('oops',{});return}
    e.i++;desk.good=1;
    if(e.i>=e.list.length){e.phase='good';e.t=0;emit('star',{x:1.4,z:spots[0].z,n:e.n});pro.record('strings-echo',e.n);tell(4,idx(me()),1);if(e.n===5)emit('medal',{id:'strings-ear'})}
  }
  // «Мелодия»: 0 it waits for me, 1 with the foot, 2 by heart.
  function pick(id,kind=0){
    if(!desk||desk.role!==LEAD)return false;
    hush();const own=/^own:(\d+)$/.exec(id),tune=own?null:tunes.find(t=>t.id===id);let steps,bass=[],bpm=80,meter=4,right='';
    if(own){const s=have.own[+own[1]];if(!s)return false;steps=s.notes.map(([t,c],i,l)=>({at:t/25,len:1,c:desk.paws?code(string(c),0):c,s:string(c),tail:none}))}
    else{
      if(!tune||kind===2&&!have.learned[id])return false;
      const r=read(tune,kind===2);bass=r.bass;bpm=tune.bpm;meter=tune.meter;right=desk.paws?'':tune.right||'';
      if(desk.paws){
        // The same open string for a whole bar is struck once.
        steps=bass.map(b=>({at:b.at,len:b.len,c:code(b.s,0),s:b.s,tail:r.notes.filter(n=>n.at>=b.at&&n.at<b.at+b.len)}))
      }else steps=r.notes.map(n=>({at:n.at,len:n.len,c:n.c,s:string(n.c),tail:none}))
    }
    // An eighth in seconds. Learning goes slowly.
    desk.mode='tune';desk.chord=-1;desk.echo=desk.rec=null;
    desk.task={id,kind,steps,bass,i:0,beat:30/(bpm*(kind===1?.72:desk.paws?.85:.8)),at:kind===1?-meter:0,meter,right,phase:'go',ok:0,wrong:0,here:0,free:0,t:0,stars:0,first:false,tapped:-99,wait:0};
    const q=my();if(q){q.mode=2;q.tune=tune?tunes.indexOf(tune):-1;q.bar=0;report(me())}
    return true
  }
  function taskTick(dt){
    const t=desk.task;t.t+=dt;
    if(t.phase==='done')return;
    if(t.phase==='end'){if(t.t>.9&&time>=t.free){finish(t)}return}
    if(t.kind!==1)return;
    const s=t.steps[t.i],stop=s.at+late;
    if(t.at<stop){t.at=min(stop,t.at+dt/t.beat);t.wait=0;const n=floor(t.at/2);if(n!==t.tapped&&t.at<=stop){t.tapped=n;now.foot=0;emit('beat',{n:n<0?-n:0,x:1.3,z:spots[0].z});}}
    else t.wait+=dt
  }
  const ready=t=>t.kind===1?t.at>t.steps[t.i].at-3:time>=t.free;
  function taskTouch(c){
    const t=desk.task;if(t.phase!=='go')return;
    const s=t.steps[t.i];
    if(desk.paws?string(c)!==s.s:c!==s.c){t.here++;if(t.kind===2)t.wrong++;return}
    if(!ready(t))return;
    if(t.kind===1){if(abs(t.at-s.at)<=close)t.ok++}else if(!t.here)t.ok++;
    if(t.kind===1&&t.at>s.at)t.at=s.at+(t.at-s.at)*.35;
    desk.good=1;t.here=0;t.i++;
    if(s.tail.length){
      // The melody over this bass rings by itself. The next light comes just before it is over.
      const from=t.kind===1?time:max(time,t.end||0);for(const n of s.tail)later(from+(n.at-s.at)*t.beat,me(),n.c,'song',.85);
      t.end=from+s.len*t.beat;t.free=t.end-(t.i<t.steps.length?.22*s.len*t.beat:-.3)
    }
    const q=my();if(q&&t.bass.length){const at=t.i<t.steps.length?t.steps[t.i].at:0,k=under(t.bass,at);if(k!==q.bar){q.bar=k;tell(3,idx(me()),2,q.tune,k)}}
    if(t.i>=t.steps.length){t.phase='end';t.t=0}
  }
  function finish(t){
    t.phase='done';t.t=0;const part=t.ok/t.steps.length;t.stars=part>=.85?3:part>=share?2:1;
    now.yay=2.2;emit('bravo',{x:1.4,z:spots[0].z,stars:t.stars});tell(4,idx(me()),2);
    if(/^own/.test(t.id))return;
    if(t.kind===1&&part>=share){
      emit('medal',{id:'strings-tune'});
      if(!have.learned[t.id]){have.learned[t.id]=1;t.first=true;save();tickets.earn(1)}
    }
    if(t.kind===2)pro.record('strings-'+t.id,round(100*(1-min(1,t.wrong/t.steps.length))))
  }
  // «Моя мелодия»: half a minute of whatever it is.
  function record(){
    if(!desk||desk.role!==LEAD)return;
    const r=desk.rec;
    if(!r||!r.on){hush();desk.playing=-1;desk.task=null;desk.mode='own';desk.rec={on:true,t:0,list:[],name:false};return}
    r.on=false;if(r.list.length)r.name=true;else desk.rec=null
  }
  function keepSong(pic){
    const r=desk&&desk.rec;if(!r||!r.name)return false;
    const from=r.list[0][0];if(have.own.length>=most)have.own.shift();
    have.own.push({pic:max(0,min(pictures.length-1,pic|0)),notes:r.list.map(([t,c])=>[t-from,c])});save();desk.rec=null;return true
  }
  function playSong(i){
    const s=have.own[i];if(!desk||!s)return false;hush();if(desk.playing===i){desk.playing=-1;return true}
    desk.playing=i;for(const [t,c] of s.notes)later(time+.15+t/100,me(),desk.paws?code(string(c),0):c,'own');
    desk.until=time+.8+s.notes[s.notes.length-1][0]/100;return true
  }
  function dropSong(i){if(have.own[i]){hush();if(desk)desk.playing=-1;have.own.splice(i,1);save()}}

  // A finger on string `s` of the neck, `col` 0 the open place, 1…3 the frets, 4 the hole. `slid`: it came from
  // another string. The place that sounds, -1: a string that is silent in this chord, null: nothing.
  function touch(s,col,slid=false){
    if(!desk||!my()||s<0||s>5)return null;
    let f=col>3?0:col;const ch=desk.chord>=0?chords[desk.chord].frets:null;
    if(desk.paws||desk.role===BASS)f=0;else if(ch&&(slid||col===0||col>3)){f=ch[s];if(f<0){emit('thud',{x:1.5,z:spots[0].z});return -1}}
    const c=code(s,f);if(desk.echo&&(desk.echo.phase==='show'||desk.echo.phase==='wait'))return null;
    ring(me(),c);const r=desk.rec;if(r&&r.on)r.list.push([round(r.t*100),c]);
    if(desk.playing>=0&&desk.mode==='own'&&!(r&&r.on)){hush('own');desk.playing=-1}
    if(desk.echo)echoTouch(c);else if(desk.task)taskTouch(c);
    return c
  }
  const lift=s=>{if(desk)emit('let',{s})};
  // A picture of a chord: the hand lies down, and once over all strings from the thick one to the thin.
  function strum(i){
    if(!desk||!my())return;desk.chord=i;if(i<0||!chords[i])return;let n=0;
    for(let s=5;s>=0;s--){const f=chords[i].frets[s];if(f<0)continue;const at=time+.034*n++;later(at,me(),code(s,f),'',.82);if(desk.rec&&desk.rec.on)desk.rec.list.push([round((desk.rec.t+.034*(n-1))*100),code(s,f)])}
  }
  // What shines on the neck now: {c, next, ring 0…1 how soon, finger, help}.
  function light(){
    if(!desk)return null;
    if(desk.role===BASS){const q=on[lead()];if(!q||q.mode!==2||!tunes[q.tune])return null;const b=basses(q.tune)[q.bar];return b?{c:code(b.s,0),next:-1}:null}
    const e=desk.echo,t=desk.task;
    if(e)return e.light>=0?{c:e.light,next:-1,show:true}:e.phase==='play'&&e.wrong>1?{c:e.list[e.i],next:-1,faint:true}:null;
    if(!t||t.phase!=='go'||!ready(t))return null;
    if(t.kind===2&&t.here<3)return null;
    const s=t.steps[t.i],n=t.steps[t.i+1];
    return {c:s.c,next:n&&!s.tail.length&&t.kind!==2?n.c:-1,ring:t.kind===1?max(0,min(1,(s.at-t.at)/3)):-1,finger:t.right?t.right[t.i%t.right.length]:'',help:t.here>1}
  }
  const known={},basses=i=>known[i]||(known[i]=read(tunes[i],!tunes[i].part).bass);

  // ---- Every step
  function tick(dt){
    time+=dt;howl+=dt;now.warm=max(0,(now.warm||0)-dt*.16);now.foot=(now.foot===undefined?9:now.foot)+dt;now.huh=max(0,(now.huh||0)-dt);now.yay=max(0,(now.yay||0)-dt);
    if(desk&&(!my()||desk.h!==me())){desk=null;out=[]}
    for(let i=0;i<queue.length;)if(queue[i].at<=time){const n=queue.splice(i,1)[0];if(on[n.h])ring(n.h,n.c,n.how,n.gain,n.told)}else i++;
    const L=lead();
    for(const h of heroes){
      const q=on[h];if(!q)continue;const b=w.body(h);
      if(!b){free(q);delete on[h];if(desk&&desk.h===h)desk=null;continue}
      q.t+=dt;q.hit+=dt;q.teach=max(0,(q.teach||0)-dt);
      if(q.out){q.out+=dt;q.k=max(0,q.k-dt/(q.slow||.32));if(q.k<=0){off(h,false);continue}}
      else q.k=min(1,q.k+dt/.42);
      const own=!w.away(b);
      if(own&&!q.out){
        // A friend who listens gets a player, a round wants him, something stronger has him, the guitar is gone.
        if(h!==me()&&(w.live(h)||taken(b)||!L||w.other(b))){off(h);continue}
        // The guitar is free again: whoever sits beside it takes it and goes on.
        if(h===me()&&q.role===BASS){alone=L?0:alone+dt;if(alone>.9){alone=0;closeDesk();free(q);begin(h,0,LEAD);openDesk(LEAD);report(h);continue}}
      }else if(!own){
        // His own screen says every few seconds that he is still there. A lost word must not leave him in the air.
        const p=spots[q.spot];q.lost=q.k>=1&&hypot(b.x-(p.rug?p.x:sits(h)),b.z-p.z)>.4?q.lost+dt:0;
        if(time-q.heard>9||q.lost>1.3){free(q);delete on[h];continue}
      }
      pose(q,b,dt)
    }
    said+=dt;if(said>3.5){said=0;for(const h of heroes)if(on[h]&&!on[h].out&&mine(h))report(h)}
    if(out.length&&time-outAt>.42)flush();
    if(L)invite(dt);
    if(!desk)return;
    desk.t+=dt;desk.good=max(0,desk.good-dt*2.5);desk.oops=max(0,desk.oops-dt*1.6);
    if(desk.playing>=0&&time>desk.until)desk.playing=-1;
    const r=desk.rec;if(r&&r.on){r.t+=dt;if(r.t>=longest)record()}
    if(desk.echo)echoTick(dt);else if(desk.task)taskTick(dt)
  }
  // Friends whom nobody plays hear it, come and sit down. He who leads them sends them.
  let wish=0;
  function invite(dt){
    wish+=dt;if(wish<1.4)return;wish=0;
    if(on[lead()].t<2.5||rounds&&rounds.now&&rounds.now())return;
    for(const h of ['dog','red','cat','girl']){
      const b=w.body(h);if(!b||on[h]||h===me()||!w.here(h)||!w.alone(b)||w.live(h)||taken(b)||w.other(b)||w.aide.busy(h))continue;
      const s=seatFor(EAR,h);if(s<0)return;const p=spots[s],to={x:p.rug?p.x:front,z:p.z};
      w.aide.start(function*(k){yield* k.bring(b,to,1.9,.1,9);if(lead()&&!on[h]&&gap(b,to)<.5&&seatFor(EAR,h)>=0){yield;w.kit.rest(b,.01);join.push(h)}},h,{name:'strings'});return
    }
  }
  // Seated after the walk is over: as long as an aide has him he is not free.
  const join=[];
  function settle(){while(join.length){const h=join.shift();if(!on[h]&&lead()&&mine(h)&&!w.live(h))enter(h,EAR)}}

  // Whoever comes too late for the guitar sits down beside it.
  function* walk(k){
    for(let n=0;n<2;n++){
      const role=lead()?BASS:LEAD,s=seatFor(role,me());if(s<0)return;const p=spots[s],b=w.lead(),to={x:p.rug?p.x:front,z:p.z};
      yield* k.bring(b,to,2.3,.1,8);if(gap(b,to)>.6)return;
      if((lead()?BASS:LEAD)!==role)continue;
      yield* k.look(b,{x:3,z:p.z},.12);sat=true;return
    }
  }
  let sat=false;
  const start=()=>{if(!on[me()])w.play(walk,{soft:true,name:'strings'})};
  return {on,spots,now,have,queue,lead,touch,lift,strum,light,mode,pick,record,keepSong,playSong,dropSong,leave,ring,
    again(){if(desk&&desk.echo&&desk.echo.phase==='play'){desk.echo.phase='show';desk.echo.t=0;desk.echo.k=-1}},
    board:()=>desk,flip(){have.flip=!have.flip;save();return have.flip},
    has:b=>!!on[heroOf(b)],busy:()=>!!my(),
    tick(dt){if(sat){sat=false;if(!on[me()])enter(me(),lead()?BASS:LEAD)}settle();tick(dt)},
    offers(b){
      if(on[me()])return none;
      return lead()?[{id:'strings-join',label:'Вместе!',icon:'strings-duo',at:{x:front,z:spots[0].z},range:1.7,bias:-.4,soft:true,scene:walk}]:
        [{id:'strings-take',label:'Гитара',icon:'strings',at:{x:front,z:-2.55},range:1.05,bias:.05,soft:true,scene:walk}]
    },
    prompt:()=>null,nameless:b=>!!desk&&!!on[heroOf(b)],jump(){if(!my())return false;leave();return true},
    // A finger beside the neck does nothing: only the cross puts the guitar away.
    tap:()=>!!my(),steer:()=>!!my(),
    release(){if(my())off(me())},gone(h){if(!on[h])return;const mineNow=mine(h);off(h,mineNow)},
    greet(){for(const h of heroes)if(on[h]&&!on[h].out&&mine(h))report(h)},
    hear(from,n,i,...v){
      const h=heroes[i];if(!h)return;
      if(n===1){
        const [s,role,m,tune,bar]=v;
        if(mine(h))return;
        if(!(s>=0)){const q=on[h];if(q&&!q.out){q.out=1e-6;if(q.role===LEAD)emit('back',{h,x:1.6,z:-2.2})}return}
        // Two take the guitar in the same moment: the first in the list has it, the other one plays along.
        if(role===LEAD){const l=lead();if(l&&l!==h){if(idx(l)<idx(h)){if(l===me())report(l);return}if(l===me()){off(me());sat=true;emit('late',{})}else off(l,mine(l))}}
        let q=on[h];if(q&&(q.out||q.role!==role||q.spot!==s)){free(q);q=null}if(!q)q=begin(h,s,role);
        if(q){q.heard=time;q.mode=m;q.tune=tune;q.bar=max(0,bar|0)}
      }else if(n===2){
        const q=on[h];if(!q||mine(h))return;q.heard=time;const [from,...list]=v,k=clocks[h];
        // His clock and mine: the beat of his notes stays as it was, a slow post only shifts all of them.
        let shift=k===undefined?1e9:k;const last=(list[list.length-1]>>5)/100,at=from/100;
        if(shift+at<time-.1||shift+at>time+1.6)shift=time+.12-at;
        clocks[h]=shift;for(const m of list)if(Number.isInteger(m)&&m>=0&&(m&31)<24)later(shift+at+(m>>5)/100,h,m&31,'far',.9,false)
      }else if(n===3){const q=on[h];if(q&&!mine(h)){[q.mode,q.tune,q.bar]=v;q.heard=time}}
      else if(n===4&&!mine(h)){if(v[0]===2)now.yay=2.2;emit(v[0]===2?'bravo':'star',{x:1.4,z:spots[0].z,far:true,stars:0})}
    },
    // The players in the upper half, the neck covers the lower one.
    view(){
      if(!desk)return null;const a=now.aspect,z=spots[0].z;
      // On a narrow screen: she alone, or she and I beside her.
      if(a<.8){const m=desk.role===LEAD?z:(z+spots[my().spot].z)/2;return desk.role===LEAD?{x:-.72,y:1.18,z:z+.02,tx:1.6,ty:.38,tz:z,fov:52}:{x:-1.75,y:1.3,z:m,tx:1.6,ty:.06,tz:m,fov:52}}
      if(a>1.7)return {x:-1.35,y:1.25,z,tx:1.6,ty:.12,tz:z,fov:50};
      return {x:-.80,y:1.18,z:z+.06,tx:1.6,ty:.36,tz:z+.02,fov:50}
    },
    menu:()=>[{id:'strings',title:'Гитара',icon:'strings',at:{x:front,z:-2.6},then:start}]
  }
}
