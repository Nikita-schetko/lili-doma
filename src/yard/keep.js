// What stays in the yard after a walk: a snowman, a kitten who has moved in, flowers.
// One key in the browser for all games. A mark is a whole number, its bits are only ever
// added, so two players can put their yards together without a quarrel: each tells his
// own marks when somebody comes, everybody keeps all of them. No scores in here.
// The place in this list goes over the network: new names go to the end.
export const names=['slide','kitten','house','lili','girl','snowman','sun','dig','grand','sled','worm','bells','hoop','marks','kids','climb','cinema'];
const most=524287;
export function makeKeep({read=()=>null,write=()=>{},tell=()=>{}}={}){
  const marks={},got=read();
  for(const n of names)marks[n]=got&&Number.isInteger(got[n])&&got[n]>0?got[n]&most:0;
  const heard=[];
  function join(name,bits){
    const now=(marks[name]||0)|(bits&most);
    if(names.indexOf(name)<0||now===marks[name])return false;
    marks[name]=now;write(Object.assign({},marks));for(const f of heard)f(name,now);return true
  }
  return {get:name=>marks[name]||0,has:(name,bit)=>!!((marks[name]||0)&1<<bit),
    // Bit number `bit` of `name` is done, for good and for all players.
    add(name,bit){if(join(name,1<<bit)){tell(names.indexOf(name),marks[name]);return true}return false},
    share(){names.forEach((n,i)=>{if(marks[n])tell(i,marks[n])})},
    hear(i,bits){if(names[i]&&bits>0)join(names[i],Math.floor(bits))},
    watch(f){heard.push(f)}}
}
