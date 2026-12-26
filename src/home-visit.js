import {makeHousehold} from './home-crew.js';
import {heroes} from './yard/crew.js';

// The page around home-crew.js: names over the heads, the portraits of the friends, their
// voices and steps, the map. It lives only while the flat was opened from the common yard.
const $=id=>document.getElementById(id);
const titles={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик'};
const whom={girl:'девочке',dog:'Лили',cat:'Винтеру',red:'Рыжику'};
const faces={girl:'girl-icon',dog:'lili-icon',cat:'winter-icon',red:'cat-ryzhik'};
// The same order of the portraits as in the yard.
const order=['dog','girl','cat','red'],tall={girl:1.62,dog:.98,cat:.78,red:.78};
const kin=h=>h==='cat'||h==='red',gap=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const css=`
#hud.visit #tags{display:none}
#hud.visit #yard-swap:not([hidden]),#hud.visit #yard-cat:not([hidden]),#hud.visit #yard-red:not([hidden]){display:flex}
#hud.visit #crew-tags{display:block}
#hud.visit.washing #crew-tags,#hud.visit.washing #yard-swap,#hud.visit.washing #yard-cat,#hud.visit.washing #yard-red,#hud.visit.washing #yard-prank{display:none!important}
/* The toys and the paper are for paws. At the tub the girl helps, see home-mud.js. */
#hud.visit.kid #tricks,#hud.visit.kid #play-object,#hud.visit.nolili #wash-join,#hud.visit.nolili #toy-wash{display:none!important}
/* Without a cat the three toys for two are not on the shelf. */
#hud.visit.nocat #toy-balloon,#hud.visit.nocat #toy-mouse,#hud.visit.nocat #toy-tower{display:none}
#hud.visit.nocat #trick-choices #toy-paper{grid-row:1}#hud.visit.nocat #trick-choices #toy-wash{grid-row:2}`;

export function makeHomeVisit({s,nav,world,sound,fun,face,noise,antics,say,run,sit,map,occupied,out=()=>false}){
  let house=null,time=0,key='',others=[],steps={},known={},sheet=false,announced=0,met=[],parted=-9999;
  const hud=$('hud'),mine=()=>house.body(house.hero);
  const called=h=>house.crew.name(h)||titles[h];
  const burst=(kind,x,y,z,k)=>antics().burst(kind,x,y,z,k);
  // Heard all over the flat, but softer from afar.
  const loud=a=>Math.max(.22,Math.min(1,1.2-gap(a,s.p)/8));
  function open({hero,seats,send}){
    if(!sheet){sheet=true;document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}))}
    // The clock begins anew with every hero, so does the pause between two touches of a portrait.
    time=announced=placed=touched=0;key='';others=[];steps={};known={};if(performance.now()-parted>1500)met=[];
    house=makeHousehold({s,nav,hero,seats,send,light:world.lightDevice,now:()=>performance.now()/1000,emit:news,hear,
      occupied,held:a=>s.nooks&&s.nooks.held(a)?2:s.games&&s.games.holds(a)||!!s.antics&&s.antics.held(a)||!!s.door&&s.door.holds(a)||!!s.mud.holds&&s.mud.holds(a),music:fun.companionMusic,bathing:fun.wash.waiting,toys:{pack:fun.pack,receive:fun.receive,reset:fun.reset,help:fun.wash.help},
      eyes:()=>s.antics&&s.antics.view()||s.games&&s.games.view()||s.door&&s.door.busy()||s.activity||s.wash||s.projecting?null:world.camera.position,
      quiet:()=>!!s.activity||!!s.wash||s.room==='bath'||s.room==='wc'||fun.busy()||!!s.games&&s.games.drives()||!!s.antics&&s.antics.held(house.body(house.hero))});
    s.house=house;hud.classList.add('visit');hud.classList.toggle('kid',hero==='girl');
    return house
  }
  function close(){
    if(!house)return;
    // The games let go of me while I am still on the line, and as the one I have been until now.
    if(s.games)s.games.reset();
    met=house.crew.view().filter(q=>q.here&&q.name).map(q=>q.name);parted=performance.now();
    const h=house;house=s.house=null;h.close();
    hud.classList.remove('visit','kid','nolili','nocat');face.quit()
  }

  // ---- What the others do
  function news(name,d){
    if(!house)return;
    switch(name){
      case 'come':world.burst(house.body(d.hero),time);if(s.mud.greet)s.mud.greet();if(s.games)s.games.greet(d.hero);break;
      // By his own name, see crew.js. Whoever has only changed his hero is somebody else now.
      case 'hello':
        // I have only become somebody else: whom I have just seen here is no news.
        if(!d.inside&&!d.was&&time<2.5&&met.indexOf(d.name)>=0){known[d.hero]=true;break}
        if(d.inside){if(known[d.hero])say((d.name||titles[d.hero])+' во дворе!',2.4);known[d.hero]=false;break}
        say(d.was&&d.name?d.name+' теперь '+titles[d.hero]+'!':(d.name||titles[d.hero])+(time<2.5?' уже дома!':' тоже дома!'),2.4);known[d.hero]=true;break;
      case 'gone':if(known[d.hero]&&!(d.name&&house.crew.view().some(q=>q.busy&&q.name===d.name)))say('Пока, '+(d.name||titles[d.hero])+'!',2.2);known[d.hero]=false;break;
      case 'answer':if(d.hero==='girl'){d.wave=1.1;hello('girl')}else voice(d.hero,true);break;
      case 'appear':case 'vanish':if(time>1.5)burst('puffs',d.x,d.y+.15,d.z,.8)
    }
  }
  function voice(h,tell){
    const a=house.body(h),cat=h!=='dog';
    house.call(h);sound.play(cat?'meow':'bark',house.voices[h].n-1,loud(a),!!s.nooks&&s.nooks.inside(h));
    if(tell)house.tell(cat?'meow':'bark',heroes.indexOf(h));
    const room=map.roomOf(a);
    if(!s.antics||!s.antics.held(a))say((cat?'Мяу!':'Гав!')+(room&&room.id!==s.room?' · '+room.name:''),1.35)
  }
  function hello(h){
    const a=house.body(h);
    burst('hearts',a.x,a.y+1.5,a.z);if(gap(a,s.p)<6)sound.play('hint')
  }
  function hear(from,name,v){
    if(!house)return;
    if(name==='antic')antics().hear(v);
    else if(name==='mud'){if(s.mud.hear)s.mud.hear(from,v)}
    else if(name==='nook'){if(s.nooks)s.nooks.hear(v)}
    else if(name==='game'){if(s.games)s.games.hear(from,v)}
    else if(name==='keep'){if(s.games)s.games.hearKeep(v)}
    else if(name==='bark'||name==='meow'){const h=v.length?heroes[v[0]]:from;if(h&&h!==house.hero)voice(h)}
    else if(name==='wave'){hello(from);if(gap(house.body(from),s.p)<5)say(called(from)+': привет!',1.6)}
  }

  // ---- What I do
  function speak(){
    const me=house.hero,a=mine();
    if(me==='girl'){
      if(a.wave>.25)return;
      a.wave=1.1;hello(me);house.tell('wave');say('Привет!',1);return
    }
    if(house.voices[me].age<.65)return;
    house.call(me);sound.play(me==='dog'?'bark':'meow',house.voices[me].n-1,1,!!s.nooks&&s.nooks.inside(me));world.burst(s.p,time);
    house.tell(me==='dog'?'bark':'meow');say(me==='dog'?'Гав-гав!':'Мяу!',.9)
  }
  // The girl does not leap onto the furniture. She hops for joy.
  function hop(){
    const a=mine();
    if(a.cheer>.3)return;
    a.cheer=1.24;noise('giggle',.7);sound.play('spring',1)
  }
  function visit(h){
    const a=house.body(h);
    if(!house.here(h))return;
    if(s.games&&s.games.secret(a)){say('Тс-с! Это прятки.',1.6);return}
    const o=gap(a,s.p)<1.5&&antics().offer();
    if(o&&o.to===h){antics().use();sound.play('tap');return}
    run(a,'Бегу к '+(house.crew.live(h)&&house.crew.name(h)?'игроку '+house.crew.name(h):whom[h])+'!')
  }
  // A finger on somebody: to him. Of two in a line it is the nearer one.
  function tap(x,y){
    let best='',near=Infinity;const w=innerWidth,h=innerHeight;
    for(const q of house.present()){
      if(q===house.hero)continue;
      const a=house.body(q),v=map.project(a.x,a.y+(q==='girl'?.75:.36),a.z);
      const r=Math.max(36,Math.min(150,(q==='girl'?.62:.42)*h/v.far));
      if(v.front&&v.far<near&&Math.hypot((v.x-x)*(q==='girl'?1.7:1),v.y-y)<r&&map.sees(a.x,a.y+.4,a.z)){best=q;near=v.far}
    }
    if(!best)return false;
    visit(best);return true
  }
  // A portrait: run to a friend, or become a hero nobody plays, as in the yard.
  let touched=-9;
  function portrait(i){
    const q=others[i];
    if(!q||time-touched<.38)return;
    touched=time;
    if(!q.busy){sit(q.hero);return}
    // Out in the yard: to him, through the door.
    if(q.here)visit(q.hero);else if(q.inside&&out())say(called(q.hero)+' во дворе! Бежим!',2);else say(called(q.hero)+(q.inside?' во дворе! Жми «Гулять!» у двери.':' сейчас придёт!'),2)
  }

  // ---- Every frame
  const tags=[];let plate=null,placed=0;
  function frame(dt){
    if(!house)return;
    time+=dt;house.frame(dt);
    for(const h of heroes){
      const v=house.voices[h];
      if(h!=='girl'){const k=sound.pulse(v.n-1,v.age,kin(h)?'meow':'bark');if(h===house.hero)s.bark=k;else house.body(h).bark=k}
    }
    others=house.crew.view().filter(q=>!q.me).sort((a,b)=>order.indexOf(a.hero)-order.indexOf(b.hero));
    const list=others.map(q=>({hero:q.hero,name:q.name,taken:q.busy,outdoors:q.inside})),k=JSON.stringify(list);
    if(k!==key){key=k;face.crew(list,house.hero,house.hero)}
    hud.classList.toggle('nolili',!house.here('dog'));hud.classList.toggle('nocat',!house.paired());
    if(!announced&&time>.9){
      announced=1;const pals=others.filter(q=>q.here).length;
      // A cat is on a visit here.
      if(!pals)say(house.hero==='girl'?'Мы дома! Бегай и шали с друзьями.':kin(house.hero)?'Мяу! Ты в гостях у Лили. Жми «Шалости»!':'Мы дома! Жми «Шалости» или помой лапки.',3.6)
    }
    tags.length=0;
    // A film is about faces: no names on top of them. Nor does a name lie on that of the room.
    const film=!!s.antics&&!!s.antics.view();
    if(time>placed){placed=time+.6;plate=$('room').getBoundingClientRect()}
    // Nor over somebody who has hidden: only his tail may tell.
    if(!film)for(const q of others)if(q.here&&house.here(q.hero)&&!antics().acting(q.hero)&&!(s.nooks&&s.nooks.inside(q.hero))&&!(s.games&&s.games.nameless(house.body(q.hero)))){
      const a=house.body(q.hero),v=map.project(a.x,a.y+tall[q.hero],a.z);
      if(plate&&v.y<plate.bottom+30&&v.x>plate.left-34&&v.x<plate.right+34)v.y=plate.bottom+30;
      tags.push({id:q.hero,name:called(q.hero),x:v.x,y:v.y,front:v.front&&map.sees(a.x,a.y+tall[q.hero]*.8,a.z),scale:Math.max(.62,Math.min(1,1.2-v.far/12))})
    }
    face.tags(tags);
    // A child in socks: light and quick, softer on a rug.
    const g=house.here('girl')&&house.body('girl');
    if(g&&dt>0){
      const q=steps.girl||(steps.girl={way:0,x:g.x,z:g.z}),d=gap(g,q);q.x=g.x;q.z=g.z;
      if(d<.5)q.way+=d;
      if(q.way>.56){q.way=0;const soft=world.rugs.some(r=>Math.abs(g.x-r.x)<r.w/2&&Math.abs(g.z-r.z)<r.d/2),near=gap(g,s.p);if(near<6)noise('step',(soft?.2:.42)*(1-near/7))}
    }
  }
  // Everybody who is at home, for the map. I am the last, so that my face lies on top.
  // Not whoever has hidden in a round, see home/hide.js.
  const list=()=>house.present().filter(h=>h===house.hero||!(s.games&&s.games.secret(house.body(h)))).map(h=>({hero:h,x:house.body(h).x,z:house.body(h).z,icon:faces[h],name:titles[h],me:h===house.hero})).sort((a,b)=>a.me-b.me);
  return {open,close,frame,speak,hop,tap,portrait,list,visit,news,hero:()=>house.hero,house:()=>house,practice:()=>!!house&&house.practice(),
    seats(all){if(house)house.seats(all)},take(h,m){if(house)house.take(h,m)},
    girl:()=>!!house&&house.hero==='girl',
    refused(h){if(house){face.no(h);sound.play('spring',0);say(titles[h]+': уже играют! Выбери другого.',2.6)}}}
}
