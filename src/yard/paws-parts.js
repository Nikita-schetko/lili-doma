import * as T from 'three';
import {firm} from '../kit.js';
import {sniffs,floorY} from './layout.js';
import {places,stride,scent} from './paws.js';
import {S,N,cell,spot,colours,paint} from './paws-art.js';
import {makeVeil} from './paws-veil.js';
import {clamp} from '../navigation.js';
import {makeBow,makeRound} from './eyeline.js';
import {snowAt} from './ground.js';
import {heightAt} from './terrain.js';

// What the nose of Lili sees, and what one hears of paws.js. Everything flat is one mesh with
// one canvas: a coloured wisp along the way to her wish that flows into her nose, curls over
// the places she has not sniffed yet, the little picture of who was here, the shoe prints of
// the girl, and the print of a rolling dog that stays for the walk. Without Lili and without
// prints nothing is drawn at all.
const {PI,sin,cos,abs,min,max,hypot,floor,exp}=Math;
const smooth=x=>{x=clamp(x,0,1);return x*x*(3-2*x)};
const spring=x=>x>=1?1:1-exp(-5.2*x)*cos(8.5*x)*(1-x);
const MAX=560,far=9.5,step=.22,most=44;

export function makePawsParts({season,lightDevice,reduced,models,shake=()=>{}}){
  const winter=season==='winter',root=new T.Group();root.name='Lili nose';
  const map=new T.CanvasTexture(firm(paint()));map.colorSpace=T.SRGBColorSpace;
  // WebGL 1 makes no smaller copies of such a picture, and a light device may have no other.
  map.generateMipmaps=!lightDevice;map.minFilter=lightDevice?T.LinearFilter:T.LinearMipmapLinearFilter;
  const g=new T.BufferGeometry(),P=new Float32Array(MAX*12),U=new Float32Array(MAX*8),C=new Uint8Array(MAX*16),I=new Uint16Array(MAX*6);
  for(let i=0;i<MAX;i++){const v=i*4;I.set([v,v+1,v+2,v+2,v+3,v],i*6)}
  const attribute=(a,n,byte)=>{const b=new T.BufferAttribute(a,n,byte);b.setUsage(T.DynamicDrawUsage);return b};
  const xyz=attribute(P,3),uvs=attribute(U,2),tint=attribute(C,4,true);
  g.setAttribute('position',xyz);g.setAttribute('uv',uvs);g.setAttribute('color',tint);g.setIndex(new T.BufferAttribute(I,1));g.setDrawRange(0,0);
  const material=new T.MeshBasicMaterial({map,vertexColors:true,transparent:true,depthWrite:false,side:T.DoubleSide,fog:false});material.forceSinglePass=true;
  const mesh=new T.Mesh(g,material);mesh.name='Lili scent';mesh.frustumCulled=false;mesh.renderOrder=4;root.add(mesh);
  const veil=typeof document==='undefined'?null:makeVeil({lightDevice,reduced});

  // ---- Corners of cut-outs
  let used=0;const box={};
  for(const name of ['wisp','curl','puff','shoe','dog','girl','spark','hers'].concat(sniffs.map(q=>q.id))){const [i,j]=spot(name),e=3/S;box[name]=[i*cell/S+e,(i+1)*cell/S-e,1-(j+1)*cell/S+e,1-j*cell/S-e]}
  const colour=hex=>new T.Color(hex),tints={};for(const k in colours)tints[k]=colour(colours[k]);
  // Pink in the grass, a stronger one on the white snow. Prints in the ground: bent blades, blue shade.
  const pink=colour(winter?0xff3f8e:0xff5fa6),rose=colour(winter?0xff6aa8:0xffb0d2),rim=colour(winter?0xffffff:0xfff0f6),white=colour(0xffffff),ground=colour(winter?0x8fb0dc:0x35702c),honey=colour(winter?0xff9d2e:0xffdc62);
  const right=new T.Vector3(1,0,0),up=new T.Vector3(0,1,0),eye=new T.Vector3(),nose=new T.Vector3();
  function corner(i,x,y,z,u,v,c,a){const p=i*3,q=i*2,k=i*4;P[p]=x;P[p+1]=y+heightAt(x,z);P[p+2]=z;U[q]=u;U[q+1]=v;C[k]=c.r*255;C[k+1]=c.g*255;C[k+2]=c.b*255;C[k+3]=clamp(a,0,1)*255}
  // Facing the lens. `foot`: stands on its lower edge, `flip` mirrors it.
  function card(name,x,y,z,w,h,c,a,lean=0,foot=false,flip=false){
    if(used>=MAX||a<.004)return;
    const b=box[name],i=used++*4,s=sin(lean),k=cos(lean),l=flip?b[1]:b[0],r=flip?b[0]:b[1];
    const put=(n,u,v,U0,V0)=>{const X=(u*k-v*s),Y=(u*s+v*k);corner(i+n,x+right.x*X+up.x*Y,y+right.y*X+up.y*Y,z+right.z*X+up.z*Y,U0,V0,c,a)};
    const lo=foot?0:-h/2,hi=foot?h:h/2;put(0,-w/2,lo,l,b[2]);put(1,w/2,lo,r,b[2]);put(2,w/2,hi,r,b[3]);put(3,-w/2,hi,l,b[3])
  }
  // Flat on the ground, its upper edge towards `a`.
  function flat(name,x,y,z,w,l,ang,c,a,flip=false){
    if(used>=MAX||a<.004)return;
    const b=box[name],i=used++*4,s=sin(ang),k=cos(ang),L=flip?b[1]:b[0],R=flip?b[0]:b[1];
    const put=(n,u,v,U0,V0)=>corner(i+n,x-k*u+s*v,y,z+s*u+k*v,U0,V0,c,a);
    put(0,-w/2,-l/2,L,b[2]);put(1,w/2,-l/2,R,b[2]);put(2,w/2,l/2,R,b[3]);put(3,-w/2,l/2,L,b[3])
  }

  // ---- The wisp: samples along the way, each one drifts to where it belongs, so a new corner
  // of the way bends it instead of tearing it.
  const X=new Float32Array(most),Z=new Float32Array(most),Y=new Float32Array(most);let count=0,shown=0,hue=new T.Color(0xffc24d);
  const corners=[],bow=makeBow(),round=makeRound(),fluff=winter?snowAt:()=>0;
  function lay(list,dt){
    // `list`: points on the ground. The first sample is at her nose.
    let x=nose.x,z=nose.z,i=0,n=0,left=0;
    const k=1-exp(-dt*7),fresh=shown<.02;
    for(;n<most;n++){
      let need=n?step:0;
      while(i<list.length){const d=hypot(list[i].x-x,list[i].z-z);if(d<need){need-=d;x=list[i].x;z=list[i].z;i++}else{if(d>1e-5){x+=(list[i].x-x)*need/d;z+=(list[i].z-z)*need/d}need=0;break}}
      if(i>=list.length&&n)break;
      if(fresh||n>=count||hypot(X[n]-x,Z[n]-z)>2.4){X[n]=x;Z[n]=z}else{X[n]+=(x-X[n])*k;Z[n]+=(z-Z[n])*k}
    }
    if(n)count=n
  }
  function ribbon(t,c,alpha,width,phase,wave,rise){
    let px=0,py=0,pz=0,sx=0,sy=0,sz=0,pa=0;const total=count;
    for(let n=0;n<total&&used<MAX;n++){
      const s=n*step,near=smooth(s/1.1),q=n?n-1:0,r=n<total-1?n+1:n;
      let tx=X[r]-X[q],tz=Z[r]-Z[q];const l=hypot(tx,tz)||1;tx/=l;tz/=l;
      // Low over the ground, up into the nose at the near end.
      const w=wave*smooth(s/.8)*(sin(s*1.45+t*1.8+phase)+.35*sin(s*3.3-t*1.3+phase*2)),low=floorY+rise+.06*sin(s*1.3+t*1.7+phase)+.05*smooth((s-2)/5);
      const x=X[n]-tz*w,z=Z[n]+tx*w,y=nose.y+(low+fluff(x,z)-nose.y)*smooth(s/.85);
      // Its flat side always looks at the lens.
      let vx=eye.x-x,vy=eye.y-y-heightAt(x,z),vz=eye.z-z;const v=hypot(vx,vy,vz)||1;vx/=v;vy/=v;vz/=v;
      let cx=-tz*vy,cy=tz*vx-tx*vz,cz=tx*vy;const m=hypot(cx,cy,cz)||1,half=width*(.35+.65*near)*(1+.22*sin(s*2.3-t*1.9+phase))*smooth((total-n-.3)/3.5)/2;
      cx=cx/m*half;cy=cy/m*half;cz=cz/m*half;
      // Right before the lens it would be a stripe of paint across the picture.
      const a=alpha*smooth(s/.25)*smooth((total-n-1)/4)*(1-.35*smooth((s-3)/6))*smooth((v-.75)/1.1),b=box.wisp;
      if(n&&used<MAX){
        // The pattern runs towards her: she draws it in.
        const at=q=>{const f=q*.62-(-t*.42)+phase;const k=abs((f%2+2)%2-1);return b[0]+(b[1]-b[0])*k},i=used++*4,u0=at(s-step),u1=at(s);
        corner(i,px-sx,py-sy,pz-sz,u0,b[2],c,pa);corner(i+1,x-cx,y-cy,z-cz,u1,b[2],c,a);corner(i+2,x+cx,y+cy,z+cz,u1,b[3],c,a);corner(i+3,px+sx,py+sy,pz+sz,u0,b[3],c,pa)
      }
      px=x;py=y;pz=z;sx=cx;sy=cy;sz=cz;pa=a
    }
  }
  const at={x:0,z:0,y:0};
  function along(s){const f=min(count-1.001,s/step),i=max(0,floor(f)),k=f-i;at.x=X[i]+(X[min(count-1,i+1)]-X[i])*k;at.z=Z[i]+(Z[min(count-1,i+1)]-Z[i])*k;return at}

  // ---- Over a place she has not sniffed: three curls that grow, sway and thin out.
  const seen={};
  function curls(q,t,k){
    // In front of a post, never inside it.
    const c=tints[q.id],n=hypot(eye.x-q.fx,eye.z-q.fz)||1,ox=(eye.x-q.fx)/n*.24,oz=(eye.z-q.fz)/n*.24;
    for(let i=0;i<3;i++){
      const f=((t*.30+i/3+q.x*.37)%1+1)%1,h=.26+.14*(i%2),grow=smooth(f/.35),a=k*.95*smooth(f/.18)*smooth((1-f)/.4),side=.13*(i-1);
      card('curl',q.fx+ox+right.x*side,floorY+.02+.26*f,q.fz+oz+right.z*side,h*(.6+.4*grow),h*1.25*grow,c,a,.22*sin(t*1.6+i*2.1)+.1*(i-1),true,i===1)
    }
    card('puff',q.fx,floorY+.12,q.fz,.8,.44,c,k*(.34+.08*sin(t*2+q.x)))
  }
  // ---- The picture of who was here curls up out of the ground and hangs there for a while.
  const news=[];const life=4.6;
  function picture(p,dt,t){
    p.age+=dt;const u=p.age,o=spring(u/.75),away=smooth((life-u)/.7),n=hypot(eye.x-p.x,eye.z-p.z)||1,x=p.x+(eye.x-p.x)/n*.36,z=p.z+(eye.z-p.z)/n*.36,h=.30+.34*smooth(u/.8)+.02*sin(t*2.2)+.22*(1-away);
    // The curl it hangs on.
    card('curl',x-right.x*.03,floorY+.01,z-right.z*.03,.24,h*.98,p.c,.95*away*smooth(u/.2),.05*sin(t*2),true);
    const w=.60*o*(.75+.25*away);card(p.id,x,floorY+h+.16,z,w,w,white,away*smooth(u/.12),(1-smooth(u/.6))*2.4+.05*sin(t*1.8));
    for(let i=0;i<3;i++){const f=(u*.6+i/3)%1;card('puff',x+right.x*(.22*sin(i*2.1+u)),floorY+.1+f*.6,z+right.z*(.22*sin(i*2.1+u)),.12,.12,p.c,.5*away*(1-f)*smooth(f/.2))}
  }

  // ---- Shoe prints. What her nose has reached flies up into it.
  const eaten=[];let ate=0,lastPhase='';
  function prints(q,t,dt,me){
    const list=q.trail,n=list.length;
    if(q.phase!=='seek'){ate=0;return}
    if(q.at<ate)ate=0;
    for(;ate<q.at&&ate<n;ate++)if(eaten.length<10)eaten.push({x:list[ate].x,z:list[ate].z,a:list[ate].a,s:list[ate].s,age:0});
    const reach=q.glow>0||q.lost>1.5?30:scent;
    for(let i=q.at;i<n;i++){
      const p=list[i],d=max(hypot(p.x-me.x,p.z-me.z),(i-q.at)*stride*.72);if(d>reach)continue;
      const near=smooth((reach-d)/1.5),beat=.5+.5*sin(t*4.2-(i-q.at)*.62),k=1+.10*beat;
      flat('puff',p.x,floorY+.012,p.z,.46,.56,p.a,rose,near*(.30+.30*beat));
      // A pale rim keeps it a shoe on grass, stone and snow alike.
      flat('shoe',p.x,floorY+.016,p.z,.44*k,.44*k,p.a,rim,near,p.s<0);flat('shoe',p.x,floorY+.02,p.z,.38*k,.385*k,p.a,pink,near,p.s<0);
      // A little warm breath over every second one.
      if(i%2){const f=((t*.5+i*.29)%1+1)%1;card('puff',p.x,floorY+.05+.26*f,p.z,.16+.16*f,.16+.16*f,pink,near*.5*smooth(f/.2)*(1-f))}
      if(i%5===2){const f=((t*.42+i*.13)%1+1)%1;card('curl',p.x,floorY+.03+.12*f,p.z,.16,.26*smooth(f/.4),pink,near*.9*smooth(f/.2)*smooth((1-f)/.4),.2*sin(t*2+i),true,p.s<0)}
    }
  }
  function swallow(dt){
    for(let i=eaten.length;i--;){const p=eaten[i];p.age+=dt;const u=p.age/.42;if(u>=1){eaten.splice(i,1);continue}
      const k=u*u,x=p.x+(nose.x-p.x)*k,z=p.z+(nose.z-p.z)*k,y=floorY+.03+(nose.y-floorY-.03)*k+.10*sin(PI*u);
      card('shoe',x,y,z,.24*(1-.8*k),.27*(1-.8*k),pink,1-.4*k,3*u*p.s,false,p.s<0);card('puff',x,y,z,.22*(1-k)+.06,.22*(1-k)+.06,rose,.6)}
  }

  // ---- A live girl looks for a place to hide: they glow for her.
  function glow(q,t,camera){
    const k=smooth((8.2-q.her.all)/1.2)*smooth(q.her.all/.4)*(q.her.meet?0:1);if(k<.01)return;
    for(const p of places){
      const b=.5+.5*sin(t*3+p.x),y=min(p.h||1,1.1);
      flat('puff',p.x,floorY+.02,p.z,p.r*3.4+.9,p.r*3.4+.9,0,honey,k*(.55+.25*b));
      // Her own face in a small cloud: here you fit in. The farther away, the bigger.
      const far=hypot(p.x-eye.x,p.z-eye.z);if(far<34){const w=.34+.050*far;card('hers',p.x,floorY+min(p.h||1,1.5)+.30+w*.5+.06*sin(t*3.2+p.z),p.z,w,w,white,k)}
      for(let i=0;i<4;i++){const f=((t*.45+i/4+p.z*.21)%1+1)%1,a=i*PI/2+t*.5,r=p.r+.18;card('spark',p.x+sin(a)*r,floorY+.2+f*(y+.5),p.z+cos(a)*r,.24,.24,honey,k*smooth(f/.2)*(1-f))}
    }
  }

  // ---- Every frame
  let known=null,wait=0;
  function update(dt,t,mine,walk,camera){
    used=0;const q=mine&&mine.now;if(!q)return;
    const e=camera.matrixWorld.elements,d=walk.dog;q.wide=Math.tan(camera.fov*PI/360)*camera.aspect;right.set(e[0],e[1],e[2]);up.set(e[4],e[5],e[6]);eye.set(e[12],e[13],e[14]);
    const lili=walk.who==='dog'&&!walk.over&&!(walk.car&&walk.car.riding());
    // Prints of a roll stay for everybody.
    for(const m of q.marks){const k=smooth(m.age/.8),s=m.kind==='dog'?[1.12,1.30]:[1.05,1.42];flat(m.kind,m.x,floorY+.008,m.z,s[0],s[1],m.a,ground,k*(winter?.80:.78))}
    const said=walk.smelled;if(!known){known=new Set();if(said)said.forEach(id=>known.add(id))}
    if(said&&said.size!==known.size){
      if(said.size<known.size)known.clear();
      said.forEach(id=>{if(known.has(id))return;known.add(id);if(!lili)return;const p=sniffs.filter(o=>o.id===id)[0];if(p&&hypot(p.x-d.x,p.z-d.z)<4)news.push({id,x:p.fx+(d.x-p.fx)*.12,z:p.fz+(d.z-p.fz)*.12,c:tints[id],age:0})})
    }
    if(lili){
      const p=models&&models.dog&&models.dog.points&&models.dog.points.nose;if(p){nose.setFromMatrixPosition(p.matrixWorld);nose.y-=heightAt(nose.x,nose.z)}else nose.set(d.x+sin(d.heading)*.40,d.y+.36,d.z+cos(d.heading)*.40);
      const seek=q.phase==='seek',cut=!!walk.hushed||q.phase==='shut'||q.phase==='meet'||!!walk.antics&&!!walk.antics.acting('dog');let list=null;corners.length=0;
      if(seek){const reach=q.glow>0||q.lost>1.5?far:4.6;for(let i=q.at;i<q.trail.length&&(i-q.at)*stride<reach;i+=2)corners.push(q.trail[i]);list=corners}
      else if(!cut&&walk.scent&&walk.scent.length)list=walk.scent;
      const to=list&&list.length?list[list.length-1]:null;
      if(to)lay(round(nose,bow.trace(d,d.heading,eye,list)),dt);
      shown+=((list&&list.length?1:0)-shown)*(1-exp(-dt*(list?4:6)));
      if(shown>.02&&count>2){
        // The colour of what it leads to.
        let c=seek?pink:honey;if(!seek&&to){const z=to;for(const p of sniffs)if(hypot(p.x-z.x,p.z-z.z)<.8)c=tints[p.id]}
        hue.lerp(c,1-exp(-dt*4));
        const a=shown*(winter?1:.92);
        if(seek)ribbon(t,hue,a*.62,.17,0,.13,.13);else{ribbon(t,hue,a,.40,0,.25,.15);ribbon(t,hue,a*.8,.30,PI,.25,.20)}
        // Little curls drift along it to the nose.
        if(!seek)for(let i=0;i<5;i++){const s=((i*1.9-t*.62)%(count*step)+count*step)%(count*step),o=along(s),k=shown*smooth((s-.7)/.8)*smooth((count*step-s)/1)*smooth((hypot(eye.x-o.x,eye.z-o.z)-1)/1.1);const side=.30*sin(s*1.45+t*1.8+(i%2)*PI),l=.30+.04*min(4,s);card('curl',o.x+right.x*side,floorY+fluff(o.x,o.z)+.12+.06*sin(t*2+i),o.z+right.z*side,l*.8,l,hue,k,.3*sin(t*1.7+i*2),true,i%2>0)}
      }
      if(!cut&&!seek)for(const p of sniffs){
        const n=hypot(p.fx-d.x,p.fz-d.z),want=said&&!said.has(p.id)&&n<far?smooth((far-n)/2):0,v=seen[p.id]=(seen[p.id]||0)+(want-(seen[p.id]||0))*(1-exp(-dt*3));if(v>.02&&n<far+3)curls(p,t,v)
      }
      prints(q,t,dt,d);swallow(dt)
    }else{shown=0;eaten.length=0}
    for(let i=news.length;i--;){picture(news[i],dt,t);if(news[i].age>life)news.splice(i,1)}
    if(q.her&&walk.who==='girl')glow(q,t,camera);
    if(veil){
      // The paws are painted in a quiet moment, long before the first «Жмурься!».
      if(lili&&!veil.ready&&(wait+=dt)>(lightDevice?6:4)&&!walk.busy())veil.prepare();
      if(veil.on){if(!q.phase&&q.phase!==lastPhase)veil.stop();const n=veil.update(dt,q.peek,q.peek>.3);if(n&&tick)tick(n)}
      lastPhase=q.phase
    }
    mesh.visible=used>0;g.setDrawRange(0,used*6);
    if(used){xyz.needsUpdate=uvs.needsUpdate=tint.needsUpdate=true}
  }

  // ---- What the game says
  let tick=null;
  const laugh=(d,tools,gain=1)=>{
    tools.play('giggle',d,gain);
    if(d.kind){shake(d.x,d.z,d.r,1);tools.play('rustle',d,.55*gain);
      const y=min(1.1,(d.h||1)*.75);tools.burst(tools.winter?'snow':'leaves',d.x,y,d.z,.55);}
  };
  function event(what,d,tools){
    switch(what){
      case 'shut':if(veil)veil.start(d.seconds);tick=n=>tools.play('pads',d,.6,{note:n-1});tools.play('fluff',d,.6);break;
      case 'open':if(veil)veil.open();tools.play('swoop',d,.5);tools.say('Где моя девочка?',2.8);break;
      case 'peep':tools.play('giggle',d,.7);tools.say('Не подглядывай!',1.6);break;
      case 'whiff':tools.play('snuffle',d,.5);break;
      case 'tap':tools.burst('puffs',d.x,floorY+.05,d.z,.35);break;
      case 'sniffs':tools.play('sniffs',d,1);break;
      case 'giggle':laugh(d,tools);break;
      case 'here':laugh(d,tools);tools.say('Ку-ку! Я тут!',2.2);break;
      case 'spot':if(!d.ring){const p=places.reduce((a,b)=>hypot(b.x-d.x,b.z-d.z)-b.r<hypot(a.x-d.x,a.z-d.z)-a.r?b:a);if(hypot(p.x-d.x,p.z-d.z)-p.r<1.2)laugh({x:p.x,z:p.z,r:p.r,h:min(p.h||1,1.3),kind:p.kind},tools,.8)}else tools.play('snuffle',d,.6);break;
      case 'found':tools.say('Нашла!',2);break;
      // Down they go: leaves fly up, or a puff of snow.
      case 'flop':tools.play('thump',d,.7);for(let i=0;i<3;i++)tools.burst(tools.winter?'snow':d.soft?'leaves':'puffs',d.x+.28*sin(i*2.1),floorY+.12,d.z+.28*cos(i*2.1),.6);break;
      case 'happy':tools.hearts(d.x,.8,d.z);tools.say('Моя девочка!',2.2);break;
      case 'dare':tools.play('giggle',d,.6);break;
      case 'dared':tools.say('Жмурься, Лили!',2.2);break;
      case 'run':tools.say('Прячься!',2.6);break;
      // She was about something else. Lili is still her friend.
      case 'alone':tools.play('giggle',d,.6);tools.say('Лили занята. Позови её ещё!',2.4);break;
      case 'coming':tools.say('Тихо! Лили ищет…',2.4);break;
      case 'off':if(veil)veil.stop();break;
    }
  }
  return {root,update,event,clear(){if(veil)veil.stop();lastPhase=''},dispose(){if(veil)veil.dispose();g.dispose();material.dispose();map.dispose()}}
}
