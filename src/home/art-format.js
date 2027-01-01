// The gallery stores stroke geometry, never HTML, external URLs or opaque images.
export const artSlots=['frame','fridge','bed','rug','shirt','scarf','toy','postcard','blanket','coat','hat','gift','mug'];
export const artLimit=256;
export const artId=s=>typeof s==='string'&&/^[a-z0-9_-]{1,48}$/i.test(s);
const int=(x,max)=>Number.isInteger(x)&&x>=0&&x<=max;
export const artTag=t=>int(t,999999)&&t>0;
export const artWords=words=>Array.isArray(words)&&words.length<=26000&&words.every(n=>Number.isInteger(n)&&n>=-12008&&n<=90000000);
export function artPage(v){
  if(!v||!artId(v.id)||!Array.isArray(v.lines)||v.lines.length>1000)return null;
  let points=0;
  for(const l of v.lines){
    if(!Array.isArray(l)||l.length<7||(l.length-4)%3||!int(l[0],3)||!int(l[1],4)||!int(l[2],11)||!int(l[3],48)||!l[3])return null;
    points+=(l.length-4)/3;if(points>20000)return null;
    for(let i=4;i<l.length;i+=3)if(!int(l[i],960)||!int(l[i+1],720)||!int(l[i+2],100))return null
  }
  return {id:v.id,lines:v.lines.map(l=>l.slice())}
}
export function artPin(p){
  const ref=id=>id===''||artId(id);
  return !!p&&artSlots.includes(p.slot)&&ref(p.id)&&ref(p.from)
}
