// «Профи»: the harder version of a game. It opens by a clean go of the usual one or by lessons, and
// it remembers the best result. Kept in this browser, never lost. No page.
const key='lili.3d.pro';
export function makePro({read=()=>{try{return JSON.parse(localStorage.getItem(key))}catch(e){return null}},write=v=>{try{localStorage.setItem(key,JSON.stringify(v))}catch(e){}},show=()=>{}}={}){
  const got=read()||{},have={open:{},best:{}};
  for(const id in got.open||{})if(got.open[id])have.open[id]=1;
  for(const id in got.best||{})if(Number.isFinite(got.best[id]))have.best[id]=got.best[id];
  const save=()=>write(have);
  return {
    open:id=>!!have.open[id],
    // `title` and `icon` are for the page: «Открылось: Санки, профи!»
    grant(id,title='',icon=''){if(have.open[id])return false;have.open[id]=1;save();show({id,title,icon});return true},
    best:id=>id in have.best?have.best[id]:null,
    // Is it the best one so far? `less`: a time, the shorter the better.
    record(id,value,less=false){
      if(!Number.isFinite(value))return false;const was=have.best[id];
      if(was!==undefined&&(less?value>=was:value<=was))return false;have.best[id]=value;save();return true
    },
    list:()=>Object.keys(have.open)
  }
}
export const amateur={open:()=>false,grant:()=>false,best:()=>null,record:()=>false,list:()=>[]};
