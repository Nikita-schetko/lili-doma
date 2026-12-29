import {topics,topicOf} from './study-topics.js';
import {makeDeck} from './study-deck.js';
import {defaults as law} from './tickets.js';
// The pupil: which topics are open, what comes next, what has been solved and where the mistakes are.
// Kept in this browser. No page: Node plays it, see tests/study.mjs. The page for the grown up uses
// `defaults`, `games`, `states`, `clean()`, `apply()`, `history()`.
//
// The settings, one plain object that may go to the server as it is:
//   grade    1…4, which topics are on when `topics` says nothing about one, see usual()
//   topics   {id:'on'|'later'|'off'}: open now; opens when the topic before it is learned; shut
//   sums     how many tasks make one lesson, `reward` tickets for it, `perfect` without a mistake
//   on       do games cost tickets at all; `trials` free goes in each; `hour` seconds until the next
//            present, `most` of them; `games` {id: minutes, 0: one go}, what is not in it is free
export const states=['on','later','off'];
export const games=[{id:'worm',title:'Паровозик',minutes:0},{id:'battle',title:'Снежный бой',minutes:0},{id:'bike',title:'Велосипед',minutes:15,pro:true},{id:'sleigh',title:'Санки',minutes:15,pro:true},{id:'pro',title:'Все «Профи»',minutes:0}];
// What a class has open by itself. Multiplication never is: somebody grown up opens it.
export const usual=(t,grade)=>t.times||t.grade>grade?'off':t.after?'later':t.on||grade<2||grade>2&&t.grade===grade?'on':t.grade<grade?'off':'on';
export const defaults=Object.assign({grade:2,topics:{}},law,{games:Object.assign({},law.games)});
for(const t of topics)defaults.topics[t.id]=usual(t,2);
const {min,max,floor,round,abs}=Math,num=(v,a,b,d)=>Number.isFinite(+v)&&v!==null&&v!==''?min(b,max(a,round(+v))):d;
// Whatever came over the network or out of an old browser: only what is allowed stays.
export function clean(v){
  const q=v&&typeof v==='object'?v:{},grade=num(q.grade,1,4,2),out={grade,topics:{},games:{}},t=q.topics&&typeof q.topics==='object'?q.topics:{};
  for(const x of topics){const s=t[x.id];out.topics[x.id]=s===true?'on':s===false?'off':states.indexOf(s)>=0&&(s!=='later'||x.after)?s:usual(x,grade)}
  out.sums=num(q.sums,1,20,law.sums);out.reward=num(q.reward,0,9,law.reward);out.perfect=max(out.reward,num(q.perfect,0,9,law.perfect));
  out.on=q.on===undefined?law.on:!!q.on;out.trials=num(q.trials,0,20,law.trials);out.hour=num(q.hour,300,86400,law.hour);out.most=num(q.most,0,9,law.most);
  const g=q.games&&typeof q.games==='object'?q.games:law.games;for(const x of games)if(x.id in g&&g[x.id]!==false)out.games[x.id]=num(g[x.id],0,120,x.minutes);
  return out
}
// Learned: eight right ones among the last ten, and not all on one day.
export const learn={right:8,of:10,days:2};
const box=name=>({read(){try{return JSON.parse(localStorage.getItem(name))}catch(e){return null}},write(v){try{localStorage.setItem(name,JSON.stringify(v))}catch(e){}}});
const today=()=>{const d=new Date();return floor((d.getTime()/60000-d.getTimezoneOffset())/1440)};

function description(t){
  if(t.pic&&t.pic.clock){
    const [h,m]=t.pic.clock;
    return h+':'+(m<10?'0':'')+m+' · '+t.ask
  }
  return t.words||t.text
}

export function makePupil({book=box('lili.3d.lessons'),sheet=box('lili.3d.lessons.rules'),day=today,random=Math.random}={}){
  let rules=clean(sheet.read());
  const got=book.read()||{},have={topics:{},misses:[],sets:0,perfect:0,runs:[0,0]};
  for(const t of topics){const q=got.topics&&got.topics[t.id];if(q&&Array.isArray(q.last))have.topics[t.id]={right:q.right|0,wrong:q.wrong|0,learned:q.learned?1:0,last:q.last.filter(x=>Array.isArray(x)&&x.length===2).slice(-learn.of).map(x=>[x[0]?1:0,+x[1]||0])}}
  if(Array.isArray(got.misses))have.misses=got.misses.filter(m=>m&&topicOf(m.id)).slice(-40);
  have.sets=got.sets|0;have.perfect=got.perfect|0;if(Array.isArray(got.runs))have.runs=[got.runs[0]|0,got.runs[1]|0];
  const notebook=makeDeck(got.pages),court=makeDeck([],true);
  // A round in the yard can save progress before the notebook is opened.
  have.pages=notebook.codes();
  let lesson=[];
  const save=()=>book.write(have);
  const keepPages=()=>{have.pages=notebook.codes();save()};
  const note=id=>have.topics[id]||(have.topics[id]={right:0,wrong:0,learned:0,last:[]});
  const learned=id=>!!(have.topics[id]&&have.topics[id].learned);
  const open=id=>{const t=topicOf(id),s=t&&rules.topics[id];return s==='on'||s==='later'&&learned(t.after)};
  const opened=()=>topics.filter(t=>open(t.id)).map(t=>t.id);
  // 0…1: how well it goes. Nobody knows yet: the first ones in the list are easier.
  function skill(id){
    const l=have.topics[id]?have.topics[id].last:[],all=opened(),i=max(0,all.indexOf(id)),guess=.78-.36*i/max(1,all.length);
    return (l.reduce((n,x)=>n+x[0],0)+guess*2)/(l.length+2)
  }
  const level=id=>{const k=skill(id);return k<.52?1:k<.86?2:3},recent=id=>have.misses.some(m=>m.id===id&&!m.done);
  const roll=(list,weight,random)=>{let all=0;const w=list.map(x=>{const n=max(.001,weight(x));all+=n;return n});let k=random()*all;for(let i=0;i<list.length;i++)if((k-=w[i])<0)return list[i];return list[list.length-1]};
  const p={
    // How many lessons: each has its sticker.
    get sets(){return have.sets},
    get rules(){return rules},day,skill,level,open,opened,learned,
    apply(v){rules=clean(v);sheet.write(rules);return rules},
    // One easy, three near the child's current level, one harder.
    deal(n=rules.sums,{run=false,dice=random}={}){
      let ids=opened().filter(id=>!run||topicOf(id).run);if(!ids.length)ids=['plus'];
      const out=[],deck=run?court:notebook,used={},left=id=>1/(1+3*(used[id]||0)),old=id=>learned(id)&&!recent(id)?.35:1;
      const by=ids.slice().sort((a,b)=>skill(b)-skill(a)),third=Math.ceil(by.length/3);
      for(let i=0;i<n;i++){
        const slot=run?floor(dice()*4):i%5,easy=slot===0,hard=slot===3;
        const group=easy?by.slice(0,third):hard?by.slice(-third):ids;
        const weight=x=>left(x)*(easy?1:hard?(recent(x)?2.5:1):old(x)*(recent(x)?2:1)*(1.15-abs(skill(x)-.62)));
        const unused=group.filter(x=>!used[x]);
        const first=roll(unused.length?unused:group,weight,dice);
        const difficulty=x=>easy?1:min(run?2:3,level(x)+(hard&&skill(x)>.5?1:0));
        let best=deck.pick(first,difficulty(first),dice,out);
        // If a small topic is exhausted, look elsewhere among the open topics.
        // Never unlock a new level or operation just to get a different question.
        if(best.rank>=3&&ids.length===1){
          // A lesson on just one topic can draw on the other familiar levels.
          const top=min(run?2:3,level(first));
          for(let l=1;l<=top&&best.rank>=3;l++)if(l!==difficulty(first)){
            const q=deck.pick(first,l,dice,out);
            if(q.rank<best.rank||q.rank===best.rank&&q.age<best.age)best=q
          }
        }
        if(best.rank>=3){
          const others=ids.filter(x=>x!==first);
          while(others.length&&best.rank>=3){
            const id=roll(others,weight,dice);others.splice(others.indexOf(id),1);
            const q=deck.pick(id,difficulty(id),dice,out);
            if(q.rank<best.rank||q.rank===best.rank&&q.age<best.age)best=q
          }
        }
        const t=best.t;used[t.topic]=(used[t.topic]||0)+1;out.push(t);deck.keep(t)
      }
      if(!run){lesson=out.slice();keepPages()}
      return out
    },
    again(t){
      let best=notebook.pick(t.topic,t.level,random,lesson,t);
      if((!best||best.rank>=3)&&t.level>1){
        const lower=notebook.pick(t.topic,t.level-1,random,lesson,t);
        if(lower&&(!best||lower.rank<best.rank))best=lower
      }
      const q=best.t;notebook.keep(q);lesson.push(q);keepPages();return q
    },
    // Draw just the one task that is actually sent to the court.
    code(dice=random){return p.deal(1,{run:true,dice})[0].code},
    // What was answered. Gives {learned,opened}: is this topic learned just now, and what has it opened.
    note(t,ok,said=''){
      const q=note(t.topic),before=opened();q[ok?'right':'wrong']++;q.last.push([ok?1:0,day()]);if(q.last.length>learn.of)q.last.shift();
      if(ok){const m=have.misses.filter(m=>m.id===t.topic&&!m.done)[0];if(m)m.done=1}
      else{have.misses.push({id:t.topic,text:description(t),said:String(said),right:t.answer,day:day()});if(have.misses.length>40)have.misses.shift()}
      let now='';if(!q.learned&&q.last.length>=learn.right&&q.last.filter(x=>x[0]).length>=learn.right&&q.last.map(x=>x[1]).filter((d,i,l)=>l.indexOf(d)===i).length>=learn.days){q.learned=1;now=t.topic}
      save();return {learned:now,opened:opened().filter(id=>before.indexOf(id)<0)}
    },
    // A whole lesson is done: how many tickets.
    finish(slips){have.sets++;if(!slips)have.perfect++;save();return slips?rules.reward:rules.perfect},
    ran(ok){have.runs[1]++;if(ok)have.runs[0]++;save()},
    // For the page of the grown up: per topic what was solved, and the last mistakes, newest first.
    history(){return {sets:have.sets,perfect:have.perfect,runs:have.runs.slice(),
      topics:topics.map(t=>{const q=have.topics[t.id]||{right:0,wrong:0,last:[],learned:0};return {id:t.id,title:t.title,grade:t.grade,state:rules.topics[t.id],open:open(t.id),learned:!!q.learned,right:q.right,wrong:q.wrong,last:q.last.map(x=>x[0]),day:q.last.length?q.last[q.last.length-1][1]:0,
        misses:have.misses.filter(m=>m.id===t.id).slice(-8).reverse()}})}}
  };
  return p
}
// One child sits at this browser: the exercise book, the desk and the round in the yard share him.
let one=null;export const pupil=()=>one||(one=makePupil());
// For parent.html, without anything of the game. In the game itself use those of study.js: the prices follow at once.
export const apply=v=>pupil().apply(v),history=()=>pupil().history();
