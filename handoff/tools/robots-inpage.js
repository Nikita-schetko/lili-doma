(()=>{const src=`onmessage=e=>{const url=e.data,t0=Date.now(),hex=()=>Array.from(crypto.getRandomValues(new Uint8Array(16)),v=>v.toString(16).padStart(2,'0')).join(''),home=hex(),sum={cuts:{},alone:0,worst:0,back:0,no:0,inn:0,wait:0},log=[],say=t=>{log.push(((Date.now()-t0)/1000).toFixed(0)+' '+t);if(log.length>60)log.shift()};
const B=[0,1,2,3,4].map(h=>({h,peer:hex(),heard:{},tries:0}));
const open=q=>{const w=q.w=new WebSocket(url);q.asked=q.in=false;w.onopen=()=>w.send(JSON.stringify({t:'hi',home,peer:q.peer,name:'р'+q.h}));
w.onmessage=e=>{const m=JSON.parse(e.data);if(m.t==='m'){q.heard[m.h]=Date.now();return}if(m.t==='yards'&&!q.asked){q.asked=true;setTimeout(()=>{if(w.readyState===1)w.send(JSON.stringify(q.h<4?{t:'sit',y:1,h:q.h,s:0}:{t:'wait',y:1}))},q.h<4?200:4000)}
if(m.t==='in'){q.in=true;q.tries=0;sum.inn++;if(q.cut){sum.back=Math.max(sum.back,Date.now()-q.cut);q.cut=0}}if(m.t==='line'&&q.h===4)sum.wait++;if(m.t==='no'||m.t==='out'||m.t==='off'){sum.no++;say('robot '+q.h+' '+JSON.stringify(m).slice(0,80))}};
w.onclose=c=>{q.in=false;q.cut=q.cut||Date.now();sum.cuts[c.code]=(sum.cuts[c.code]||0)+1;say('robot '+q.h+' cut '+c.code);setTimeout(()=>open(q),Math.min(6000,320*2**q.tries++))}};
B.forEach((q,i)=>setTimeout(()=>open(q),i*3000));let k=0;const gap={};
setInterval(()=>{k++;for(const q of B)if(q.in&&q.w.readyState===1&&q.h<4)q.w.send(JSON.stringify({t:'m',k}))},250);
setInterval(()=>{const now=Date.now();if(now-t0<20000)return;for(const a of B.slice(0,4))for(const b of B.slice(0,4))if(a!==b){const d=now-(a.heard[b.h]||t0);if(d>1500){sum.alone++;const g=a.h+'<'+b.h;gap[g]=Math.max(gap[g]||0,d);sum.worst=Math.max(sum.worst,d)}}},500);
setInterval(()=>postMessage({s:Math.round((Date.now()-t0)/1000),sum,gap,log:log.slice(-25)}),1000)}`;
const w=new Worker(URL.createObjectURL(new Blob([src],{type:'text/javascript'})));w.onmessage=e=>{window.__bots=e.data};w.onerror=e=>{window.__bots={error:e.message}};w.postMessage(location.origin.replace('http','ws')+'/api/yard');window.__stop=()=>w.terminate();return 'started'})()
