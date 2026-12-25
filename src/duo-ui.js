const $=id=>document.getElementById(id);
import {pointIcon} from './icon.js';
import {makeShare} from './share.js';
import {family,visible} from './family-room.js';
const setText=(el,str)=>{if(el.textContent!==str)el.textContent=str};
const flag=(el,show)=>{if(el.hidden===!!show)el.hidden=!show};
const powerNames={dash:'Рывок',sniff:'Нюх',box:'Спрятаться',swap:'Переезд'};
const powerIcons={dash:'bolt',sniff:'nose',box:'box',swap:'swap'};

export function makeDuoView(){
  const bark=$('woof').querySelector('svg'),barkIcon=bark.innerHTML;
  const share=makeShare();
  let variant=false,stroll=false,calm;
  // The walk for two shows only to whoever comes for it. For everybody else a walk is in «Кто играет?».
  const oldWalk=on=>{flag($('walk'),on);flag($('together'),!on)};
  function variantLabel(hide,guest=false,walk=false){
    variant=hide;stroll=walk;if(walk)oldWalk(true);
    $('walk').setAttribute('aria-pressed',String(walk));
    $('race').setAttribute('aria-pressed',String(!hide&&!walk));
    $('hide-seek').setAttribute('aria-pressed',String(hide));
    // The window is called like the button that leads to it, unless the old walk is offered too.
    $('race-title').textContent=!family&&guest?(hide?'Прятки':'Догонялки'):$('walk').hidden?'Догонялки и прятки':family?'Семейная комната':'Лили и Винтер';
    $('rules').textContent=walk?'Выберите «Шалости» и попробуйте все шесть игрушек вдвоём!':guest?
      (hide?'Ты за Лили! Проверь тайники и найди Винтера.':'Ты за Лили! Поймай Винтера три раза за минуту.'):
      (hide?'Винтер прячется в квартире. У Лили минута на поиски!':'У кота есть рывок! Успей поймать его три раза за минуту.')
  }
  function expandInvitation(show){
    const button=$('invite-toggle');
    button.setAttribute('aria-expanded',String(show));
    button.querySelector('span').textContent=show?'Назад к выбору игры':'Пригласить Лили';
    $('panel').classList.toggle('show-share',show)
  }
  $('invite-toggle').onclick=()=>{
    const show=!$('panel').classList.contains('show-share');
    expandInvitation(show);$('invitation').hidden=!show;
    if(show)share.prepare(true,family[2],variant,true,stroll);else share.reset()
  };
  // Children tap twice: the second tap presses nothing in a window that the first one has opened, and
  // neither does a finger that goes on drumming.
  function quiet(){clearTimeout(calm);$('panel').classList.add('fresh');calm=setTimeout(()=>$('panel').classList.remove('fresh'),340)}
  for(const name of ['touchstart','mousedown'])$('overlay').addEventListener(name,()=>{if($('panel').classList.contains('fresh'))quiet()},{passive:true});
  // Who walks in the common yard, [{h,name}], while somebody waits in here: above the games, or above the
  // link for the one he waits for, that is also in the middle of a game.
  const yard=$('in-yard'),pets=['girl-icon','lili-icon','winter-icon','cat-ryzhik'],names=['Девочка','Лили','Винтер','Рыжик'];let told='';
  function walkers(list,waiting){
    const key=list.map(q=>q.h+q.name).join()+(waiting?'!':'');
    if(key===told)return;
    told=key;
    const home=$(waiting?'share':'invite'),before=waiting?home.firstChild:$('spectate');
    if(list.length){
      if(yard.parentNode!==home)home.insertBefore(yard,before);
      yard.firstElementChild.innerHTML=list.map(q=>`<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#${pets[q.h]}" xlink:href="#${pets[q.h]}"/></svg>`).join('');
      setText(yard.querySelector('b'),(list.length>1?'Друзья':list[0].name||names[list[0].h])+' во дворе!')
    }
    // What lies below has moved.
    if(yard.hidden===!!list.length){yard.hidden=!list.length;quiet()}
  }
  function lobby(hide,guest,walk){
    quiet();
    expandInvitation(false);oldWalk(false);
    variantLabel(hide,guest,walk);
    $('panel').classList.add('lobby');
    $('variants').hidden=$('choose').hidden=!!guest;
    $('host').hidden=false;$('invitation').hidden=!guest;
    $('share').hidden=true;$('join').hidden=!guest;
    $('connection').textContent='';
    if(family){
      if(guest){
        $('rules').textContent='Ты за Лили! Нажми на жёлтую кнопку. Игру выберет Винтер.'
      }else{
        $('host').textContent='Играть за Винтера';
        $('choose').querySelector('.explain').textContent=visible
      }
    }
  }

  function connect(cat,room){
    expandInvitation(false);
    $('variants').hidden=$('choose').hidden=true;$('invitation').hidden=false;
    $('join').hidden=true;
    share.prepare(cat,room,variant,!!family,stroll);
    $('race-title').textContent=stroll?'Прогулка':variant?'Прятки':'Догонялки';
    if(family){
      if(!cat)$('race-title').textContent='Лили и Винтер';
      $('rules').textContent=cat?'Ты за Винтера. Лили войдёт по своей ссылке или QR-коду.':'Ты за Лили. Как только Винтер войдёт, игра начнётся!';
      return
    }
    $('rules').textContent=cat?'Ты за Винтера':'Ты за Лили'
  }
  function banner(str){
    setText($('race-message'),str);flag($('race-banner'),!!str);
  }
  function label(ms,tags){
    const seconds=Math.max(0,Math.ceil(Math.min(60000,ms)/1000));
    setText($('seconds'),seconds===60?'1:00':'0:'+('0'+seconds).slice(-2));
    setText($('caught-cat'),String(tags))
  }
  function count(sec){
    flag($('counting'),sec>0);
    $('hud').classList.toggle('counting',sec>0);
    if(sec>0)setText($('countdown'),String(sec))
  }
  function boxView(active,watch){
    $('hud').classList.toggle('hiding',active);
    flag($('watch'),active);
    if(active)setText($('watch').querySelector('span'),watch?'К Винтеру':'Где Лили?')
  }
  function power(kind,left=0,period=1){
    const el=$('power');flag(el,!!kind);
    if(!kind)return;
    if(el.dataset.kind!==kind){
      el.dataset.kind=kind;
      pointIcon($('power-art'),powerIcons[kind]+'-icon');
      setText($('power-label'),powerNames[kind]);
      el.setAttribute('aria-label',powerNames[kind])
    }
    const waiting=left>0;
    if(el.disabled!==waiting||!el.hasAttribute('aria-disabled')){
      el.disabled=waiting;el.setAttribute('aria-disabled',String(waiting))
    }
    setText($('power-time'),waiting?String(Math.ceil(left/1000)):'');
    const dash=String(Math.round(226.2*Math.min(1,left/period)));
    if($('charge').getAttribute('stroke-dashoffset')!==dash)$('charge').setAttribute('stroke-dashoffset',dash)
  }
  function reset(){
    share.reset();expandInvitation(false);
    $('change-game').hidden=$('next-game').hidden=true;
    $('tags').hidden=true;banner('');count(0);boxView(false,false);power('');
    $('hud').classList.remove('chasing','cat','stroll');
    $('stick').setAttribute('aria-label','Двигать Лили');
    $('woof').setAttribute('aria-label','Гавкнуть и найти след');bark.innerHTML=barkIcon;
    $('panel').classList.remove('lobby')
  }
  function begin(cat,hide,walk){
    $('hud').classList.toggle('stroll',walk);
    $('counter').hidden=true;$('tags').hidden=false;$('tally').hidden=hide;
    $('tags').setAttribute('aria-label',cat?'Мяукнуть':hide?'Взять след':'Бежать за Винтером');
    pointIcon($('tags').querySelector('use'),cat?'lili-icon':hide?'box-icon':'winter-icon');
    $('hud').classList.add('chasing');$('hud').classList.toggle('cat',cat);
    $('stick').setAttribute('aria-label','Двигать '+(cat?'Винтера':'Лили'));
    $('woof').setAttribute('aria-label',cat?'Мяукнуть':hide?'Гавкнуть':'Гавкнуть и найти Винтера');
    if(walk){
      const name=cat?'К Лили':'К Винтеру';
      $('buddy-label').textContent=name;
      $('tags').setAttribute('aria-label',name)
    }
    if(cat)bark.innerHTML='<use href="#winter-icon" xlink:href="#winter-icon" width="48" height="48" stroke="none"/>'
  }
  function syncGuest(room,hide,walk){
    // An old Lili bookmark doesn't specify the mode. Only prepare the
    // replacement invitation after the host has selected the actual game.
    share.prepare(false,room,hide,true,walk,false)
  }
  return {lobby,walkers,variantLabel,connect,syncGuest,copy:share.copy,waiting:share.waiting,banner,label,boxView,count,power,begin,reset}
}
