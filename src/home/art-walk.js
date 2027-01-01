import {artPlaces} from './art-places.js';
import {painters} from './art-wire.js';

// Carry the selected copy to the object. Only arrival changes the exhibition.
// A picture on the wall can also be opened without taking the artist's seat.
export function makeExhibit({w,emit,tell}){
  const e={pins:{},held:'',lens:null,watching:false};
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
  return {e,extras,place,hear,refresh:()=>tell(11,0),greet(){if(e.held===w.me())tell(12,1)},
    gone(h){if(e.held===h)e.held=''},release(){if(e.held===w.me())hold('');if(e.watching)emit('shut');e.watching=false;e.lens=null}}
}
