// Summer or winter: the calendar until somebody chooses, then what he has chosen; `?season=` is
// stronger than the memory, a finger is stronger than all. Without a page.
import assert from 'node:assert/strict';
import {seasonMemory,calendar} from '../src/season.js';

for(let m=0;m<12;m++)assert.equal(calendar(new Date(2026,m,15)),m===11||m<2?'winter':'summer');
const july={date:()=>new Date(2026,6,1)},make=(query,kept)=>{const box={kept};return [seasonMemory({query,read:()=>box.kept,write:v=>{box.kept=v},...july}),box]};
{const [m,b]=make('',null);assert.equal(m.now(),'summer');m.keep('winter');assert.equal(m.now(),'winter');assert.equal(b.kept,'winter');const [again]=make('',b.kept);assert.equal(again.now(),'winter','forgotten')}
{const [m,b]=make('?yard=1&season=winter','summer');assert.equal(m.now(),'winter');assert.equal(b.kept,'summer','the address must not be remembered');m.keep('summer');assert.equal(m.now(),'summer')}
for(const kept of ['','spring','{}','null',7]){const [m]=make('',kept);assert.equal(m.now(),'summer','nonsense in the memory: '+kept);m.keep('autumn');assert.equal(m.now(),'summer')}
assert.equal(make('?season=spring',null)[0].now(),'summer');assert.equal(make('?myseason=winter',null)[0].now(),'summer');
// A private window has no memory: it works for as long as it is open.
{const m=seasonMemory({query:'',read(){throw Error('no')},write(){throw Error('no')},...july});assert.equal(m.now(),'summer');m.keep('winter');assert.equal(m.now(),'winter')}
console.log('PASS · the calendar, the memory, the address and the finger')
