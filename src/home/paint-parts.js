import {group,box,rod,bake} from '../kit.js';
import {cinemaParts} from './cinema-parts.js';
import {W,H,BEAST,FREE,PASS} from './paint-book.js';
import {drawPaper,height,widths,colours} from './paint-paper.js';
import {paintIcons,face,pics,wax} from './paint-icons.js';
import {style} from './paint-style.js';
import {rug} from './paint.js';

export {paintIcons};
export const paintGaps={'paint-scratch':.19,'paint-flick':.25,'paint-pop':.12};
export const paintRecipes=({tone,puff})=>({
  'paint-scratch'(t,g){puff(t,2870,.09,.06*g,{q:1.9,to:1780,attack:.018})},
  'paint-flick'(t,g){puff(t,820,.14,.14*g,{q:.75,to:2100,attack:.02});puff(t+.13,1200,.1,.09*g,{q:1,to:400,attack:.008})},
  'paint-pop'(t,g){tone(t,380,.13,.09*g,{type:'sine',attack:.005,to:860})}
});
const {min,max,round,hypot}=Math;
const button=(id,title,icon,cls='')=>'<button type="button" class="'+cls+'" id="paint-'+id+'" aria-label="'+title+'">'+icon+'</button>';
const names=['Графит','Малина','Апельсин','Солнце','Трава','Мята','Небо','Сирень'];
export function paintParts(ctx){
  const {scene,tools,lightDevice}=ctx,hud=document.getElementById('hud');
  // One mesh. A loose sheet with a flower and two coloured pencils, where the yellow button comes up.
  const root=group(scene,rug.x+.22,.037,rug.z+.03);root.name='Sketchbook';root.rotation.y=.27;
  box(root,0x5082c7,0,.001,0,.375,.012,.28,.004);
  box(root,0xfff6d9,0,.009,0,.36,.006,.266);
  for(let i=0;i<5;i++)box(root,0x674548,-.174,.016,.05*i-.10,.03,.009,.01);
  rod(root,0x009a87,[-.05,.016,.095],[-.06,.016,-.04],.005);
  for(let i=0;i<6;i++)rod(root,0xe94962,[-.06,.016,-.04],[-.06+.046*Math.cos(i*1.047),.016,-.04+.046*Math.sin(i*1.047)],.011);
  box(root,0xffbf24,-.06,.027,-.04,.026,.004,.026);
  for(let i=0;i<2;i++)rod(root,i?0x04aa94:0xffbf24,[.04+i*.042,.021,.09],[.10+i*.024,.021,-.1],.012);
  bake(root).castShadow=false;
  let boxUI,top,strip,cover,board,canvas,seal,trace,faces,project,step,game=null,mini=null,watching=false;
  let marker=1,colour=6,choosing=false,last='',version=-1,wide=0,tall=0,finger=null,stamps=[],bookID=-1;
  const tips=[];
  const $=key=>document.getElementById('paint-'+key);
  function build(){
    if(boxUI)return;
    document.head.appendChild(Object.assign(document.createElement('style'),{textContent:style}));
    boxUI=document.createElement('div');boxUI.id='paint';boxUI.hidden=true;
    boxUI.innerHTML='<div id="paint-top">'+button('new','Новый лист',pics.sheet)+button('back','К рисунку',pics.back)+
      '<i id="paint-step"></i><div id="paint-faces"></div>'+button('love','Отправить сердечко',pics.heart)+
      button('pass','Передать карандаш',pics.pass,'mint')+button('lamp','Показать на стене',pics.lamp,'gold')+
      button('close','Встать с ковра',pics.close)+'</div>'+
      '<div id="paint-covers">'+['Вместе на одном листе','Дорисуй закорючку по очереди','Секретный зверь'].map((title,i)=>button('mode-'+(i+1),title,pics.cover[i+1])).join('')+'</div>'+
      '<div id="paint-paper"><canvas id="paint-sheet" aria-label="Лист для рисования"></canvas><div id="paint-seal">'+pics.hide+'</div><div id="paint-trace"></div>'+
      '<div id="paint-wait"><i></i><i></i><i></i></div></div>'+
      '<div id="paint-bottom">'+button('undo','Убрать свой штрих',pics.undo)+colours.map((c,i)=>button('wax-'+i,names[i],wax(c),'wax')).join('')+
      button('size','Толщина линии','<i></i>')+'</div>'+
      '<div id="paint-project">'+button('pencil','Снова рисовать',pics.pencil)+button('jump','Прыгнуть в луче',pics.hop,'gold')+'</div>';
    hud.appendChild(boxUI);
    top=$('top');strip=$('bottom');cover=$('covers');board=$('paper');canvas=$('sheet');seal=$('seal');trace=$('trace');faces=$('faces');project=$('project');step=$('step');
    for(let i=0;i<4;i++){
      const el=document.createElement('span');el.className='live';board.appendChild(el);
      tips.push({el,last:0,until:0,colour:-1})
    }
    boxUI.addEventListener('click',e=>{const b=e.target.closest('button');if(b&&!b.disabled&&game&&!boxUI.hidden)act(b.id.slice(6))});
    boxUI.addEventListener('touchstart',e=>{
      if(finger||e.target.closest('button'))return;
      const p=e.changedTouches[0];
      if(press(p.identifier,p.clientX,p.clientY,e.target))e.preventDefault()
    },{passive:false});
    const each=(e,f)=>{
      if(!finger)return;for(let i=0;i<e.changedTouches.length;i++){
        const p=e.changedTouches[i];if(p.identifier===finger.id){if(e.cancelable)e.preventDefault();f(p.clientX,p.clientY);return}
      }
    };
    boxUI.addEventListener('touchmove',e=>each(e,move),{passive:false});
    for(const n of ['touchend','touchcancel'])boxUI.addEventListener(n,e=>each(e,up),{passive:false});
    boxUI.addEventListener('mousedown',e=>{if(e.button===0&&!finger&&!e.target.closest('button')&&press('mouse',e.clientX,e.clientY,e.target))e.preventDefault()});
    window.addEventListener('mousemove',e=>{if(finger&&finger.id==='mouse')move(e.clientX,e.clientY)});
    window.addEventListener('mouseup',e=>{if(finger&&finger.id==='mouse')up(e.clientX,e.clientY)});
    window.addEventListener('blur',stop)
  }
  function act(id){
    const book=game.book,{n}=book;
    if(!n.open)return;
    stop();tools.play('paint-pop',null,.55);
    if(id==='close')game.release();
    else if(id==='new'){choosing=true;tools.play('paint-flick',null,.8)}
    else if(id==='back')choosing=false;
    else if(id.indexOf('mode-')===0){choosing=false;if(book.begin(+id.slice(5)))tools.play('paint-flick',null,1)}
    else if(id==='undo')book.undo();
    else if(id==='pass')book.pass();
    else if(id==='love')book.heart();
    else if(id==='lamp')game.project(true);
    else if(id==='pencil')game.project(false);
    else if(id==='jump')game.hop();
    else if(id==='size')marker=(marker+1)%3;
    else if(id.indexOf('wax-')===0)colour=+id.slice(4);
    last=''
  }
  function press(id,x,y,target){
    if(!game||!game.book.n.open)return false;
    const b=game.book;
    if(b.n.wall){game.aim(x/innerWidth);finger={id,wall:true};return true}
    if(target!==canvas||choosing)return false;
    const r=canvas.getBoundingClientRect(),ph=height(b.n),a=W*(x-r.left)/r.width,d=ph*(y-r.top)/r.height;
    if(!b.down(a,d,colour*3+marker))return false;
    finger={id,r,ph,x:a,y:d,t:performance.now()};tools.play('paint-scratch',null,.85);paint();
    return true
  }
  function move(x,y,force=false){
    if(!game||!finger)return;
    if(finger.wall){game.aim(x/innerWidth);return}
    const {r,ph}=finger,a=W*(x-r.left)/r.width,b=ph*(y-r.top)/r.height;
    const d=hypot(a-finger.x,b-finger.y),t=performance.now();
    if(!force&&(d<2||t-finger.t<31&&d<18))return;
    finger.x=a;finger.y=b;finger.t=t;
    game.book.mark(a,b);if(d>7)tools.play('paint-scratch',null,.55);
    paint()
  }
  function up(x,y){move(x,y,true);stop()}
  function stop(){if(game)game.book.up();finger=null}
  function paint(){
    const b=game.book,n=b.n;if(n.wall||board.hidden||version===n.version)return;
    version=n.version;
    if(seal.hidden){
      const c=canvas.getContext('2d');
      c.setTransform(canvas.width/W,0,0,canvas.height/height(n),0,0);drawPaper(c,n)
    }
  }
  function layout(){
    const n=game.book.n,h=height(n),k=lightDevice?1:2;
    if(canvas.height!==h*k){canvas.width=W*k;canvas.height=h*k;version=-1}
    wide=innerWidth;tall=innerHeight;
    const small=wide<=640||tall<=510;
    const y=top.getBoundingClientRect().bottom+(small?12:22),bottom=(strip.hidden?tall:strip.getBoundingClientRect().top)-(small?15:24);
    const size=min((wide-(small?28:76))/W,(bottom-y)/h,2.15);
    board.style.width=round(W*size)+'px';board.style.height=round(h*size)+'px';board.style.top=round((bottom+y)/2)+'px'
  }
  // A friend sees which pencil is moving. Only the wet tip follows, never the drawing on a folded page.
  function tipsOf(b,t){
    const n=b.n,ph=height(n);
    for(let i=0;i<4;i++){
      const tip=tips[i],r=n.rolls[i];
      if(i===b.mine||!b.visible()||!r.n||!r.lines.length)tip.until=0;
      else if(tip.last!==r.n){
        const line=r.lines[r.lines.length-1],p=line.points[line.points.length-1];
        if(r.n>tip.last&&p!==undefined&&!b.wait()){
          tip.until=t+.8;const col=Math.floor(line.style/3);
          if(col!==tip.colour){tip.colour=col;tip.el.innerHTML=pics.tip(colours[col])+face(i)}
          tip.el.style.left=100*(p%W)/W+'%';
          tip.el.style.top=100*Math.floor(p/W)/(n.mode===BEAST&&line.part===0?H:ph)+'%';
          if(n.mode===BEAST&&line.part)tip.until=0
        }
      }
      tip.last=r.n;tip.el.classList.toggle('show',tip.until>t)
    }
  }
  function controls(t){
    const b=game.book,{n,mine}=b,hands=b.hands(),can=b.enabled(),owner=b.owner()===mine;
    if(n.page!==bookID){stop();for(const tip of tips)tip.last=tip.until=0;bookID=n.page;choosing=false;version=-1}
    if(!owner)choosing=false;
    const choose=!n.mode||choosing,draw=!choose&&!n.wall,wait=b.wait(),fold=n.mode===BEAST&&n.fold<3;
    const key=[n.page,n.rev,choose,n.wall,hands.join(''),owner,can,wait,b.ready(),b.ink(),b.full(),game.lamp(),b.onWall(),colour,marker].join('/');
    if(last!==key){
      last=key;
      faces.classList.toggle('short',hands.length<=2);boxUI.classList.toggle('full',b.full());boxUI.classList.toggle('wall',n.wall);cover.hidden=!choose;board.hidden=!draw;project.hidden=!n.wall;
      $('new').hidden=!draw||!owner;$('back').hidden=!choose||!n.mode;
      const hide=fold&&n.turn!==mine;
      if(seal.hidden===hide)version=-1;
      seal.hidden=!hide;board.classList.toggle('folded',hide);
      board.classList.toggle('pop',n.mode===BEAST&&n.fold===3&&!n.wall);
      $('lamp').hidden=!draw||fold;$('lamp').disabled=!b.ink();$('lamp').classList.toggle('blocked',!game.lamp());
      $('love').hidden=!(draw&&hands.length>1&&!can);
      step.hidden=!draw||!fold;if(fold)step.innerHTML=pics.stage(n.fold);
      const pass=$('pass');pass.hidden=!(draw&&can&&n.mode!==FREE&&n.fold<3);
      if(!pass.hidden){
        const next=b.next(),end=fold&&n.fold===2,dice=next===mine&&n.mode===PASS;
        pass.disabled=fold&&!b.ready()&&!b.full();pass.innerHTML=end?pics.reveal:dice?pics.dice:pics.pass+'<b>'+face(next)+'</b>';
        pass.setAttribute('aria-label',end?'Развернуть зверя':dice?'Ещё закорючка':'Передать карандаш')
      }
      faces.innerHTML=hands.map(i=>{
        const active=draw&&(n.mode===FREE||n.turn===i||n.fold===3);
        return '<i class="'+(active?'active ':'')+(i===mine?'me':'')+'">'+face(i)+(active?pics.tip(colours[i===mine?colour:(i*3+1)%8]):'')+'</i>'
      }).join('');
      $('wait').hidden=!wait;
      strip.hidden=!draw||!can;$('undo').disabled=!b.ready();
      for(let i=0;i<8;i++)$('wax-'+i).setAttribute('aria-pressed',String(i===colour));
      const size=$('size').firstChild;size.style.width=size.style.height=(widths[marker]*1.45+4)+'px';size.style.background=colours[colour];
      trace.hidden=fold||b.ink()||!can;trace.innerHTML=pics.tip(colours[colour]);
      if(draw)layout()
    }
    if(draw){if(wide!==innerWidth||tall!==innerHeight){stop();layout()}paint();tipsOf(b,t)}
  }
  function close(){
    hud.classList.remove('paint-on');if(boxUI)boxUI.hidden=true;stop();last='';bookID=-1;game=null;
    for(const el of stamps)el.remove();stamps=[]
  }
  function event(kind,d){
    if(kind==='close'){close();return}
    if(kind==='heart'&&game){
      tools.play('paint-pop',null,1);
      const a=document.createElement('span');a.className='float';a.innerHTML=pics.heart+face(d.i);
      boxUI.appendChild(a);stamps.push(a);setTimeout(()=>{a.remove();stamps=stamps.filter(q=>q!==a)},1400)
    }else if(kind==='reveal'||kind==='pass'||kind==='paper')tools.play('paint-flick',null,1);
    else if(kind==='lamp')tools.play('cinema-on',null,.95);
    else if(kind==='rub')tools.play('paint-scratch',null,1);
    else if(kind==='hop')tools.play('paint-pop',null,.9);
    else if(kind==='taken'&&boxUI){boxUI.classList.add('taken');tools.say('Проектор сейчас в кино!',2);setTimeout(()=>boxUI.classList.remove('taken'),1900)}
  }
  function dimOff(){if(watching){watching=false;mini.clear();tools.dim(0,{by:'paint'})}}
  function update(dt,t,g,w,camera){
    // Before the cinema's calendar door opens there are no cinema parts. Borrow the same optics
    // without registering its games, card or controls. Never build a second projector.
    if(!w.projectorTaken&&w.picture&&w.picture()){
      if(!mini){
        const paintTools=Object.assign({},tools,{dim:(k,opt)=>tools.dim(k,Object.assign({by:'paint'},opt))});
        mini=cinemaParts(Object.assign({},ctx,{tools:paintTools}));mini.root.name='Album lamp'
      }
      watching=true;mini.root.visible=true;mini.update(dt,t,null,w,camera)
    }else if(watching){dimOff();mini.root.visible=false}
    if(!g||!g.book.n.open){if(game)close();return}
    if(!game){build();game=g;boxUI.hidden=false;hud.classList.add('paint-on');colour=[1,6,5,7][game.book.mine]}
    game.now.aspect=camera.aspect;controls(t)
  }
  function clear(){close();dimOff();if(mini)mini.root.visible=false}
  return {root,update,event,clear,dispose(){clear();if(mini)mini.dispose()}}
}
