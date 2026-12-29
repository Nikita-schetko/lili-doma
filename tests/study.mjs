// The sums of the lessons (src/study-topics.js), who gets which (src/study-rules.js), and the tickets they earn.
import assert from 'node:assert/strict';
import {topics,make,plusSteps,minusSteps,many,codeOf,decode,dice} from '../src/study-topics.js';
import {makePupil,defaults,clean,usual,learn} from '../src/study-rules.js';
import {defaults as law,makeTickets} from '../src/tickets.js';
const count=e=>Function('return ('+e+')')(),clockOf=([h,m])=>h+':'+(m<10?'0':'')+m;
const seeded=n=>dice(n);

// ---- Every maker, hundreds of tasks: the test counts for itself
let made=0;
for(const t of topics)for(const level of [1,2,3]){
  const places={},texts=new Set();
  for(let i=0;i<400;i++){
    const q=make(t.id,level,seeded(i*7+level)),why=t.id+' '+level+': '+(q.words||q.text)+' '+q.options.join(' ')+' -> '+q.answer;made++;
    assert(q.options.length>=3&&q.options.length<=4,why);assert.equal(new Set(q.options).size,q.options.length,'twice the same: '+why);assert(q.options.includes(q.answer),why);assert(q.options.every(o=>typeof o==='string'&&!/NaN|undefined|null/.test(o)),why);
    if(q.expr&&q.kind!=='missing')assert.equal(count(q.expr),+q.answer,why);
    if(q.kind==='missing'){assert.equal(count(q.expr.replace('=','===').replace('x',q.answer)),true,why);for(const o of q.options)if(o!==q.answer)assert(!count(q.expr.replace('=','===').replace('x',o)),why)}
    if(q.kind==='compare'){const side=s=>count(s.replace(/−/g,'-').replace(/(\d+) дм/g,'$1*10').replace(/ см/g,'')),[a,b]=q.text.split('□').map(side);assert.equal(a<b?'<':a>b?'>':'=',q.answer,why);assert.deepEqual([a,b],q.values,why)}
    if(q.kind==='length'){const [a,b]=q.text.split('=').map(s=>s.replace('□',q.answer)),cm=s=>{let n=0;s.replace(/(\d+) (дм|см)/g,(m,k,u)=>{n+=k*(u==='дм'?10:1)});return n};assert.equal(cm(a),cm(b),why);for(const o of q.options)if(o!==q.answer)assert.notEqual(cm(a),cm(q.text.split('=')[1].replace('□',o)),why)}
    if(q.kind==='clock'){assert.equal(clockOf(q.pic.clock),q.answer,why);assert(q.options.every(o=>/^(1[0-2]|[1-9]):[0-5]\d$/.test(o)),why)}
    if(q.kind==='perimeter'){const s=q.pic.sides,m=Math.max(...s);assert(s.length===4||s.reduce((a,b)=>a+b)-m>m,'no such triangle '+why)}
    if(!['compare','clock'].includes(q.kind)&&/^\d+$/.test(q.answer)){const top=t.grade===4?10000:t.grade===3&&!t.times?1000:100;assert(q.options.every(o=>+o>=0&&+o<=top),why);places[q.options.indexOf(q.answer)]=(places[q.options.indexOf(q.answer)]||0)+1;assert(q.options.every((o,k)=>!k||+o>+q.options[k-1]),'not in a row '+why)}
    if(!t.times)assert(!/[·×*:]/.test((q.text+(q.words||'')+q.steps.map(s=>s.text).join('')).replace(/\d+:\d\d/g,'').replace(/: /g,' ')),'multiplication in '+why);
    // Lili shows it: every line of hers is right, the cookies fit into the boxes, the last line has the answer.
    assert(q.steps.length>=1&&q.steps.length<=9,why+' '+q.steps.length);
    for(const s of q.steps){assert(s.text.length<62,s.text);const m=s.text.match(/(\d+) ([+−]) (\d+) = (\d+)/);if(m)assert.equal(m[2]==='+'?+m[1]+ +m[3]:m[1]-m[3],+m[4],why+' '+s.text);
      if(s.from!==undefined){assert(s.from>=0&&s.from+(s.add||0)<=100&&s.from-(s.take||0)>=0,why);if(s.add)assert.equal(s.from+s.add,+s.text.match(/= (\d+)/)[1])}}
    if(q.kind==='sum'&&!t.times||q.kind==='perimeter')assert(q.steps[q.steps.length-1].text.includes('= '+q.answer),why+' | '+q.steps.map(s=>s.text));
    if(q.words)assert(q.words.length<130&&!/ {2}/.test(q.words),q.words);
    texts.add((q.words||q.text)+JSON.stringify(q.pic||''))
  }
  assert(texts.size>(t.times?6:t.id==='tiny'||t.id==='clock'||level===1?7:18),t.id+' '+level+' is always the same: '+texts.size);
  const n=Object.values(places);if(n.length&&!['tiny','teens'].includes(t.id)&&!t.times)assert(n.length===4&&Math.min(...n)>12,t.id+' '+level+': the right one stands always at the same place '+JSON.stringify(places))
}
// The topics are what their names promise.
const nums=(id,l,i)=>make(id,l,seeded(i)).expr.split(/[+-]/).map(Number);
for(let i=0;i<300;i++)for(const l of [1,2,3]){
  let [a,b]=nums('plus',l,i);assert(a%10+b%10<10&&a+b<100,'plus '+a+' '+b);[a,b]=nums('minus',l,i);assert(a%10>=b%10,'minus '+a+' '+b);
  [a,b]=nums('over',l,i);assert(b<10&&a%10+b>=10,'over '+a+' '+b);[a,b]=nums('under',l,i);assert(b<10&&a%10<b,'under '+a+' '+b);
  [a,b]=nums('over2',l,i);assert(b>10&&a%10+b%10>=10&&a+b<=100,'over2 '+a+' '+b);[a,b]=nums('under2',l,i);assert(b>10&&a%10<b%10&&a>b,'under2 '+a+' '+b)
}
assert.deepEqual(plusSteps(38,5).map(s=>s.text),['38 + 2 = 40','40 + 3 = 43']);assert.deepEqual(minusSteps(62,27).map(s=>s.text),['62 − 20 = 42','42 − 2 = 40','40 − 5 = 35']);assert.deepEqual(plusSteps(38,25).map(s=>s.text),['38 + 20 = 58','58 + 2 = 60','60 + 3 = 63']);
assert.deepEqual([1,2,5,11,12,21,22,25].map(n=>many(n,'а','б','в')).join(''),'абвввабв');
for(const t of topics){const c=codeOf(t.id,3,9999);assert(c<1e6&&decode(c).topic===t.id&&decode(c).level===3);assert.deepEqual(decode(c),decode(c))}
assert.equal(decode(999999),null);

// ---- What is open
const memory=()=>{let v=null;return {read:()=>v&&JSON.parse(v),write(x){v=JSON.stringify(x)}}};
// The whole page is reproducible from its number, even the similar task after a slip.
{
  const pupil=makePupil({book:memory(),sheet:memory(),random:seeded(31)});
  const same=({code,...task})=>{assert(Number.isInteger(code)&&code>=0&&code<1e6);assert.deepEqual(decode(code),task)};
  for(const {id} of topics){
    pupil.apply({topics:topics.reduce((o,t)=>(o[t.id]=t.id===id?'on':'off',o),{})});
    for(const task of pupil.deal()){assert.equal(task.topic,id);same(task);same(pupil.again(task))}
    if(id==='tiny')assert.equal(pupil.deal(1,{dice:()=>0})[0].code,0)
  }
}
let now=100;const book=memory(),sheet=memory(),child=(n=3)=>makePupil({book,sheet,day:()=>now,random:seeded(n)});
let p=child();const times=topics.filter(t=>t.times).map(t=>t.id);
for(const g of [1,2,3,4])for(const t of topics)if(t.times)assert.equal(usual(t,g),'off','multiplication opens by itself');
assert.deepEqual(p.opened(),['plus','minus','over','under','over2','under2','compare','missing','story','clock','length']);
assert.equal(defaults.sums,law.sums);assert.equal(defaults.on,true);assert.equal(defaults.topics.times2,'off');assert.equal(defaults.topics.story2,'later');
for(let i=0;i<300;i++)for(const t of p.deal(5).concat(decode(p.code())))assert(!times.includes(t.topic)&&!/[·×]/.test(t.text));
// One easy, one hard; not five times the same.
for(let i=0;i<60;i++){const l=p.deal(5);assert.equal(l.length,5);assert.equal(l[0].level,1);assert(new Set(l.map(t=>t.topic)).size>=3,l.map(t=>t.topic).join());assert.equal(new Set(l.map(t=>t.text+(t.words||'')+t.answer)).size,5)}
// ---- Eight of ten, and on two days
const story=(ok)=>p.note(make('story',2,seeded(1)),ok,'0');
for(let i=0;i<10;i++)assert.equal(story(true).learned,'');assert(!p.learned('story')&&!p.open('story2'),'learned in one day');
now++;let r=story(true);assert.equal(r.learned,'story');assert.deepEqual(r.opened,['story2']);assert(p.open('story2'));assert.equal(story(true).learned,'','only once');
for(let i=0;i<4;i++)story(false);assert(p.learned('story'),'learned is learned');assert(p.skill('story')<.75);
p=child(5);assert(p.learned('story')&&p.open('story2'),'forgotten after a new start');
const h=p.history().topics.find(t=>t.id==='story');assert.equal(h.right,12);assert.equal(h.wrong,4);assert.equal(h.misses.length,4);assert(h.misses[0].said==='0'&&h.misses[0].right);
// What goes badly comes more often.
const often=id=>{let n=0;for(let i=0;i<300;i++)n+=p.deal(5).filter(t=>t.topic===id).length;return n},a=often('under2');for(let i=0;i<5;i++)p.note(make('under2',2,seeded(i)),false,'1');const b=often('under2');assert(b>a*1.25,'the hard one does not come back: '+a+' '+b);
assert.equal(p.level('under2'),1,'and it is not made easier');for(let i=0;i<60;i++){const q=make('under2',2,seeded(i)),n=p.again(q);assert(n.topic===q.topic&&n.answer!==q.answer&&n.level<=q.level)}
assert.equal(p.finish(0),3);assert.equal(p.finish(2),2);
// ---- Settings
p.apply({grade:2,topics:{times2:'on',plus:false},sums:3,games:{bike:20,swing:5},trials:'x',on:false});
assert(p.open('times2')&&!p.open('plus'));assert.equal(p.rules.sums,3);assert.deepEqual(p.rules.games,{bike:20});assert.equal(p.rules.trials,3);assert.equal(p.rules.on,false);
{let seen=0;for(let i=0;i<200;i++)seen+=p.deal().filter(t=>t.topic==='times2').length;assert(seen>10,'switched on and never seen')}
p=child(6);assert(p.open('times2'),'the settings are forgotten');
for(const bad of [null,5,'x',[],{topics:5,games:'no',grade:99,sums:-4,perfect:0},{topics:{plus:'later'}}]){const c=clean(bad);assert(c.sums>=1&&c.grade>=1&&c.grade<=4&&c.perfect>=c.reward&&c.topics.plus==='on'||c.grade===4,JSON.stringify(c))}
p.apply({grade:1});assert.deepEqual(p.opened(),['tiny','teens','ten']);p.apply({grade:3});assert(p.open('hundreds')&&p.open('over2')&&!p.open('times9')&&!p.open('ten'));p.apply({topics:topics.reduce((o,t)=>(o[t.id]='off',o),{})});assert.equal(p.deal(5).length,5,'nothing is open: something still comes');
assert.equal(learn.right,8);
// ---- The tickets: who has never played is not told of them; the book shows its own, a word for the rest
{
  let clock=5000,kept=null;const seen=[],t=makeTickets({now:()=>clock,read:()=>kept,write:v=>{kept=JSON.parse(JSON.stringify(v))}});t.show=d=>seen.push(d.why+(d.quiet?'!':''));
  t.earn(2);assert.equal(t.count(),0,'earned without any sums');t.ready=true;assert(!t.known());for(let i=0;i<3;i++)assert(t.take('bike')&&(clock+=1000));assert(t.known()&&!t.trials('bike'));
  assert.equal(t.count(),0);t.earn(2,true);assert(t.take('bike'));assert.equal(t.count(),1);clock+=3600;assert.equal(t.drip(),1);assert.deepEqual(seen,['free','free','free','earned!','spent','gift']);
  t.rules({on:false});t.earn(3);assert.equal(t.count(),2,'tickets are switched off');assert(t.can('worm'))
}
console.log('study: ok, '+made+' tasks');
