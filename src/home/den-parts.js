import * as T from 'three';
import {group,ball,box,torus,rod,cyl,texture} from '../kit.js';
import {origin,heroes,lamps,corner} from './den.js';
import {sew,batch,makeFriend,wrap} from './den-cloth.js';
export {denIcons} from './den-icons.js';
export const denGaps={},denRecipes=()=>({});
const {sin,cos,PI,min,max,abs}=Math;
const mix=(a,b,k)=>a+(b-a)*k;
const css=`
#hud.den-on>*:not(.ask):not(#den-hint):not(#play-pads):not(#yard-act):not(#play-medal):not(#play-awards):not(#stats):not(#score){visibility:hidden!important}
#hud.den-on #score>*:not(#pause){visibility:hidden!important}
#hud.den-on~#stick,#hud.den-on #stick{display:none!important}
#hud.den-on.padding #yard-act{left:14px!important;right:auto!important;bottom:5%!important;top:auto!important;min-height:46px;height:calc(.96 * var(--b));min-width:46px;padding:0 .66em;font-size:calc(var(--b)*.34)}
#hud.den-on #yard-act svg{height:1.5em;width:1.5em}
#hud.den-on #play-pads{bottom:5%;bottom:max(4%,env(safe-area-inset-bottom))}
#hud.den-on #play-pads button{animation:none!important;width:calc(1.28*var(--b));height:calc(1.28*var(--b));min-width:52px;min-height:52px;margin:0 calc(.17*var(--b));border:3px solid #fff5d1;box-shadow:0 4px #976067,0 7px 12px #4e204566}
#hud.den-on #play-pads button.lit{box-shadow:0 0 0 5px #ffc642,0 4px 0 5px #d77744,0 7px 18px #ffcb4e82}
#hud.den-on #play-pads button.down{transform:translateY(4px)}
#den-hint{position:absolute;left:50%;top:calc(var(--y) + 16px);transform:translateX(-50%);background:#482943da;border:2px solid #fff5dbcf;border-radius:50px;padding:8px 18px;color:#fff7dd;font-weight:bold;font-size:calc(.34 * var(--b));line-height:1.2;pointer-events:none;text-align:center;max-width:60%;white-space:nowrap}
#hud.den-on #play-medal{top:calc(var(--y) + 5px);padding:4px 14px 4px 6px;border-radius:40px}
#hud.den-on #play-medal .coin{width:48px;height:48px}
#hud.den-on #play-medal small{display:none}
#hud.den-on #play-medal b{font-size:18px}
#hud.den-on #play-medal:not([hidden])~#den-hint{display:none}
#hud.den-on #crew-tags{display:none!important}
#den-hint[hidden]{display:none}
@media(max-width:640px){#hud.den-on.padding #yard-act{font-size:0;width:48px;height:48px;min-width:48px;justify-content:center}#hud.den-on #yard-act svg{width:33px;height:33px;margin:0}#den-hint{font-size:16px;padding:7px 9px;top:calc(var(--y) + 72px);white-space:normal;max-width:92%;width:max-content}}
@media(max-width:370px){#hud.den-on.padding #yard-act{top:calc(var(--y) + 63px)!important;bottom:auto!important;left:10px!important}#den-hint{top:calc(var(--y) + 125px)}}
@media(max-height:450px) and (orientation:landscape){#hud.den-on #play-pads{bottom:12px}#hud.den-on #play-pads button{width:50px;height:50px}#den-hint{top:calc(var(--y) + 7px);font-size:14px;padding:6px 10px}}
`;
function sprite(g,map,size,tint=0xffffff){
  const s=new T.Sprite(new T.SpriteMaterial({transparent:true,color:tint,map,depthWrite:false}));
  g.add(s);s.scale.setScalar(size);s.renderOrder=63;return s
}
function spark(root,bright){
  const glow=texture(128,128,c=>{
    const a=c.createRadialGradient(64,64,1,64,64,64);
    a.addColorStop(0,'#fffde8');a.addColorStop(.18,'#fff3afc9');a.addColorStop(.47,'#ffca6382');a.addColorStop(1,'#ffa33500');
    c.fillStyle=a;c.fillRect(0,0,128,128)
  });
  const star=new T.Shape();
  for(let i=0;i<=10;i++){
    const t=i*Math.PI/5,k=i%2?.048:.088;
    if(i)star.lineTo(k*sin(t),k*cos(t));else star.moveTo(0,k)
  }
  const geometry=new T.ExtrudeGeometry(star,{bevelEnabled:true,bevelSize:.006,bevelThickness:.009,bevelSegments:2,depth:.023});
  function lamp(g,tint){
    const rigid=new T.Mesh(geometry,new T.MeshBasicMaterial({color:tint,transparent:true}));rigid.renderOrder=62;g.add(rigid);return rigid
  }
  const garland=group(root);
  const line=group(garland),dots=[];
  let last=[-.91,1.16,.37];
  const bulbs=lamps.map(({u,y,v},i)=>{
    const a=[u,y+.083,v];rod(line,0x724148,last,a,.008);last=a;
    cyl(line,0xd68f3e,u,y+.082,v,.022,.022,.047,8);
    const p=group(garland,u,y,v),m=lamp(p,0xede4cc),halo=sprite(p,glow,.46,0xffce78);
    halo.position.z=-.04;return {p,m,halo}
  });
  rod(line,0x724148,last,[.91,1.16,.37],.008);
  for(const i of [-1,1]){
    // Little pennants on the upper seam.
    for(let n=0;n<4;n++){
      const u=i*(.116+.223*n),y=1.57-abs(u)*.46;
      const tip=new T.Shape();tip.moveTo(-.074,0);tip.lineTo(.074,0);tip.lineTo(0,-.124);tip.closePath();
      const m=new T.Mesh(new T.ShapeGeometry(tip),new T.MeshBasicMaterial({color:[0xffdf96,0x65d9c4,0xffad9a,0xffe9c7][n],side:T.DoubleSide}));
      m.position.set(u,y,.89);m.rotation.z=-i*.39;line.add(m)
    }
  }
  batch(line);
  const lantern=sprite(root,glow,.56);lantern.position.set(-.758,.23,.47);
  // Big winged lantern, pinchable and slow. The halo glows against both the
  // dark cloth and a light coat. It actually flies up to the empty socket.
  const firefly=group(root),body=group(firefly),wings=[];
  ball(body,0xffc040,0,0,0,.091,.083,.066);
  for(const i of [-1,1]){
    ball(body,0x4d3146,i*.031,.008,.061,.009,.014,.008);
    ball(body,0xff8e73,i*.054,-.013,.051,.013,.009,.007);
    rod(body,0xad6045,[i*.017,.065,.012],[i*.041,.105,.009],.0045);
    ball(body,0xffbf71,i*.041,.105,.009,.011);
    const p=group(firefly);
    ball(p,0xfffbdf,i*.094,.056,-.012,.061,.035,.013).rotation.z=i*.37;wings.push(p)
  }
  const smile=torus(body,0x653045,0,-.015,.061,.014,.004);smile.scale.y=.56;
  batch(body);body.traverse(m=>{if(m.isMesh){m.material=m.material.clone();m.material.emissive.setHex(0x200e04)}});
  const aura=sprite(firefly,glow,.59);aura.position.z=-.06;
  for(let i=0;i<9;i++){
    const p=lamp(firefly,0xfff5b2);p.scale.setScalar(.14);dots.push(p)
  }
  const pull=[0,1].map(i=>{
    const g=group(root);const a=corner(i,1);
    g.position.set(a.z-origin.z,a.y+.064,origin.x-a.x+.17);
    const m=lamp(g,0xffdd70);m.scale.setScalar(1.32);
    const ring=torus(g,0xfff1cc,0,0,0,.134,.014);ring.scale.setScalar(1.04);
    const circles=Array.from({length:6},(_,j)=>ball(g,0xffefaf,0,0,0,.018));
    const tie=group(root);
    const bulb=ball(tie,i?0x32baa9:0xff6962,0,0,0,.1,.08,.07);
    torus(tie,0xfff5ce,0,0,0,.092,.014);
    const halo=sprite(g,glow,.6);halo.position.z=-.07;
    return {g,m,tie,bulb,circles}
  });
  const start={u:0,y:.7,v:.62};
  // When everyone settles down together the five bedside lamps send a
  // shower of little stars across the lining. Nothing can be lost or won.
  const dream=group(root);
  for(let j=0;j<12;j++)lamp(dream,j%2?0xffeb9e:0xffe7de);
  return {glow,paint(t,s,my,sleep){
    dream.visible=sleep&&s.lights===5;
    if(dream.visible)dream.children.forEach((p,i)=>{
      const a=bright?(t*.16+i*.61)%1:(i*.61)%1;
      p.position.set(-.85+1.70*(i*.53%1)+.077*sin(a*9),1.01-.86*a,-.345);
      p.scale.setScalar(.33*sin(PI*a));p.rotation.z=a*4
    });
    lantern.scale.setScalar(.65+.02*sin(t*8)+.028*sin(t*5));
    garland.visible=s.open>.8;
    for(let i=0;i<5;i++){
      const b=bulbs[i],lit=i<s.lights;
      b.m.material.color.setHex(lit?0xffed8d:0x9d839c);b.halo.visible=lit;
      b.p.rotation.z=.16*sin(t*1.8+i);b.p.scale.setScalar(lit?1+.062*sin(t*3+i):.79);
      b.halo.scale.setScalar((.46+.04*sin(t*2+i))*(s.done<1.4?1+sin(s.done*PI/1.4)*.57:1))
    }
    pull.forEach(({g,m,tie,circles},i)=>{
      g.visible=tie.visible=!!my&&!(s.pins&(1<<i));
      if(!g.visible)return;
      const p=corner(i,s.pulls[i]);tie.position.set(p.z-origin.z,p.y,origin.x-p.x+.046);
      const pulse=bright?.08*sin(t*4):0;m.scale.setScalar(1.15+pulse);
      circles.forEach((z,j)=>{const a=(j+(t*1.68%1))/6;z.position.set((tie.position.x-g.position.x)*(1-a),(tie.position.y-g.position.y)*(1-a),.03);z.scale.setScalar(.008+.012*sin(PI*a))})
    });
    firefly.visible=!!my&&my.mode===2&&(s.lights<5||s.wait>0);
    if(!firefly.visible)return;
    const star=s.star;
    if(s.wait<=0)Object.assign(start,star);
    const target=s.wait>0&&s.lights?lamps[s.lights-1]:star,f=s.wait>0?1-s.wait/.72:1;
    firefly.position.set(mix(start.u,target.u,f),mix(start.y,target.y,f)+.12*sin(f*PI),mix(start.v,target.v,f));
    firefly.scale.setScalar(s.wait>0?1-.97*f:1+.04*sin(t*4));aura.scale.setScalar(.66+.05*sin(t*5));
    wings.forEach((p,i)=>p.rotation.z=(i?1:-1)*.27*sin(t*23));
    dots.forEach((p,i)=>{const a=i*2.4+t*.63,r=.15+.05*sin(i*8+t);p.position.set(sin(a)*r,cos(a)*r,.05);p.rotation.z=a;p.scale.setScalar(.11+.066*cos(t*5+i))})
  }}
}
function companion(g,h,glow){
  const nest=group(g),blanket=wrap(nest),friends=[],ray=group(g),beam=sprite(ray,glow,.64);beam.material.opacity=.36;
  const ring=torus(ray,0xffffd6,0,0,0,.12,.005);
  const torch=group(ray,-.15,-.115,.02);
  cyl(torch,0xcd556c,0,-.04,0,.035,.033,.139);
  cyl(torch,0xffd861,0,.041,0,.062,.038,.061);
  cyl(torch,0xfff1b2,0,.077,0,.05,.05,.009);torch.rotation.z=-.75;batch(torch);
  const star=sprite(nest,glow,.4);star.position.set(0,.19,.1);star.visible=false;
  return (q,b,t)=>{
    const active=!!q&&q.mode>=2&&!!b;nest.visible=ray.visible=active;if(!active)return;
    nest.position.set(b.z-origin.z,.083,origin.x-b.x);nest.rotation.y=b.heading+PI/2;
    ray.visible=q.ray>0&&q.mode===2;
    if(ray.visible){ray.position.set(q.u,q.y,.68);ray.scale.setScalar(.88*min(1,q.ray*3));ring.rotation.x=sin(t)*.1}
    blanket.visible=q.doze>.01;
    if(blanket.visible){blanket.scale.set(1,q.doze*(1+.04*sin(2.4*t)),1);blanket.position.set(0,.003,h==='girl'?.09:-.055)}
    for(let i=0;i<3;i++){
      const on=q.toy===i+1;
      if(!friends[i]&&on)friends[i]=makeFriend(nest,i);
      const f=friends[i];if(!f)continue;
      f.visible=on;if(!on)continue;
      f.position.set(h==='girl'?.048+.026*q.doze:.236,(h==='girl'?.194:0)+.016*q.doze+.11*q.pop,h==='girl'?.30:.32);
      f.scale.setScalar(h==='girl'?.89:1);
      f.rotation.z=.12*sin(t*1.8)+q.pop*.8;f.rotation.y=-.19
    }
    star.visible=q.doze>.5;star.material.opacity=q.doze*.36
  }
}
export function denParts({scene,tools,reduced,models}){
  const root=group(scene,origin.x,0,origin.z,-PI/2);
  root.name='Blanket fort';root.visible=false;
  let current=false,shade=0,hud,label,draw=null,text='';
  function setup(){
    const cloth=sew(root),glitter=spark(root,!reduced),seats={};
    return (g,t,w)=>{
      const s=g.s;
      cloth(s.pulls[0],s.pulls[1]);glitter.paint(t,s,g.mine(),!!g.mine()&&heroes.every(h=>!g.guests[h]||g.guests[h].mode===3));
      for(const h of heroes){
        if(!g.guests[h]&&!seats[h])continue;
        if(!seats[h])seats[h]=companion(root,h,glitter.glow);
        seats[h](g.guests[h],w.body(h),t)
      }
    }
  }
  function ui(on){
    if(current===on)return;current=on;
    if(!hud){
      hud=document.getElementById('hud');
      document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
      label=document.createElement('div');label.id='den-hint';hud.appendChild(label)
    }
    hud.classList.toggle('den-on',on);label.hidden=!on;text=''
  }
  function hint(g,my){
    const s=g.s;
    const next=s.pins!==3?'Тяни уголки к звёздам':my.mode===1?(my.bend>0?'Ещё разок!':s.secret?'Повтори пароль':'Придумай пароль'):my.mode===3?'Сладких снов…':s.lights===5?'Все огоньки горят!':my.t<6?'Лови светлячка!':'';
    if(next===text)return;
    label.hidden=!next;label.textContent=text=next
  }
  function dim(to){
    if(shade===to)return;shade=to;tools.dim(to,{seconds:.65,by:'den'})
  }
  return {root,
    update(dt,t,g,w,camera){
      const my=g&&g.mine();
      ui(!!my);dim(my&&my.mode===3?.49:my&&my.mode===2?.18:0);
      root.visible=!!g&&(!!my||!!g.s.pins||heroes.some(h=>g.guests[h]))&&tools.seen(origin.x,origin.z);
      if(!root.visible)return;
      // As in stage.veil(), do not let a passer-by stand in front of a
      // close lens. stage.family() resets model visibility every frame.
      if(my){
        for(const h of heroes){
          const b=w.body(h),q=g.guests[h];
          if(!b||!models[h]||h===w.me()||q&&(my.mode===1||q.mode!==1))continue;
          if(abs(b.z-origin.z)<1.25&&b.x<origin.x+.9&&b.x>camera.position.x-.35)models[h].root.visible=false
        }
      }else{
        // A guitar player on the sofa, a body crossing the rug or the
        // normal lens looking through the roof: make a clean cut-away.
        const p=w.lead();
        if(p){
          for(let i=0;i<6;i++){
            const x=mix(p.x,camera.position.x,i/6),z=mix(p.z,camera.position.z,i/6);
            if(abs(x-origin.x)<1.02&&abs(z-origin.z)<1.13){root.visible=false;return}
          }
        }
      }
      g.s.aspect=camera.aspect;
      if(my)hint(g,my);
      if(!draw)draw=setup();
      draw(g,t,w)
    },
    event(name,d,q){
      if(name==='password'){
        if(d.i===0)q.woof(.65);
        else if(d.i===1)q.meow('cat',.7);
        else{q.play('bunk-bounce',d,.8);setTimeout(()=>{if(root.visible)q.play('bunk-bounce',d,.56)},185)}
      }else if(name==='light'||name==='clip'){
        q.play('bunk-ding',d,.7);q.burst('stars',d.x,d.y,d.z,.57)
      }else if(name==='enter')q.play('friend',d,.7);
      else if(name==='roof'||name==='fold')q.play('bunk-unroll',d,.7);
      else if(name==='sleep')q.play('fluff',d,.6);
      else if(name==='wake')q.play('cinema-wake',d,.45);
      else if(name==='toy')q.play('squeak',d,.48);
      else if(name==='shine')q.play('bunk-page',d,.47)
    },
    clear(){ui(false);root.visible=false;dim(0)}
  }
}
