import {workOf,kindOf} from './parent-record.js';
// Between the game and the page of the grown up (parent.html), which lie on the same site. Asked once, when
// the game starts: the settings for all devices. Told after a lesson, and not more often than every other
// minute: the notebook of this browser in short. Without the site, the login or the base nothing happens,
// then the settings of this browser hold, and nobody playing notices any of it.
const path='/api/parent',pause=120;
export function parentLink({study,site=typeof location!=='undefined'&&location.protocol==='https:',ask=(...a)=>fetch(...a),nav=typeof navigator==='undefined'?{}:navigator,
  now=()=>Date.now()/1000,later=(fn,s)=>setTimeout(fn,s*1000),random=Math.random,
  mark={read(){try{return localStorage.getItem('lili.3d.device')}catch(e){return ''}},write(v){try{localStorage.setItem('lili.3d.device',v)}catch(e){}}}}={}){
  let id=mark.read(),last=-1e9,waiting=false;const same={credentials:'same-origin',mode:'same-origin',cache:'no-store',redirect:'error'};
  // A number for this browser and nothing about it: two tablets must not write into one notebook.
  if(!/^[0-9a-f]{8}$/.test(id||'')){id='';while(id.length<8)id+=Math.floor(random()*16).toString(16);mark.write(id)}
  function tell(){
    waiting=false;last=now();const work=workOf(study.history(),{id,kind:kindOf(nav),at:Math.floor(last)});
    return Promise.resolve(ask(path,Object.assign({method:'POST',headers:{'Content-Type':'application/json'},referrerPolicy:'origin',body:JSON.stringify({work})},same))).then(()=>{},()=>{})
  }
  return {id,
    start(){
      if(!site)return Promise.resolve(false);
      return Promise.resolve(ask(path,same)).then(r=>r.ok?r.json():null).then(d=>{if(!d||!d.rules)return false;study.apply(d.rules);return true}).catch(()=>false)
    },
    // A lesson is done.
    ended(){
      if(!site||waiting)return;const wait=last+pause-now();
      if(wait<=0)return tell();waiting=true;later(tell,wait)
    }}
}
