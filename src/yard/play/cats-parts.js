import * as T from 'three';
import {ball,box,cyl,bake} from '../../kit.js';
import {heightAt} from '../terrain.js';
import {snowAt} from '../ground.js';
import {floorY} from '../layout.js';
import {table,wall,pieces,most,lying,hops} from './cats.js';

// What one sees and hears of the two tempers, see cats.js: the table with the sausages, the little wall of
// snowmen or pots and how it flies apart, the string behind Ryzhik, and what Lili sees when she has the watch.
// Far away nothing of it is drawn; near it is three draw calls, four while she watches.
const {PI,sin,cos,abs,min,max,hypot,random,exp,sqrt}=Math;
const clamp=x=>x<0?0:x>1?1:x,smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
const pots=[0xff7f6b,0x4cc0b0,0xffc53d,0x7f9cf0,0xf58fb8,0x7ccf6a],link=.20,g0=9.8;
export function catsParts({season,models}){
  const winter=season==='winter',root=new T.Group();root.name='Cats';
  const high=(x,z)=>floorY+heightAt(x,z)+(winter?snowAt(x,z):0),
    // One material for each kind of mesh: shared, three would look its shader up anew at every one of them in every frame.
    paint=new T.MeshLambertMaterial({vertexColors:true}),paintSix=new T.MeshLambertMaterial({vertexColors:true}),paintMeat=new T.MeshLambertMaterial({vertexColors:true});
  // ---- The table: a round board on three legs, a cloth and a plate.
  const desk=new T.Group(),h=table.h;
  for(let i=0;i<3;i++){const a=i*PI*2/3+.4;cyl(desk,0xa8713f,sin(a)*.26,h/2-.02,cos(a)*.26,.032,.04,h,8)}
  cyl(desk,0xc98d52,0,h-.02,0,table.r,table.r,.045,22);cyl(desk,0xf6f1e6,0,h+.006,0,table.r-.05,table.r-.05,.012,22);
  for(let i=0;i<8;i++)cyl(desk,0xe5594f,sin(i*PI/4)*(table.r-.09),h+.013,cos(i*PI/4)*(table.r-.09),.032,.032,.01,6);
  cyl(desk,0xffffff,0,h+.026,0,.245,.17,.028,16);cyl(desk,0x86c9e8,0,h+.0405,0,.21,.21,.002,16);cyl(desk,0xffffff,0,h+.042,0,.185,.185,.003,16);
  const board=bake(desk,paint);board.position.set(table.x,high(table.x,table.z),table.z);root.add(board);
  // ---- One of the six. In summer each has a colour of its own.
  const one=new T.Group();
  if(winter){ball(one,0xffffff,0,.100,0,.118,.106,.118);ball(one,0xffffff,0,.230,0,.080,.074,.080);cyl(one,0xff8a2b,0,.232,.10,.003,.016,.075,7).rotation.x=PI/2;for(const s of [-1,1])box(one,0x3a3540,s*.030,.256,.070,.018,.022,.014);cyl(one,0xe5594f,0,.170,0,.066,.072,.030,12);box(one,0xe5594f,.052,.140,.088,.030,.060,.016);for(let i=0;i<2;i++)box(one,0x3a3540,0,.080+i*.045,.116-.007*i,.018,.018,.012)}
  else{cyl(one,0xffffff,0,.105,0,.130,.112,.20,16);cyl(one,0xe9e9ee,0,.211,0,.138,.138,.014,16);cyl(one,0xffffff,0,.232,0,.03,.118,.032,16);ball(one,0x5a5560,0,.264,0,.024,.020,.024);for(const s of [-1,1])ball(one,0x5a5560,s*.146,.155,0,.030,.016,.028)}
  const shape=bake(one,paint).geometry,six=new T.InstancedMesh(shape,paintSix,6);six.name='CatsWall';six.frustumCulled=false;six.castShadow=false;root.add(six);
  // Struck, one of them flies a few metres; a stolen sausage may be anywhere, see update().
  six.userData.spots=[wall.x-4,wall.x+4,0,4,wall.z-4,wall.z+4];const plate=[table.x-.7,table.x+.7,0,2,table.z-.7,table.z+.7];
  const tint=new T.Color();for(let i=0;i<6;i++)six.setColorAt(i,tint.set(winter?0xffffff:pots[i]));
  // ---- Sausages, and between them a bit of string.
  const meat=new T.CapsuleGeometry(.034,.082,2,8),col=[],c1=new T.Color(0xc9573a),c2=new T.Color(0x9a3b26);
  for(let i=0;i<meat.attributes.position.count;i++){const c=abs(meat.attributes.position.getY(i))>.066?c2:c1;col.push(c.r,c.g,c.b)}
  meat.setAttribute('color',new T.Float32BufferAttribute(col,3));
  const string=new T.InstancedMesh(meat,paintMeat,most);string.name='Sausages';string.frustumCulled=false;root.add(string);
  // ---- What Lili sees: a fan on the ground.
  const fanG=new T.CircleGeometry(4.6,18,PI/2-.52,1.04);fanG.rotateX(-PI/2);fanG.rotateY(PI);
  const fan=new T.Mesh(fanG,new T.MeshBasicMaterial({color:0xffb02e,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));fan.renderOrder=4;fan.visible=false;root.add(fan);

  const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),S=new T.Vector3(1,1,1),zero=new T.Matrix4().makeScale(0,0,0),dir=new T.Vector3(),up=new T.Vector3(0,1,0),v=new T.Vector3();
  const rope=[];for(let i=0;i<=most;i++)rope.push(new T.Vector3());let roped=false,later=[],told={},glow=0;
  const base=high(wall.x,wall.z),rnd=(i,k)=>{const q=sin(i*12.9898+k*78.233)*43758.5453;return q-Math.floor(q)};
  // Where number i is, `t` seconds after somebody has come along.
  function flying(i,q){
    const p=pieces[i],r=rnd(i,1),v0=q.v*(.42+.34*r),side=(p.s||(r-.5)*.4)*2.2+(rnd(i,2)-.5)*.9,vx=sin(q.h)*v0+cos(q.h)*side,vz=cos(q.h)*v0-sin(q.h)*side,vy=1.5+.9*p.row+1.3*rnd(i,3),t=q.t;
    const t1=(vy+sqrt(vy*vy+2*g0*p.y))/g0,v2=.36*(g0*t1-vy),t2=2*v2/g0,y=t<t1?p.y+vy*t-g0*t*t/2:t<t1+t2?v2*(t-t1)-g0*(t-t1)*(t-t1)/2:0,far=(1-exp(-1.7*t))/1.7;
    const a=(PI/2+PI*(1+Math.floor(rnd(i,4)*2))+0)*(1-exp(-2.6*t)),lie=smooth((t-t1)/.4)*.10,from=lying+i*hops,u=clamp((t-from)/(hops*1.15));
    const x=p.x+vx*far,z=p.z+vz*far,e=smooth(u);
    P.set(mix(x,p.x,e),mix(max(0,y)+lie,p.y,e)+.45*sin(PI*u)+(u<1&&u>0?0:0),mix(z,p.z,e));
    E.set(cos(q.h)*a*(1-e),r*3*(1-e),-sin(q.h)*a*(1-e));S.set(1,1,1);if(u>=1){const w=t-from-hops*1.15,b=w<.3?.16*sin(w*21)*exp(-w*9):0;S.set(1+b,1-b,1+b)}
  }
  const nose=(h,out)=>{const m=h==='red'?models.red&&models.red():models[h];if(!m||!m.points||!m.points.nose)return false;out.setFromMatrixPosition(m.points.nose.matrixWorld);return true};
  function sausage(i,a,b,fat=1){P.addVectors(a,b).multiplyScalar(.5);dir.subVectors(b,a);const l=dir.length()||1;Q.setFromUnitVectors(up,dir.multiplyScalar(1/l));S.set(fat,fat,fat);string.setMatrixAt(i,M.compose(P,Q,S))}
  function meatOf(T_,dt,cat){
    const r=T_.run,s=T_.snack;let n=0;
    if(r&&r.left&&nose(r.h,v)){
      // Behind him it hops over the ground, link by link.
      v.y-=.03;if(!roped){roped=true;for(let i=0;i<=most;i++)rope[i].copy(v).y-=.02*i}
      rope[0].copy(v);
      for(let i=1;i<=r.left;i++){const q=rope[i],o=rope[i-1];q.y-=1.5*dt;dir.subVectors(q,o);const l=dir.length();if(l>link||l<link*.8)q.copy(o).addScaledVector(l>1e-4?dir.multiplyScalar(1/l):dir.set(0,-1,0),link);
        // Round his side, not through him.
        if(cat){const s=sin(cat.heading),c=cos(cat.heading),x=q.x-cat.x,z=q.z-cat.z,f=x*s+z*c,w=x*c-z*s;if(f>-.34&&f<.30&&abs(w)<.17){const k=(w<0?-.17:.17)-w;q.x+=c*k;q.z-=s*k}}
        q.y=max(q.y,high(q.x,q.z)+.045);sausage(n++,o,q,1.3)}
    }else roped=false;
    if(s&&s.by&&nose(s.h,rope[0])&&nose(s.by,rope[1])){
      // From both ends towards the middle.
      const a=v.copy(rope[0]),b=rope[1].clone(),d=a.distanceTo(b),left=max(0,(d-.05)*(1-smooth((s.t-.3)/1.75))),mid=a.clone().add(b).multiplyScalar(.5),k=min(s.n,Math.ceil(left/.125));dir.subVectors(b,a).normalize();const w=dir.clone();
      for(let i=0;i<k&&n<most;i++){const u0=i/k-.5,u1=(i+1)/k-.5,sag=q=>-.10*(1-4*q*q);const p0=mid.clone().addScaledVector(w,u0*left),p1=mid.clone().addScaledVector(w,u1*left);p0.y+=sag(u0)*left*2;p1.y+=sag(u1)*left*2;sausage(n++,p0,p1)}
    }else if(s&&!s.by&&s.t<1.55&&nose(s.h,v)){const x=cos(v.x)*0;rope[0].set(v.x-.06+x,v.y-.05,v.z);rope[1].set(v.x+.06,v.y-.03,v.z);sausage(n++,rope[0],rope[1])}
    const y=high(table.x,table.z)+h+.078;
    for(let i=0;i<T_.left&&n<most;i++){const a=(i-(T_.left-1)/2)*.074,l=sqrt(max(.004,.030-a*a*1.1))*.5;rope[0].set(table.x+a-.02,y+(i%2)*.004,table.z-l);rope[1].set(table.x+a+.02,y,table.z+l);sausage(n++,rope[0],rope[1])}
    for(let i=n;i<most;i++)string.setMatrixAt(i,zero);string.instanceMatrix.needsUpdate=true;string.visible=n>0
  }
  let was='';
  function update(dt,t,game,walk,camera){
    if(!game||!game.T)return;const T_=game.T;
    const p=camera.position,far=hypot(p.x-table.x,p.z-table.z)>24;
    for(let i=later.length;i--;)if((later[i].t-=dt)<=0)later.splice(i,1)[0].go();
    board.visible=six.visible=!far;string.userData.spots=T_.run||T_.snack?null:plate;
    if(far&&!T_.run&&!T_.snack)string.visible=false;else meatOf(T_,dt,T_.run&&(walk.skin===T_.run.h||walk.skin!=='red'&&T_.run.h==='cat'?walk.cat:walk.mate));
    if(!far){
      // They are only laid anew while they move.
      const key=T_.hit?'':'up'+(game.top()?1:0);
      if(key!==was||!key||key==='up1'){was=key;
        for(let i=0;i<6;i++){const q=pieces[i];if(T_.hit&&T_.hit.down[i])flying(i,T_.hit);else{const w=T_.hit&&T_.hit.t<.6?.07*sin(T_.hit.t*30)*(1-T_.hit.t/.6):key==='up1'?.02*sin(t*5+i):0;P.set(q.x,q.y,q.z);E.set(0,0,w);S.set(1,1,1)}P.y+=base;six.setMatrixAt(i,M.compose(P,Q.setFromEuler(E),S))}
        six.instanceMatrix.needsUpdate=true}
    }
    const G=T_.guard,want=!G||walk.who!=='cat'?0:G.mode==='look'||G.mode==='seen'?.42:G.mode==='turn'?.14+.12*sin(t*22):0;glow+=(want-glow)*(1-exp(-dt*12));
    fan.visible=glow>.01;if(fan.visible){const d=walk.dog;fan.material.opacity=glow;fan.material.color.set(G&&G.mode==='seen'?0xff6a4d:0xffb02e);fan.position.set(d.x,high(d.x,d.z)+.03,d.z);fan.rotation.y=d.heading}
  }
  const once=(k,id,text,s,times=2)=>{told[id]=(told[id]||0)+1;if(told[id]<=times)k.say(text,s)};
  const cloud=(k,d,n=1)=>{k.burst('puffs',d.x,(d.y||0)+.2,d.z,n);if(k.winter)k.burst('snow',d.x,(d.y||0)+.15,d.z,.5*n)};
  function event(what,d,k){
    const near=k.loud?k.loud(d)>.25:true;
    if(what==='puff'){k.play('cats-puff',d,.8);cloud(k,d,1.1)}
    else if(what==='fade'){if(d.own){k.play('cats-puff',d,.35);once(k,'fade','Тс-с! Тебя не видно!',1.8)}}
    else if(what==='zoom'){k.play('swoop',d,.35);k.burst('puffs',d.x,.08,d.z,.8)}
    else if(what==='kick'){k.play('boing',d,.6);k.play('cats-puff',d,.5);k.burst(k.winter?'snow':'puffs',d.x,d.y+.1,d.z,.8)}
    else if(what==='ninja'){k.play('cats-gong',d,.8);k.burst('stars',d.x,.5,d.z,.9);if(d.own)once(k,'ninja','Ниндзя!',1.2,3)}
    else if(what==='top'){k.play('cats-gong',d,.7);k.burst('stars',d.x,d.y+.4,d.z,.5)}
    else if(what==='flop'){k.play('swoop',d,.8)}
    else if(what==='slide'){k.burst(k.winter?'snow':'puffs',d.x,.08,d.z,.3+.1*d.v);k.play(k.winter?'crunch':'grass',d,.4)}
    else if(what==='yelp'){k.play(d.who==='girl'?'giggle':'boing',d,.7,{voice:0})}
    else if(what==='bonk'){k.play('plop',d,.9);k.play('boing',d,.6);k.burst('stars',d.x,.5,d.z,1)}
    else if(what==='hit'){k.play(k.winter?'cats-flump':'cats-clatter',d,1);k.burst(k.winter?'snow':'puffs',d.x,.35,d.z,.6+.2*d.n);k.burst('stars',d.x,.8,d.z,.15*d.n);if(d.own)k.say(d.n>5?'БУМ! Все шесть!':d.n>1?'Бум! Сбил '+d.n+'!':'Бум! Одного!',1.6)}
    else if(what==='grab'){k.play('cats-clatter',d,.7);k.play('swoop',d,.7);cloud(k,{x:table.x,y:.3,z:table.z},.7);if(near)k.say(d.own?'Удирай!':'Мои сосиски!',1.4)}
    else if(what==='tug'){k.play('boing',d,.7);if(d.you)k.say('Он дёрнул за хвост! Лови!',1.7)}
    else if(what==='gulp'){k.play('cats-chomp',d,.9)}
    else if(what==='float'){k.play('cats-gong',d,.6)}
    else if(what==='win'){if(d.ate)later.push({t:1.05,go(){k.play('cats-burp',d,1);k.burst('puffs',d.x,.45,d.z,.6);if(near)k.say('Ик! Ой...',1.3)}});else if(d.own)k.say('Не догнала!',1.4)}
    else if(what==='caught'){k.play('slurp',d,.8);k.burst('stars',d.x,.5,d.z,.6);if(near)k.say(d.left&&d.by!=='girl'?'Поймала! Делись!':'Поймала!',1.6)}
    else if(what==='kiss'){k.play('smack',d,.9);k.hearts(d.x,.55,d.z)}
    else if(what==='woof')k.woof();
    else if(what==='turn')k.play('hunt-hm',d,.5);
    else if(what==='spotted'){k.play('hunt-whistle',d,.8);once(k,'spotted','Я? Я просто умываюсь!',1.9,3)}
    else if(what==='boo'){k.play('cats-boo',d,1);if(near)k.say('Бу!',1)}
    else if(what==='mrr'){k.play('purr',d,.6);k.hearts(d.x,.5,d.z);if(d.you)k.say('Винтер зовёт тебя!',1.8)}
    else if(what==='heart'){k.hearts(d.x,d.y||.6,d.z)}
    else if(what==='refill'){k.play('plop',d,.4);k.burst('puffs',d.x,.35,d.z,.7)}
  }
  return {root,update,event,clear(){later.length=0;fan.visible=false;roped=false},dispose(){for(const m of [board,six,string,fan])m.geometry.dispose();for(const m of [paint,paintSix,paintMeat])m.dispose();fan.material.dispose()}}
}

// ---- Sounds, cooked in the kitchen of yard-sounds.js
export const catsGaps={'cats-puff':.2,'cats-gong':.4,'cats-clatter':.5,'cats-flump':.5,'cats-chomp':.2,'cats-burp':1,'cats-boo':.6};
const some=(a,b)=>a+random()*(b-a);
export const catsRecipes=({tone,puff,throat,chime})=>({
  'cats-puff'(t,g){puff(t,420,.26,.3*g,{to:1900,q:.7,attack:.03});puff(t+.08,2600,.2,.1*g,{to:900,attack:.04})},
  // Somebody has done something very elegant.
  'cats-gong'(t,g){chime(t,784,.7,.13*g);chime(t+.09,1175,.9,.10*g)},
  // Six pots on a stone floor.
  'cats-clatter'(t,g){for(let i=0;i<9;i++){const at=t+i*.055+some(0,.03)+(i>5?.2:0),f=some(620,1900);tone(at,f,.12,.12*g*(1-i*.07),{to:f*.96,type:'triangle',attack:.002});puff(at,f*1.7,.04,.16*g*(1-i*.07),{attack:.002})}},
  'cats-flump'(t,g){for(let i=0;i<6;i++){const at=t+i*.075+some(0,.02);puff(at,some(260,420),.16,.4*g*(1-i*.1),{to:140,attack:.006});puff(at,2400,.08,.08*g,{to:1200,attack:.01})}},
  'cats-chomp'(t,g){for(let i=0;i<2;i++){puff(t+i*.11,1100,.05,.3*g,{to:500,attack:.004});tone(t+i*.11,210,.05,.14*g,{to:150,type:'triangle',attack:.004})}tone(t+.27,330,.12,.16*g,{to:170,attack:.02})},
  'cats-burp'(t,g){throat(t,.42,.34*g,{type:'sawtooth',pitch:[[0,130],[.4,170],[1,92]],mouth:[[0,420],[.5,760],[1,380]],rough:.7,hold:.6,attack:.03,q:1.2,top:1500})},
  // Not loud, but all of a sudden.
  'cats-boo'(t,g){throat(t,.4,.3*g,{type:'triangle',pitch:[[0,360],[.25,520],[1,300]],mouth:[[0,460],[.3,900],[1,420]],rough:.15,hold:.5,attack:.015,q:1.2,top:2200});puff(t,900,.2,.12*g,{to:300,attack:.01})}
});

// ---- Pictures, drawn like those in antic-icons.js: one big shape first, a story second
const ink='#5f3a30',milk='#f3e4cf',mask='#8b7b77',ginger='#f2a450',rust='#cf7430',teal='#57bdb2',meatC='#d0603f',night='#3f4668',snow='#ffffff';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const path=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`,flat=(d,fill)=>path(d,fill,'stroke="none"'),line=(d,w=3,c=ink)=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}"/>`;
const oval=(x,y,rx,ry,fill,more='stroke="none"')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`,put=(x,y,k,body,a=0)=>`<g transform="translate(${x} ${y})${a?` rotate(${a})`:''} scale(${k})" stroke-width="${Math.round(28/k)/10}">${body}</g>`;
const head='M-22 0Q-27-13-25-27-13-25-8-17 0-19 8-17 13-25 25-27 27-13 22 0C32 33-32 33-22 0Z',ears='M-21-21-14-15-19-9ZM21-21 14-15 19-9Z',nose_=flat('M-5 8H5L0 14Z','#493639');
const tom=(x,y,k,eyes,a)=>put(x,y,k,path(head,milk)+flat(ears+'M-17 3Q-12-9 0-8 12-9 17 3 18 14 0 18-18 14-17 3Z',mask)+eyes+nose_,a),red=(x,y,k,eyes,a)=>put(x,y,k,path(head,ginger)+flat(ears,rust)+line('M-4-15V-8M4-15V-8',3,rust)+oval(0,13,11,7,'#fff2df')+eyes+nose_,a);
const wide='<g fill="#83def9" stroke-width="2.6"><circle cx="-10" cy="0" r="8"/><circle cx="10" cy="0" r="8"/></g>'+oval(-9,0,3.4,4.6,'#342630')+oval(11,0,3.4,4.6,'#342630'),glad='<path d="M-15 2Q-10-5-5 2M5 2Q10-5 15 2" fill="none"/>',sly='<g fill="#fff" stroke-width="2.6"><path d="M-18-4 -3 1Q-8 9-14 6ZM18-4 3 1Q8 9 14 6Z"/></g>'+oval(-9,2,2.4,2.6,'#342630')+oval(9,2,2.4,2.6,'#342630');
const wurst=(x,y,k,a=0)=>put(x,y,k,path('M-17-6C-24-6-24 8-15 9-6 11 6 11 15 9 24 8 24-6 17-6 8-3-8-3-17-6Z',meatC)+line('M-8 1Q0 4 8 1',2.4,'#f3a184'),a);
const mini=(x,y,k,a=0)=>put(x,y,k,`<circle cx="0" cy="8" r="10" fill="${snow}"/><circle cx="0" cy="-6" r="7" fill="${snow}"/>`+oval(-2.6,-7,1.3,1.5,ink)+oval(2.6,-7,1.3,1.5,ink)+flat('M0-5 7-3 0-2Z','#ff8a2b'),a);
export const catsIcons=[
  icon('cats-sausage',line('M12 22Q20 34 33 30T53 44',4)+wurst(17,20,.78,38)+wurst(33,34,.78,-8)+wurst(49,47,.78,42)),
  icon('cats-boo',line('M5 20 11 24M4 34H11M59 20 53 24M60 34H53M32 3V9',3.4,'#ffb52e')+tom(32,33,.92,wide)+path('M13 60V49Q13 43 19 43T25 49V60ZM39 60V49Q39 43 45 43T51 49V60Z',milk)+line('M17 48V52M21 48V52M43 48V52M47 48V52',2.2)),
  icon('cats-flop',path('M24 40Q42 28 58 38 64 46 54 52H20Z',ginger)+line('M56 40Q64 30 58 20',7)+line('M56 40Q64 30 58 20',3.4,ginger)+path('M8 52H22Q26 46 20 44H8Q3 48 8 52Z',ginger)+red(24,32,.66,glad)+line('M3 58H14M20 59H38M44 58H60',3.4,teal)+line('M40 24H50M42 16H49',3,teal)),
  icon('cats-wall',path('M3 3H17V61H3Z','#e0a37c')+line('M3 18H17M3 33H17M3 48H17M10 3V18M10 33V48',2.4)+line('M20 52Q30 42 24 30 20 20 32 14',3.6,'#ffb52e')+tom(43,27,.70,sly)+path('M30 44Q43 36 56 44L54 56Q43 62 32 56Z',milk)),
  icon('cats-shadow',path('M4 32C4 14 16 4 32 4S60 14 60 32 48 60 32 60 4 50 4 32Z',night)+put(32,35,.92,flat(head,'#2c3150')+sly)+`<circle cx="50" cy="15" r="5" fill="#ffe9a8" stroke="none"/>`),
  icon('cats-thief',red(27,25,.84,sly)+line('M27 41Q40 46 47 38',3.4)+wurst(24,45,.62,6)+wurst(43,48,.62,-20)+wurst(55,36,.55,-70)+line('M4 56H14M8 62H22',3,teal)),
  icon('cats-strike',mini(12,20,.9,-28)+mini(50,14,.9,32)+mini(32,10,.8,8)+line('M20 34 14 38M44 32 51 36M32 24V29',3.4,'#ffb52e')+red(32,46,.72,glad))
].join('');
