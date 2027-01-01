import {magicStyle,sign} from './art-magic-style.js';
import {surface,free,theatre,lamp,present} from './art-magic-scenes.js';

const tabs={watch:'Угадай',secret:'Фонарик',puppet:'Театр',book:'Книжка',gift:'Подарок'};
function lights(){
  let s='<svg class="lights" aria-hidden="true" viewBox="0 0 360 72" preserveAspectRatio="none"><path d="M-1 2Q180 84 361 2" stroke="#154356" stroke-width="4" fill="none"/>';
  for(let i=0;i<9;i++){
    const x=20+40*i,y=2+x*(360-x)*164/129600;
    s+='<path d="M'+x+' '+y+'v10" stroke="#154356" stroke-width="4"/><circle cx="'+x+'" cy="'+(y+13)+'" r="10" fill="'+['#ff8b86','#fff69b','#a1f2d5'][i%3]+'" stroke="#fff9df" stroke-width="2"/>'
  }
  return s+'</svg>'
}
const sequenceKey='lili.3d.art-book',maximum=32;
const points=line=>Math.floor((line.length-4)/3);
const visible=item=>item.lines.some(q=>q[1]!==4&&points(q)>0);
const hidden=item=>item.lines.some(q=>q[1]===4&&points(q)>0);

// Only page order is local. A book never contains a copy of a drawing or secret ink.
function readBook(album){
  let ids;
  try{ids=JSON.parse(localStorage.getItem(sequenceKey))}catch(e){}
  const book=[];
  if(Array.isArray(ids))for(const id of ids.slice(0,maximum)){
    const page=album.find(p=>p.id===id);
    if(page)book.push(page)
  }
  return book.length?book:album.slice(0,8).reverse()
}
function writeBook(book){
  try{localStorage.setItem(sequenceKey,JSON.stringify(book.map(p=>p.id)));return true}catch(e){return false}
}

// One modal over the album. Its children and timers never outlive the page they belong to.
export function openMagic({item,items=[],draw,mode='watch',play=()=>{},close=()=>{},project=null}){
  const previous=document.activeElement;
  const root=document.createElement('div');
  root.id='art-magic';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
  root.setAttribute('aria-label','Волшебные рисунки');
  root.innerHTML='<style>'+magicStyle+'</style>'+lights()+'<nav aria-label="Игры с рисунком"></nav><div class="theatre"><div class="magic-heading"><div class="caption" aria-live="polite"></div></div><div class="scene"><div class="sheet"><canvas width="960" height="720"></canvas></div></div></div><footer></footer>';
  const el=q=>root.querySelector(q);
  const canvas=el('canvas'),ctx=canvas.getContext('2d'),bar=el('footer'),nav=el('nav'),caption=el('.caption'),sheet=el('.sheet'),scene=el('.scene');
  const gallery=[item].concat(items.filter(p=>p.id!==item.id)).filter(visible);
  let current=item,book=readBook(gallery),page=Math.max(0,book.indexOf(item)),frame=0,finished=false,discard=null;
  let playing=false,pace=0,picking=null,last=0,arrow=null,slide=null;
  const say=s=>{caption.textContent=s};
  function fit(){
    const width=Math.floor(Math.min(1024,scene.clientWidth-8,scene.clientHeight*4/3));
    sheet.style.width=width+'px';sheet.style.height=Math.floor(width*3/4)+'px'
  }
  function glyph(b,key,title,text=''){
    b.innerHTML=sign(key)+(text?'<span>'+text+'</span>':'');b.setAttribute('aria-label',title)
  }
  function button(where,id,key,title,action,text='',gold=false){
    const b=document.createElement('button');b.type='button';b.dataset.magic=id;glyph(b,key,title,text);
    if(gold)b.className='gold';
    b.onclick=()=>{play('tap');action(b)};
    where.appendChild(b);return b
  }
  function stop(){
    if(frame)cancelAnimationFrame(frame);
    frame=0;playing=false
  }
  function animate(fn){
    stop();playing=true;last=performance.now();
    const next=t=>{
      const dt=Math.max(0,Math.min(.1,(t-last)*.001));last=t;
      if(fn(dt)===false){stop();return}
      frame=requestAnimationFrame(next)
    };
    frame=requestAnimationFrame(next)
  }
  function picture(p,secret=false,paper=true){
    const c=surface();draw(c,p,{paper,secret});return c
  }
  function reset(){
    stop();arrow=null;
    if(slide){slide=null;root.classList.remove('projecting');project(null)}
    if(beamer)beamer.hidden=true;
    if(discard){discard();discard=null}
    if(picking){
      for(const c of picking.querySelectorAll('canvas'))c.width=c.height=1;
      picking.remove();picking=null
    }
    bar.className='';bar.innerHTML='';canvas.className='';
    canvas.onmousedown=canvas.onmousemove=canvas.ontouchstart=canvas.ontouchmove=null;
    canvas.onpointerdown=canvas.onpointermove=null;
    canvas.width=960
  }
  function leave(){
    if(finished)return;
    finished=true;reset();free(ctx);
    window.removeEventListener('resize',resized);window.removeEventListener('orientationchange',resized);
    document.removeEventListener('visibilitychange',suspend);window.removeEventListener('pagehide',suspend);
    window.removeEventListener('keydown',key,true);
    root.remove();
    if(previous&&document.body.contains(previous))previous.focus({preventScroll:true});
    close()
  }
  function key(e){
    if(e.key==='Escape'){
      e.preventDefault();e.stopImmediatePropagation();
      if(slide)backToBook();else if(picking)show('book');else leave()
    }else if(e.key==='Tab'){
      if(slide){e.preventDefault();back.focus();return}
      const all=root.querySelectorAll('button:not(:disabled),input'),front=all[0],end=all[all.length-1];
      if(!root.contains(document.activeElement)||e.shiftKey&&document.activeElement===front||!e.shiftKey&&document.activeElement===end){
        e.preventDefault();(e.shiftKey?end:front).focus()
      }
    }else if(!e.altKey&&!e.ctrlKey&&!e.metaKey){
      if(arrow&&/^Arrow/.test(e.key)){e.preventDefault();arrow(e.key)}
      e.stopImmediatePropagation()
    }
  }
  function point(tap,drag=false){
    function locate(e){
      e.preventDefault();
      const p=e.touches?e.touches[0]:e,r=canvas.getBoundingClientRect();
      tap((p.clientX-r.left)*960/r.width,(p.clientY-r.top)*720/r.height)
    }
    if(window.PointerEvent){
      canvas.onpointerdown=e=>{
        if(e.isPrimary===false)return;
        if(drag&&canvas.setPointerCapture)canvas.setPointerCapture(e.pointerId);
        locate(e)
      };
      if(drag)canvas.onpointermove=e=>{if(e.isPrimary&&e.buttons)locate(e)}
    }else{
      canvas.onmousedown=canvas.ontouchstart=locate;
      if(drag){canvas.onmousemove=e=>{if(e.buttons)locate(e)};canvas.ontouchmove=locate}
    }
  }

  function watch(){
    const art=Object.assign({},current,{lines:current.lines.filter(l=>l[1]!==4)});
    const count=art.lines.reduce((sum,l)=>sum+points(l),0),duration=Math.min(19,4+count/300);
    let progress=0,half=true,wait=0;
    button(bar,'replay','rewind','Сначала',()=>{progress=0;half=true;run()});
    const slider=document.createElement('input');slider.type='range';slider.min=0;slider.max=1000;slider.step=1;slider.value=0;
    slider.setAttribute('aria-label','Как рисовали');bar.appendChild(slider);
    const toggle=button(bar,'play','go','Показать',()=>playing?pause('Продолжить'):run(),'Показать',true);
    function pictureAt(){
      slider.value=Math.round(progress*1000);
      draw(ctx,art,{secret:false,limit:Math.ceil(count*progress),paper:true})
    }
    function pause(text){
      stop();pictureAt();glyph(toggle,'go',text,text)
    }
    function run(){
      if(progress>=1){progress=0;half=true}
      glyph(toggle,'pause','Пауза','Пауза');say('Угадай, что получится!');pictureAt();
      animate(dt=>{
        wait+=dt;if(wait<.045)return;
        progress=Math.min(1,progress+wait/duration);wait=0;
        if(half&&progress>=.5){progress=.5;half=false;pause('Дальше');say('Есть догадка?');return false}
        if(progress>=1){pause('Ещё раз');say('Вот что получилось!');play('found');return false}
        pictureAt()
      })
    }
    slider.oninput=()=>{progress=+slider.value/1000;half=false;pause(progress>=1?'Ещё раз':'Дальше');say('Как рисовали')};
    run()
  }
  function secret(){
    const has=hidden(current),torch=lamp(picture(current),has?picture(current,true):null,()=>{
      play('found');say('Нашлась! Поймай ещё одну')
    });
    discard=torch.clear;say(has?'Води светом по листу':'Найди бабочку в темноте');
    const move=(x,y)=>{torch.move(x,y);torch.light(ctx)};
    point(move,true);
    arrow=k=>{
      torch.nudge(k==='ArrowRight'?48:k==='ArrowLeft'?-48:0,k==='ArrowUp'?-48:k==='ArrowDown'?48:0);
      torch.light(ctx)
    };
    button(bar,'radius','zoom','Больше света',b=>{
      const more=torch.toggle(),text=more?'Меньше света':'Больше света';
      glyph(b,more?'less':'zoom',text,text);torch.light(ctx)
    },'Больше света',true);
    torch.light(ctx)
  }
  function puppet(){
    const stage=theatre(picture(current,false,false),()=>play('found'));
    if(!stage){secret();return}
    discard=stage.clear;
    function hop(x,y){stage.jump(x,y);play('spring')}
    point(hop);say('Прыгни к бабочке!');
    button(bar,'jump','puppet','Прыгнуть',()=>{stage.catchFly();play('spring')},'Прыгнуть',true);
    if(gallery.length>1)button(bar,'swap','next','Другой герой',()=>{
      current=gallery[(gallery.indexOf(current)+1)%gallery.length];show('puppet')
    },'Другой герой');
    let wait=0;
    stage.frame(ctx,0);
    animate(dt=>{wait+=dt;if(wait>=.03){stage.frame(ctx,wait);wait=0}})
  }
  function gift(){
    const art=picture(current);
    discard=()=>free(art);
    let t=0;
    function open(){
      if(playing)return;
      if(t>0){t=0;present(ctx,art,t);glyph(b,'gift','Открыть','Открыть');say('Тебе подарок!');return}
      play('found');say('С любовью');b.disabled=true;
      animate(dt=>{
        t+=dt;present(ctx,art,t);
        if(t>=1.7){b.disabled=false;glyph(b,'gift','Закрыть конверт','Закрыть конверт');return false}
      })
    }
    const b=button(bar,'open','gift','Открыть',open,'Открыть',true);
    present(ctx,art,0);say('Тебе подарок!');point(open)
  }

  function library(first=0){
    reset();say('Выбери следующую страницу');
    picking=document.createElement('div');picking.className='patches';sheet.appendChild(picking);
    for(let i=first;i<Math.min(gallery.length,first+9);i++){
      const p=gallery[i],b=document.createElement('button');
      b.type='button';b.dataset.pick=String(i);b.setAttribute('aria-label','Рисунок '+(i+1));
      const thumb=surface(216,162);draw(thumb,p,{secret:false,paper:true});b.appendChild(thumb.canvas);
      b.onclick=()=>{
        play('tap');book.splice(++page,0,p);const ok=writeBook(book);
        show('book');if(!ok)say('Страницы собраны до выхода')
      };
      picking.appendChild(b)
    }
    const many=gallery.length>9;
    if(many)button(bar,'earlier','back','Назад',()=>library(first-9)).disabled=!first;
    button(bar,'cancel','book','К книжке',()=>show('book'),'К книжке');
    if(many)button(bar,'later','next','Дальше',()=>library(first+9)).disabled=first+9>=gallery.length;
    fit()
  }
  function backToBook(){
    if(!slide)return;
    show('book');beamer.focus({preventScroll:true})
  }
  function resized(){if(slide)backToBook();else fit()}
  function suspend(){if(slide)backToBook()}
  function projectBook(){
    const next={canvas,version:1};
    if(!project(next)){say('Проектор занят');return}
    slide=next;root.classList.add('projecting');back.focus({preventScroll:true});
    // One stable canvas. Only a new page changes its version, even on a one-page reel.
    let check=0,time=-.75;
    animate(dt=>{
      check+=dt;time+=dt;
      if(check>=.25){
        check=0;
        if(!project(slide)){backToBook();say('Проектор занят');return false}
      }
      if(book.length>1&&time>=(pace?2:.34)){
        page=(page+1)%book.length;time=0;
        draw(ctx,book[page],{secret:false,paper:true});slide.version++
      }
    })
  }
  function stories(){
    if(beamer)beamer.hidden=false;
    bar.className='many';
    let time=0;
    const back=button(bar,'back','back','Предыдущая страница',()=>turn(page-1));
    const count=document.createElement('b');count.className='magic-number';bar.appendChild(count);
    const next=button(bar,'next','next','Следующая страница',()=>turn(page+1));
    const add=button(bar,'add','add','Добавить страницу',()=>library(),'Добавить');
    const take=button(bar,'take','take','Убрать из книжки',()=>{
      book.splice(page,1);page=Math.min(book.length-1,page);const ok=writeBook(book);
      turn(page);if(!ok)say('Страницы собраны до выхода')
    });
    const movie=button(bar,'movie','film','Мультик',()=>{
      if(playing){turn(page);return}
      say(pace?'Листаем медленно':'Мультик');time=0;
      glyph(movie,'pause','Пауза','Пауза');
      back.disabled=next.disabled=add.disabled=take.disabled=true;
      animate(dt=>{time+=dt;if(time>=(pace?2:.34)){time=0;page=(page+1)%book.length;render()}})
    },'Мультик',true);
    const speed=button(bar,'pace','watch','Медленнее',()=>{
      pace=1-pace;glyph(speed,pace?'film':'watch',pace?'Быстрее':'Медленнее');
      say(pace?'Листаем медленно':'Мультик')
    });
    function render(){
      draw(ctx,book[page],{secret:false,paper:true});
      count.textContent=(page+1)+' / '+book.length
    }
    function turn(n){
      stop();page=n;render();
      canvas.className='';void canvas.offsetWidth;canvas.className='flip';
      back.disabled=page===0;next.disabled=page===book.length-1;
      add.disabled=book.length===maximum;take.disabled=movie.disabled=speed.disabled=book.length===1;
      glyph(movie,'film','Мультик','Мультик');glyph(speed,pace?'film':'watch',pace?'Быстрее':'Медленнее');
      say(book.length===1?'Добавь страницу для мультика':book.length===maximum?'Книжка заполнена':'Моя книжка')
    }
    point(x=>{if(!playing)turn(x<480?Math.max(0,page-1):Math.min(book.length-1,page+1))});
    turn(page)
  }
  function show(name){
    reset();if(!Object.prototype.hasOwnProperty.call(tabs,name))name='watch';
    if(name==='book'&&!book.length||name!=='book'&&!visible(current))name='secret';
    root.dataset.mode=name;
    for(const b of nav.querySelectorAll('button:not([data-magic=close])')){
      b.setAttribute('aria-pressed',String(b.dataset.magic===name));
      const which=b.dataset.magic;
      b.disabled=which==='book'?!book.length:which!=='secret'&&!visible(current)
    }
    canvas.setAttribute('aria-label',tabs[name]);({watch,secret,puppet,book:stories,gift})[name]();fit()
  }
  for(const key of Object.keys(tabs))button(nav,key,key,tabs[key],()=>show(key),tabs[key]);
  const cross=button(nav,'close','close','В альбом',leave);
  const beamer=project&&button(el('.magic-heading'),'project','project','На стену',projectBook,'На стену',true);
  const back=project&&button(root,'return','back','Назад',backToBook,'Назад',true);
  document.body.appendChild(root);
  window.addEventListener('resize',resized);window.addEventListener('orientationchange',resized);
  document.addEventListener('visibilitychange',suspend);window.addEventListener('pagehide',suspend);
  window.addEventListener('keydown',key,true);
  show(mode);cross.focus({preventScroll:true});
  return {close:leave}
}
