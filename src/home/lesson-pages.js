import {decode} from '../study-topics.js';

// Only the current page travels. 5 = page, 6 = look / still looking / close, 7 = point.
// With the game number and the sign of the flat there is room for eight numbers per word.
// Stage 0: asking, 1: answered, 2+step: explaining, -1: explained, -2: break.
// A choice is -1 or an option index, 10…109 is the running count of barks.
const int=(v,lo,hi)=>Number.isInteger(v)&&v>=lo&&v<=hi;
function pack({code,total,at,stage,choice,barks,eaten,redo}){
  return [code,total*100+at,stage,barks>=0?10+barks:choice,eaten+(redo?16:0)]
}
export function readPage(code,progress,stage,value,flags){
  const total=Math.floor(progress/100),at=progress%100;
  if(!int(total,1,20)||!int(at,0,total-1)||!int(code,0,999999)||!int(flags,0,31))return null;
  if(stage===-2)return {stage,total,at};
  const t=decode(code);if(!t||!int(stage,-1,t.steps.length+1))return null;
  const barks=value>=10?value-10:-1,choice=barks<0?value:-1,eaten=flags&15;
  if(barks>=0){
    if(t.kind!=='sum'||!int(barks,stage===0?0:1,99)||eaten)return null
  }else if(!int(choice,stage===0?-1:0,stage===0?-1:t.options.length-1)||eaten>>t.options.length||eaten&(1<<choice))return null;
  return {task:t,total,at,stage,choice,barks,eaten,redo:!!(flags&16)}
}

export function lessonPages({w,now,emit,tell,near}){
  let readers={},latest=null,revision=0,sendAt=0,pending=false,repeatAt=0,askAt=0,heard=0,pointAt=0;
  const mine=()=>now.who===w.me();
  function faces(){emit('readers',{heroes:Object.keys(readers)})}
  function gone(h){if(readers[h]){delete readers[h];faces()}}
  function close(){
    if(!now.looking)return;
    now.looking=false;tell(6,now.session,0);emit('shut')
  }
  function reset(){
    close();readers={};latest=null;revision=sendAt=pointAt=repeatAt=0;pending=false
  }
  function look(){
    if(!now.session||mine()||now.looking||!near(w.lead()))return;
    now.looking=true;heard=w.time;askAt=w.time+1;revision=0;
    emit('look',{h:now.who});if(now.looking)tell(6,now.session,1)
  }
  function send(){
    if(!latest||!Object.keys(readers).length){pending=false;return}
    // Several very quick barks become one count, leaving room for movement and moods.
    pending=true;if(w.time<sendAt)return;
    pending=false;sendAt=w.time+.12;tell(5,now.session,revision,...pack(latest))
  }
  function write(page){
    if(!mine()||!now.open)return;
    // The choice itself is only on screen for a second, too short to wait for a refresh.
    repeatAt=page.stage===1?w.time+.4:0;latest=page;revision++;send()
  }
  function point(i){
    if(!now.looking||!revision||w.time<pointAt)return false;
    pointAt=w.time+1.8;tell(7,now.session,revision,i);return true
  }
  function hear(from,n,session,v,...rest){
    if(!session||session!==now.session||from===w.me()||!w.live(from))return;
    if(n===5&&now.looking&&from===now.who&&int(v,1,1000000)&&v>=revision){
      if(v===revision){heard=w.time;return}
      const page=readPage(...rest);if(!page)return;
      heard=w.time;revision=v;now.low=page.stage<0||page.stage>=2?1:0;
      emit('page',{page})
    }else if(n===6&&mine()){
      if(!v){gone(from);return}
      if(v!==1||!near(w.body(from)))return;
      const fresh=!readers[from];readers[from]=w.time+7;
      if(fresh&&now.open)faces();send()
    }else if(n===7&&mine()&&readers[from]&&near(w.body(from))&&w.time>=pointAt){
      if(v!==revision||!latest||latest.stage!==0||!int(rest[0],0,latest.barks>=0?1:3))return;
      pointAt=w.time+1.8;emit('point',{h:from,i:rest[0]})
    }
  }
  function tick(){
    if(now.looking){
      // Asking again also brings back a page lost on the way, even when nobody taps.
      if(!near(w.lead())||w.time-heard>8){close();return}
      if(w.time>=askAt){askAt=w.time+(revision?2.5:1);tell(6,now.session,1)}
    }else if(mine()){
      for(const h in readers)if(w.time>readers[h]||!near(w.body(h)))gone(h);
      if(repeatAt&&w.time>=repeatAt){repeatAt=0;send()}else if(pending)send()
    }
  }
  return {reset,look,close,write,point,hear,tick,gone,faces}
}
