import * as T from 'three';
import {rig,shoeX} from './climb-films.js';
import {barsOf,metresOf} from './climb.js';
import {film,icon,shape,line,at,face} from './spin-parts.js';

// The monkey bars: the shoe that Lili steals, the striped sock that comes to light, sounds and pictures.
// The bars themselves stand in furniture.js, the rules are in climb.js.
const {PI,sin,cos,min,max,random}=Math;

// Several simple bodies in one mesh, each in its colour.
function lump(list){
  const pos=[],nor=[],col=[],c=new T.Color();
  for(const [geo,hex,x,y,z,sx=1,sy=1,sz=1,rx=0] of list){
    const g=geo.index?geo.toNonIndexed():geo;g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x,y,z),new T.Quaternion().setFromEuler(new T.Euler(rx,0,0)),new T.Vector3(sx,sy,sz)));
    const p=g.attributes.position,n=g.attributes.normal;for(let i=0;i<p.count;i++){c.set(typeof hex==='function'?hex(p.getX(i),p.getY(i),p.getZ(i),i):hex);pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(n.getX(i),n.getY(i),n.getZ(i));col.push(c.r,c.g,c.b)}
    g.dispose()
  }
  const out=new T.BufferGeometry();out.setAttribute('position',new T.Float32BufferAttribute(pos,3));out.setAttribute('normal',new T.Float32BufferAttribute(nor,3));out.setAttribute('color',new T.Float32BufferAttribute(col,3));return out
}
// The print of a small hand, yellow with a white edge: here!
function palm(){
  const c=document.createElement('canvas');c.width=c.height=128;const g=c.getContext('2d'),draw=(w,colour)=>{g.strokeStyle=g.fillStyle=colour;g.lineCap=g.lineJoin='round';g.lineWidth=w;const f=(x,y,X,Y)=>{g.beginPath();g.moveTo(x,y);g.lineTo(X,Y);g.stroke()};f(44,72,34,40);f(56,66,53,27);f(69,66,72,27);f(81,72,91,41);f(84,88,106,72);g.lineWidth=w+18;g.beginPath();g.moveTo(56,88);g.lineTo(70,88);g.stroke();g.beginPath();g.moveTo(60,98);g.lineTo(67,98);g.stroke()};
  draw(30,'rgba(255,255,255,.96)');draw(22,'#5f3a30');draw(16,'#ffd21f');const m=new T.CanvasTexture(c);m.colorSpace=T.SRGBColorSpace;return m
}
const ball=(a=10,b=7)=>new T.SphereGeometry(1,a,b),half=(a=12,b=5)=>new T.SphereGeometry(1,a,b,0,PI*2,0,PI/2);
// The shoe as she wears it: the clog of the summer, the boot of the winter. Its sole lies on y 0, toes at +z.
function shoeShape(winter){
  return winter?lump([[ball(),0xf4e6d3,0,.014,.025,.043,.015,.094],[ball(),0xf6cfc9,0,.040,.045,.039,.030,.070],[new T.CylinderGeometry(.036,.038,.085,12,1,true),0xf6cfc9,0,.075,-.022],[new T.TorusGeometry(.037,.009,6,14),0xfff0ec,0,.115,-.022,1,1,1,PI/2],[new T.TorusGeometry(.039,.007,5,12),0xfff0ec,0,.062,-.018,1,1,1,PI/2]])
    :lump([[ball(),0x35b4c4,0,.013,.025,.043,.014,.096],[half(),0x3fc3cf,0,.016,.055,.044,.044,.064],[new T.TorusGeometry(.036,.011,6,14),0x3fc3cf,0,.024,-.020,1,1.15,1,PI/2],[new T.TorusGeometry(.040,.007,5,12,PI),0xcf95d6,0,.030,.004,1,1,1,PI*1.32]])
}
const stripes=(x,y,z)=>z>.075?0xff6f9f:Math.floor((z+y*.6+1)/.021)%2?0xffffff:0xff8fb4;
const sockShape=()=>lump([[ball(12,16),stripes,0,.033,.030,.034,.030,.082],[new T.CylinderGeometry(.034,.032,.080,12,8,true),(x,y)=>Math.floor((y+1)/.021)%2?0xffffff:0xff8fb4,0,.072,-.012]]);

export function climbParts({season='summer',models={}}){
  const winter=season==='winter',root=new T.Group();root.name='Climb';
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide}),shoe=new T.Mesh(shoeShape(winter),mat);shoe.visible=false;shoe.castShadow=false;shoe.name='Shoe';root.add(shoe);
  // Her right foot: the shoe there is not drawn while Lili has it, and a sock is.
  const girl=models.girl,sole=girl&&girl.points&&girl.points.sole&&girl.points.sole[0],foot=sole&&sole.parent;let own=null,sock=null;
  if(foot){own=foot.children.find(o=>o.isMesh)||null;sock=new T.Mesh(sockShape(),mat);sock.position.y=sole.position.y;sock.visible=false;sock.castShadow=false;foot.add(sock)}
  // The next bar shines and a hand lies on it, as long as hers is there. The bar after it too, when she could fly so far.
  const glow=new T.MeshBasicMaterial({color:0xffe14d,transparent:true,opacity:0,depthWrite:false}),bar=new T.Mesh(new T.CylinderGeometry(.036,.036,1.02,10,1,true).rotateX(PI/2),glow),bar2=new T.Mesh(bar.geometry,glow);
  const print=new T.Sprite(new T.SpriteMaterial({map:palm(),transparent:true,depthWrite:false,depthTest:false}));for(const m of [bar,bar2,print]){m.visible=false;m.castShadow=false;m.renderOrder=6;root.add(m)}
  // The shadow of the shoe for whoever jumps for it.
  const spot=new T.Mesh(new T.CircleGeometry(1,20).rotateX(-PI/2),new T.MeshBasicMaterial({color:0x2a2140,transparent:true,opacity:0,depthWrite:false}));spot.visible=false;spot.renderOrder=2;root.add(spot);
  // The finger that shows once how it goes.
  let finger=null,shine=0;
  function point(on,down){
    if(!on){if(finger)finger.style.display='none';return}
    const b=document.getElementById('yard-act');if(!b||b.hidden){if(finger)finger.style.display='none';return}
    if(!finger){finger=document.createElement('div');finger.setAttribute('aria-hidden','true');finger.style.cssText='position:fixed;left:0;top:0;width:64px;height:64px;pointer-events:none;z-index:40';finger.innerHTML='<svg viewBox="0 0 64 64" width="64" height="64" style="display:block;-webkit-transition:-webkit-transform .12s;transition:transform .12s"><use href="#climb-finger-icon" xlink:href="#climb-finger-icon"/></svg>';document.body.appendChild(finger)}
    // From above, its tip on the upper edge: so the word and the picture on the button stay free, and the arrow below it.
    const q=b.getBoundingClientRect();finger.style.display='';finger.style.transform='translate('+Math.round(q.left+q.width/2-36)+'px,'+Math.round(q.top-49)+'px)';finger.firstChild.style.transform='rotate(180deg) translateY('+(down?0:20)+'px)'
  }
  function light(dt,t,game){
    const n=game.next&&game.next(),q=game.on.girl,on=!!n&&n.on;
    // Caught it glows on for a moment; let go by it is dark at once: a light that lingers would call for a press that is a miss.
    shine+=((on?1:0)-shine)*(1-Math.exp(-dt*(on?40:n&&q&&q.mv>=q.step?30:12)));
    const show=!!n&&(n.k>.35||shine>.03)||shine>.03;bar.visible=print.visible=show;bar2.visible=!!n&&!!n.far&&on;
    if(show&&n){bar.position.set(n.x,rig.y,rig.z);bar2.position.set(n.far||n.x,rig.y,rig.z);print.position.set(n.x,rig.y-.005,rig.z+.40)}
    glow.opacity=.85*shine;print.material.opacity=max(shine,n?.55*max(0,n.k-.35):0);const s=.17+.075*shine+(on?.015*sin(t*22):0);print.scale.set(s,s,1);
    point(!!n&&!!n.novice&&n.k>0,on);
    const d=game.on.dog,see=!!d&&game.my.on==='up'&&d.stage==='snap'&&!!q&&q.stage==='hang';spot.visible=see;
    if(see){const near=Math.abs(shoeX(q)-d.x)<.17;spot.position.set(shoeX(q),.03,rig.z);spot.scale.set(.15,1,.085);spot.material.opacity=near?.62:.40}
  }
  let away=false,told=0,taught=0;const P=new T.Vector3(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),turned=new T.Quaternion();
  function bare(k){if(away===k)return;away=k;if(own)own.visible=!k;if(sock)sock.visible=k;shoe.visible=k}
  function update(dt,t,game,walk){
    if(!game||!game.shoe)return;light(dt,t,game);bare(game.shoe.by==='dog');if(!away)return;
    const d=models.dog,p=d&&d.points&&d.points.nose;if(!p)return;p.updateWorldMatrix(true,false);p.matrixWorld.decompose(P,Q,shoe.scale);shoe.scale.setScalar(1.12);
    // Across her mouth, and it wags along.
    shoe.quaternion.copy(Q).multiply(turned.setFromEuler(E.set(.12*sin(t*13),PI/2,.5)));shoe.position.set(-.045,-.075,-.035).applyQuaternion(Q).add(P)
  }
  const voices={girl:0,dog:1,cat:2,red:3},call=(k,h,d,g=.7)=>{if(h==='dog')k.woof();else if(h==='girl')k.play('giggle',d,g,{voice:0});else k.meow(h)};
  function event(what,d,k){
    const {x=rig.x,y=1,z=rig.z,who}=d,mine=!!who&&who===k.own(),v=voices[who]||0;
    switch(what){
      case 'come':k.play('hup',d,.35);break;
      case 'stage':
        if(d.stage==='up'||d.stage==='post')k.play(d.stage==='up'?'climb-rung':'climb-claws',d,.8,{n:0});
        else if(d.stage==='reach'){k.play('hup',d,.5);if(mine&&told<2){told++;k.say('Хватайся, когда рука у перекладины!',3.2)}}
        else if(d.stage==='slip'){k.play('climb-slip',d,.9);k.play('gasp',d,.4);k.burst('stars',x,2.05,z,.4)}
        else if(d.stage==='dangle'){k.play('climb-slip',d,.9);k.play('slide-huh',d,.6);if(mine)k.say('Держись! Жми!',1.6)}
        else if(d.stage==='pout'){k.play('slide-huh',d,.6);if(mine)k.say('Не даётся! Ну и ладно.',2)}
        else if(d.stage==='bat'){k.play('whoosh',d,.6);k.play('sled-whee',d,.6,{voice:v,n:1})}
        break;
      case 'rung':k.play('climb-rung',d,.8,{n:d.n});break;
      case 'grab':k.play('climb-grab',d,.8,{n:d.n,hit:d.hit});k.burst('stars',x,2.1,z+.15,d.hit>2?1:.35);if(d.hit>2){k.play('sled-whee',d,.8,{voice:0,n:1});if(k.own()==='girl')k.say('Через одну!',1.2)}break;
      case 'across':k.play('swing-hooray',d,1);k.hearts(x,1.9,z);k.burst('stars',x,2.1,z,1.2);if(d.mine){if(d.end)k.woof();k.say(d.end?'До конца! И обратно!':'И ещё раз туда!',1.8)}break;
      case 'top':k.play('thump',d,.35);call(k,who,d);if(mine&&!taught){taught=1;k.say('Наклонился? Жми в другую сторону!',3.2)}break;
      case 'gust':k.play('whoosh',d,.35);break;
      case 'right':k.play('climb-right',d,.8,{n:d.n});if(d.n%5===0)k.burst('stars',x,y+.4,z,.5);break;
      case 'wrong':k.play('climb-slip',d,.6);break;
      case 'grip':k.play('climb-claws',d,.8);break;
      // What he has reached, when he is down again.
      case 'score':{const n=d.n,words=who==='girl'?barsOf(n):metresOf(n);if(!n){if(d.fell)k.say(who==='girl'?'Ой! Рука мимо!':'Ой! Лапы мимо!',1.8);break}k.say((d.best?'Рекорд: ':'')+words+'!',2.6);if(d.best){k.play('swing-hooray',d,1);k.burst('stars',x,1.5,z,1.3)}else k.play('spin-star',d,.7,{n:min(5,1+Math.floor(n/5))});break}
      case 'walker':k.play('spin-space',d,.8);k.burst('stars',x,y+.4,z,1);if(mine)k.say(['Раз!','Два!','Три!','Четыре! Вот это кот!'][min(3,d.n-1)],1.6);break;
      case 'swat':k.play('climb-swat',d,.8);k.play('giggle',{x,y:1.6,z},.6,{voice:0});break;
      case 'hello':k.play('climb-hello',d,.9);k.play('giggle',d,.5,{voice:0});if(d.to){k.hearts(x+.35,1.3,z);if(d.to!=='girl')call(k,d.to,d)}break;
      case 'lick':k.play('smooch',d,.7);k.hearts(x-.3,1.2,z);break;
      case 'leap':k.play('hup',d,.4);if(!d.got)k.play('climb-snap',d,.8);break;
      case 'shoe':k.play('climb-pop',d,1);k.play('gasp',d,.6);k.burst('stars',x,.9,z,.7);k.say(d.mine?'Туфля! Догони Лили!':'Туфля у Лили!',2.6);break;
      case 'tease':k.woof();break;
      case 'back':k.play('climb-pop',d,.7);k.play('giggle',d,.8,{voice:0});k.hearts(x,y+.4,z);break;
      case 'call':k.woof();break;
      case 'off':k.play('whoosh',d,.6);if(d.flips)k.play('sled-whee',d,.8,{voice:v,n:1});break;
      case 'film':if(d.cue==='plop'){k.play('slide-flump',d,.9);k.play('thump',d,.6);k.burst(winter?'snow':'puffs',x,.12,z,1);k.burst('stars',x,.9,z,.6)}else if(d.cue==='huh')k.play('slide-huh',d,.5);film(d,k,x,y,z,v,winter)
    }
  }
  return {root,update,event,clear(){bare(false);point(false);for(const m of [bar,bar2,print,spot])m.visible=false},dispose(){bare(false);if(finger)finger.remove();for(const m of [bar,print,spot])m.geometry.dispose();print.material.map.dispose();for(const m of [glow,print.material,spot.material])m.dispose();shoe.geometry.dispose();if(sock){sock.geometry.dispose();sock.removeFromParent()}mat.dispose()}}
}

// ---- Sounds: the red pipes ring, each a little higher than the one before
export const climbGaps={'climb-rung':.1,'climb-grab':.1,'climb-slip':.5,'climb-swat':.3,'climb-hello':.6,'climb-snap':.3,'climb-pop':.4,'climb-claws':.5,'climb-right':.08};
export const climbRecipes=({tone,puff,chime,spring})=>{
  const up=n=>261.63*Math.pow(2,n/12),scale=[0,2,4,7,9,12,14,16],long=scale.concat([19,21,24,26,28,31,33,36]);
  return {
    // Straight again: four paws, tap, and a small high note.
    'climb-right'(t,g,{n=0}){tone(t,300,.05,.13*g,{to:190,attack:.003});tone(t+.05,320,.04,.09*g,{to:210,attack:.003});chime(t+.03,up(long[min(15,max(0,n|0))]+12),.35,.05*g)},
    'climb-rung'(t,g,{n=0}){const k=up(scale[min(7,max(0,n|0))]);tone(t,k,.16,.10*g,{type:'triangle',attack:.004});tone(t,170,.05,.13*g,{to:110,attack:.003})},
    // The longer she goes on, the higher it rings.
    'climb-grab'(t,g,{n=0,hit=1}){const k=up(long[min(15,max(0,n|0))]+7);chime(t,k,hit>1?.55:.3,.09*g);tone(t,210,.05,.12*g,{to:140,attack:.003});if(hit>1)chime(t+.07,k*1.5,.4,.05*g)},
    'climb-slip'(t,g){puff(t,1700,.2,.13*g,{to:500,q:1.8,attack:.01});spring(t+.04,480,250,.6,.13*g,{fast:17,slow:7,deep:.25})},
    'climb-swat'(t,g){for(let i=0;i<3;i++)puff(t+i*.09,1200-160*i,.06,.13*g,{to:600,q:1.4,attack:.004})},
    'climb-hello'(t,g){tone(t,up(12),.14,.08*g,{type:'triangle',attack:.01});tone(t+.16,up(7),.26,.09*g,{type:'triangle',attack:.01})},
    'climb-snap'(t,g){tone(t+.3,900,.03,.13*g,{to:420,attack:.002});tone(t+.36,700,.03,.09*g,{to:330,attack:.002})},
    'climb-pop'(t,g){tone(t,300,.09,.20*g,{to:920,attack:.004});puff(t,900,.05,.12*g,{q:1.5,attack:.003})},
    'climb-claws'(t,g){for(let i=0;i<8;i++)puff(t+i*.075,2100+130*i,.03,(.10-.005*i)*g,{q:2.4,attack:.003})}
  }
};

// ---- Pictures
const red='#ef5148',teal='#19b5c4',pink='#ff8fb4',skin='#ffdcc3',hair='#94724d',aqua='#3fc3cf',grey='#aeb0bb',orange='#f0a04b';
const pipe=(d,w=3.6)=>line(d,w+3.4)+line(d,w,red),post=d=>line(d,7)+line(d,3.8,grey);
const top=pipe('M4 13H60'),bars=[12,24,36,48].map(x=>`<circle cx="${x+2}" cy="13" r="4.200" fill="${red}"/>`).join('');
const arm=d=>line(d,6.8)+line(d,3.8,skin);
const kitty=shape('M-12 8C-14-3-11-9-11-16L-4-11H4L11-16C11-9 14-3 12 8 8 13-8 13-12 8Z',orange)+line('M-5-2V0M5-2V0',3)+shape('M-2.500 3H2.500L0 6Z','#e8717a','stroke-width="1.6"')+line('M-15 3H-9M15 3H9',1.8);
const clog=shape('M-20 9C-21 2-17-3-13-3-9 5-4 2-1-6 4-13 19-8 21 5L20 11H-19Z',aqua)+line('M-19 10H20',4,'#2593a3')+line('M-16-2C-18-12-6-14 0-7',3.6,'#cf95d6')+'<g fill="#187b8b" stroke="none"><circle cx="7" cy="-3" r="1.700"/><circle cx="13" cy="-1" r="1.700"/><circle cx="9" cy="2" r="1.700"/></g>';
const hanging=pipe('M4 20H60')+arm('M22 60V26')+shape('M14 12H30Q33 20 30 29H14Q11 20 14 12Z',skin)+line('M18 13V27M22 13V28M26 13V27',2)+line('M38 50Q50 46 50 32M42 38 50 30 58 38',4.200,teal),
  upside=top+line('M27 32 25 14 34 11M37 32 39 14 47 12',5.600,'#6fc3b4')+shape('M23 30H41L39 45H25Z',pink)+arm('M25 43 15 54M39 43 49 54')+`<g transform="translate(32 49) rotate(180) scale(.92)">${shape('M-12 0C-13 10-12 20-6 22L6 22C12 20 13 10 12 0Z',hair)}${face()}</g>`;
export const climbIcons=
  // Hand over hand below the bars.
  icon('climb-across',top+bars+arm('M25 34 26 14M38 34 38 14')+shape('M23 33H41L43 50H21Z',pink)+line('M27 51 21 60M37 51 40 61',5.400,'#6fc3b4')+at(32,29,.92,face())+line('M17 40H4M10 34 4 40 10 46',3.800,teal))+
  icon('climb-up',post('M16 5V61')+post('M48 5V61')+pipe('M16 16H48')+pipe('M16 31H48')+pipe('M16 46H48')+line('M32 58V9M22 19 32 8 42 19',7.500)+line('M32 58V9M22 19 32 8 42 19',4,teal))+
  // One hand on the bar, the other one on the way.
  icon('climb-hand',hanging)+
  icon('antic-climb-hand',hanging).replace('-icon"','"')+
  // Head down, hair down. The pink button asks for its picture under another name.
  icon('climb-bat',upside)+icon('antic-climb-bat',upside).replace('-icon"','"')+
  icon('climb-hello',at(24,27,1.5,`<g transform="rotate(180)">${face()}</g>`)+arm('M44 58 48 36')+shape('M40 36C38 28 40 20 43 20L45 28 46 16 50 16 50 28 54 19 57 21 55 34 53 40H42Z',skin)+line('M58 12 62 8M60 22H64',3,teal))+
  icon('climb-jump',pipe('M8 9H56')+line('M32 17V44M21 34 32 46 43 34',8)+line('M32 17V44M21 34 32 46 43 34',4.400,teal)+line('M10 58H54',4.500))+
  icon('climb-shoe',at(33,30,1.34,clog)+line('M8 50Q32 63 56 50',3.600,teal)+line('M8 50 9 58M8 50 16 50',3.600,teal))+
  icon('climb-call',at(22,36,1.05,shape('M-14 4C-18-6-13-16 0-16S18-6 14 4C14 13 8 17 0 17S-14 13-14 4Z','#b5754a')+shape('M-14-6C-21-4-20 9-15 12-12 8-11-2-14-6ZM14-6C21-4 20 9 15 12 12 8 11-2 14-6Z','#94563a')+line('M-5-3V-1M5-3V-1',3)+shape('M-3.500 4H3.500L0 8Z','#5f3a30')+shape('M-4 10H4Q3 16 0 16T-4 10Z','#e8717a','stroke-width="1.8"'))+line('M44 26Q50 32 44 38M50 20Q60 32 50 44',3.800,teal))+
  icon('climb-lick',at(32,30,1.5,face('shut'))+shape('M44 34C52 34 60 40 60 47S50 54 47 48 40 38 44 34Z','#ff7d8c'))+
  icon('climb-post',post('M50 4V61')+at(27,37,1.18,kitty)+line('M27 18V4M20 10 27 3 34 10',4.200,teal))+
  icon('climb-top',pipe('M3 51H61',4)+at(32,31,1.24,kitty)+line('M10 12 5 18M54 12 59 18',3.400,teal))+
  // Lean over there: he himself and a big arrow.
  icon('climb-left',pipe('M10 56H54',4)+`<g transform="rotate(-24 32 52)">${at(35,37,1.05,kitty)}</g>`+line('M22 9Q9 13 7 27M1 20 7 28 14 21',8)+line('M22 9Q9 13 7 27M1 20 7 28 14 21',4.200,teal))+
  icon('climb-right',pipe('M10 56H54',4)+`<g transform="rotate(24 32 52)">${at(29,37,1.05,kitty)}</g>`+line('M42 9Q55 13 57 27M50 21 57 28 63 20',8)+line('M42 9Q55 13 57 27M50 21 57 28 63 20',4.200,teal))+
  // The finger of the first time.
  icon('climb-finger',shape('M27 60C19 52 14 44 12 38 14 33 19 34 23 40L24 13C24 7 32 7 32 13L33 29C41 27 53 31 53 38 53 47 50 54 47 60Z','#ffe3cd'))+
  icon('climb-swat',pipe('M4 12H60')+shape('M22 62C18 46 20 32 32 30S48 46 44 62Z',orange)+`<g stroke-width="2.400"><ellipse cx="32" cy="43" rx="6" ry="5" fill="${pink}"/><circle cx="24.500" cy="35" r="2.800" fill="${pink}"/><circle cx="32" cy="32" r="2.800" fill="${pink}"/><circle cx="39.500" cy="35" r="2.800" fill="${pink}"/></g>`+line('M12 34 7 26M52 34 57 26',3.400,teal));
