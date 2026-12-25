// «Прятки дома»: what one sees and hears of it, its pictures and sounds. The rules are in hide.js beside this
// file. While nobody plays one thing is drawn, and only in the living room and the hall: the sleeping mask on the
// wall. In the game the seeker wears it, over his eyes while he counts, on his forehead afterwards. The numbers
// pop up over his head, the scent runs along the floor in golden prints.
import * as T from 'three';
import {group,ball,bake,texture} from '../kit.js';
import {hook,numbers,smell,perches} from './hide.js';
import {hidePage,softly,footOf} from '../hide-page.js';
import {makeThings} from '../hide-things.js';
import {fresh} from '../hide-senses.js';
import {makeVeil} from '../yard/paws-veil.js';
import {looks} from '../yard/play/seek-hands.js';
import {icon,shape,line,oval,ink,teal,gold,smooth,spring,makePrints,chickOf,makeHat} from './inplace-parts.js';
const {PI,sin,cos,abs,min,max,exp}=Math;
const mask=(x,y,k,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">`+shape('M-28-3Q-29-17-13-17-5-17 0-14 5-17 13-17 29-17 28-3 27 15 13 15 4 15 0 5-4 15-13 15-27 15-28-3Z','#8c74e8')+oval(-13,-1,9,9.5,'#fff',`stroke="${ink}" stroke-width="2.5"`)+oval(13,-1,9,9.5,'#fff',`stroke="${ink}" stroke-width="2.5"`)+oval(-10,1,4,4.6,ink)+oval(10,-3,4,4.6,ink)+'</g>';
const face=(more)=>oval(32,34,25,24,'#ffdcc3',`stroke="${ink}"`)+more;
export const hideIcons=
  icon('hide-game',line('M4 27 10 31M60 27 54 31',4,'#e8717a')+mask(32,32,.92)+line('M22 54Q32 61 42 54',3.2,ink))+
  icon('hide-where',shape('M8 30H56V58H8Z','#d9a469')+shape('M8 30 2 20H26L32 30ZM56 30 62 20H38L32 30Z','#eebd83')+shape('M18 30Q18 14 32 14 46 14 46 30Z','#5b4660')+oval(26,24,4.2,5,'#fff')+oval(38,24,4.2,5,'#fff')+oval(27,25,2,2.6,ink)+oval(39,25,2,2.6,ink)+line('M10 12Q12 5 19 5M54 12Q52 5 45 5',3.2,teal))+
  icon('hide-look',line('M42 43 57 58',9,ink)+line('M42 43 57 58',4.5,'#e8717a')+oval(27,27,20,20,'#d9f3f6',`stroke="${ink}" stroke-width="4"`)+line('M20 20Q20 13 27 13 34 13 34 20 34 25 27 27V31',4.6,'#e8717a')+oval(27,38,2.8,2.8,'#e8717a'))+
  icon('hide-nose',shape('M10 20Q32 6 54 20 60 40 46 52 32 60 18 52 4 40 10 20Z','#d3c9cd')+oval(32,29,13,9.5,'#3b2a2e')+oval(28,25.500,4,2.2,'#8d7b83')+line('M32 39V46M32 46Q26 53 20 48M32 46Q38 53 44 48')+line('M5 8Q9 3 12 8T19 8M45 8Q48 3 52 8T59 8',3,gold))+
  icon('hide-ear',shape('M30 56Q18 60 18 48 18 42 13 36 8 8 32 7 54 7 53 27 52 38 43 43 38 46 38 50 37 55 30 56Z','#ffdcc3')+line('M21 27Q21 16 32 16 43 16 43 27 42 34 34 35')+line('M57 14Q62 25 57 37M8 48Q5 52 8 57',3.4,teal))+
  icon('hide-see',shape('M3 33Q17 13 32 13 47 13 61 33 47 52 32 52 17 52 3 33Z','#fff')+oval(32,33,13,13,'#67b7e6',`stroke="${ink}"`)+oval(32,33,6,6.5,ink)+oval(28,28,3.2,3.2,'#fff')+line('M12 12 8 6M32 7V1M52 12 56 6',3.4,'#ff9a3d'))+
  icon('hide-count',mask(32,18,.72)+shape('M8 38H24V58H8ZM24 38H40V58H24ZM40 38H56V58H40Z','#fff5dc')+line('M14 44 17 42V54M28 45Q28 42 32 42 36 42 36 46 36 49 28 54H36M44 43Q48 41 51 43 53 46 48 48 53 49 51 53 48 56 44 54',2.8,'#b8363e'))+
  icon('hide-hush',face(shape('M12 22Q2 8 14 6 24 6 24 14ZM52 22Q62 8 50 6 40 6 40 14Z','#ffb7c4')+oval(23,31,2.8,3.6,ink)+oval(41,31,2.8,3.6,ink)+oval(32,38,3,2.2,'#e8717a')+shape('M28 42Q28 38 32 38 36 38 36 42V62H28Z','#fff')))+
  icon('hide-boo',shape('M10 34H54V58H10Z','#d9a469')+shape('M16 36Q14 10 32 10 50 10 48 36Z','#d9d3f4')+line('M12 24 6 14M52 24 58 14',4,'#d9d3f4')+line('M12 24 6 14M52 24 58 14',3)+oval(25,22,3.4,4.4,ink)+oval(39,22,3.4,4.4,ink)+oval(32,31,4.4,5,'#c9465f',`stroke="${ink}" stroke-width="2.5"`)+line('M32 6V2M22 7 20 3M42 7 44 3',3,'#ff9a3d'));
export const hideGaps={'hide-count':.12,'hide-open':1,'hide-heart':.3,'hide-pop':.4,'hide-tick':.4,'hide-empty':.5};
export const hideRecipes=({tone,puff,chime})=>({
  // Up the scale, number by number.
  'hide-count'(t,g,{n=0}={}){const k=[262,294,330,349,392,440,494,523,587,659][n%10];tone(t,k,.2,.20*g,{type:'triangle',attack:.008});tone(t,k*2,.12,.06*g,{attack:.006});puff(t,1800,.02,.08*g,{attack:.002})},
  // «Я иду искать!»: the elastic of the mask, and a small call.
  'hide-open'(t,g){tone(t,180,.16,.24*g,{to:720,type:'triangle',attack:.006});[523,659,784,1047].forEach((f,i)=>chime(t+.16+i*.11,f,.45,.12*g))},
  'hide-heart'(t,g){tone(t,74,.15,.45*g,{to:52,attack:.012});tone(t+.17,62,.2,.32*g,{to:44,attack:.015})},
  // Plop, there it is.
  'hide-pop'(t,g){puff(t,700,.07,.24*g,{to:1900,q:.8,attack:.004});tone(t,300,.16,.18*g,{to:900,type:'triangle',attack:.005});[1319,1760].forEach((f,i)=>chime(t+.12+i*.09,f,.4,.08*g))},
  // The clockwork ticks where it sits: whoever listens finds it.
  'hide-tick'(t,g){for(let i=0;i<4;i++)puff(t+i*.17,i%2?2700:3300,.016,.10*g,{q:5,attack:.002})},
  'hide-empty'(t,g){tone(t,392,.16,.12*g,{to:370,type:'triangle',attack:.01});tone(t+.2,294,.26,.12*g,{to:262,type:'triangle',attack:.01})}
});
const names={girl:'Девочка',dog:'Лили',cat:'Винтер',red:'Рыжик',toy:'Цыпа'},order=['girl','dog','cat','red'];

export function hideParts({scene,models,reduced,lightDevice,tools}){
  // A satin mask, bent round the face, with two big silly eyes that look past each other.
  const body=new T.Group(),satin=new T.MeshPhongMaterial({vertexColors:true,shininess:36,specular:0x55507a,side:T.DoubleSide});
  const wide=1.22,R=.1,rows=8,cols=20,pos=[],idx=[];
  for(let i=0;i<=cols;i++)for(let j=0;j<=rows;j++){
    const u=i/cols*2-1,v=j/rows*2-1,a=u*wide,top=.036*Math.pow(max(0,1-Math.pow(abs(u),3.4)),.5)-.004*exp(-u*u*26),low=.037*Math.pow(max(0,1-Math.pow(abs(u),3.4)),.5)-.021*exp(-u*u*34),r=R+.005*(1-v*v);
    pos.push(r*sin(a),v>0?v*top:v*low,r*cos(a));if(i<cols&&j<rows){const k=i*(rows+1)+j;idx.push(k,k+rows+1,k+1,k+1,k+rows+1,k+rows+2)}
  }
  const cloth=new T.BufferGeometry();cloth.setAttribute('position',new T.Float32BufferAttribute(pos,3));cloth.setIndex(idx);cloth.computeVertexNormals();
  body.add(new T.Mesh(cloth,new T.MeshLambertMaterial({color:0x8c74e8})));
  const strap=new T.Mesh(new T.TorusGeometry(R*1.02,.0045,6,30),new T.MeshLambertMaterial({color:0xe8717a}));strap.rotation.x=PI/2;strap.position.y=.002;body.add(strap);
  for(const s of [-1,1]){
    const e=group(body,0,0,0,s*.46);ball(e,0xffffff,0,.001,R+.004,.029,.030,.008);
    ball(e,0x2f2430,s*-.009,s>0?.008:-.007,R+.011,.012,.0135,.004);ball(e,0xffffff,s*-.009-.004,(s>0?.008:-.007)+.005,R+.0145,.004,.004,.002);
    // A lid with three lashes.
    for(const k of [-1,0,1]){const l=ball(e,0x2f2430,k*.017,.034-abs(k)*.004,R+.004,.0022,.008,.0022);l.rotation.z=-k*.5}
  }
  const mesh=bake(body,satin);mesh.castShadow=false;body.name='Sleeping mask';
  // y,z: where its middle lies seen from the crown; s,sy,sz: how wide, high and deep the head is. `up`: on the forehead.
  const fits={
    girl:{y:-.155,z:.006,s:1.08,sy:1.12,sz:1.0,up:.075,back:-.42,out:.004},
    dog:{y:-.138,z:.050,s:1.28,sy:1.25,sz:.98,up:.070,back:-.62,out:-.01},
    cat:{y:-.104,z:.024,s:1.10,sy:1.16,sz:1.10,up:.050,back:-.55,out:-.010},red:{y:-.104,z:.024,s:1.10,sy:1.16,sz:1.10,up:.050,back:-.55,out:-.010},
    toy:{y:-.070,z:.010,s:.86,sy:.95,sz:.86,up:.030,back:-.3,out:0}};
  const hat=makeHat({scene,mesh:body,hook,models,chick:()=>chickOf(scene),fits});hat.hang();
  // The number over his head.
  let plate=null,paint=null,shown=0;const at=new T.Vector3();
  function digit(n){
    if(!plate){
      const map=texture(96,96,g=>{paint=g});plate=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,depthTest:false}));plate.renderOrder=63;plate.visible=false;scene.add(plate)
    }
    const g=paint;g.clearRect(0,0,96,96);g.fillStyle='#fff5dc';g.strokeStyle='#a4603d';g.lineWidth=6;g.beginPath();g.arc(48,48,42,0,7);g.fill();g.stroke();
    g.fillStyle=n>9?'#3b7a35':'#b8363e';g.font='900 '+(n>9?46:58)+'px "Arial Rounded MT Bold",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(String(n),48,52);plate.material.map.needsUpdate=true;shown=1.1
  }
  // While he counts: his paws before his eyes, then it is wholly black, see ../hide-page.js.
  const page=hidePage(),lying=makeThings();scene.add(lying.root);let veil=null,veilOf='',covered=false,since=0,now=null,lens=null,lastWave={},toldLoud=-99;
  function cover(h,left){
    if(typeof document==='undefined')return;
    if(veilOf!==h){if(veil)veil.dispose();veil=makeVeil({lightDevice,reduced,look:h==='dog'?undefined:looks(tools.winter)[h]});veilOf=h}
    veil.start(max(2,left));covered=true
  }
  function bare(soft){if(!covered)return;covered=false;if(veil){if(soft)veil.open();else veil.stop()}}
  function eyes(dt,g){
    const h=tools.own(),shut=!!g&&g.on&&g.phase==='hide'&&g.seeker===h&&g.clock>.85;if(!page)return;
    if(shut&&!covered){cover(h,19-g.clock);since=0}else if(!shut&&covered)bare(!!g&&g.on&&g.phase==='seek');
    const peek=g&&g.peep>0?min(1,g.peep*3):0;if(covered)since+=dt;
    if(veil&&veil.on)veil.update(dt,peek,peek>.3);
    page.dark(covered&&since>.8?1-peek:0,covered&&g?g.count:0,dt,peek?6:3)
  }
  let prints=null,was='',lift=1,dark=0,tick=0,seen=-1;
  const play=(name,p,g=1,more)=>tools.play(name,p,g,more);

  function update(dt,t,game,w,camera){
    now=game;lens=camera||lens;eyes(dt,game&&game.g);
    const g=game&&game.g,toy=g&&g.toy.on&&(g.on||g.party>0);
    if(toy||was){const on=!!g&&g.on&&g.perch>=0&&game.hidden('toy');chickOf(scene).draw('hide',toy?g.toy:null,dt,{perched:on});was=toy?'toy':''}
    if(prints)prints.update(dt);
    if(plate){shown=max(0,shown-dt);plate.visible=shown>0}
    const blind=g?g.blind*.52:0;if(abs(blind-dark)>.004||!blind&&dark){dark=blind<.01?0:blind;tools.dim(dark,{seconds:.05})}
    lying.draw(g&&g.on&&g.phase==='seek'?g.things.filter(o=>game.hidden(o.h)):null,dt,t,()=>.02,.85,g&&tools.own()==='dog'&&!g.nose&&g.things[0]?g.things[0].h:'');
    if(!g||!g.on||!g.seeker){
      hat.hang();body.rotation.set(0,PI,.03*sin(t*1.1));body.scale.set(1.6,1.6,.6);const r=w&&w.room();body.visible=r==='lounge'||r==='hall';lift=0;return
    }
    const h=g.seeker,b=game.body(h),f=b?hat.wear(h):null;if(!f){body.visible=false;return}
    body.visible=true;
    // Over the eyes while he counts, a peep lifts it a little, afterwards it sits on the forehead like glasses.
    const to=g.phase==='hide'?h===tools.own()&&g.peep>0?.55:0:1;lift+=(to-lift)*(1-exp(-dt*(to?11:8)));
    const k=smooth(lift),n=g.nod||0;body.position.set(0,f.y+f.up*k,f.z+f.out*k);body.rotation.set(f.back*k,0,.03*sin(t*2.1)*(1-k));body.scale.set(f.s*(1+.02*n),f.sy*(1+.08*n),f.sz);
    if(plate&&plate.visible&&hat.where(h,at,h==='girl'?.23:h==='dog'?.20:.17)){const u=1.1-shown;plate.position.copy(at);plate.position.y+=.03*u;plate.scale.setScalar((h==='girl'?.23:.19)*spring(u*3)*min(1,shown/.15))}
    // The chick on its perch ticks, and one hears from where.
    if(toy&&g.phase==='seek'&&g.perch>=0&&game.hidden('toy')&&(tick-=dt)<0){tick=2.6;const p=g.toy;play('hide-tick',p,1);if((seen=(seen+1)%3)===2)play('tag-peep',p,.8)}
  }
  const up=d=>d.h==='girl'?1.15:d.h==='toy'?.35:.55,voice=h=>({voice:max(0,order.indexOf(h))});
  const tint={girl:0xff5fa6,dog:0x23b39d,cat:0x5b86ff,red:0xff8420},smells={girl:'Пахнет Девочкой! По следу!',dog:'Пахнет Лили! По следу!',cat:'Пахнет Винтером! По следу!',red:'Пахнет Рыжиком! По следу!',toy:'Пахнет Цыпой! Туда!'};
  const C=new T.Color(),white=new T.Color(0xfff3e0),pale=(c,k)=>C.set(c).lerp(white,.34*(1-k)).getHex();
  function event(what,d,q){
    const g=now&&now.g,mine=now&&now.body(q.own()),black=page&&page.black>.4,wave=(kind,p,v)=>{if(page&&mine&&g&&!now.hidden(q.own()))page.wave(lens,mine,p,v,kind)};
    if(page&&lens&&mine)q=page.ears(q,lens,mine);
    if(what==='noise'){
      q.play(footOf(d.h),d,(d.dark?1.4:.9)*d.k);if(!d.foe&&g.time-(lastWave[d.h]||-9)>.42){lastWave[d.h]=g.time;wave('steps',d,d.k)}return
    }
    if(what==='feet'){q.play(footOf(d.h),d,.35*d.k);if(page)page.foot(lens,d.x,d.y+.02,d.z,d.k);if(d.seek&&g.time-toldLoud>14){toldLoud=g.time;q.say(softly(),2.2)}return}
    if(what==='lost'){q.play('hush-lost',d,.8);q.say('Прыг! След пропал!',1.8);return}
    if(what==='breath'){wave('haha',d,d.k);q.play('hush-breath',d,1.3*d.k);if(d.k>.5)q.play('giggle',d,.35*d.k,voice(d.h));return}
    if(what==='tease'){wave('haha',d,d.k);if(d.h==='toy')q.play('tag-peep',d,.8);else if(d.h==='dog')q.play('yip',d,.8);else q.play(d.h==='girl'?'giggle':'cat',d,.8,d.h==='girl'?voice('girl'):{voice:d.h==='red'?0:4});return}
    if(what==='tremble'){q.play('rub',d,.6*d.k);q.burst('fluff',d.x,.25,d.z,.8);q.burst('stars',d.x,.5,d.z,.3);return}
    if(what==='calm'){q.say('Тут никто не дрожит. Беги дальше!',2);return}
    if(what==='plus'){if(page)page.plus('+'+d.n);q.play('hush-plus',mine||d,.8);return}
    if(what==='giggle'){if(d.own){q.play('hush-pff',d,1);q.say('Пфф-ха-ха! Тебя услышали!',1.8)}wave('haha',d,1);q.play('giggle',d,1,voice(d.h));q.burst('fluff',d.x,.3,d.z,.5);return}
    if(what==='seeker'){
      if(d.phase!=='hide')return;lastWave={};toldLoud=-99;
      if(d.mine)q.say('Ты ищешь! Закрой глаза и считай.',2.8);else q.say('Ищет '+names[d.h]+'. Прячься!',2.8);q.play('season-card',d,.6);q.burst('puffs',d.x,d.y+up(d),d.z,.5)
    }else if(what==='count'){digit(d.n);q.play('hide-count',d,.9,{n:d.n-1});if(d.mine&&!black)q.say(numbers[d.n-1]+'!',1)}
    else if(what==='peep'){if(d.n)digit(d.n);q.play('gasp',d,.6);q.play('giggle',d,.7,voice(d.h));q.say(d.mine?'Ай-ай, не подглядывай!':names[d.h]+' подглядывает!',1.8)}
    else if(what==='run'){q.play('patter',d,.5)}
    else if(what==='open'){q.play('hide-open',d,1);q.burst('stars',d.x,d.y+up(d)+.2,d.z,.8);q.say(d.did?'Раз, два, три! Я иду искать!':'Тс-с! '+names[d.h]+' идёт искать.',2.4)}
    else if(what==='look')q.play('snuffle',d,.6);
    else if(what==='empty'){
      if(d.joke===0){q.burst('fluff',d.x,.3,d.z,1.1);q.play('sneeze',d,.9,voice(d.h));if(d.mine)q.say('Апчхи! Тут только пыль.',1.6)}
      else if(d.joke===1){q.play('squeak',d,1);q.play('boing',d,.7);q.burst('stars',d.x,.3,d.z,.7);if(d.mine)q.say('Пи-и! Это игрушка.',1.6)}
      else{q.play('hide-empty',d,1);if(d.mine)q.say('Никого…',1.4)}
    }else if(what==='sniff'){
      if(d.kind==='ear'){if(d.mine)q.say('Тс-с… Слушаем!',1.6);return}
      if(d.kind==='eye'){if(d.mine)q.say('Где дрожит?',1.4);return}
      if(d.kind==='roar'){q.meow('red',1);q.play('whoosh',d,.7);q.burst('stars',d.x,d.y+.6,d.z,.8);if(d.mine)q.say('МЯ-А-АУ!',1.3);return}
      if(!d.gift){q.play('snuffle',d,.8);q.burst('puffs',d.x,.12,d.z,.3)}
      if(d.mine){
        if(!prints)prints=makePrints(scene,64);const l=d.trail||[],hue=d.gift||!tint[d.who]?0xffc62e:tint[d.who];
        // What is old is pale and small. The cloud at the end: here it breaks off.
        l.forEach((p,i)=>{const k=p.t===undefined?1:fresh(d.now-p.t);prints.add(p.x,p.z,p.a,pale(hue,k),{life:smell-i*.03,size:.17+.07*k,wait:.12+i*.025})});
        q.say(d.gift?'Кто-то хихикает… Иди по следам!':!d.who?'Никем не пахнет…':smells[d.who],d.gift?2.4:1.7);
        if(d.gift&&d.to){wave('haha',d.to,1);if(d.who==='toy')q.play('tag-peep',d.to,.8);else q.play('giggle',d.to,.5,voice(d.who||'dog'))}else if(d.who==='toy'&&d.to)q.play('tag-peep',d.to,.8)
      }
    }else if(what==='found'){
      if(d.h==='toy'){q.play('hide-pop',d,1);q.play('tag-peep',d,1);q.burst('stars',d.x,.35,d.z,1.2);q.hearts(d.x,.5,d.z)}else if(!d.nook){q.play('hide-pop',d,.9);q.burst('stars',d.x,d.y+up(d),d.z,1)}
      q.say(d.mine?d.left?'Нашли! Теперь ищи вместе со всеми.':'Нашли! Вот ты где!':d.did?'Нашла! '.replace('ла!',q.own()==='girl'||q.own()==='dog'?'ла!':'ёл!')+names[d.h]+'!'+(d.left?'':' Это все!'):names[d.h]+' уже здесь!',2.2)
    }else if(what==='boo'){q.play('gasp',d,.8);q.burst('stars',d.x,d.y+up(d),d.z,1.2);q.say(d.mine?'Бу! Беги и прячься снова!':names[d.h]+' выскочил'.replace('чил',d.h==='girl'||d.h==='dog'?'чила':'чил')+' и убегает!',2.2)}
    else if(what==='heart')q.play('hide-heart',d,d.hid?.8:.5);
    else if(what==='hint'){if(d.h==='dog')q.woof(.6);else if(d.h==='girl')q.play('giggle',d,.7,voice('girl'));else q.meow(d.h,.6)}
    else if(what==='ask'){q.play(d.yes?'tag-peep':'hide-empty',d,.8);if(d.yes)q.burst('stars',d.x,.4,d.z,.6)}
    else if(what==='kuku'){if(d.list.length){q.play('hide-pop',d,.8);q.say(d.mine?'Ку-ку! Тебя не нашли!':'Ку-ку! '+d.list.map(h=>names[h]).join(', ')+'!',3)}}
    else if(what==='toy-down'){q.play('tag-down',d,1);q.burst('puffs',d.x,.1,d.z,.6)}
    else if(what==='toy-up')q.play('tag-key',d,.7);
    else if(what==='toy-off'){q.burst('puffs',d.x,.2,d.z,.8);q.play('tag-peep',d,.6)}
  }
  return {root:null,update,event,
    clear(){bare(false);if(veil)veil.stop();if(page)page.clear();lying.clear();if(prints)prints.clear();if(plate)plate.visible=false;hat.hang();body.visible=false;was='';dark=0;chickOf(scene).draw('hide',null,0)}}
}
