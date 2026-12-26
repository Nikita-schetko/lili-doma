import * as T from 'three';
import {group,box,cyl,ball,torus,bake,texture} from '../kit.js';
import {tunes,spots,stand,keyAt,beat,STEPS,DRUM,VOICE} from './tunes.js';
import {tones} from './tunes-songs.js';
import {tunesIcons} from './tunes-icons.js';
import {tunesGaps,tunesRecipes,lend} from './tunes-sound.js';

// The glockenspiel, see tunes.js: the toy at the wall of the nursery, the sticks in her hands, notes that fly, and the big
// coloured keys on the screen. The keys are one canvas: bars, drum, paw, and over them the round or the falling drops.
export {tunesIcons,tunesGaps,tunesRecipes};
const css=`
#hud.tunes-on>*:not(.ask):not(#tunes):not(#play-medal):not(#play-awards):not(#tip):not(#stats):not(#score){visibility:hidden!important}
#hud.tunes-on #score>*:not(#pause){visibility:hidden!important}
#hud.tunes-on~#stick,#hud.tunes-on #stick{display:none!important}
#tunes{position:absolute;left:0;right:0;bottom:0;pointer-events:auto;z-index:3;touch-action:none;-webkit-user-select:none;user-select:none;background:linear-gradient(#5a3a7a00,#5a3a7acc 14%,#43295f)}
#tunes[hidden]{display:none}
#tunes svg{display:block;pointer-events:none}
#tunes canvas{display:block;touch-action:none}
#tunes-top{display:flex;align-items:center;justify-content:center;flex-wrap:wrap;padding:4px 6px}
#tunes-low{display:flex;align-items:center;flex:1 1 auto;min-height:74px;min-width:0;overflow-x:auto;overflow-y:hidden;-webkit-overflow-scrolling:touch}
#tunes-low .row{display:flex;align-items:center;margin:0 auto;flex:none}
#tunes button{pointer-events:auto;flex:none;position:relative;box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:0;margin:3px 4px;width:66px;height:58px;min-width:0;min-height:0;border-radius:18px;border:3px solid #7a4fa3;background:#fffdf2;color:#5f3a30;box-shadow:0 3px 0 #7a4fa3;font-weight:bold;font-size:12px;line-height:1.05}
#tunes button svg{width:46px;height:46px}
#tunes button.on{background:#ffe07a;border-color:#5a2f86;box-shadow:0 1px 0 #5a2f86;transform:translateY(2px)}
#tunes button.shut{width:50px;height:50px;border-radius:50%;font-size:30px;line-height:1;background:#ffd9cf}
#tunes button.song{flex-direction:column;width:76px;height:74px}#tunes button.song svg{width:44px;height:44px}
#tunes button.go{width:auto;padding:0 14px 0 6px;font-size:18px;background:#c8f0a0;border-color:#3b7a35;box-shadow:0 3px 0 #3b7a35}#tunes button.go svg{margin-right:6px}
#tunes .word{color:#fff5dc;font-size:20px;font-weight:bold;margin:0 10px;text-shadow:0 2px 0 #2b1440;white-space:nowrap}
#tunes .dots{display:flex}#tunes .dots i{display:block;width:24px;height:24px;margin:0 3px;border-radius:50%;border:3px solid #fff5dc;background:#2b144066;box-sizing:border-box}#tunes .dots i.y{background:#7fd06a}#tunes .dots i.now{background:#ffe07a;transform:scale(1.2)}
#tunes .stars{display:flex}#tunes .stars svg{width:50px;height:50px}#tunes .stars svg.no{opacity:.25}
#tunes .bar{width:200px;height:20px;border-radius:10px;border:3px solid #fff5dc;background:#2b144066;overflow:hidden;margin:0 10px}#tunes .bar i{display:block;height:100%;width:0;background:#7fd06a}
#tunes.phone #tunes-low{order:3;flex:1 0 100%;min-height:70px}#tunes.phone .row.list{flex-wrap:wrap;justify-content:center;width:100%}#tunes.phone button{width:58px;height:50px}#tunes.phone button svg{width:38px;height:38px}#tunes.phone button.shut{width:46px;height:46px;margin-left:auto}#tunes.phone button.song{width:68px;height:66px;font-size:11px;margin:2px}#tunes.phone button.go{width:auto;font-size:15px;padding:0 8px 0 2px}#tunes.phone button.go svg{margin-right:2px}#tunes.phone .dots i{width:20px;height:20px;margin:0 2px}#tunes.phone .stars svg{width:32px;height:32px}#tunes.phone .bar{width:120px}#tunes.phone .word{font-size:17px;margin:0 6px}
#tunes.wide #tunes-top{padding:0 4px}#tunes.wide button{width:50px;height:42px;margin:2px;border-radius:13px}#tunes.wide button svg{width:32px;height:32px}#tunes.wide button.song{width:62px;height:50px;font-size:9px}#tunes.wide button.song svg{width:30px;height:30px}#tunes.wide button.go{width:auto;font-size:15px}#tunes.wide #tunes-low{min-height:52px}#tunes.wide .stars svg{width:34px;height:34px}
@media(prefers-reduced-motion:reduce){#tunes button.on{transform:none}}`;
const {PI,sin,cos,min,max,abs,exp,round,floor}=Math,tau=PI*2;
export const colours=['#f0433f','#ff9a2e','#ffd93d','#5fcf5a','#2fc7b0','#3b98f0','#a066e0','#ff7fb8','#fff3dc','#ffc9a3'],dark=['#a82420','#b9611a','#b8901a','#2f8a32','#16806f','#1f5fa8','#6a35a5','#b8437c','#b98a4a','#b9683f'];
const use=(id,cls)=>`<svg viewBox="0 0 64 64" aria-hidden="true"${cls?' class="'+cls+'"':''}><use href="#${id}-icon" xlink:href="#${id}-icon"/></svg>`;
const button=(what,v,inner,cls='',name='')=>`<button data-do="${what}" data-v="${v}"${cls?' class="'+cls+'"':''}${name?' aria-label="'+name+'"':''}>${inner}</button>`;

export function tunesParts({scene,models,lightDevice,reduced,decor,tools}){
  const room=decor('playroom');if(tools.band)lend(tools.band);
  // ---- The toy. The frame is one mesh, the eight bars one more.
  const root=group(scene,0,0,0);root.name='Tunes';const frame=group(root),wood=0xe8b06a,edge=0xc98a4b,mid=(keyAt(0).z+keyAt(7).z)/2;
  for(const s of [-1,1]){const r=box(frame,wood,stand.x+s*.085,.175,mid,.028,.05,.50,.008);r.rotation.y=-s*.10}
  for(const z of [keyAt(0).z+.05,keyAt(7).z-.05]){box(frame,edge,stand.x,.155,z,.24,.05,.035,.01);for(const s of [-1,1])cyl(frame,edge,stand.x+s*.10,.07,z,.018,.022,.14,10)}
  const d=keyAt(DRUM);cyl(frame,0xe6535a,d.x,.155,d.z,.088,.080,.15,24);cyl(frame,0xfff7e6,d.x,.234,d.z,.084,.084,.008,24);for(const y of [.085,.226])torus(frame,0xffd34d,d.x,y,d.z,.088,.008).rotation.x=PI/2;
  for(let i=0;i<8;i++){const a=i*tau/8,n=(i+.5)*tau/8;for(const [p,q] of [[a,n],[n,a+tau/8]]){const up=p===a,A=new T.Vector3(d.x+.090*cos(p),up?.09:.222,d.z+.090*sin(p)),B=new T.Vector3(d.x+.090*cos(q),up?.222:.09,d.z+.090*sin(q)),m=cyl(frame,0xfff3dc,0,0,0,.004,.004,A.distanceTo(B),5);m.position.copy(A).lerp(B,.5);m.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),B.sub(A).normalize())}}
  for(const x of [-.05,.05])for(const k of [-1,1])cyl(frame,edge,d.x+x*1.2,.04,d.z+k*.055,.012,.015,.08,8);
  bake(frame).castShadow=false;
  const plate=new T.BoxGeometry(1,1,1),bars=new T.InstancedMesh(plate,new T.MeshLambertMaterial({color:0xffffff}),8),M=new T.Matrix4(),C=new T.Color(),hit=[9,9,9,9,9,9,9,9,9,9],bySide=['','','','','','','','','',''];
  bars.name='Tunes bars';bars.castShadow=false;bars.frustumCulled=false;root.add(bars);
  const size=k=>.285-.014*k,Q=new T.Quaternion(),S=new T.Vector3(),V=new T.Vector3(),A=new T.Vector3(),B=new T.Vector3(),UP=new T.Vector3(0,1,0);
  function lay(t){for(let k=0;k<8;k++){const e=exp(-hit[k]*6),p=keyAt(k);Q.setFromAxisAngle(V.set(1,0,0),.10*e*sin(hit[k]*50));M.compose(V.set(p.x,p.y-.004+.014*e*abs(sin(hit[k]*26)),p.z),Q,S.set(size(k),.016,.043));bars.setMatrixAt(k,M);C.set(colours[k]);if(e>.02)C.lerp(new T.Color(0xffffff),.65*e);bars.setColorAt(k,C)}bars.instanceMatrix.needsUpdate=true;bars.instanceColor.needsUpdate=true}
  lay(0);
  // Two sticks for the girl: from the palm to over the bar she has just struck.
  const stick=group(scene,0,0,0);scene.remove(stick);cyl(stick,0xd9a05b,0,.5,0,.03,.03,1,8);const knob=ball(stick,0xfffdf2,0,1,0,.11,.055,.11);knob.name='knob';bake(stick);
  const src=stick.children.filter(m=>m.isMesh)[0],sticks=new T.InstancedMesh(src.geometry,src.material,2);sticks.castShadow=false;sticks.frustumCulled=false;sticks.visible=false;root.add(sticks);
  function hold(g,w){
    const q=g&&g.on.girl,m=q&&!q.out&&q.k>.6&&q.spot<2&&models.girl,palms=m&&m.root.visible&&m.points&&m.points.palm;sticks.visible=!!palms;if(!palms)return;
    const b=w.body('girl');
    for(let i=0;i<2;i++){
      const mine=(q.side>0)===(i===1),a=b.heading;palms[i].updateWorldMatrix(true,false);A.setFromMatrixPosition(palms[i].matrixWorld);
      if(mine&&q.key!==VOICE){const p=keyAt(q.key),up=min(1,q.hit*4.5);B.set(p.x-.03,p.y+.03+.15*up*(1-.4*min(1,max(0,q.hit-1))),p.z)}else B.set(A.x+sin(a)*.19+cos(a)*(i?-.03:.03),A.y+.05,A.z+cos(a)*.19-sin(a)*(i?-.03:.03));
      V.copy(B).sub(A);const l=min(.30,max(.16,V.length()));V.normalize();Q.setFromUnitVectors(UP,V);M.compose(A,Q,S.set(l,l,l));sticks.setMatrixAt(i,M)
    }
    sticks.instanceMatrix.needsUpdate=true
  }

  // ---- Notes that fly up, in the colour of the bar.
  const map=texture(64,64,c=>{c.lineCap=c.lineJoin='round';const draw=()=>{c.beginPath();c.moveTo(30,48);c.lineTo(30,14);c.quadraticCurveTo(48,18,46,34);c.stroke()};
    c.strokeStyle='#5b2a3a';c.lineWidth=12;draw();c.fillStyle='#5b2a3a';c.beginPath();c.ellipse(23,49,12,9,-.3,0,7);c.fill();c.strokeStyle='#fff';c.lineWidth=6;draw();c.fillStyle='#fff';c.beginPath();c.ellipse(23,49,9,6.5,-.3,0,7);c.fill()});
  const flying=[];for(let i=0;i<(lightDevice?6:12);i++){const m=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false}));m.visible=false;root.add(m);flying.push({m,t:9,x:0,y:0,z:0,way:0})}
  let turn=0;
  function fly(key,h,w){const b=key===VOICE&&w&&w.body(h),p=b?{x:b.x+.12,y:b.y+(h==='girl'?.75:.55),z:b.z}:Object.assign({},keyAt(min(key,DRUM))),n=flying[turn++%flying.length];n.t=0;n.x=p.x-(b?0:.08);n.y=p.y+.05;n.z=p.z;n.way=(turn%2?1:-1)*(.08+.05*(turn%3));n.m.material.color.set(colours[key])}

  // ---- The page
  const keys=matchMedia('(hover:hover) and (pointer:fine)').matches;
  let el,top,low,can,ctx,W=0,H=0,dpr=1,R=null,state={},game=null,flat=null,clock=0,drawn=0,later=[],sparks=[],face=null,faceOf='';
  const flash=[0,0,0,0,0,0,0,0,0,0],ghost=[0,0,0,0,0,0,0,0,0,0];
  function build(){
    if(el)return;document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
    const make=(tag,id,at)=>{const e=document.createElement(tag);e.id=id;at.appendChild(e);return e};
    el=make('div','tunes',document.getElementById('hud'));el.hidden=true;top=make('div','tunes-top',el);top.innerHTML='<div id="tunes-tabs" style="display:flex"></div><div id="tunes-low"></div>'+button('off','','×','shut','Уйти от ксилофона');low=document.getElementById('tunes-low');can=make('canvas','tunes-keys',el);ctx=can.getContext('2d');
    el.addEventListener('click',e=>{let b=e.target;while(b&&b!==el&&!(b.dataset&&b.dataset.do))b=b.parentNode;if(!b||b===el||!game||!game.board())return;act(b.dataset.do,b.dataset.v||'')});
    const at=(x,y)=>{const r=can.getBoundingClientRect();return keyIn(x-r.left,y-r.top)},down={};
    const press=(id,x,y)=>{if(!game||!game.board())return;const k=at(x,y);down[id]=k;if(k>=0)game.touch(k)};
    // A finger that slides over the bars rings them one after the other, drum and voice want a tap.
    const move=(id,x,y)=>{if(!(id in down)||!game||!game.board())return;const k=at(x,y);if(k===down[id]||k<0||k>7||down[id]>7)return;const from=down[id];down[id]=k;const s=k>from?1:-1;for(let q=from<0?k:from+s;q!==k+s;q+=s)game.touch(q)};
    const up=id=>{delete down[id]},each=(e,f)=>{for(let i=0;i<e.changedTouches.length;i++){const t=e.changedTouches[i];f(t.identifier,t.clientX,t.clientY)}};
    can.addEventListener('touchstart',e=>{e.preventDefault();each(e,press)},{passive:false});can.addEventListener('touchmove',e=>{e.preventDefault();each(e,move)},{passive:false});
    for(const n of ['touchend','touchcancel'])can.addEventListener(n,e=>{e.preventDefault();each(e,up)},{passive:false});
    can.addEventListener('mousedown',e=>{e.preventDefault();press('m',e.clientX,e.clientY)});window.addEventListener('mousemove',e=>{if('m' in down)move('m',e.clientX,e.clientY)});window.addEventListener('mouseup',()=>up('m'));
    // On a computer: 1…8 the bars, 9 or the space bar (see jump) the drum, 0 the voice.
    window.addEventListener('keydown',e=>{if(!game||!game.board()||el.hidden||e.repeat||!/^Digit\d$/.test(e.code)||/INPUT/.test(e.target.tagName))return;const n=+e.code[5];game.touch(n===0?VOICE:n-1)})
  }
  function act(what,v){
    const g=game;tools.play('tunes-tick',null,.8);
    if(what==='off')g.leave();else if(what==='mode')g.mode(v);else if(what==='pick')g.pick(v,0);else if(what==='again')g.again();else if(what==='fast')g.pick(g.board().task.id,min(2,g.board().task.fast+1));
    else if(what==='list')g.list();else if(what==='clear')g.clear();else if(what==='blind')g.blind();state.low=''
  }
  function layout(){
    const w=window.innerWidth,h=window.innerHeight,wide=h<520&&w>h,phone=!wide&&w<620,key=[w,h,window.devicePixelRatio].join();if(state.size===key)return;state.size=key;
    el.className=wide?'wide':phone?'phone':'';dpr=min(lightDevice?1.25:2,window.devicePixelRatio||1);W=w;
    if(phone){const lane=round(h*.115),bar=round(h*.18),pad=round(h*.095);H=lane+bar+pad+16;R={lane:[6,4,W-12,lane],bars:[6,lane+8,W-12,bar],drum:[8,lane+bar+14,W/2-12,pad-4],voice:[W/2+4,lane+bar+14,W/2-12,pad-4]}}
    else{const lane=round(h*(wide?.13:.125)),bar=round(h*(wide?.30:.235)),bw=round(W*.72),pw=W-bw-22;H=lane+bar+14;R={lane:[8,4,W-16,lane],bars:[8,lane+8,bw,bar],drum:[bw+16,lane+8,pw,bar*.55-4],voice:[bw+16,lane+8+bar*.55,pw,bar*.45]}}
    can.style.width=W+'px';can.style.height=H+'px';can.width=round(W*dpr);can.height=round(H*dpr);state.cut=max(.3,min(.62,(el.offsetHeight||H)/h))
  }
  const column=k=>{const [x,,w]=R.bars;return x+(k+.5)*w/8},centre=k=>k<8?column(k):(k===DRUM?R.drum[0]+R.drum[2]/2:R.voice[0]+R.voice[2]/2);
  function keyIn(x,y){
    const [bx,by,bw,bh]=R.bars;if(x>=bx-8&&x<bx+bw+2&&y>=by-10&&y<by+bh+4)return max(0,min(7,floor((x-bx)/bw*8)));
    for(const [r,k] of [[R.drum,DRUM],[R.voice,VOICE]])if(x>=r[0]-6&&x<r[0]+r[2]+6&&y>=r[1]-4&&y<r[1]+r[3]+4)return k;return -1
  }
  function cards(g){
    const d=g.board(),e=d.echo,t=d.task;
    if(state.tab!==d.mode){state.tab=d.mode;document.getElementById('tunes-tabs').innerHTML=[['loop','tunes-loop','Оркестр'],['echo','lili','Повтори за Лили'],['tune','tunes-drop','Песенка']].map(([m,i,n])=>button('mode',m,use(i),d.mode===m?'on':'',n)).join('')}
    let html='';
    if(d.mode==='loop')html='<span class="word">'+(g.loop.hits.length?'Всё повторяется!':'Стучи! Всё повторится')+'</span>'+(g.loop.hits.some(q=>q.h===d.h)?button('clear','',use('tunes-clear'),'','Начать сначала'):'');
    else if(e){const hear=e.phase==='show'||e.phase==='wait';html=`<span class="word">${hear?'Слушай!':e.phase==='good'?'Ура!':e.phase==='oops'?'Послушай ещё!':'Теперь ты!'}</span><div class="dots">`+e.list.map((c,i)=>`<i class="${!hear&&i<e.i?'y':!hear&&i===e.i&&e.phase==='play'?'now':hear&&i===e.k?'now':''}"></i>`).join('')+'</div>'+button('again','',use('strings-again'),'','Ещё раз')+(g.pro()?button('blind','',use('tunes-blind'),d.blind?'on':'','На слух: без огоньков'):'')}
    else if(d.mode==='tune'&&!t)html=tunes.map(q=>button('pick',q.id,use(q.icon)+q.title,'song')).join('');
    else if(t&&t.phase==='done'){const star=n=>use('strings-star',n<t.stars?'':'no');html='<div class="stars">'+star(0)+star(1)+star(2)+'</div>'+button('again','',use('strings-again'),'','Ещё раз')+(t.fast<2?button('fast','',use('tunes-fast')+'Быстрее!','go'):'')+button('list','',use('strings-list'),'','Другая песенка')}
    else if(t)html=(t.fast?use('tunes-fast').replace('<svg','<svg style="width:40px;height:40px"'):'')+'<div class="bar"><i></i></div>'+button('list','',use('strings-list'),'','Другая песенка');
    if(state.low!==html){state.low=html;const keep=low.scrollLeft;low.innerHTML='<div class="row'+(d.mode==='tune'&&!t?' list':'')+'">'+html+'</div>';low.scrollLeft=keep;state.fill=-1}
    if(t&&t.phase!=='done'){const p=round(t.i/t.notes.length*100);if(state.fill!==p){state.fill=p;const i=low.querySelector('.bar i');if(i)i.style.width=p+'%'}}
  }
  function rounded(c,x,y,w,h,r){r=min(r,w/2,h/2);c.beginPath();c.moveTo(x+r,y);c.arcTo(x+w,y,x+w,y+h,r);c.arcTo(x+w,y+h,x,y+h,r);c.arcTo(x,y+h,x,y,r);c.arcTo(x,y,x+w,y,r);c.closePath()}
  const tint={girl:'#ff9cc6',dog:'#e2a35c',cat:'#9aa4b8',red:'#ff9a4a'};
  // The head of whoever plays, on the pad of his voice.
  function head(c,x,y,r,h,open){
    const fur={girl:'#ffd9bd',dog:'#a9a9b0',cat:'#f3ebe0',red:'#f0913f'}[h],ear={girl:'#9a6b45',dog:'#4c4c54',cat:'#8a7d80',red:'#c96a22'}[h];c.lineWidth=max(2,r*.08);c.strokeStyle='#5f3a30';c.lineJoin='round';
    c.fillStyle=ear;
    if(h==='girl'){c.beginPath();c.arc(x,y-r*.08,r*1.06,0,tau);c.fill();c.stroke()}
    else for(const s of [-1,1]){c.beginPath();if(h==='dog'){c.ellipse(x+s*r*.92,y+r*.1,r*.3,r*.62,-s*.25,0,tau)}else{c.moveTo(x+s*r*.25,y-r*.75);c.lineTo(x+s*r*.85,y-r*1.25);c.lineTo(x+s*r*.95,y-r*.3);c.closePath()}c.fill();c.stroke()}
    c.fillStyle=fur;c.beginPath();c.arc(x,y,r*.92,0,tau);c.fill();c.stroke();if(h==='girl'){c.fillStyle=ear;c.beginPath();c.arc(x,y-r*.02,r*.92,PI*1.08,PI*1.92);c.closePath();c.fill()}
    else{if(h==='dog')for(const [dx,dy,q] of [[-.5,-.72,.36],[.5,-.72,.36],[-.2,-.98,.38],[.24,-.96,.38],[0,-.68,.42]]){c.fillStyle='#f4f2ef';c.beginPath();c.arc(x+dx*r,y+dy*r,q*r,0,tau);c.fill()}c.fillStyle=h==='cat'?'#b9a9a6':h==='dog'?'#d6d6da':'#fff3dc';c.beginPath();c.ellipse(x,y+r*.42,r*.48,r*.36,0,0,tau);c.fill()}
    c.fillStyle='#3b2420';for(const s of [-1,1]){c.beginPath();c.arc(x+s*r*.36,y-r*.08,r*.1,0,tau);c.fill()}if(h!=='girl'){c.beginPath();c.ellipse(x,y+r*.22,r*.14,r*.1,0,0,tau);c.fill()}
    c.fillStyle='#a8323a';c.beginPath();c.ellipse(x,y+r*.52,r*(.16+.06*open),r*(.05+.24*open),0,0,tau);c.fill()
  }
  function paint(g,t){
    const c=ctx,d=g.board(),l=g.light(),task=d.task;c.setTransform(dpr,0,0,dpr,0,0);c.clearRect(0,0,W,H);
    const [lx,ly,lw,lh]=R.lane,[bx,by,bw,bh]=R.bars,cw=bw/8,rail=(y,s)=>{c.fillStyle='#e8b06a';c.beginPath();c.moveTo(bx,y-s*bh*.0);c.lineTo(bx+bw,y+s*bh*.10);c.lineTo(bx+bw,y+s*bh*.10+bh*.07);c.lineTo(bx,y+bh*.07);c.closePath();c.fill();c.strokeStyle='#a56a2c';c.lineWidth=2;c.stroke()};
    // The round, or the way of the drops.
    if(d.mode==='loop'){
      const lp=g.loop,on=lp.warm>.02,cell=lw/STEPS,now=((lp.t/beat)%STEPS+STEPS)%STEPS;c.fillStyle='#2b144088';rounded(c,lx,ly+lh*.18,lw,lh*.72,lh*.3);c.fill();
      for(let s=0;s<STEPS;s++){
        const x=lx+(s+.5)*cell,y=ly+lh*.54,here=on&&floor(now)===s,list=lp.hits.filter(q=>q.s===s),r=min(cell*.42,lh*.30);
        c.beginPath();c.arc(x,y,r*(here?1.12:.8),0,tau);c.fillStyle=s%4?'#ffffff24':'#ffffff48';c.fill();
        list.slice(-3).forEach((q,i,a)=>{c.globalAlpha=.4+.15*q.life;c.beginPath();c.arc(x,y,r*(here?1.2:1)*(1-i*.28),0,tau);c.fillStyle=colours[q.key];c.fill();c.lineWidth=2;c.strokeStyle=dark[q.key];c.stroke()});c.globalAlpha=1;
        if(here){c.lineWidth=3;c.strokeStyle='#fffbe6';c.beginPath();c.arc(x,y,r*1.32,0,tau);c.stroke()}
      }
    }
    rail(by+bh*.16,1);rail(by+bh*.74,-1);
    for(let k=0;k<8;k++){
      const v=flash[k],gh=ghost[k],x=bx+k*cw+cw*.07,w=cw*.86,sh=bh*.022*k,y=by+sh+v*bh*.025,h=bh-2*sh-4,shine=l&&l.key===k;
      c.fillStyle='#1d0b2c66';rounded(c,x+1,by+sh+6,w,h,w*.24);c.fill();
      const q=c.createLinearGradient(x,0,x+w,0);q.addColorStop(0,colours[k]);q.addColorStop(.32,v>.05||shine?'#ffffff':colours[k]);q.addColorStop(.42,colours[k]);q.addColorStop(1,dark[k]);c.fillStyle=q;rounded(c,x,y,w,h,w*.24);c.fill();
      c.globalAlpha=.34;c.fillStyle='#fff';rounded(c,x+w*.14,y+h*.05,w*.16,h*.90,w*.08);c.fill();c.globalAlpha=1;
      if(v>.02||gh>.02){c.globalAlpha=min(.8,max(v*.8,gh*.5));c.fillStyle='#fffbe0';rounded(c,x,y,w,h,w*.24);c.fill();c.globalAlpha=1}
      for(const yy of [.115+.0125*k,.87-.0125*k]){c.beginPath();c.arc(x+w/2,by+bh*yy+v*bh*.025,w*.10,0,tau);c.fillStyle='#fff3dc';c.fill();c.lineWidth=2;c.strokeStyle=dark[k];c.stroke()}
      if(keys){c.font='bold '+round(min(20,w*.34))+'px Nunito,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillStyle=dark[k];c.fillText(k+1,x+w/2,y+h*.68)}
      if(shine)ring(x+w/2,y+h*.5,w*.44,l,t)
    }
    // Drum and voice.
    {const [x,y,w,h]=R.drum,v=max(flash[DRUM],ghost[DRUM]*.5),cx=x+w/2,cy=y+h*.33+v*4,rx=min(w*.44,h*1.05),ry=h*.27,deep=h*.32;
      c.fillStyle='#c93a40';c.beginPath();c.moveTo(cx+rx,cy);c.lineTo(cx+rx*.94,cy+deep);c.ellipse(cx,cy+deep,rx*.94,ry*.95,0,0,PI);c.lineTo(cx-rx,cy);c.closePath();c.fill();c.lineWidth=2.5;c.strokeStyle='#7a1f24';c.stroke();
      c.strokeStyle='#fff3dc';c.lineWidth=2.5;c.beginPath();for(let i=0;i<=6;i++){const u=-1+i/3,q=sqrt1(u);c[i?'lineTo':'moveTo'](cx+rx*.93*u,cy+(i%2?deep*.92:0)+ry*.93*q)}c.stroke();
      c.fillStyle='#ffd34d';c.beginPath();c.ellipse(cx,cy,rx*1.03,ry*1.08,0,0,tau);c.fill();c.lineWidth=2;c.strokeStyle='#a56a2c';c.stroke();c.fillStyle=v>.05?'#fffbe0':'#fff3dc';c.beginPath();c.ellipse(cx,cy,rx*.92,ry*.92,0,0,tau);c.fill();
      if(v>.03){c.globalAlpha=v;c.strokeStyle='#e6535a';c.lineWidth=4;c.beginPath();c.ellipse(cx,cy,rx*(1-v*.6),ry*(1-v*.6),0,0,tau);c.stroke();c.globalAlpha=1}
      if(l&&l.key===DRUM)ring(cx,cy,ry*.9,l,t)}
    {const [x,y,w,h]=R.voice,v=max(flash[VOICE],ghost[VOICE]*.6);c.fillStyle='#ffffff'+(v>.1?'66':'2e');rounded(c,x,y,w,h,18);c.fill();c.lineWidth=2.5;c.strokeStyle='#ffffff88';c.stroke();const r=min(w*.26,h*.36),says=w>r*4.2,hx=x+w/2-(says?r*.95:0);head(c,hx,y+h*.54,r*(1+.10*v),d.h,v);
      c.fillStyle='#fffdf2';if(says){c.font='bold '+round(min(22,h*.26))+'px Nunito,sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText({girl:'Ля!',dog:'Гав!',cat:'Мяу!',red:'Мяу!'}[d.h],hx+r*2.5,y+h*.54)}
      if(l&&l.key===VOICE)ring(hx,y+h*.54,r*.95,l,t)}
    // Drops: they fall for three eighths and more, and lie on their bar until somebody comes.
    if(task&&task.phase==='go'){
      const ahead=5.5;for(let i=min(task.notes.length-1,task.i+7);i>=task.i;i--){
        const n=task.notes[i],u=1-(n.at-task.at)/ahead;if(u<0)continue;const k=n.key,down=k<8?by+bh*.10:k===DRUM?R.drum[1]:R.voice[1]+8,x=centre(k),y=ly-10+(down-ly)*min(1,u)+(u>=1&&!reduced?-abs(sin(t*6))*8:0),r=min(cw*.40,lh*.34,24);
        c.globalAlpha=min(1,u*4);c.beginPath();c.moveTo(x,y-r*1.7);c.bezierCurveTo(x+r*.7,y-r*.7,x+r,y-r*.4,x+r,y);c.arc(x,y,r,0,PI);c.bezierCurveTo(x-r,y-r*.4,x-r*.7,y-r*.7,x,y-r*1.7);c.closePath();c.fillStyle=colours[k];c.fill();c.lineWidth=i===task.i?4:2.5;c.strokeStyle=i===task.i?'#ffffff':dark[k];c.stroke();
        c.beginPath();c.ellipse(x-r*.35,y-r*.1,r*.18,r*.32,.4,0,tau);c.fillStyle='#ffffffaa';c.fill();c.globalAlpha=1
      }
    }
    for(const p of sparks){const k=p.t/.5;c.globalAlpha=1-k;for(let i=0;i<7;i++){const a=i*tau/7+p.a,q=(.4+k)*cw*.9;c.beginPath();c.arc(p.x+cos(a)*q,p.y+sin(a)*q,5*(1-k)+1,0,tau);c.fillStyle=i%2?'#fffbe0':p.col;c.fill()}c.globalAlpha=1}
    if(d.oops>0){c.fillStyle='rgba(255,170,80,'+(.2*d.oops)+')';c.fillRect(0,0,W,H)}
  }
  const sqrt1=u=>Math.sqrt(max(0,1-u*u));
  function ring(x,y,r,l,t){const c=ctx,k=reduced?.5:.5+.5*sin(t*7);c.globalAlpha=l.faint?.6:1;c.lineWidth=5;c.strokeStyle='#fff';c.beginPath();c.arc(x,y,r*(.9+.12*k+(l.soon?l.soon*.8:0)),0,tau);c.stroke();c.fillStyle='#ffffff66';c.beginPath();c.arc(x,y,r*.7,0,tau);c.fill();c.globalAlpha=1}
  function show(on){
    if(state.on===on)return;state.on=on;const hud=document.getElementById('hud');
    if(on){build();state={on:true};el.hidden=false}else if(el)el.hidden=true;
    hud.classList.toggle('tunes-on',on)
  }
  const who={girl:0,dog:1,cat:2,red:3},rootOf={C:48,Am:45,F:41,G:43};
  function sound(d,wait){
    const p=d.mine?null:{x:stand.x,z:stand.z},n=round(max(0,wait)*1000);
    if(d.what==='beat'){const s=d.s,g=.75*d.gain;if(s%8===0||s%8===3||s%8===6)tools.play('tunes-bass',p,g*(s%8?.7:1),{note:rootOf[d.chord]+(s%8===6?7:0),n});if(s%2)tools.play('tunes-hat',p,g*(s%4===3?1:.6),{n})}
    else if(d.key<8)tools.play('tunes-bar',p,d.gain,{note:d.p,n});else if(d.key===DRUM)tools.play('tunes-drum',p,d.gain*.9,{n});else tools.play('tunes-voice',p,d.gain*.85,{note:d.p,voice:who[d.by],n})
  }
  return {root,
    // For the test: the middle of a key on the canvas.
    where:k=>k<8?[centre(k),R.bars[1]+R.bars[3]*.5]:(r=>[r[0]+r[2]/2,r[1]+r[3]/2])(k===DRUM?R.drum:R.voice),
    update(dt,t,g,w,camera){
      clock+=dt;game=g;flat=w;root.visible=room.visible!==false;
      for(let k=0;k<10;k++){hit[k]+=dt;flash[k]*=exp(-dt*7);ghost[k]*=exp(-dt*6)}
      // Whatever has a moment of its own is laid out now that the clock of this picture is known.
      if(g&&g.clock){const c=g.clock();for(let i=later.length;i--;){const q=later[i];if(!q.done){q.done=true;sound(q,q.at-c)}if(q.at<=c+.01){if(q.key!==undefined)see(q);later.splice(i,1)}}}else later.length=0;
      if(!root.visible&&!state.on)return;
      if(hit.some(v=>v<1.2)||state.ring){lay(t);state.ring=hit.some(v=>v<1.2)}
      hold(g&&g.on?g:null,w);
      for(const n of flying){if(n.t>1.3){n.m.visible=false;continue}n.t+=dt;const k=n.t/1.3;n.m.visible=k<1;n.m.position.set(n.x-.10*k,n.y+.55*k,n.z+n.way*k+.03*sin(k*9));n.m.scale.setScalar(.11*min(1,k*7));n.m.material.opacity=min(1,(1-k)*2.4)}
      if(!g||!g.on){show(false);return}
      show(!!g.board());if(!g.board())return;g.now.aspect=camera.aspect;
      for(let i=sparks.length;i--;)if((sparks[i].t+=dt)>.5)sparks.splice(i,1);
      cards(g);layout();drawn+=dt;if(drawn>(lightDevice?.04:.018)){drawn=0;paint(g,t)}
    },
    event(what,d,q){
      if(what==='note'){if(d.how==='round')later.push(Object.assign({},d));else{sound(d,0);see(d)}}
      else if(what==='beat')later.push(Object.assign({},d));
      else if(what==='chord')tones[d.name].forEach(n=>q.play('tunes-chord',null,1,{note:48+n}));
      else if(what==='spark'){q.play('tunes-spark',null,1,{n:min(4,d.row>>2)});if(R&&d.row>1)sparks.push({x:centre(d.key),y:d.key<8?R.bars[1]+R.bars[3]*.2:R[d.key===DRUM?'drum':'voice'][1]+20,t:0,a:d.row,col:colours[d.key]})}
      else if(what==='tick')q.play('tunes-tick',null,.55,{n:d.first?1:0});
      else if(what==='oops')q.play('tunes-oops',null,1);
      else if(what==='star'){q.play('tunes-star',null,1);q.burst('stars',9.4,.95,stand.z,.6)}
      else if(what==='bravo'){q.play('tunes-star',d.far?d:null,1);q.hearts(9.3,1.0,stand.z)}
      else if(what==='feast'){q.play('tunes-feast',d.far?d:null,1);q.hearts(9.2,1.0,-1.7);q.burst('stars',9.3,.9,-2.1,.9);if(!d.far)q.say('Вот это оркестр!',2)}
      else if(what==='boo'){if(d.h==='cat'||d.h==='red')q.play('boing',d,.7);q.burst('stars',d.x,.7,d.z,.35)}
      else if(what==='sit')q.play('tunes-sit',d,1)
    },
    clear(){game=null;later.length=0;show(false);sticks.visible=false;for(const n of flying){n.t=9;n.m.visible=false}for(let k=0;k<10;k++)hit[k]=9;lay(0)},dispose(){}}
  function see(d){hit[d.key]=0;(d.mine||d.how==='show'?flash:ghost)[d.key]=1;if(d.how!=='round'||turn%2===0||d.key>7)fly(d.key,d.h,flat);else turn++}
}
