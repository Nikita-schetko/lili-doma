import * as T from 'three';
import {sculpt} from '../items.js';
import {heightAt} from '../terrain.js';
import {field,high,piles,load,parts} from './battle.js';
import {globe,carrot,stick,coal,bucket,plantPot,soil,stalk,leaf,petals,flowerFace,bud,shades,scarf,tail,flag,balloon,pack,rough,makeBatch,rgb,colors,pales,clamp,mix,smooth,spring} from './snow-things.js';

// What one sees and hears of the snowball battle, see battle.js: walls of snow bricks (in summer
// blocks full of air), the two snowmen (in summer two sunflowers: water makes them grow), the heaps of balls, the line in the middle, and on every
// hero the scarf and the little flag of his team. Two meshes: the field is written anew only when
// something in it moves, scarves and flags in every frame. Without a battle there is nothing.
export const battleIcons='',battleGaps={},battleRecipes=()=>({});
const {PI,sin,cos,abs,min,max,hypot,floor}=Math,tau=PI*2,heroes=['girl','dog','cat','red'];

// One brick of pressed snow, one metre in every direction, its edges are soft.
function brick(){
  const g=new T.BoxGeometry(1,1,1,2,2,2),m=sculpt();rough(g,v=>{const n=max(abs(v.x),abs(v.y),abs(v.z)),l=v.length();v.multiplyScalar(mix(1,.60/l*n*1.34,.34));v.x+=.02*sin(v.y*9+v.z*7);v.y+=.02*sin(v.x*8+v.z*5)});
  // One shape without edges: neighbours share their normals.
  const p=g.attributes.position,q=g.attributes.normal;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),a=Math.pow(abs(x)*2,5)*Math.sign(x),b=Math.pow(abs(y)*2,5)*Math.sign(y),c=Math.pow(abs(z)*2,5)*Math.sign(z),l=hypot(a,b,c)||1;q.setXYZ(i,a/l,b/l,c/l)}
  m.add(g,0xffffff,null,0);return pack(m,1.05)
}
// A fat upright tube, tied off at both ends.
function tube(){
  const m=sculpt(),line=[[.0,0],[.30,.015],[.46,.10],[.50,.30],[.485,.5],[.50,.70],[.46,.90],[.30,.985],[0,1]].map(p=>new T.Vector2(p[0],p[1]));
  m.add(new T.LatheGeometry(line,8),0xffffff,(p,n,c)=>{if(p.y<.12)c.multiplyScalar(.86)},.16);return pack(m)
}
// Bricks of a wall: along, up, length, and how far the wall has to be shot away until this one falls.
const row=.27,courses=[[-.72,0,.52,-1],[-.22,0,.50,-1],[.27,0,.50,-1],[.75,0,.46,-1],[-.50,1,.52,.05],[.0,1,.50,.22],[.49,1,.50,-1],[-.80,1,.30,.38],[.82,1,.28,.30],[-.30,2,.44,.62],[.62,2,.42,.50],[.16,2,.42,.80],[-.72,2,.36,.90]];
const cream=rgb(0xfff2da),white=rgb(0xffffff),sunny=rgb(0xffc21f),grey=rgb(0x7f8fb0),carroty=rgb(0xff8420),rosy=rgb(0xff8f8a);
const toys=[0xf24c5e,0x37a8f0,0xffc531,0x59c45a,0xa978ec,0xff8b3d].map(rgb);

export function battleParts({season,models,lightDevice}){
  const winter=season==='winter',things={brick:winter?brick():null,tube:winter?null:tube(),ball:globe(12,9,winter?.03:0,winter?1:0),small:globe(8,6,.04,winter?1:0),pellet:winter?globe(7,4,.04):balloon(7,4),pellet2:globe(8,5,0,winter?1:0),nose:winter?carrot():null,arm:winter?stick():null,coal:coal(),hat:winter?bucket():null,hat2:winter?bucket(7):null,glasses:winter?null:shades(),
    pot:winter?null:plantPot(),pot2:winter?null:plantPot(7),soil:winter?null:soil(),stalk:winter?null:stalk(),leaf:winter?null:leaf(),petals:winter?null:petals(),petals2:winter?null:petals(8,4),face:winter?null:flowerFace(),face2:winter?null:flowerFace(9),bud:winter?null:bud(),scarf:scarf(),tail:tail(),flag:flag(),rubber:winter?null:balloon()};
  const B=makeBatch('BattleField',13500,14000,3.5),W=makeBatch('BattleTeams',2600,2600,3.7),top=new T.Group();top.name='Battle';top.add(B.mesh,W.mesh);
  const walls=[],P=new T.Matrix4(),P2=new T.Matrix4(),H=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(0,0,0,'YXZ'),O=new T.Vector3(),v=new T.Vector3(),tone=rgb(0),snowy=[0,1].map(s=>white.clone().lerp(pales[s],.30));
  const lazy=lightDevice?8:3;let time=0,drawn=-1,dirty=true,arrow=0,tools=null;
  const model=h=>h==='red'?models.red&&models.red():models[h],inside=(parent,x,y,z,ry,rx,rz,sx,sy,sz)=>W.place(x,y,z,ry,rx,rz,sx,sy,sz).premultiply(parent);

  // ---- A wall. What has been shot off falls outwards and is gone.
  function wall(q,i,g,dt){
    const w=walls[i]||(walls[i]={fall:courses.map(()=>0),k:1,wob:0}),f=q.side?-1:1,k0=smooth((g-.06*i)/.62);let moving=false;w.wob+=dt;
    if(!k0)return false;const shake=q.jolt*.035*sin(time*52);
    if(winter)courses.forEach(([z,r,l,gone],j)=>{
      const down=q.k<gone,a=w.fall[j]=clamp(w.fall[j]+(down?dt/.45:-dt/.7));if(a>0&&a<1)moving=true;if(a>=1)return;
      const up=smooth((k0-.22*r)/.56),s=q.w/1.96,h=(r+.5)*row*up-.05*(1-up);if(up<=0)return;
      const x=q.x+shake*(r+1)*.5+f*(.34*a+.02*sin(j*5)),y=h-.30*a*a*(r+.6)*.9,jit=.05*sin(j*7.3+i*3);
      B.stamp(things.brick,B.place(x,max(.04,y)+.018,q.z+z*s,jit,down?f*-1.6*a:0,.02*sin(j*3+i),(.52-.035*r)*(1-.55*a),row*1.10*(1-.5*a)*min(1,up+.2),l*s*1.04*(1-.45*a)),snowy[q.side])
    });
    else{
      // Every hit lets a little air out: it sinks, grows wide and wobbles.
      w.k+=(q.k-w.k)*(1-Math.exp(-dt*7));if(abs(w.k-q.k)>.004)moving=true;const n=5,h=high*(.48+.52*w.k)*spring(k0*1.5)*(k0<1?k0*.4+.6:1),fat=1+.16*(1-w.k);
      for(let j=0;j<n;j++){const z=(j-(n-1)/2)*q.w/n,wave=q.jolt*sin(time*31-j*1.3)*.10;B.stamp(things.tube,B.place(q.x+wave*.6,.018,q.z+z,0,0,wave,.52*fat,h*(1+.10*wave*(j%2?1:-1)),q.w/n*1.10*fat),j%2?cream:colors[q.side],1,.8)}
    }
    // The flag on its end.
    if(k0>.7){const u=smooth((k0-.7)/.3),y=winter?q.k>=.38||i%3?.52:.30:high*(.48+.52*w.k)-.06;B.stamp(things.flag,B.place(q.x+shake,y,q.z+(winter?-.80:-.76)*q.w/1.96,PI/2+(q.side?PI:0)*0,0,.05*sin(time*3+i),1.05*u),colors[q.side])}
    return moving||q.jolt>0
  }
  // ---- The snowman of a team, piece by piece. `a`: seconds since the last one.
  function man(m,n,a,x,z,h,size,side,hop=0,wave=0){
    const c=colors[side],pop=i=>i===n-1?spring(min(1.3,a*1.5)):1,s=size,y=.018+hop;const at=(px,py,pz,ry,rx,rz,sx,sy,sz)=>{P.makeRotationY(h);P.setPosition(x,y,z);return B.place(px*s,py*s,pz*s,ry,rx,rz,sx*s,(sy===undefined?sx:sy)*s,(sz===undefined?sx:sz)*s).premultiply(P)};
    const lean=.05*sin(time*2.2+side)*(wave?1:0);
    if(n>0){const k=pop(0);B.stamp(things.ball,at(0,.36*k,0,.3,0,0,.44*k,.40*k),white)}
    if(n>1){const k=pop(1);B.stamp(things.ball,at(lean*.4,.93,0,1.2,0,lean,.315*k,.295*k),white)}
    if(n>2){const k=pop(2);B.stamp(things.ball,at(lean*.8,1.34,.01,2.2,0,lean,.225*k),white)}
    if(n>3){
      const k=pop(3);B.stamp(things.nose,at(lean*.8,1.34,.20,0,0,0,.80*k));
      for(const i of [-1,1])B.stamp(things.coal,at(lean*.8+i*.082,1.41,.196,0,0,0,.028*k,.034*k,.018*k));
      for(let i=0;i<5;i++){const u=(i-2)/2;B.stamp(things.coal,at(lean*.8+u*.095,1.265+.032*u*u,.200-.03*u*u,0,0,0,.013*k))}
      for(let i=0;i<3;i++)B.stamp(things.coal,at(0,[1.03,.87,.48][i],[.298,.300,.420][i],0,0,0,.028*k))
    }
    if(n>4){
      const k=pop(4);B.stamp(things.hat,at(lean*.9,1.50,-.01,0,-.06,.12,.96*k),c);
      for(const i of [-1,1])B.stamp(things.arm,at(i*.27,1.0,.02,i>0?0:PI,0,-1.0+(wave?.5*sin(time*9+i):0),1.05*k));
      B.stamp(things.scarf,at(lean*.6,1.145,.01,0,.06,0,.205*k,.20*k,.205*k),c);B.stamp(things.tail,at(.10,1.10,.20,.3,.12,.10,1.1*k),c)
    }
  }
  // ---- The sunflower of a team: a pot with a sprout, leaves, a bud, the flower opens, and at last it has its sunglasses
  // on. `n` pieces of five, `a` seconds since the last one: until then it was as tall as the piece before.
  const tall=[0,.16,.44,.76,.98,1.12];
  function flower(m,n,a,x,z,h,size,side,hop=0,wave=0){
    if(n<1)return;const c=colors[side],pop=i=>i===n-1?spring(min(1.3,a*1.5)):1,s=size,y=.018+hop,at=(px,py,pz,ry,rx,rz,sx,sy,sz)=>{P.makeRotationY(h);P.setPosition(x,y,z);return B.place(px*s,py*s,pz*s,ry,rx,rz,sx*s,(sy===undefined?sx:sy)*s,(sz===undefined?sx:sz)*s).premultiply(P)};
    const up=mix(tall[n-1],tall[n],pop(n-1)),foot=.31,sway=(wave?.16:.035)*sin(time*(wave?6.75:1.6)+side*2),k0=pop(0),top=foot+up*cos(sway),tx=-sin(sway)*up;
    B.stamp(things.pot,at(0,0,0,0,0,0,k0*1.08),c);B.stamp(things.soil,at(0,.343*k0,0,0,0,0,k0*1.06));B.stamp(things.stalk,at(0,foot,0,0,0,sway,min(1,.62+.1*n),up,min(1,.62+.1*n)));
    // Leaves in pairs. Whoever is ready waves with them.
    const pairs=n>2?2:1;for(let j=0;j<pairs;j++)for(const i of [-1,1]){const l=(j?pop(2):n>1?mix(.45,1,pop(1)):.45*k0)*(j?.80:1),v=j?.58:.24,flap=wave?.55*sin(time*9+i+j):.05*sin(time*2+j);B.stamp(things.leaf,at(-sin(sway)*up*v,foot+up*v,0,(i>0?0:PI)+(j?.5:-.2)*i,0,.35+flap,l*1.15))}
    if(n===3)B.stamp(things.bud,at(tx,top+.09,0,0,0,sway,pop(2)));
    if(n>3){
      // The head looks a little up to the sun. The petals come out of the middle.
      const o=n===4?.80*pop(3):mix(.80,1.16,pop(4)),nod=-.16+(wave?.10*sin(time*13.5):.03*sin(time*1.3+side)),turn=wave?.35*sin(time*6.75):.12*sin(time*.8+side*2);P2.makeRotationY(h);P2.setPosition(x,y,z);
      const head=(px,py,pz,sx,sy,sz)=>{H.compose(v.set(tx*s,(top+.13)*s,.03*s),Q.setFromEuler(E.set(nod,turn,sway*1.3)),O.setScalar(s*o));return B.place(px,py,pz,0,0,0,sx,sy===undefined?sx:sy,sz===undefined?sx:sz).premultiply(H).premultiply(P2)};
      B.stamp(things.petals,head(0,0,0,1));B.stamp(things.face,head(0,0,.015,1));
      if(n>4)B.stamp(things.glasses,head(0,.045,.10,1.12*pop(4)));else for(const i of [-1,1])B.stamp(things.coal,head(i*.075,.045,.083,.024,.034,.014));
      for(let i=0;i<7;i++){const u=(i-3)/3;B.stamp(things.coal,head(u*.095,-.085+.045*u*u,.086-.022*u*u,.013))}
      for(const i of [-1,1])B.stamp(things.pellet2,head(i*.128,-.035,.066,.030,.021,.010),rosy)
    }
    // A bow in the colour of the team round the stem.
    if(n>4){const k=pop(4);B.stamp(things.scarf,at(tx*.82,foot+up*.82,0,0,0,sway,.066*k,.075*k,.066*k),c);B.stamp(things.tail,at(tx*.82+.035,foot+up*.80,.05,.2,.1,.35,.62*k),c);B.stamp(things.tail,at(tx*.82-.035,foot+up*.80,.05,-.2,.1,-.35,.62*k),c)}
  }
  // One that was ready before: small, and drawn with little.
  function small(x,z,h,s,side){
    if(!winter){
      const c=colors[side];B.stamp(things.pot2,B.place(x,.018,z,h,0,0,1.08*s),c);B.stamp(things.soil,B.place(x,.018+.343*s,z,h,0,0,1.06*s));B.stamp(things.stalk,B.place(x,.018+.31*s,z,h,0,0,s,1.05*s,s));
      B.stamp(things.petals2,B.place(x,.018+1.48*s,z,h,-.16,0,1.16*s));B.stamp(things.face2,B.place(x+sin(h)*.02*s,.018+1.48*s,z+cos(h)*.02*s,h,-.16,0,1.16*s));return
    }
    const c=colors[side],at=(y,k,sy=k)=>B.place(x,.018+y*s,z,h,0,0,k*s,sy*s,k*s);
    B.stamp(things.pellet2,at(.36,.44,.40));B.stamp(things.pellet2,at(.93,.315,.295));B.stamp(things.pellet2,at(1.34,.225));B.stamp(things.hat2,at(1.49,.96),c);
    B.stamp(things.pellet,B.place(x+sin(h)*.25*s,.018+1.34*s,z+cos(h)*.25*s,h,0,0,.04*s,.04*s,.10*s),carroty);for(const i of [-1,1])B.stamp(things.coal,B.place(x+(cos(h)*i*.085+sin(h)*.195)*s,.018+1.42*s,z+(-sin(h)*i*.085+cos(h)*.195)*s,h,0,0,.036*s))
  }
  function heap(p,s,g,bump){
    const k=smooth((g-.3)/.6);if(!k)return;
    // Three below, then two, then one: it never gets less.
    const l=[[-.17,0,-.12],[.17,0,-.12],[0,0,.17],[-.30,0,.12],[.31,0,.14],[0,0,-.33],[-.09,.20,.0],[.12,.20,.03],[.01,.20,-.17],[.02,.38,-.04]];
    l.forEach(([x,y,z],i)=>{const r=.135*spring(min(1.2,k*1.4-i*.03)),up=i>7?.10*bump:0;if(winter)B.stamp(things.pellet,B.place(p.x+x,.018+.115+y+up,p.z+z,i,0,0,r),snowy[s]);else B.stamp(things.pellet,B.place(p.x+x,.018+.12+y+up,p.z+z,i,.4*sin(i),.4*cos(i*2),r*.98),toys[(i+s*2)%6],1,.9)})
  }
  const dashed=(x0,z0,x1,z1,n,c,a,w=.07)=>{for(let i=0;i<n;i++){const u=(i+.18)/n,q=(i+.82)/n;B.strip(mix(x0,x1,u),mix(z0,z1,u),mix(x0,x1,q),mix(z0,z1,q),w,c,a)}};

  function ground(n,g,dt){
    const {x0,x1,z0,z1,mid}=field,a=smooth(g*1.4);let moving=g<1||n.party>0||n.cheer;
    B.begin();
    // Soft things first: the line in the middle and the edges of both halves in their colours.
    dashed(mid,z0,mid,z1,10,grey,.75*a,.09);
    for(const s of [0,1]){const o=s?x1+.15:x0-.15,c=colors[s];dashed(o,z0,o,z1,10,c,.6*a);dashed(o,z0-.12,mid+(s?.3:-.3),z0-.12,8,c,.6*a);dashed(o,z1+.12,mid+(s?.3:-.3),z1+.12,8,c,.6*a)}
    for(const q of n.walls)B.disc(q.x,q.z,1.12,grey,.20*a,0,.010,18);
    for(const p of piles)B.disc(p.x,p.z,.62,grey,.26*a,0,.010,14);
    for(const m of n.men){
      // Round the feet of a snowman, or round the pot, a ring of five pieces: so many he has.
      const c=colors[m.side],k=m.full?parts:floor(m.units*parts/10);B.disc(m.x,m.z,.60,grey,.28*a,0,.010,18);
      for(let i=0;i<parts;i++)B.ring(m.x,m.z,.62,.74,i<k?c:grey,(i<k?.95:.30)*a,.015,5,i/parts+.012,(i+1)/parts-.012)
    }
    n.walls.forEach((q,i)=>{if(wall(q,i,g,dt))moving=true});
    for(const m of n.men){
      const k=m.full?parts:floor(m.units*parts/10),dance=(n.party>0&&m.full)||n.cheer,hop=(dance?.16*abs(sin(time*2.15*PI)):0)+.10*m.jolt*abs(sin(time*20));if(m.age<1.4||m.jolt>0)moving=true;
      if(g>.4)(winter?man:flower)(m,k,m.age,m.x,m.z,(n.cheer||dance)?PI/2+(n.team===1?0:PI)+.5*sin(time*2.15*PI/2)*(m.side?-1:1):m.side?PI/2:-PI/2,1,m.side,hop,dance?1:0);
      // Those that were ready before stand small in a row beside the heap.
      for(let i=0;i<min(3,m.done);i++){const p=piles[m.side];small(p.x+(m.side?-.1:.1),p.z+.95+i*.55,m.side?-PI/2:PI/2,.42*spring(i===m.done-1&&n.party>0?(6-n.party)*.8:2),m.side)}
    }
    for(const s of [0,1]){heap(piles[s],s,g,n.pile[s]);if(n.pile[s]>0)moving=true}
    B.end();return moving
  }
  // ---- What every hero wears: how thick his neck is and where the stick of the flag is.
  const wears={girl:{r:.096,y:-.035,z:-.03,fx:-.09,fy:1.0,fz:-.15,k:1},dog:{r:.128,y:-.05,z:-.09,fx:0,fy:.60,fz:-.02,k:.92},cat:{r:.098,y:-.02,z:-.05,fx:0,fy:.42,fz:-.02,k:.80}};wears.red=wears.cat;
  function teams(n,walk,camera){
    W.begin();W.eye(camera);const me=walk.me(),g=smooth((n.grow-.3)/.5);
    const mine=n.team>=0&&n.phase==='fight',empty=mine&&!(n.ammo[me]>0)&&!(n.party>0);arrow+=((empty?1:0)-arrow)*.16;
    if(arrow>.03&&n.team>=0){const p=piles[n.team],r=.62+.06*sin(time*6);W.ring(p.x,p.z,r,r+.09,sunny,.95*arrow)}
    for(const h of heroes){
      const s=n.teams[h],m=model(h);if(s===undefined||!m||!m.root.visible||!m.points||!m.points.neck)continue;
      const w=wears[h],c=colors[s],N=m.points.neck.matrixWorld,R=m.root.matrixWorld,run=clamp((h==='girl'?walk.girl:h==='dog'?walk.dog:h===walk.skin?walk.cat:walk.mate||walk.cat).pace/2.4);
      W.stamp(things.scarf,inside(N,0,w.y,w.z,0,h==='girl'?.10:h==='dog'?.95:.80,0,w.r*g),c);
      for(const i of [-1,1])W.stamp(things.tail,inside(N,i*w.r*.42,w.y-.01,w.z-w.r*(h==='girl'?1.02:.6),0,PI+(h==='girl'?.18:-.55)-(.55+.12*sin(time*13+i))*run*(h==='girl'?1:.4)+.05*sin(time*2.3+i),i*.16,.62*g*(h==='girl'?1:.95),(i>0?.72:.56)*g,1),c);
      // The flag stands on his back, upright whatever he does, and shows over the wall.
      v.set(w.fx,w.fy,w.fz).applyMatrix4(R);if(m.points.neck)v.y=mix(v.y,N.elements[13]-(h==='girl'?.02:.05),.8);
      W.stamp(things.flag,W.place(v.x,v.y,v.z,camera?Math.atan2(camera.matrixWorld.elements[8],camera.matrixWorld.elements[10])+.35:0,-.10-.16*run,.06*sin(time*4+heroes.indexOf(h)),w.k*g),c)
    }
    // My own balls over my head, one beside the other.
    if(mine&&models&&walk.antics&&walk.antics.acting(me)!=='frosty'){
      const m=model(me),k=n.ammo[me]||0;if(m&&m.points&&m.points.crown&&!(n.party>0)){v.setFromMatrixPosition(m.points.crown.matrixWorld);const e=camera.matrixWorld.elements,y=v.y+(me==='girl'?.30:.34),down=n.down[me]||0;
        for(let i=0;i<load;i++){const u=(i-(load-1)/2)*.125;if(i<k){if(winter)W.stamp(things.small,W.place(v.x+e[0]*u,y+.015*sin(time*4+i),v.z+e[2]*u,i,0,0,.052));else W.stamp(things.rubber,W.place(v.x+e[0]*u,y+.015*sin(time*4+i),v.z+e[2]*u,i,0,0,.052),toys[(i+1)%6],1,.9)}else W.spot(v.x+e[0]*u,y,v.z+e[2]*u,.030,grey,.45,1,8)}}
    }
    if(arrow>.03&&n.team>=0){const p=piles[n.team],y=1.05+.13*abs(sin(time*5));for(let i=0;i<5;i++)W.spot(p.x,y+.05*i,p.z,.028+.030*min(i,3)*(i<4?1:.55)/1.0,sunny,arrow,1,10)}
    W.end()
  }
  return {root:top,
    update(dt,t,game,walk,camera){
      if(!game)return;const n=game.now;time+=dt;
      if(!n.on||n.grow<=0){if(drawn!==0){B.begin();B.end();W.begin();W.end();drawn=0;walls.length=0;arrow=0}return}
      // Flags on the walls move a little: now and then is enough for that.
      drawn=drawn<=0?1:drawn+1;if(dirty||drawn%lazy===0)dirty=ground(n,n.grow,dt*(dirty?1:lazy));
      teams(n,walk,camera)
    },
    event(what,d,k){
      tools=k;
      switch(what){
        case 'puff':k.burst(winter?'snow':'puffs',d.x,(d.y||0)+.35,d.z,1.5);k.play('battle-puff',d,.8);break;
        case 'field':k.play('battle-grow',{x:field.mid,z:-26.6},1);if(d.me&&d.team>=0)k.say(d.team?'Ты за синих! Прячься за стенку!':'Ты за красных! Прячься за стенку!',3.2);break;
        case 'start':if(d.me){k.play('battle-start',{x:field.mid,z:-26.6},1);k.say(winter?'Начали! Держи кнопку, чтобы бросить сильно!':'Начали! Кто попадает, поливает свой подсолнух!',3)}break;
        case 'wall':dirty=true;k.burst(winter?'snow':'drops',d.x,d.y,d.z,.7);k.play(winter?'battle-wall':'battle-wall2',d,.9);break;
        case 'bonk':dirty=true;k.burst(winter?'snow':'drops',d.x,d.y,d.z,.6);k.play('boing',d,.5);break;
        case 'load':dirty=true;if(d.me)k.play('battle-load',d,1,{n:d.n});break;
        case 'grow':dirty=true;k.play('battle-part',d,d.mine?1:.55,{n:d.part});k.burst(winter?'snow':'stars',d.x,.3+.27*d.part,d.z,.7);break;
        case 'ready':dirty=true;k.play('battle-ready',d,1);k.burst('stars',d.x,1.4,d.z,1);k.hearts(d.x,1.7,d.z);k.say(winter?d.mine?'Ваш снеговик готов! Танцуем!':'Снеговик готов! Танцуем!':d.mine?'Ваш подсолнух расцвёл! Танцуем!':'Подсолнух расцвёл! Танцуем!',2.6);break;
        case 'cheer':dirty=true;k.play('battle-ready',d,1);k.say(winter?'Два снеговика! Все молодцы!':'Два подсолнуха! Все молодцы!',3);break;
        case 'line':k.play('battle-line',d,.8);k.say('Там чужая половина!',1.4)
      }
    },
    clear(){B.begin();B.end();W.begin();W.end();drawn=0;walls.length=0},
    cost:()=>{const a=B.cost(),b=W.cost();return {draws:a.draws+b.draws,triangles:a.triangles+b.triangles,points:[a.points,b.points],lost:a.lost+b.lost}},dispose(){B.dispose();W.dispose()}}
}
