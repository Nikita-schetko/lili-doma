import {pics,face,use} from './paint-icons.js';
import {sign} from './art-magic-style.js';
import {sheet,draw} from './art-ink.js';

export const icon=p=>'<svg viewBox="0 0 40 40" aria-hidden="true"><g stroke="#673c36" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">'+p+'</g></svg>';
export const button=(id,title,picture,cls='',label=false)=>'<button type="button" id="art-'+id+'" class="'+cls+'" aria-label="'+title+'" title="'+title+'">'+picture+(label?'<span>'+title+'</span>':'')+'</button>';
const slots={
  frame:['Над столом',icon('<rect x="2" y="5" width="36" height="30" rx="3" fill="#ffbb5a"/><path fill="#dbf5ff" d="M7 10H33V30H7Z"/><circle cx="25" cy="16" r="3" fill="#ffb439"/><path d="M7 30 16 18 23 25 27 22 33 30Z" fill="#8cd89e"/>')],
  fridge:['Холодильник',icon('<rect x="8" y="2" width="24" height="36" rx="5" fill="#9ae0d5"/><path d="M8 16H32M13 20V29M13 12V8"/><path d="M18 22 28 20 30 31 20 33Z" fill="#fff"/><circle cx="24" cy="22" r="2.8" fill="#fa6e69"/>')],
  shirt:['Футболка',icon('<path d="M4 9 15 4Q20 12 25 4L36 9 38 18 31 21 29 17 30 36H10L11 17 9 21 2 18Z" fill="#7bd9c9"/><path fill="#fee48b" d="M14 14H26V26H14Z"/>')],
  scarf:['Накидка Лили',face(1)],
  toy:['Мягкий друг',use('paint-beast-icon')],
  bed:['Одеяло',icon('<path d="M4 3H33V32H4Z" fill="#ed9795"/><rect x="8" y="6" width="21" height="10" rx="4" fill="#fff4d6"/><path d="M5 13H34L38 36H2Z" fill="#89ceff"/><path d="M17 18 21 22 25 18 28 23 21 29 14 23Z" fill="#ffdf58"/>')],
  rug:['Коврик',icon('<ellipse cx="20" cy="22" rx="18" ry="12" fill="#e996aa"/><ellipse cx="20" cy="22" rx="13" ry="8" fill="#fce1bd"/><ellipse cx="20" cy="22" rx="6" ry="4" fill="#64d7c1"/>')],
  postcard:['В подарок',pics.hide]
};
export const statusText={saved:'В семейном альбоме',local:'На этом устройстве',sync:'Сохраняю…',full:'Альбом заполнен. Скачай рисунок',conflict:'Рамку уже поменяли. Выбери ещё раз',error:'Нет места. Скачай рисунок'};
const secret=item=>item.lines.some(l=>l[1]===4);

export function gallery({root,album,place,edit,magic,close}){
  let current='',view='',signature='',shown=12;
  const panel=root.querySelector('.art-card'),shade=root.querySelector('.art-shade');
  function action(id,fn){panel.querySelector('#art-'+id).onclick=fn}
  function download(item){
    const c=sheet(1920),a=document.createElement('a');
    draw(c.getContext('2d'),item,{secret:true});
    a.href=c.toDataURL('image/png');a.download='Lili-'+item.id+'.png';panel.appendChild(a);a.click();a.remove();c.width=c.height=1
  }
  // If a whole album is full, offer the *current draft*, never the previous original.
  function unsaved(item){
    view='draft';shade.hidden=false;
    panel.innerHTML='<div class="art-title"><div><strong>Черновик</strong><small>'+statusText[album.status()]+'</small></div>'+
      button('back','К рисунку',pics.back)+'</div><div class="hero"><canvas width="560" height="420"></canvas><div class="stack">'+
      button('download','Скачать',sign('download'),'gold',true)+'</div></div>';
    draw(panel.querySelector('.hero canvas').getContext('2d'),item,{secret:true});
    action('back',close);action('download',()=>download(item))
  }
  function drawCard(force=false){
    const all=album.items(),item=all.find(i=>i.id===current)||all[0],pins=album.pins();
    const key=view+(item?item.id:'')+all.length+JSON.stringify(pins)+shown;
    if(signature===key&&!force){
      const status=panel.querySelector('small');if(status)status.textContent=statusText[album.status()];return
    }
    signature=key;shade.hidden=false;const spaces=view==='place';
    const head='<div class="art-title"><div><strong>'+(spaces?'Куда отнесём?':'Мои рисунки')+'</strong><small>'+statusText[album.status()]+'</small></div>'+
      button('back',spaces?'Назад':'К рисунку',pics.back)+'</div>';
    if(!item){
      panel.innerHTML=head+'<div class="art-row">'+button('first','Нарисовать первый',pics.pencil,'gold',true)+'</div>';
      action('back',close);action('first',close);return
    }
    current=item.id;
    if(spaces){
      panel.innerHTML=head+'<div class="art-grid">'+Object.keys(slots).map(s=>{
        const [title,pic]=slots[s],on=pins[s]===current;
        return button('slot-'+s,(on?'Снять · ':'')+title,pic,on?'mint':'',true)
      }).join('')+'</div>';
      action('back',()=>{view='gallery';drawCard()});
      for(const s in slots)action('slot-'+s,()=>place(s,pins[s]===current?'':current));
      return
    }
    const cards=all.slice(0,shown);
    panel.innerHTML=head+'<div class="hero"><canvas width="560" height="420"></canvas><div class="stack">'+
      button('place','В дом',slots.frame[1],'gold',true)+button('animate','Оживить',sign('puppet'),'mint',true)+
      button('edit','Дорисовать',pics.pencil,'',true)+button('download','Скачать',sign('download'),'',true)+'</div></div>'+
      '<div class="art-grid">'+cards.map((p,i)=>button('picture-'+i,'Рисунок '+(all.length-i),'<canvas width="196" height="147"></canvas>'+(secret(p)?'<i class="secret">'+sign('secret')+'</i>':''),p===item?'mint':'')).join('')+'</div>'+
      (shown<all.length?'<div class="art-row">'+button('more','Ещё',sign('add'),'',true)+'</div>':'');
    draw(panel.querySelector('.hero canvas').getContext('2d'),item);
    for(let j=0;j<cards.length;j++){
      const q=cards[j];
      draw(panel.querySelector('#art-picture-'+j+' canvas').getContext('2d'),q);
      action('picture-'+j,()=>{current=q.id;drawCard();panel.scrollTop=0})
    }
    action('back',close);
    action('place',()=>{view='place';drawCard();panel.scrollTop=0});
    action('edit',()=>edit(item));
    action('animate',()=>magic(item,secret(item)?'secret':'watch'));
    action('download',()=>download(item));
    if(shown<all.length)action('more',()=>{shown+=12;drawCard()})
  }
  return {
    open(id){current=id||'';view='gallery';shown=12;drawCard(true);panel.scrollTop=0},
    unsaved,update(){if(view&&view!=='draft')drawCard()},
    back(){if(view!=='place')return false;view='gallery';drawCard();return true},
    hide(){view=signature='';shade.hidden=true;panel.innerHTML=''}
  }
}
