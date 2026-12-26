// Medals: a kind word one can keep. Every game names its own in a list `medals`:
// {id,name,hint,icon}, `icon` is a picture from its icons without «-icon». They are never lost and
// nobody else has a say in them, they lie in this browser: how often one has got each of them. `open(m)` is false as long
// as its game is behind a door of calendar.js: then it is only not shown.
const key='lili.3d.medals';
export function makeMedals({all=[],read=()=>{try{return JSON.parse(localStorage.getItem(key))}catch(e){return null}},write=v=>{try{localStorage.setItem(key,JSON.stringify(v))}catch(e){}},open=()=>true,show=()=>{},now=()=>Date.now()/1000}={}){
  const have={},got=read(),last={};
  for(const m of all)have[m.id]=got&&Number.isInteger(got[m.id])&&got[m.id]>0?Math.min(got[m.id],999):0;
  const find=id=>all.find(m=>m.id===id)||null;
  return {find,count:id=>have[id]||0,
    list:()=>all.filter(open).map(m=>Object.assign({count:have[m.id]},m)),
    // The same one again within a few seconds is the same deed.
    give(id){
      const m=find(id);if(!m||last[id]!==undefined&&now()-last[id]<4)return false;
      last[id]=now();have[id]=Math.min(999,have[id]+1);write(Object.assign({},have));show(Object.assign({first:have[id]===1,count:have[id]},m));return true
    }}
}
