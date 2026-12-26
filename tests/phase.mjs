// sin(time*(a+b*k)) with a `k` that changes leaps ahead, and the longer the page is open the farther: the hands that threw the
// hot potato shook like that. A swing that gets quicker is added up, `phase+=dt*(a+b*k)`. No page, no yard: it reads the sources.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync} from 'node:fs';
const all=dir=>readdirSync(dir,{withFileTypes:true}).reduce((l,f)=>l.concat(f.isDirectory()?all(dir+'/'+f.name):/\.js$/.test(f.name)?[dir+'/'+f.name]:[]),[]);
// Only what grows as long as the page is open. `i` and `j` count things, they do not change.
const leaps=/(?:sin|cos|floor)\((?:time|clock)\*(?:\(([^()?]*[+*][^()?]*)\)|(mix)\()/g,moves=s=>s.replace(/\b[ij]\b/g,'').match(/[A-Za-z_$][\w$.]*/);
const find=(text,name)=>{const out=[];for(let m;(m=leaps.exec(text));)if(m[2]||moves(m[1]))out.push(name+': '+text.slice(m.index,m.index+60));return out};
assert.equal(find('w=sin(time*(11+7*h))','x').length,1);assert.equal(find('sin(time*mix(1.9,1.35,nap))','x').length,1);assert.equal(find('sin(time*(1+.2*i)+i) sin(time*9) sin(phase+=dt*(9+7*h))','x').length,0);
const files=all('src').filter(f=>!/street-shapes/.test(f)),bad=files.reduce((l,f)=>l.concat(find(readFileSync(f,'utf8'),f)),[])
  // `s` is the number of a string there.
  .filter(q=>q.indexOf('src/home/strings-parts.js: sin(clock*(58-s*5))')<0);
assert(files.length>150);assert.deepEqual(bad,[],'time times a changing speed');
console.log('PASS · no swing leaps ahead, '+files.length+' files');
