// One short course at a time. An order is shared, a tap is a request, and only
// the host may start the bite. The same clock drives the mouths, food and UI.
const phases=['idle','pick','bite','done','gift'];
const start=12,gift=13,base=65536;
export const biteDuration=3.6;
const helpDelay=4,crunch=1.55;
export function readBreakfast(word){
  const data=word-base,key=Math.floor(data/256),round=Math.floor(key%16/5),phase=phases[key%16%5];
  const mask=(data>>4)&15,ready=data&15,series=Math.floor(key/16);
  if(data<0||series>220||round>2||(ready&~mask))return null;
  if(phase==='idle'?round||mask:!mask||!series)return null;
  if(phase==='gift'&&(round||ready||mask&(mask-1)))return null;
  if(phase==='done'&&round!==2||phase==='bite'&&ready!==mask)return null;
  return {key,round,phase,mask,ready,series}
}
export function makeBreakfast({q,cooks,w,team,diners,mine,host,change,emit,tell}){
  const meal={},bit=h=>1<<cooks.indexOf(h),now=()=>meal.phase,active=()=>now()==='pick'||now()==='bite';
  const bits=()=>diners().reduce((a,h)=>a|bit(h),0);
  const token=()=>meal.series*16+meal.round*5+phases.indexOf(now());
  let pending=null,offered=0,helpAfter=0;
  function reset(){
    pending=null;helpAfter=0;
    Object.assign(meal,{phase:'idle',round:0,series:0,ready:0,mask:0,t:0})
  }
  reset();
  // All three orders are different, even on the second helping. Different
  // animals ask for different treats, so friends have to look at their own icon.
  function wish(h){
    const seed=q.sid+meal.series;
    return (seed+cooks.indexOf(h)+(seed%2?1:2)*meal.round)%3
  }
  function target(){
    if(now()!=='pick'||!mine())return '';
    const h=w.me();
    if(!(meal.mask&bit(h)))return '';
    if(!(meal.ready&bit(h)))return h;
    if(w.time<helpAfter||meal.t<helpDelay)return '';
    return team().find(k=>meal.mask&bit(k)&&!(meal.ready&bit(k)))||''
  }
  function advance(phase,round,mask){
    pending=null;
    Object.assign(meal,{phase,round,mask,t:0,ready:phase==='bite'||phase==='done'?mask:0});
    if(phase==='pick')helpAfter=w.time+helpDelay;
    if(phase==='done')emit('full');
    change()
  }
  function answer(h,key,n){
    if(!host()||!q.crew[h]||key!==token()||!Number.isInteger(n)||n<0||n>16)return;
    if(n===start&&(now()==='idle'||now()==='done')){
      meal.series=meal.series%220+1;advance('pick',0,bits());return
    }
    if(n>=gift&&now()==='idle'){
      const who=cooks[n-gift];
      if(!diners().includes(who))return;
      meal.series=meal.series%220+1;q.receiver=n-gift;
      advance('gift',0,bit(who));return
    }
    if(n>=start||now()!=='pick'||!(meal.mask&bit(h)))return;
    const who=cooks[Math.floor(n/3)],id=bit(who);
    if(!(meal.mask&id)||meal.ready&id||n%3!==wish(who))return;
    if(h!==who&&(!(meal.ready&bit(h))||meal.t<helpDelay))return;
    meal.ready|=id;
    if(who===w.me())helpAfter=w.time+helpDelay;
    change()
  }
  function request(n){
    if(!mine())return;
    if(host())answer(w.me(),token(),n);
    else{pending={key:token(),n};retry()}
  }
  function retry(){
    const {key,n}=pending;
    if(key!==token()||n<start&&(meal.ready&1<<Math.floor(n/3))){pending=null;return}
    tell(12,q.sid,key,n);offered=w.time+.65
  }
  function choose(h,n){
    if(!h||h!==target())return false;
    const right=n===wish(h);emit('choice',{right});
    if(!right)return false;
    request(cooks.indexOf(h)*3+n);return true
  }
  // After landing, the old plate position is free. Use it for a complete
  // snapshot, including a generation so a late tap cannot start another round.
  function pack(){return base+token()*256+meal.mask*16+meal.ready}
  function unpack({key,round,phase,mask,ready,series},clock){
    const same=key===token();
    if(!same)pending=null;
    if(phase==='pick'&&(!same||!(meal.ready&bit(w.me()))&&ready&bit(w.me())))helpAfter=w.time+helpDelay;
    if((phase==='bite'||phase==='gift')&&clock>=crunch&&clock<crunch+.38&&(!same||meal.t<crunch))emit('bite',{mask});
    Object.assign(meal,{phase,round,series,ready,mask,t:same?Math.max(clock,meal.t):clock});
    if(!same&&phase==='done')emit('full')
  }
  function tick(dt){
    const before=meal.t;meal.t+=dt;
    if((now()==='bite'||now()==='gift')&&before<crunch&&meal.t>=crunch)emit('bite',{mask:meal.mask});
    if(!host()){
      if(mine()&&pending&&w.time>=offered)retry();
      return
    }
    if(pending){const action=pending;pending=null;answer(w.me(),action.key,action.n)}
    if(now()==='pick'){
      const mask=bits(),friends=team().reduce((m,h)=>m|bit(h),0);
      // A free house pet chooses a biscuit after a short sniff.
      const ready=(meal.ready&mask)|(meal.t>.95?mask&~friends:0);
      const dirty=mask!==meal.mask||ready!==meal.ready;
      meal.mask=mask;meal.ready=ready;
      if(mask&&ready===mask&&meal.t>=.48&&q.age>=1.35)advance('bite',meal.round,mask);
      else if(dirty)change()
    }else if(now()==='bite'&&meal.t>=biteDuration){
      if(meal.round<2)advance('pick',meal.round+1,bits());
      else advance('done',2,bits())
    }else if(now()==='gift'&&(meal.t>=biteDuration||!(bits()&meal.mask)))advance('idle',0,0)
  }
  return {meal,reset,cancelPending(){pending=null},tick,choose,wish,target,active,answer,pack,unpack,dine:()=>request(start),
    treat:i=>{if(Number.isInteger(i)&&i>=0&&i<4)request(gift+i)}}
}
