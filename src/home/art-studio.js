import {pics,face,wax,use} from './paint-icons.js';
import {sign} from './art-magic-style.js';
import {openMagic} from './art-magic.js';
import {gallery,button,icon,statusText} from './art-gallery.js';
import {draw,deskInk,bindPaper,names,paints} from './art-ink.js';
import {artStyle} from './art-style.js';
import {painters} from './art-wire.js';
import {initOutfit,artRevision,outfit} from './art-outfit.js';
import {stylusHint} from './art-stylus.js';
import {makeArtHouse} from './art-house.js';

const brushes=[['Карандаш',pics.pencil],
  ['Фломастер',icon('<path d="m6 27 19-23 11 10-19 21Z" fill="#ea87b9"/><path d="m6 27-4 10 15-2Z" fill="#ffedae"/><path d="m21 10 10 10" fill="none"/>')],
  ['Звёзды',icon('<path fill="#ffcd38" d="m20 2 6 12 12 2-9 9 2 13-11-6-12 6 2-13-9-9 13-2Z"/>')],
  ['Ластик',icon('<path fill="#fa9f9c" d="M3 24 22 4Q24 2 27 5L37 15Q39 17 35 21L19 37H14Z"/><path d="m3 24 8-8 15 14-7 7h-5Z" fill="#ffeacb"/>')],
  ['Тайные чернила',sign('secret')]];
const hand=icon('<path d="M11 31 3 18Q4 13 10 19L14 22 11 8Q12 3 16 7L19 17V4Q22 1 24 5V17L27 8Q31 5 32 9L30 19 34 15Q38 14 37 19L33 30Q24 43 11 31Z" fill="#ffddb3"/>');
const keep=icon('<path fill="#57c2a8" d="M4 4H30L36 10V36H4Z"/><path fill="#fffdf1" d="M10 4H27V14H10ZM10 36V20H30V36Z"/><path stroke="#279072" stroke-width="4" fill="none" d="m14 27 4 4 8-7"/>');
const sizes=[5,11,21,34];
const uid=()=>Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,12);
const values=lines=>lines.filter(l=>l.length>=7);

export function makeStudio(context){
  const {tools}=context,house=makeArtHouse(context,outfit);
  let g=null,album=null,root,canvas,layer,paint,finish,wire,modal,magic=null;
  let drawing=false,writer=false,open=false,closing=0,frame=0,stamp=-1,last='',rev=-1,toastTimer,draftTimer,refreshTimer;
  let ink=1,brush=0,size=1,visible=false,holding=false,lastSave='',draftId='',tipTimer,source=null,pageMark=0,drawn=-1;
  const hint=stylusHint();
  const pen={only:false,detected:false,input:'',detect,begin,move,end,cancel};
  const $=id=>root.querySelector('#art-'+id);
  const lines=()=>values(wire.show());
  const sound=(what='paint-pop')=>tools.play(what,null,.62);
  function notice(text){
    if(!root||!open)return;
    $('toast').textContent=text;clearTimeout(toastTimer);toastTimer=setTimeout(()=>{if(root)$('toast').textContent=''},2150)
  }
  function changed(){
    if(!g)return;
    g.exhibit.e.pins=album.pins();
    if(open&&modal)modal.update();
    if(album.status()==='conflict'||album.status()==='error')tools.say(statusText[album.status()],3)
  }
  function sendUpdate(){
    const current=g;
    album.flush().then(ok=>{if(ok&&g===current&&g)g.exhibit.refresh()})
  }
  function stash(){
    clearTimeout(draftTimer);draftTimer=0;
    if(!open||!writer)return;
    const strokes=lines();
    if(!album.draft(strokes.length?{id:draftId,lines:strokes}:null))notice('Не хватает места для черновика')
  }
  function save(){
    finish();const strokes=lines();if(!strokes.length)return '';
    const key=JSON.stringify(strokes);
    if(lastSave===key)return draftId;
    const id=uid();if(!album.save({id,lines:strokes})){
      if(album.status()==='full'){holding=true;modal.unsaved({id,lines:strokes})}
      else notice('Не удалось сохранить рисунок');
      return ''
    }
    draftId=id;lastSave=key;stash();sendUpdate();return id
  }
  function changePage(item){
    if(lines().length&&!save())return;
    holding=false;lastSave=item?JSON.stringify(item.lines):'';draftId=item?item.id:uid();
    wire.replace(item?item.lines:[]);visible=false;brush=0;back();syncTools();stash();sound('paint-flick');
    if(!item&&!pen.detected)hint.show($('paper'))
  }
  function playMagic(item,mode){
    if(magic||!item)return;
    const project=open&&writer?paper=>{
      const ok=g&&g.exhibit.project(paper);if(!ok)return false;
      root.hidden=!!paper;if(!paper)fit();return true
    }:null;
    magic=openMagic({item,items:album.items(),draw,mode,project,play:()=>sound(),close(){
      magic=null;if(g){g.exhibit.e.watching=false;g.exhibit.project(null)}
      if(open){root.hidden=false;fit()}
    }})
  }
  function hang(slot,id){
    const exhibit=g.exhibit;leave();exhibit.place(slot,id)
  }
  function back(){
    if(!root)return;modal.hide();holding=false;last='';fit()
  }
  function leave(){
    if(!open)return;
    finish();stash();
    if(!writer&&wire.waiting()&&!closing){
      closing=performance.now()+4800;holding=true;notice('Передаю штрихи…');return
    }
    if(writer)g.leave();else wire.close()
  }
  function shut(){
    if(magic){magic.close();magic=null}
    if(!open)return;
    if(frame){cancelAnimationFrame(frame);frame=0}
    closing=0;finish();stash();open=writer=holding=false;modal.hide();root.hidden=true;source=null;pageMark++;
    hint.hide();clearTimeout(tipTimer);clearTimeout(toastTimer);$('toast').textContent='';$('tip').hidden=true;
    window.removeEventListener('resize',fit);window.removeEventListener('blur',saveNow);
    window.removeEventListener('pagehide',saveNow);document.removeEventListener('visibilitychange',saveNow);
    window.removeEventListener('keydown',key,true);document.body.classList.remove('at-desk');
    document.getElementById('hud').classList.remove('studying')
  }
  function saveNow(){finish();stash()}
  function key(e){
    if(magic||!open)return;
    e.stopImmediatePropagation();
    if(e.code==='Escape'){
      e.preventDefault();if(!layer.hidden){if(!modal.back())back()}else leave()
    }else if(layer.hidden&&(e.metaKey||e.ctrlKey)&&e.code==='KeyZ'){e.preventDefault();wire.revert()}
  }
  function detect(){syncTools();notice('Рисует только перо. Ладошка вернёт палец')}
  function begin(x,y,p){
    if(holding||!open)return false;
    hint.hide();
    if(!wire.allowed()){wire.tip(x,y);showTip(wire.me(),x,y);return true}
    if(!wire.can()){notice(wire.ready()?'Лист заполнен. Возьми новый':'Подождём рисунок…');return false}
    drawing=wire.begin(brush,ink,sizes[size],x,y,p);repaint();return drawing
  }
  function move(x,y,p){
    if(drawing){
      if(!wire.move(x,y,p)){end();notice('Лист заполнен. Возьми новый')}
      // Draw locally on the next screen refresh, even on a slow 3D frame.
      if(!frame)frame=requestAnimationFrame(()=>{frame=0;repaint()})
    }
    else if(!wire.allowed()){wire.tip(x,y);showTip(wire.me(),x,y)}
  }
  function end(){
    if(drawing){drawing=false;stash()}
  }
  function cancel(){if(drawing)wire.revert();drawing=false}
  function showTip(i,x,y){
    const t=$('tip');t.hidden=false;t.innerHTML=(x<0?pics.heart:pics.tip('#ef80b8'))+face(i);
    t.style.left=(x<0?50:x/9.6)+'%';t.style.top=(x<0?50:y/7.2)+'%';
    clearTimeout(tipTimer);tipTimer=setTimeout(()=>{t.hidden=true},1150)
  }
  function syncTools(){
    if(!root)return;
    for(let i=0;i<paints.length;i++)$('wax-'+i).setAttribute('aria-pressed',String(i===ink));
    for(let i=0;i<brushes.length;i++)$('tool-'+i).setAttribute('aria-pressed',String(brush===i));
    $('hand').setAttribute('aria-pressed',String(pen.only));
    const d=[7,13,21,30][size];
    $('width').innerHTML='<i class="art-size" style="width:'+d+'px;height:'+d+'px;background:'+paints[ink]+';border:1px solid #714837"></i>';
    $('width').setAttribute('aria-label','Толщина '+(size+1)+' из 4')
  }
  function crew(){
    const bar=$('crew'),a=wire.a;
    const people=painters.filter(h=>a.visitors[h]);
    const hash=[writer,wire.allowed(),wire.ready(),people.join(),a.mask].join('.');
    if(last===hash)return;last=hash;
    const can=writer||wire.allowed();
    $('pens').hidden=$('side').hidden=$('undo').hidden=$('hand').hidden=!can;
    for(const id of ['save','archive','new'])$(id).hidden=!writer;
    $('heart').hidden=writer;
    $('who').innerHTML=face(painters.indexOf(g.now.who))+'<span></span>';
    $('who').lastChild.textContent=writer?'Мастерская':!wire.ready()?'Открываем…':can?'Рисуем вместе':tools.called(g.now.who)+' рисует';
    if(writer&&people.length&&!bar.children.length)notice('Коснись друга, чтобы дать карандаш');
    $('head').classList.toggle('crowd',people.length>1);
    bar.innerHTML='';
    for(const h of people){
      const i=painters.indexOf(h),on=!!(a.mask&1<<i);
      bar.insertAdjacentHTML('beforeend',button('invite-'+h,on?'Забрать карандаш':'Дать карандаш',face(i)+(on?pics.pencil:sign('add')),on?'mint':''));
      const b=$('invite-'+h);b.setAttribute('aria-pressed',String(on));
      b.setAttribute('aria-label',b.title+' · '+tools.called(h));
      b.onclick=()=>{wire.invite(h);sound();notice(on?'Карандаш вернулся':tools.called(h)+' тоже рисует!')}
    }
    if(!writer&&wire.ready())notice(can?'Тебе дали карандаш!':'Коснись листа, чтобы подсказать');
    fit()
  }
  function helpers(){
    finish();holding=true;modal.hide();layer.hidden=false;
    const body=root.querySelector('.art-card');
    body.innerHTML='<div class="art-title"><strong>Чужие штрихи</strong>'+button('back','К рисунку',pics.back)+'</div>';
    $('back').onclick=back;
    for(let i=0;i<4;i++)if(i!==wire.me()&&lines().some(l=>l[0]===i)){
      const row=document.createElement('div');row.className='art-row';
      row.innerHTML='<div class="name">'+face(i)+'<span></span></div>'+button('clear-'+i,'Убрать',brushes[3][1],'',true);
      row.querySelector('span').textContent=tools.called(painters[i]);body.appendChild(row);
      $('clear-'+i).onclick=()=>{wire.clearLayer(i);back();stash()}
    }
  }
  function repaint(){
    if(!open)return;
    crew();
    if(wire.a.stamp===stamp)return;
    stamp=wire.a.stamp;const q=wire.show();if(q.length)hint.hide();paint(q,visible&&writer||brush===4);pageMark++;
    $('undo').disabled=!q.some(l=>l[0]===wire.me());
    $('save').disabled=!q.some(l=>l.length>6);
    const hideLayers=!writer||!q.some(l=>l[0]!==wire.me());
    if(hideLayers!==$('layers').hidden){$('layers').hidden=hideLayers;fit()}
    if(writer&&!draftTimer)draftTimer=setTimeout(stash,750)
  }
  function fit(){
    if(!open)return;
    const w=innerWidth,h=innerHeight,portrait=w<=590&&h>=w,small=h<=490&&!portrait;
    const edge=2*(parseFloat(getComputedStyle(root).paddingTop)||12);
    const x=w-2*(parseFloat(getComputedStyle(root).paddingLeft)||12)-12-(portrait||$('side').hidden?0:$('side').offsetWidth+10);
    const y=h-edge-$('head').offsetHeight-$('pens').offsetHeight-(portrait&&!$('side').hidden?$('side').offsetHeight+12:0)-(small?26:39);
    const size=Math.max(124,Math.floor(Math.min(x,y*4/3,1080)));
    $('paper').style.width=size+'px';$('paper').style.height=Math.floor(size*.75)+'px'
  }
  function action(id){
    if(!open)return;
    finish();sound();hint.hide();
    if(id==='close'){leave();return}
    if(id==='new'){changePage(null);return}
    if(id==='archive'||id==='save'){
      const target=id==='save'?save():'';if(id==='save'&&!target)return;
      holding=true;modal.open(target);album.load();return
    }
    if(id==='undo'){wire.revert();stash()}
    if(id==='layers'){helpers();return}
    if(id==='width')size=(size+1)%sizes.length;
    if(id==='heart'){wire.tip(0,0,true);showTip(wire.me(),-1,0)}
    if(id==='hand'){
      pen.only=!pen.only;
      notice(pen.only?'Только перо. Коснись ладошки для пальца':'Можно рисовать пальцем')
    }
    if(id.startsWith('wax-')){ink=+id.slice(4);if(brush===3)brush=0}
    if(id.startsWith('tool-')){
      brush=+id.slice(5);visible=brush===4;stamp=-1;
      notice(visible?'Тайные чернила видны с фонариком':brushes[brush][0])
    }
    syncTools()
  }
  function build(){
    if(root)return;
    document.head.appendChild(Object.assign(document.createElement('style'),{textContent:artStyle}));
    root=document.createElement('div');root.id='art-studio';root.hidden=true;root.setAttribute('role','dialog');root.setAttribute('aria-label','Мастерская');
    root.innerHTML='<div class="art-head" id="art-head"><div class="who" id="art-who"></div><div class="crew" id="art-crew"></div>'+
      button('heart','Сердечко',pics.heart)+button('layers','Слои друзей',pics.reveal)+button('hand','Только перо',hand)+
      button('undo','Отменить',pics.undo)+button('new','Новый лист',pics.sheet)+button('archive','Мои рисунки',use('paint-icon'),'',true)+
      button('save','Сохранить',keep,'gold',true)+button('close','Закрыть',pics.close,'circle')+'</div>'+
      '<div class="art-line"><div class="art-side" id="art-side">'+brushes.map(([title,p],i)=>button('tool-'+i,title,p)).join('')+
      button('width','Толщина','')+'</div><div class="art-pad" id="art-paper"><canvas width="960" height="720" id="art-pad" aria-label="Лист для рисования"></canvas>'+
      '<div class="art-tip" id="art-tip" hidden></div></div></div>'+
      '<div class="art-pens" id="art-pens">'+paints.map((c,i)=>button('wax-'+i,names[i],wax(c))).join('')+'</div>'+
      '<div id="art-panel" class="art-shade" hidden><div class="art-card"></div></div><div id="art-toast" class="art-toast" aria-live="polite"></div>';
    document.body.appendChild(root);layer=$('panel');canvas=$('pad');
    paint=deskInk(canvas);finish=bindPaper(canvas,pen);
    for(const b of root.querySelectorAll('button'))b.onclick=()=>action(b.id.slice(4));
    modal=gallery({root,album,place:hang,edit:changePage,magic:playMagic,close:back});
    layer.onclick=e=>{if(e.target===layer)back()};syncTools()
  }
  function openPage(owner){
    build();open=true;root.hidden=false;writer=owner;wire=g.art;
    last='';stamp=-1;visible=false;drawing=holding=false;brush=0;lastSave='';source=canvas;
    document.body.classList.add('at-desk');document.getElementById('hud').classList.add('studying');
    if(writer){
      const draft=album.resume();draftId=draft?draft.id:uid();
      wire.replace(draft?draft.lines:[]);
      if(draft&&album.items().some(p=>p.id===draft.id&&JSON.stringify(p.lines)===JSON.stringify(draft.lines)))lastSave=JSON.stringify(draft.lines);
      if(draft)notice('Продолжаем рисунок');
      else if(!pen.detected)hint.show($('paper'))
    }
    window.addEventListener('resize',fit);window.addEventListener('blur',saveNow);
    window.addEventListener('pagehide',saveNow);document.addEventListener('visibilitychange',saveNow);
    window.addEventListener('keydown',key,true);
    syncTools();repaint();fit()
  }
  return {
    update(dt,game){
      if(!game)return;
      if(game!==g){
        g=game;if(!album)album=initOutfit(tools.artFamily&&tools.artFamily());else album.load();
        g.art.storage(album);rev=-1
      }
      if(artRevision()!==rev){rev=artRevision();changed()}
      house.update(dt,g.exhibit.e.held);
      g.exhibit.e.aspect=innerWidth/innerHeight;
      if(open)repaint();
      if(closing&&(!wire.waiting()||performance.now()>closing))leave()
    },
    event(what,d){
      if(!g)return;
      if(what==='art-open')openPage(true);
      if(what==='art-look')openPage(false);
      if(what==='art-tip'&&open){showTip(painters.indexOf(d.h),d.k<0?-1:d.k%961,Math.floor(d.k/961));if(d.k<0)sound()}
      if(what==='art-pin'){
        if(!album.pin(d.slot,d.id)){tools.say('Открой альбом ещё раз',2);return}
        changed();sendUpdate();sound();tools.say(d.id?'Готово!':'Сняли!',1.5)
      }
      if(what==='art-blocked')tools.say('Пройдём к рисунку ещё раз?',2);
      if(what==='art-refresh'&&!refreshTimer)refreshTimer=setTimeout(()=>{refreshTimer=0;album.load()},260)
      if(what==='art-see'){
        const item=album.items().find(p=>p.id===d.id);
        if(item)playMagic(item,d.slot==='postcard'?'gift':item.lines.some(l=>l[1]===4)?'secret':'watch');
        else g.exhibit.e.watching=false
      }
    },
    paint(small){
      if(drawn===pageMark)return false;
      drawn=pageMark;const c=small.getContext('2d');
      if(source)c.drawImage(source,0,0,small.width,small.height);
      else{c.fillStyle='#fffdf6';c.fillRect(0,0,small.width,small.height)}
      return true
    },
    shut,clear(){shut();house.clear();g=null;rev=-1}
  }
}
