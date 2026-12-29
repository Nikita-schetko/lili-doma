import {SOAP,PAW,TILT,SHAKE} from './spa.js';
import {seed} from '../kit.js';
const css=`
#hud.spa-on>:not(#spa-panel):not(#play-round):not(#play-medal){display:none!important}
#spa-panel{position:absolute;top:0;left:0;right:0;bottom:0;pointer-events:none;color:#503637;--spa-b:72px;--spa-small:58px}
@supports(width:min(1px,2px)){#spa-panel{--spa-b:min(84px,10.6vmin);--spa-small:min(68px,8.9vmin)}}
#spa-glass{display:block;width:100%;height:100%;pointer-events:auto;cursor:pointer}
#spa-panel svg{width:100%;height:100%;pointer-events:none;display:block}
#spa-panel button,#spa-head,#spa-friends,#spa-tools,#spa-shapes,#spa-poses{border-radius:28px;border:3px solid #865345;background:#fff9ea;box-shadow:inset 0 -4px #eadbc5,0 3px #825444,0 5px 12px #592a2740}
#spa-exit,#spa-head,#spa-friends{position:absolute;top:var(--y);height:var(--spa-small);display:flex;align-items:center;justify-content:center}
#spa-panel #spa-exit{left:var(--x);border-radius:50%;background:#fff9ec;padding:10px;width:var(--spa-small)}
#spa-head{left:50%;transform:translateX(-50%);padding:0 .95em .12em .52em;white-space:nowrap;font-size:22px}
#spa-head svg{width:1.9em;height:1.9em;margin-right:.36em}
#spa-friends{left:calc(var(--x) + var(--spa-small) + 12px);padding:0 .3em}
#spa-friends svg{width:calc(var(--spa-small)*.78);height:80%;margin:0 -.06em}
#spa-tools,#spa-shapes,#spa-poses{position:absolute;display:flex;align-items:center;padding:6px;background:#fffaf2f5}
#spa-tools{bottom:var(--y);left:50%;transform:translateX(-50%);padding:7px 9px 10px}
#spa-shapes,#spa-poses{top:49%;transform:translateY(-50%);flex-direction:column}
#spa-shapes{left:var(--x)}
#spa-poses{right:var(--x)}
#spa-panel button{position:relative;font-size:15px;padding:4px 6px 7px;line-height:1;border:2px solid #e4d2b9;border-radius:21px;box-shadow:inset 0 -3px #81523e15;background:#fff7e6}
#spa-panel #spa-exit{position:absolute;border:3px solid #865345;box-shadow:inset 0 -4px #eadbc5,0 3px #825444,0 5px 12px #592a2740}
#spa-tools button{width:calc(var(--spa-b)*1.13);height:calc(var(--spa-b)*1.13);margin:0 3px;flex-direction:column}
#spa-tools svg{height:72%;margin:0 0 3px}
#spa-panel #spa-shapes button,#spa-panel #spa-poses button{width:var(--spa-small);height:var(--spa-small);margin:3px 0;padding:5px}
#spa-panel #spa-shapes button{background:#ecf9fb;border-color:#a5d9e1}
#spa-panel #spa-poses button{background:#ffede7;border-color:#efc7ae}
#spa-panel #spa-shake{background:#8ce3f6;border-color:#4496a1}
#spa-tools button[aria-pressed=true],#spa-panel #spa-shapes button[aria-pressed=true]{border-color:#ba731f;background:linear-gradient(#ffeda0,#ffca4d);box-shadow:0 3px #bc6b22,inset 0 -4px #f3a42b;transform:translateY(-4px)}
#spa-towel span{font-size:.88em}
@media(max-width:940px){#spa-friends{height:42px}#spa-friends svg{width:31px}}
#spa-panel button.done:before{content:"";position:absolute;right:-1px;top:-2px;width:15px;height:15px;background:#58ceae;border:2px solid #fff8e9;border-radius:50%}
#spa-panel button.done:after{content:"";position:absolute;right:4px;top:3px;width:7px;height:4px;border-left:2px solid white;border-bottom:2px solid white;transform:rotate(-45deg)}
@media(max-width:720px),(max-height:530px){
 #spa-panel{--spa-b:54px;--spa-small:47px}
 #spa-panel #spa-exit{padding:7px}
 #spa-head{font-size:17px}
 #spa-panel button{font-size:13px;padding:3px 4px 5px;border-radius:16px}
 #spa-tools,#spa-shapes,#spa-poses{border-radius:23px;padding:4px 3px 6px}
 #spa-tools button{margin:0 2px}
 #spa-tools svg{height:67%;margin-bottom:2px}
 #spa-friends{padding:0 4px}
 #spa-friends svg{width:30px}
}
@media(max-width:540px) and (orientation:portrait){
 #spa-poses,#spa-shapes{top:auto;bottom:calc(var(--y) + 96px);transform:none;flex-direction:row;padding:4px}
 #spa-poses{right:3%}
 #spa-shapes{left:3%}
 #spa-panel #spa-shapes button,#spa-panel #spa-poses button{margin:0 1px}
 #spa-head{font-size:15px;left:50%}
 #spa-friends{left:50%;transform:translateX(-50%);top:calc(var(--y) + 58px);height:39px}
}
@media(max-width:375px){#spa-panel{--spa-b:49px;--spa-small:43px}#spa-head{font-size:14px}#spa-tools button{margin:0 1px}#spa-tools button span{font-size:11px}#spa-poses,#spa-shapes{bottom:calc(var(--y) + 86px)}}
@media(max-height:440px){#spa-head{left:41%}#spa-panel{--spa-b:46px;--spa-small:45px}#spa-head{font-size:15px}#spa-tools button span{display:none}#spa-tools svg{height:96%;margin:0}#spa-tools{bottom:8px}#spa-friends{height:40px}}
`;
const tools=['soap','shower','towel','dryer','brush'],styles=['ears','crown','beard'],poses=['paw','tilt','shake'];
const captions=['Пена','Душ','Полотенце','Фен','Щётка'],tips=['Намыль Лили','Смой пену','Вытри Лили','Распуши ушки','Причеши Лили'];
const faces={girl:'girl-icon',dog:'lili-icon',cat:'winter-icon',red:'cat-ryzhik'};
const use=id=>'<svg aria-hidden="true"><use href="#'+id+'" xlink:href="#'+id+'"/></svg>';
const icon=id=>use('spa-'+id+'-icon');
const button=(id,name,label=false)=>'<button type="button" id="spa-'+id+'" aria-label="'+name+'">'+icon(id)+(label?'<span>'+name+'</span>':'')+'</button>';
const row=(list,names,label)=>list.map((i,j)=>button(i,names[j],label)).join('');
const {min,max,hypot,abs,round}=Math;

// Foam on the glass sticks only to my screen. One swipe leaves a clear path, and
// the last few drops trickle away by themselves. No pixel data travels with the shake.
function glassPane(canvas){
  const c=canvas.getContext('2d');let drops=[],age=0,scale=1;
  function reset(){canvas.width=canvas.height=1;drops=[];age=0;canvas.style.opacity=''}
  function splash(seedNumber){
    const rnd=seed(315+seedNumber),w=innerWidth,h=innerHeight;
    scale=min(1.5,1400/max(w,h));canvas.width=round(w*scale);canvas.height=round(h*scale);
    c.setTransform(scale,0,0,scale,0,0);drops=[];age=0;canvas.style.opacity='1';
    function dot(x,y,r){
      drops.push({x,y,r});
      const g=c.createRadialGradient(x-r*.3,y-r*.3,r*.2,x,y,r);
      g.addColorStop(0,'rgba(255,255,255,.85)');g.addColorStop(.63,'rgba(226,251,255,.91)');
      g.addColorStop(.89,'rgba(147,221,239,.95)');g.addColorStop(1,'rgba(255,255,255,.95)');
      c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,6.29);c.fill();
      c.fillStyle='white';c.beginPath();c.ellipse(x-r*.34,y-r*.46,r*.24,r*.12,-.72,0,6.29);c.fill()
    }
    for(let i=0;i<10;i++){
      const x=w*(.06+.88*((i%5)+rnd()*.7)/5),y=h*(.18+.62*(i<5?.34*rnd():.65+.45*rnd())),r=min(w,h)*(.038+.039*rnd());
      for(let k=0;k<10;k++){
        const a=k*2.4,l=r*(.47+rnd()*1.36);
        dot(x+l*Math.cos(a),y+l*Math.sin(a),r*(.1+.44*rnd()))
      }
      dot(x,y,r)
    }
  }
  function wipe(a,b){
    if(!drops.length)return;
    const r=max(36,min(innerHeight,innerWidth)*.073);
    c.globalCompositeOperation='destination-out';c.lineWidth=2*r;c.lineCap='round';
    c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x+.01,b.y);c.stroke();c.globalCompositeOperation='source-over';
    const dx=b.x-a.x,dy=b.y-a.y;
    drops=drops.filter(p=>{
      const k=max(0,min(1,((p.x-a.x)*dx+(p.y-a.y)*dy)/(dx*dx+dy*dy||1)));
      return hypot(a.x+dx*k-p.x,a.y+dy*k-p.y)>r
    });
    if(drops.length<5)reset()
  }
  function frame(dt){
    if(!drops.length)return;
    age+=dt;if(age>11)canvas.style.opacity=String(max(0,12-age));if(age>=12)reset()
  }
  return {frame,reset,splash,wipe,on:()=>!!drops.length}
}

export function spaPanel(toolsOut,burst){
  const $=id=>document.getElementById('spa-'+id),hud=document.getElementById('hud'),panel=document.createElement('div');
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
  panel.id='spa-panel';panel.hidden=true;
  panel.innerHTML='<canvas id="spa-glass"></canvas><div id="spa-friends"></div><div id="spa-head"></div>'+button('exit','Выйти из салона')+
    '<div id="spa-tools">'+row(tools,captions,true)+'</div><div id="spa-shapes">'+row(styles,['Ушки из пены','Пенная корона','Пенная борода'])+
    '</div><div id="spa-poses">'+row(poses,['Дай лапку','Подставь ушко','Отряхнуться'])+'</div>';
  hud.appendChild(panel);
  const glass=$('glass'),pane=glassPane(glass);
  let g=null,drag=null,finger=null,written='',toss=false,side=0,hold=0;
  const unlock=()=>toolsOut.unlock();
  function render(){
    if(!g)return;
    const n=g.now,tool=n.tool;
    const key=[tool,n.style,n.collect,!!(n.foam&1),g.canPose(),pane.on(),n.faces.join()].join('|');
    if(key===written)return;
    written=key;
    $('poses').hidden=!g.canPose();$('shapes').hidden=tool!==SOAP;
    const label=pane.on()?'Сотри пену!':tool===SOAP&&n.foam&1?'Потяни пену!':tips[tool-1];
    $('head').innerHTML=icon(pane.on()?'towel':tools[tool-1])+'<span>'+label+'</span>';
    $('friends').hidden=n.faces.length<2;$('friends').innerHTML=n.faces.map(h=>use(faces[h])).join('');
    tools.forEach((q,i)=>$(q).setAttribute('aria-pressed',String(i===tool-1)));
    styles.forEach((q,i)=>{$(q).setAttribute('aria-pressed',String(i===n.style-1));$(q).classList.toggle('done',!!(n.collect&(1<<i)))})
  }
  function close(){
    if(!g)return;
    g=null;drag=finger=null;written='';hold=0;toss=false;
    panel.hidden=true;hud.classList.remove('spa-on');pane.reset()
  }
  function act(tool,target,style,size){if(g){unlock();g.touch(tool,target,style,size)}}
  function finish(){if(g){unlock();g.release()}}
  $('exit').onclick=finish;
  tools.forEach((id,i)=>$(id).onclick=()=>{if(!g)return;unlock();g.now.tool=i+1;pane.reset();render()});
  styles.forEach((id,i)=>$(id).onclick=()=>{pane.reset();act(SOAP,0,i+1,12)});
  $('paw').onclick=()=>act(PAW,2+(side++%2));
  $('tilt').onclick=()=>act(TILT,side++%2);
  $('shake').onclick=()=>act(SHAKE,0);
  // A large target even on a phone. The path is fitted to the four parts on this
  // screen, so a stroke over the back means the same thing for a friend in portrait.
  function target(x,y){
    const p=g.now.points;let best=0,d=Infinity;
    for(let i=0;i<p.length;i++){const r=hypot(x-p[i].x,y-p[i].y);if(r<d){d=r;best=i}}
    return best
  }
  function move(x,y){
    if(!drag||!g)return;
    if(drag.wipe){pane.wipe(drag,{x,y});drag.x=x;drag.y=y;render();return}
    hold=0;
    const k=g.now.tool,dx=x-drag.x0,dy=y-drag.y0;
    if(k===SOAP&&drag.head&&abs(dy)>19&&(dy<0||abs(dx)<.63*dy)){
      const style=dy>0?3:abs(dx)>abs(dy)*.34?1:2;
      g.touch(k,0,style,min(15,round(4+abs(dy)*.13)))
    }else{
      const n=min(10,1+Math.floor(hypot(x-drag.x,y-drag.y)/26));
      for(let i=1;i<=n;i++){
        const j=target(drag.x+(x-drag.x)*i/n,drag.y+(y-drag.y)*i/n);
        if(j!==drag.last||i===n){g.touch(k,j);drag.last=j}
      }
    }
    drag.x=x;drag.y=y
  }
  function down(id,x,y){
    if(!g||finger!==null||!g.now.points)return;
    unlock();
    if(!pane.on()&&g.now.points.every(p=>hypot(p.x-x,p.y-y)>55)&&burst(x,y)){toolsOut.play('spa-pop',null,.9);return}
    finger=id;
    drag={x0:x,y0:y,x,y,head:target(x,y)===0,wipe:pane.on(),last:-1};move(x,y)
  }
  function up(id){if(id===finger){finger=drag=null;hold=0}}
  if(window.PointerEvent){
    glass.onpointerdown=e=>{down(e.pointerId,e.clientX,e.clientY);if(e.pointerId===finger)glass.setPointerCapture(e.pointerId)};
    glass.onpointermove=e=>{if(e.pointerId===finger)move(e.clientX,e.clientY)};
    glass.onpointercancel=glass.onlostpointercapture=glass.onpointerup=e=>up(e.pointerId)
  }else{
    glass.ontouchstart=e=>{const p=e.changedTouches[0];down(p.identifier,p.clientX,p.clientY);e.preventDefault()};
    glass.ontouchmove=e=>{for(let i=0;i<e.changedTouches.length;i++){const p=e.changedTouches[i];if(p.identifier===finger)move(p.clientX,p.clientY)}};
    glass.ontouchend=glass.ontouchcancel=e=>{for(let i=0;i<e.changedTouches.length;i++)up(e.changedTouches[i].identifier)};
    glass.onmousedown=e=>down(-1,e.clientX,e.clientY);
    window.addEventListener('mousemove',e=>{if(finger===-1)move(e.clientX,e.clientY)});
    window.addEventListener('mouseup',()=>up(-1))
  }
  window.addEventListener('blur',()=>up(finger));
  window.addEventListener('resize',()=>{if(g){up(finger);pane.reset()}});
  window.addEventListener('keydown',e=>{
    if(!g||e.repeat||!document.getElementById('overlay').hidden)return;
    if(e.code==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish()}
  },true);
  return {close,update(game,dt){
    if(!game.now.inside){close();return}
    if(!g){g=game;panel.hidden=false;hud.classList.add('spa-on')}
    if(drag&&!drag.wipe&&(hold+=dt)>.21)move(drag.x,drag.y);
    if(game.now.shake<.32)toss=true;
    if(toss&&game.now.shake>=.32){pane.splash(game.now.splash);toss=false}
    pane.frame(dt);render()
  }}
}
