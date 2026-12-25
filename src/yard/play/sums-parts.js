import * as T from 'three';
import {texture} from '../../kit.js';
import {floorY} from '../layout.js';
import {pads,SHOW,mid} from './sums.js';
import {studying} from '../../study.js';
import {clock,cookies,two,ruler} from '../../study-art.js';
// Sums with Lili out in the yard: what one sees and hears of it, its pictures and sounds. See shows.js beside it.
// Four painted circles, only while the round goes on; at rest nothing is drawn. The board with the sum is a piece
// of the page, big and always readable. The colours of the circles are those of the answers in the exercise book.
const {PI,sin,cos,abs,min,max,exp}=Math,hues=['#ff8f82','#6fb9f2','#ffd34f','#93d468'],dark=['#a8322c','#1f5f97','#8a5a00','#2f6d28'];
const css=`
#sums-board{position:absolute;left:50%;top:calc(var(--y) + 1.26 * var(--b));transform:translateX(-50%);display:flex;align-items:center;justify-content:center;max-width:64vw;padding:6px 22px 8px;box-sizing:border-box;border-radius:16px;border:7px solid #b57b46;background:#2f6b57;box-shadow:inset 0 0 0 2px #24513f,0 5px 0 #7c4f28,0 9px 16px #4a1e1a44;color:#fffdf2;font-weight:bold;white-space:nowrap;pointer-events:none;font-size:calc(var(--b)*.78);line-height:1.15}
#sums-board[hidden]{display:none}#sums-board i{font-style:normal;display:inline-block;min-width:1.1em;padding:0 .12em;border:3px dashed #ffe58a;border-radius:12px;color:#ffe58a;text-align:center;line-height:1.05}#sums-board i.set{border-style:solid;background:#ffe58a;color:#2f6b57}
#sums-board svg{width:calc(var(--b)*1.9);height:calc(var(--b)*1.9);margin:0 0 0 12px}#sums-board svg.cookies,#sums-board svg.ruler{width:calc(var(--b)*3.4);background:#fffdf2;border-radius:10px;padding:4px;box-sizing:border-box}#sums-board.long{font-size:calc(var(--b)*.56)}
#hud.summing #tasks,#hud.summing #yard-wish{display:none!important}
@media(max-width:540px) and (orientation:portrait){#sums-board{top:calc(var(--y) + 2.62 * var(--b));max-width:92vw;padding:4px 12px 5px;font-size:calc(var(--b)*.72)}}
@media(max-height:480px){#sums-board{padding:2px 14px 3px;border-width:5px;font-size:calc(var(--b)*.62)}#sums-board svg{width:calc(var(--b)*1.4);height:calc(var(--b)*1.4)}}`;
const symbol=(id,b)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="#5f3a30" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g></symbol>`;
export const sumsIcons=symbol('sums','<ellipse cx="17" cy="47" rx="14" ry="9" fill="#ff8f82"/><ellipse cx="47" cy="47" rx="14" ry="9" fill="#93d468"/><path d="M11 47H23M17 42V52" fill="none" stroke="#fff" stroke-width="4"/><path d="M41 44H53M41 50H53" fill="none" stroke="#fff" stroke-width="4"/><path d="M28 30C27 14 30 8 38 9 45 10 47 17 44 24L40 34Z" fill="#ffcf4d"/><circle cx="37" cy="17" r="2.500" fill="#5f3a30" stroke="none"/><path d="M30 30 22 26M41 30 50 24" fill="none" stroke-width="4"/>');
export const sumsGaps={'sums-chalk':.4,'sums-ding':.4,'sums-boing':.12,'sums-think':.8};
export const sumsRecipes=({tone,puff,spring,chime})=>({
  // Chalk on a board: four strokes and a dot.
  'sums-chalk'(t,g){for(let i=0;i<4;i++){puff(t+i*.13,3000+i*240,.07,.11*g,{to:2200,q:2.4,attack:.006});tone(t+i*.13,1500+i*70,.03,.02*g,{to:1200,attack:.004})}puff(t+.56,2400,.03,.13*g,{q:2,attack:.003})},
  'sums-ding'(t,g){[659,831,988,1319].forEach((k,i)=>chime(t+i*.08,k,.55,.10*g))},
  'sums-boing'(t,g){spring(t,170,560,.6,.20*g);puff(t+.02,500,.10,.18*g,{to:220,attack:.006})},
  'sums-think'(t,g){[440,494,440].forEach((k,i)=>tone(t+i*.2,k,.12,.05*g,{type:'triangle',attack:.02}))}
});
export function sumsParts({reduced}){
  const root=new T.Group(),plane=new T.PlaneGeometry(1,1).rotateX(-PI/2),discs=pads.map((p,i)=>{
    const c=document.createElement('canvas');c.width=c.height=256;const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    const m=new T.Mesh(plane,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));m.position.set(p.x,floorY+.035,p.z);m.renderOrder=2;root.add(m);return {m,c,map,k:0,jolt:0,text:''}
  });
  root.visible=false;root.name='Circles with numbers';
  let board=null,shown='',code=0,game=null,hot=0;
  // Chalk: the edge is not quite round and not quite closed.
  function paint(d,i,text){
    if(d.text===text)return;d.text=text;const g=d.c.getContext('2d');g.clearRect(0,0,256,256);g.save();g.translate(128,128);
    const blob=r=>{g.beginPath();for(let a=0;a<=64;a++){const u=a/64*PI*2,q=r+1.6*sin(u*7+i*2)+1.2*sin(u*13+i);g[a?'lineTo':'moveTo'](q*cos(u),q*sin(u))}g.closePath()};
    blob(118);g.fillStyle=hues[i];g.globalAlpha=.94;g.fill();g.globalAlpha=1;g.lineWidth=9;g.strokeStyle='#fffdf2';blob(111);g.stroke();
    let size=132;g.font='900 '+size+'px Nunito, system-ui, sans-serif';const w=g.measureText(text).width;if(w>176)size*=176/w;
    g.font='900 '+Math.round(size)+'px Nunito, system-ui, sans-serif';g.textAlign='center';g.textBaseline='middle';g.lineWidth=14;g.lineJoin='round';g.strokeStyle='#fffdf2';g.strokeText(text,0,6);g.fillStyle=dark[i];g.fillText(text,0,6);g.restore();d.map.needsUpdate=true
  }
  function slate(){
    if(board)return board;const hud=document.getElementById('hud');document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
    board=document.createElement('div');board.id='sums-board';board.hidden=true;board.setAttribute('aria-live','polite');hud.appendChild(board);return board
  }
  function write(g,on){
    const b=on?slate():board;if(!b)return;const t=g&&g.now.task,open=on&&!!t,show=open&&g.now.key.slice(0,4)==='show',key=open?g.now.code+(show?'!':'')+(g.now.hint?'?':''):'';
    if(key===shown)return;shown=key;b.hidden=!open;document.getElementById('hud').classList.toggle('summing',!!on);if(!open)return;
    const line=t.text.replace('□',show?'<i class="set">'+t.answer+'</i>':'<i>?</i>')||(show?'<i class="set">'+t.answer+'</i>':'Который час?');
    // «Подскажи!»: the last but one step of what Lili shows in the book.
    const s=g.now.hint&&!show?t.steps.filter(s=>s.from!==undefined&&s.from<=60||s.two||s.ruler)[0]:null;
    b.innerHTML='<span>'+line+'</span>'+(t.pic&&t.pic.clock?clock(t.pic.clock):s?s.two?two(s.two):s.ruler?ruler(s.ruler):cookies(s):'');b.className=t.text.length>13?'long':''
  }
  const gone=()=>{if(board)board.hidden=true;shown='';const h=document.getElementById('hud');if(h)h.classList.remove('summing');root.visible=false;code=0;for(const d of discs)d.k=0};
  return {root,
    update(dt,t,g){
      game=g;const on=!!g&&g.now.on&&!!g.now.key;if(!on){if(root.visible||shown)gone();return}
      const n=g.now,o=n.task?n.task.options:[],show=n.key.slice(0,4)==='show';root.visible=true;write(g,!!g.steady());
      if(n.code!==code){code=n.code;discs.forEach((d,i)=>{if(o[i]!==undefined)paint(d,i,o[i]);d.k=0})}
      discs.forEach((d,i)=>{
        const here=o[i]!==undefined,right=i===n.right,want=!here?0:show&&!right&&n.t>1.7?0:1;
        d.k+=(want-d.k)*(1-exp(-dt*(want?9:5)));d.jolt=max(0,d.jolt-dt*1.3);
        const age=n.t-.07*i,pop=!show&&age<.5&&!reduced?1+.25*sin(max(0,age)*PI*2)*(1-age*2):1,wob=show&&!right&&n.t<1.7?1+.14*sin(n.t*22)*exp(-n.t*2):1,beat=show&&right?1.10+.07*sin(t*9):1,s=2.72*d.k*pop*wob*beat;
        d.m.visible=d.k>.02;d.m.scale.set(s,1,s);d.m.rotation.y=-n.yaw;d.m.position.y=floorY+.035+.004*i;d.m.material.opacity=show&&!right?.75:1
      });
      if(show&&n.t>.4&&n.t-hot>.55&&n.t<SHOW-.8){hot=n.t;const p=pads[n.right];if(p&&tools)tools.burst('stars',p.x+(Math.random()-.5)*1.4,.9+Math.random()*.7,p.z+(Math.random()-.5)*1.4,.9)}
    },
    event(what,d,q){
      tools=q;
      if(what==='book'){const s=studying();if(s)s.open({why:'more'})}
      else if(what==='puff')q.burst('puffs',d.x,.2,d.z,.8);
      else if(what==='begin'){if(d.mine)q.say('Реши пример и беги в круг с ответом!',3)}
      else if(what==='task'){if(d.mine)q.play('sums-chalk',mid,.9)}
      else if(what==='hint')q.play('sums-think',mid,.9);
      else if(what==='judge'){
        hot=0;if(!d.mine)return;q.play('sums-ding',{x:d.x,z:d.z},d.ok?1:.5);
        if(d.ok)q.say(['Верно!','Точно!','Ура, попал!'.replace('попал','верно')][Math.floor(Math.random()*3)],1.4);else q.say(d.pad<0?'Ой! Ответ был вот тут!':'Почти! Бо-ойнг!',1.8);
        const g=game;if(g)for(const h of Object.keys(g.now.at))if(g.now.at[h]>=0&&g.now.at[h]!==g.now.right){const p=pads[g.now.at[h]];q.play('sums-boing',p,.8);q.burst('puffs',p.x,.15,p.z,.8)}
      }
      else if(what==='end')gone()
    },
    clear:gone,
    dispose(){for(const d of discs){d.map.dispose();d.m.material.dispose()}plane.dispose()}
  }
}
let tools=null;
