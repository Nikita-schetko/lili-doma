import {topicOf} from './study-topics.js';
// What one browser tells the page of the grown up about its sums: the whole notebook in short, each time
// anew. So nothing is counted twice, and what was lost on the way comes with the next lesson. Used by the
// game, by parent.html and by api/parent.js, which believes nothing. No page, no names: see tests/parent.mjs.
//
//   {id, kind:'pad'|'phone'|'desk', at: seconds, sets, perfect, runs:[right,all],
//    topics:{id:[right,wrong,learned,'1101',day]}, misses:[[topic,task,said,right,day]]}  newest first
export const kinds=['pad','phone','desk'];
export const atMost={misses:10,text:90};
const whole=(v,top=99999)=>Number.isInteger(v)&&v>0?Math.min(v,top):0;
// Whatever came as text stays short, on one line and without control characters.
const short=(v,n)=>String(v===undefined||v===null?'':v).slice(0,n*2).replace(/[\u0000-\u001f\u007f-\u009f\u2028\u2029]+/g,' ').trim().slice(0,n);
export function cleanWork(v){
  if(!v||typeof v!=='object'||typeof v.id!=='string'||!/^[0-9a-f]{8}$/.test(v.id))return null;
  const out={id:v.id,kind:kinds.indexOf(v.kind)<0?'desk':v.kind,at:whole(v.at,9999999999),sets:whole(v.sets),perfect:whole(v.perfect),runs:[0,1].map(i=>whole(Array.isArray(v.runs)?v.runs[i]:0)),topics:{},misses:[]};
  const t=v.topics&&typeof v.topics==='object'?v.topics:{};
  for(const id of Object.keys(t).slice(0,60)){const q=t[id];if(topicOf(id)&&Array.isArray(q))out.topics[id]=[whole(q[0]),whole(q[1]),q[2]?1:0,/^[01]{0,10}$/.test(q[3])?String(q[3]):'',whole(q[4])]}
  for(const m of (Array.isArray(v.misses)?v.misses:[]).slice(0,atMost.misses))if(Array.isArray(m)&&topicOf(m[0]))out.misses.push([m[0],short(m[1],atMost.text),short(m[2],16),short(m[3],16),whole(m[4])]);
  return out
}
// history() of study-rules.js made short.
export function workOf(history,{id,kind,at}){
  const topics={};let misses=[];
  for(const t of history.topics){
    if(t.right||t.wrong)topics[t.id]=[t.right,t.wrong,t.learned?1:0,t.last.join(''),t.day];
    misses=misses.concat(t.misses.map((m,i)=>({m:[t.id,m.text,m.said,m.right,m.day],i})))
  }
  misses.sort((a,b)=>b.m[4]-a.m[4]||a.i-b.i);
  return cleanWork({id,kind,at,sets:history.sets,perfect:history.perfect,runs:history.runs,topics,misses:misses.map(q=>q.m).slice(0,atMost.misses)})
}
// Several browsers of the same child in one: the sums add up, learned here is learned.
export function together(list){
  const all={at:0,sets:0,perfect:0,runs:[0,0],topics:{},misses:[]};
  for(const w of list.slice().sort((a,b)=>a.at-b.at)){
    all.at=Math.max(all.at,w.at);all.sets+=w.sets;all.perfect+=w.perfect;all.runs=all.runs.map((n,i)=>n+w.runs[i]);
    for(const id in w.topics){const q=w.topics[id],p=all.topics[id]||[0,0,0,'',0];all.topics[id]=[p[0]+q[0],p[1]+q[1],p[2]|q[2],(p[3]+q[3]).slice(-10),Math.max(p[4],q[4])]}
    all.misses=all.misses.concat(w.misses)
  }
  all.misses.sort((a,b)=>b[4]-a[4]);return all
}
export function kindOf(nav){
  const ua=nav.userAgent||'';
  if(/iPad/.test(ua)||/Macintosh/.test(ua)&&nav.maxTouchPoints>1||/Android/.test(ua)&&!/Mobile/.test(ua))return 'pad';
  return /iPhone|iPod|Mobile/.test(ua)?'phone':'desk'
}
