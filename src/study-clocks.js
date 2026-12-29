// Count time from a picture, forwards and backwards. A position in a deck
// picks the starting hands, the length of the walk and its direction.
const decks={
  clock:[{tick:60,walks:[60]},{tick:30,walks:[30]},{tick:30,walks:[90,120]}],
  minutes:[{tick:15,walks:[15]},{tick:5,walks:[5,10]},{tick:5,walks:[20,25,35,45]}]
};
const dial=12*60;
export function clockCount(id,level){
  const {tick,walks}=decks[id][level-1];
  return dial/tick*walks.length*2
}
function hands(time){
  const n=(time+dial)%dial;
  return [Math.floor(n/60)||12,n%60]
}
function timeOf(time){
  const [h,m]=hands(time);
  return h+':'+(m<10?'0':'')+m
}
const span={30:'полчаса',60:'час',90:'полтора часа',120:'два часа'};
export function clockExtra(id,level,seed){
  const {tick,walks}=decks[id][level-1],tickCount=dial/tick;
  const start=seed%tickCount*tick,way=Math.floor(seed/tickCount)%(walks.length*2);
  const sign=way%2?-1:1,minutes=walks[Math.floor(way/2)],end=start+sign*minutes,answer=timeOf(end);
  const period=span[minutes]||minutes+' минут',direction=sign>0?' вперёд':' назад';
  const ask=sign>0?'Что покажут часы через '+period+'?':'Что показывали часы '+period+' назад?';
  const pic={clock:hands(start)},steps=[{text:'Сейчас '+timeOf(start),clock:pic.clock,hand:minutes>=60?'h':'m'}];
  if(id==='clock'){
    if(minutes>=60)steps.push({text:'Короткую на час'+direction,clock:hands(start+sign*60),hand:'h'});
    if(minutes===120)steps.push({text:'Ещё на час'+direction,clock:hands(end),hand:'h'});
    if(minutes%60)steps.push({text:'Длинную на полкруга'+direction,clock:hands(end),hand:'m'})
  }else{
    const n=minutes/5;
    steps.push({text:'От числа до числа 5 минут',clock:pic.clock,hand:'m'},
      {text:n+(n===1?' шаг':n<5?' шага':' шагов')+direction,clock:hands(end),hand:'m'})
  }

  // Standing still, going the other way, missing a mark or missing the hour.
  const slips=[start,start-sign*minutes,end+sign*tick,end-sign*tick,end-sign*60,end+sign*60]
    .map(timeOf).filter((x,i,l)=>x!==answer&&l.indexOf(x)===i);
  const options=[];
  let key=seed*17+3;
  while(options.length<3){
    const n=slips.length;
    options.push(slips.splice(key%n,1)[0]);key=Math.floor(key/n)
  }
  // For any one question and minute each button is right in three of the twelve hours.
  options.splice((Math.floor(start/60)+start%60+way)%4,0,answer);
  return {topic:id,level,kind:'clock',ask,text:'',answer,options,pic,steps}
}
