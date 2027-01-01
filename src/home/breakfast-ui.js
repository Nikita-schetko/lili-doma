import {cooks} from './pancakes.js';
// The picture on the request and on the matching button is the same drawing.
// Only use a portrait to identify a friend. No player names in markup.
export function breakfastPictures(path,dot){
  const edge='#783d33',brown='#ac5e33',biscuit='#f9ba61',light='#ffe3a2',red='#e54a57',milk='#fff9dd';
  return {
    feast:dot(32,34,22,'#683943')+dot(32,34,19,'#a3dfd5')+dot(32,34,15,milk)+
      path('M18 33Q18 21 32 21Q46 21 46 33V37Q46 47 32 47Q18 47 18 37Z','#d57a39',edge,2)+
      dot(32,32,12,'#ffd276')+dot(27,32,2,edge)+dot(37,32,2,edge)+path('M29 37Q32 41 35 37','none',edge,2)+
      path('M3 12V24Q6 30 10 24V12M6.5 12V53M56 53V37H52Q52 18 59 11V53','none',edge,4)+
      path('M32 19C13 8 27 1 32 8C38 1 50 8 32 19Z',red,edge,2),
    strawberry:path('M32 17C45 10 60 18 54 33C48 47 37 58 31 58C25 58 14 46 9 33C3 16 19 10 32 17Z',red)+
      path('M31 14Q19 6 13 13L23 19L18 26L29 22L36 27L38 20L50 15Q44 10 36 13L40 5L34 5Z','#72b863',edge,2.6)+
      path('M15 28Q14 31 17 35','none','#ffb6ad',4)+path('M27 31L28 33M41 30V32M23 39L24 41M35 38V40M32 47V49M47 35L46 37','none','#ffe6ad',3),
    slice:dot(32,32,26,edge)+dot(32,32,23,'#f6bd45')+dot(32,30,20,'#fff0a8')+path('M17 24Q23 15 33 16','none',milk,4)+
      path('M27 27L29 30M39 28L36 30M32 40L32 37','none','#b07236',4),
    biscuit:path('M13 36C2 36 3 51 13 51Q17 64 27 55Q31 51 28 46L46 28C58 34 64 17 52 13C48 0 32 6 36 17L18 35Z',biscuit)+
      path('M10 43Q12 39 18 41L41 18Q39 12 45 11','none',light,4)+dot(32,34,2,brown)+dot(26,40,2,brown)+dot(38,28,2,brown),
    fish:path('M7 32Q21 6 46 26L59 17L55 32L59 47L46 39Q21 58 7 32Z',biscuit)+
      path('M17 26Q25 19 35 24','none',light,4)+path('M25 28Q31 34 25 42M34 30L38 34L34 38','none',brown,3)+dot(17,32,3,edge),
    cookie:path('M32 56C-17 21 18 -4 32 18C46 -4 81 21 32 56Z',biscuit)+
      path('M14 27Q13 11 28 21M38 19Q44 14 49 20','none',light,4)+
      path('M32 44Q11 29 26 27Q30 27 32 31Q37 23 43 30Q47 34 32 44Z','#ff8580',brown,2)
  }
}
const fruit=['strawberry','berry','slice'],treat=['biscuit','fish','cookie'];
const captions=['Клубника','Черника','Банан','Косточка','Рыбка','Сердечко'];
const words=['Раз…','Два…','Ам!','М-м-м!'];
const cue=m=>m.phase==='bite'?(m.t<.68?0:m.t<1.41?1:m.t<2?2:3):0;

export function breakfastKey(g){
  const m=g.meal;
  return [m.phase,m.series,m.round,m.ready,m.mask,cue(m),m.phase==='pick'?g.target():''].join(':')
}

export function breakfastTray(g,me,chef,btn,svg){
  const m=g.meal,team=g.team();
  let out='',top='',people='';
  if(m.phase==='pick'){
    const h=g.target();
    if(team.length>1)people=team.map(p=>{
      const ready=m.ready & 1<<cooks.indexOf(p);
      return '<div data-person="'+p+'" class="'+(ready?'ready':p===h?'wanted':'')+'">'+svg(p)+(ready?svg('done'):'')+'</div>'
    }).join('');
    if(h){
      const icons=h==='girl'?fruit:treat,wish=g.wish(h);
      top=svg(h)+'<span>'+(h===me?'Найди пару':'Помоги другу')+'</span><div class="sample">'+svg(icons[wish])+'</div>';
      // The matching button moves each course, in a different order from
      // the requests themselves, so repeating a tap cannot solve all three.
      const start=(Math.floor(g.q.sid/7)+m.round*((g.q.sid+m.series)%2?2:1)+m.series)%3;
      for(let n=0;n<3;n++){
        const k=(start+(g.q.sid%2?1:2)*n)%3;
        out+='<button class="morsel" type="button" data-for="'+h+'" data-bake="food'+k+'" aria-label="'+captions[k+(h==='girl'?0:3)]+'">'+svg(icons[k])+'</button>'
      }
    }else top=svg('done')+(team.length>1?'Ждём друзей':'Готово!');
    top+='<div class="course">'+[0,1,2].map(i=>'<i class="'+(i<=m.round?'full':'')+'"></i>').join('')+'</div>'
  }else if(m.phase==='bite'){
    top=svg(cue(m)<2?'feast':'heart')+words[cue(m)]
  }else{
    const done=m.phase==='done',gift=m.phase==='gift';
    top=done?svg('heart')+'Как вкусно!':gift?svg('heart')+'Ам!':svg('pancakes')+'Завтрак готов!';
    if(!gift)out=btn('eat','feast',done?'Ещё раз!':g.diners().length>1?'Есть вместе!':'Ам-ам!','dine');
    if(!gift&&!done){
      out+='<div class="treats"><strong>Угостить</strong>';
      for(const h of g.diners()){
        const i=cooks.indexOf(h);
        out+=btn('h'+i,h,'Угостить '+['девочку','Лили','Винтера','Рыжика'][i],'treat')
      }
      out+='</div>'
    }
    out+=btn('save','book','В книгу','side');
    if(chef)out+=btn('again','pancakes',done?'Испечь ещё':'Ещё!','side')
  }
  return {top,out,people}
}

export const breakfastStyle=`
#cake button.dine{flex-direction:row;font-size:21px;border-radius:30px;background:linear-gradient(#ffef9a,#ffbe33);padding:5px 18px 5px 10px;margin-right:9px;box-shadow:inset 0 4px #fff7c8,0 4px #623149,0 8px 13px #522a3740}
#cake button.dine svg{width:62px;height:62px;margin:0 8px 0 0}
#cake button.dine span{display:block}
#cake .treats{position:relative;display:flex;align-items:center;justify-content:center;margin:0 6px}
#cake .treats strong{position:absolute;bottom:calc(100% - 5px);border-radius:12px;color:#fff9d8;background:#673249;padding:1px 9px 3px;font-size:13px}
#cake button.treat{border-radius:50%;padding:2px;margin:3px}
#cake .treat span{display:none}
#cake .side{margin-left:6px}
#cake button.morsel{border-radius:50%;padding:5px;margin:6px 9px;background:#fffae9;box-shadow:inset 0 0 0 4px #9fdcd8,inset 0 0 0 6px #55a8ab,0 4px 0 #673249,0 8px 13px #522a3740}
#cake button.morsel svg{width:74px;height:74px}
#cake button.morsel:active,#cake button.dine:active{transform:translateY(3px) scale(.96)}
#cake-title .sample{margin-left:10px;border-radius:50%;background:#fff;border:2px solid #d5a15e}
#cake-title .sample svg{margin:0;width:51px;height:51px}
#cake-title .course{display:flex;position:absolute;top:100%;background:#673249;padding:4px 7px;border-radius:0 0 15px 15px}
#cake-title .course i{width:10px;height:10px}
#cake-title .course i.full{background:#ffcf56}
#cake-team.diners{flex-direction:column;top:var(--y,10px)}
#cake-team.diners div{position:relative;border-radius:50%;margin:2px}
#cake-team.diners .wanted{background:#ffda6a}
#cake-team.diners .ready{background:#c1efbd}
#cake-team.diners .ready svg+svg{width:44%;height:44%;position:absolute;bottom:-6%;right:-11%;background:white;border:1px solid #328666}
@media(prefers-reduced-motion:no-preference){
 #cake button.dine svg{animation:whisk-hint 1.5s ease-in-out infinite}
 #cake .morsel.try svg{animation:snack-roll .45s ease-out}
 #cake-title .sample.hint{animation:snack-pop .58s .16s ease-in-out}
 #cake-team.diners .ready svg+svg{animation:snack-pop .4s ease-out}
}
@keyframes snack-roll{20%{transform:rotate(-14deg)}50%{transform:rotate(12deg)}75%{transform:rotate(-7deg)}}
@keyframes snack-pop{50%{transform:scale(1.23)}}
@media(max-width:760px),(max-height:510px){
 #cake button.dine{font-size:16px;padding:3px 10px 3px 6px;margin-right:4px;border-radius:20px}
 #cake button.dine svg{width:42px;height:42px;margin-right:3px}
 #cake .treats{margin:0 4px}
 #cake .treats strong{font-size:11px;bottom:calc(100% - 4px)}
 #cake button.treat{padding:1px;margin:2px;min-width:44px;min-height:44px}
 #cake button.treat svg{width:35px;height:35px}
 #cake .side{margin-left:2px}
 #cake button.morsel{margin:3px 6px}
 #cake button.morsel svg{width:61px;height:61px}
 #cake-title .sample{margin-left:5px}
 #cake-title .sample svg{width:41px;height:41px}
 #cake-team.diners{top:6px}
}
@media(max-height:470px){
 #cake button.morsel svg{width:43px;height:43px}
 #cake-title .sample svg{width:32px;height:32px}
 #cake .row .side span{display:none}
}
@media(max-width:520px){
 #cake .treats{order:-1;width:100%;margin-bottom:6px}
 #cake button.dine{max-width:49%;min-height:63px}
 #cake button.dine span{line-height:1.04}
 #cake button.treat{margin:3px}
 #cake .side{max-width:23%;line-height:1}
 #cake header{padding:0 49px}
 #cake-title .sample svg{width:36px;height:36px}
}
`;
