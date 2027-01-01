import {artPlaces} from './art-places.js';
import {painters} from './art-wire.js';

// Carry the selected copy to the object. Only arrival changes the exhibition.
// A picture on the wall can also be opened without taking the artist's seat.
export function makeExhibit({w,emit,tell}){
  const e={pins:{},held:'',lens:null,watching:false,project:null,aspect:4/3};
  w.artPicture=()=>e.project;
  function project(paper){
    if(paper&&(!w.picture||w.projectorTaken&&w.projectorTaken()||w.albumOnWall&&w.albumOnWall()||w.picture()&&w.picture()!==e.project))return false;
    e.project=paper;return true
  }
  function view(){
    if(e.project)return {x:6.9,y:1.56,z:-2.56,tx:10,ty:1.18,tz:-2.56,fov:Math.max(60,Math.min(97,62/e.aspect)),time:.55};
    if(e.lens&&e.aspect<.91)return Object.assign({},e.lens,{fov:Math.min(107,e.lens.fov*1.82)});
    return e.lens
  }
  function hold(h){
    e.held=h;tell(12,h?1:0)
  }
  function place(slot,id){
    const p=artPlaces[slot];if(!p)return;
    const b=w.lead();
    function* visit(k){
      if(!(yield* k.bring(b,p,2.5,.23))){emit('art-blocked');return}
      yield* k.look(b,p.look,.2);
      emit('art-pin',{slot,id});
      if(slot==='toy')hold('');
      e.lens=p.view||null;
      if(id&&slot==='shirt'&&w.me()==='girl'){
        yield* k.look(b,{x:b.x+1,z:b.z-.12},.42);
        e.lens={x:b.x+1.55,y:1.05,z:b.z-.21,tx:b.x,ty:.85,tz:b.z,fov:55}
      }
      if(id&&slot==='scarf'&&w.me()==='dog')e.lens={x:b.x+.35,y:.84,z:b.z-1.4,tx:b.x,ty:.34,tz:b.z,fov:47};
      try{yield* k.wait(3.6,(_,dt)=>k.rest(b,dt))}finally{e.lens=null}
    }
    if(!w.play(visit,{name:'art-'+slot,soft:true}))emit('art-blocked')
  }
  function extras(b){
    const l=[];
    if(e.held===w.me())l.push({id:'art-drop',label:'Вернуть игрушку',icon:'paint-beast',tap:()=>hold('')});
    let best='',d=.96;
    for(const s in artPlaces){
      if(!e.pins[s]||s==='scarf'||s==='shirt'||s==='toy'&&e.held)continue;
      const p=artPlaces[s],g=Math.hypot(b.x-p.x,b.z-p.z);
      if(g<d){best=s;d=g}
    }
    if(best==='toy')l.push({id:'art-hold',label:'Обнять игрушку',icon:'paint-beast',tap:()=>hold(w.me())});
    else if(best)l.push({id:'art-see',label:best==='postcard'?'Открытка':'Посмотреть рисунок',icon:'paint',tap(){
      e.watching=true;emit('art-see',{slot:best,id:e.pins[best]})
    }});
    return l
  }
  function hear(h,n,i){
    if(!w.live(h)||h===w.me())return;
    if(n===11)emit('art-refresh');
    if(n===12){
      if(i===1&&(!e.held||painters.indexOf(h)<painters.indexOf(e.held)))e.held=h;
      else if(!i&&e.held===h)e.held=''
    }
  }
  return {e,extras,place,hear,project,view,refresh:()=>tell(11,0),greet(){if(e.held===w.me())tell(12,1)},
    gone(h){if(e.held===h)e.held=''},release(){if(e.held===w.me())hold('');if(e.watching)emit('shut');e.watching=false;e.lens=e.project=null}}
}
