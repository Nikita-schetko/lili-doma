// What the log says about a line that has ended: the delay in the middle and at its worst, and how often the page slept.
import assert from 'node:assert/strict';
import {lineDiary} from '../lib/line-diary.js';
let t=0;const d=lineDiary(()=>t);
for(const x of [40,60,300]){d.asked();t+=x;d.answered();t+=900;d.heard()}
// A question that finds no answer before the next one is one long way, and an answer nobody has asked for is none.
d.asked();t+=500;d.asked();t+=500;d.heard();d.answered();d.answered();
t+=60000;d.heard();
// Nobody was there to speak to. Now a friend walks about, and this page says nothing for nine seconds.
for(let i=0;i<30;i++){t+=300;d.told()}d.heard();t+=100;
assert.equal(d.end(),'line: 73 s, delay 300 ms, at worst 1000 ms, the page was silent 1 times, longest 9 s');
assert.equal(lineDiary(()=>t).end(),'','nothing measured, nothing to say');
console.log('PASS · the diary of a line');
