// Mischief in the hall and Lili's bed: what one sees and hears of it. See shows.js beside it, the rules are in hall.js,
// the pictures in mischief-icons.js. All the things are one mesh and one draw call; bubbles, eyes in the dark and the
// spots of the mirror ball are there only while there is something to show.
import * as T from 'three';
import {group,box,ball,cyl,torus,rod} from './low.js';
import {pieces,place,joint,fresh} from '../nook-things.js';
import {hallIcons} from './mischief-icons.js';
import {paintDream,alarm,DW,DH} from './dream-parts.js';
import {heroes,seats,bed,canopy,pile,switches,slippers,hats,foods,umbrella} from './hall.js';
export {hallIcons};
const {PI,sin,cos,min,max,abs,exp,floor,random}=Math,half=PI/2,soft=x=>{x=max(0,min(1,x));return x*x*(3-2*x)};

// ---- What it sounds like
export const hallGaps={'hall-hop':.2,'hall-plop':.3,'hall-snore':1.2,'hall-bite':.2,'hall-miss':.4,'hall-alarm':.3,'hall-feast':1.2,'hall-feather':.12,'hall-wind':.12,'hall-pop':.3,'hall-weak':.5,'hall-flip':.8,'hall-lamp':.5,'hall-bell':.8,'hall-click':.08,'hall-hat':.25,'hall-squeak':.12,'hall-fold':.3};
const major=[523,587,659,784,880,1047,1175,1319];
export const hallRecipes=({tone,puff,throat,flutter,chime})=>({
  'hall-hop'(t,g){tone(t,300,.16,.12*g,{to:620,type:'triangle',attack:.01})},
  'hall-plop'(t,g){tone(t,150,.16,.24*g,{to:70,attack:.006});puff(t,420,.34,.22*g,{to:160,q:.5,attack:.01});puff(t+.3,700,.5,.07*g,{to:300,attack:.1})},
  // In, a whistle out. {n}: each of them in his own voice.
  'hall-snore'(t,g,{n=0}={}){const k=[1.25,.8,1.05,1][n%4];for(let i=0;i<7;i++)puff(t+i*.10,210*k+i*9,.09,.12*g,{q:1.2,attack:.02});tone(t+1.05,980*k,.62,.035*g,{to:560*k,attack:.1})},
  'hall-bite'(t,g,{n=0}={}){puff(t,900,.05,.24*g,{to:500,attack:.003});[0,.16,.30].forEach(d=>puff(t+.12+d,1700,.05,.17*g,{to:900,q:1.2,attack:.003}));chime(t+.08,major[(n*2)%8],.5,.08*g);chime(t+.2,major[(n*2+2)%8],.5,.07*g)},
  // «Клац!» and nothing in the mouth.
  'hall-miss'(t,g){puff(t,1500,.035,.26*g,{to:700,attack:.002});tone(t+.12,430,.34,.10*g,{to:170,type:'triangle',attack:.02,trill:9})},
  'hall-alarm':alarm({tone}),
  'hall-feast'(t,g){[0,2,4,5,7].forEach((k,i)=>{chime(t+i*.12,major[k],.6,.07*g);tone(t+i*.12,major[k]*.5,.14,.06*g,{type:'triangle',attack:.01})})},
  'hall-feather'(t,g,{n=0}={}){tone(t,700+70*(n%8),.07,.05*g,{to:900+70*(n%8),type:'triangle',attack:.015});puff(t,2600,.08,.05*g,{attack:.02})},
  'hall-wind'(t,g,{n=0}={}){tone(t,180+26*n,.09,.08*g,{to:210+26*n,type:'triangle',attack:.02});puff(t,700+50*n,.06,.05*g,{q:2,attack:.01})},
  // «Хлоп!»
  'hall-pop'(t,g){puff(t,380,.20,.50*g,{to:120,q:.5,attack:.003});tone(t,210,.18,.34*g,{to:62,attack:.004});puff(t+.03,1900,.30,.14*g,{to:600,attack:.01});tone(t+.05,390,.42,.10*g,{to:1180,type:'triangle',attack:.02})},
  'hall-weak'(t,g){puff(t,1300,.6,.16*g,{to:260,q:.9,attack:.02});tone(t+.1,300,.6,.07*g,{to:95,type:'triangle',attack:.03,trill:16})},
  'hall-flip'(t,g){puff(t,500,.12,.36*g,{to:190,attack:.004});tone(t+.06,240,1.1,.12*g,{to:900,type:'triangle',attack:.02,trill:11});puff(t+.1,900,1.0,.09*g,{to:2300,q:.6,attack:.2})},
  'hall-lamp'(t,g){[1319,1976,2637].forEach((k,i)=>chime(t+i*.05,k,1.1,.09*g/(1+i*.4)))},
  'hall-bell'(t,g){[[0,1047],[.20,1319],[.42,1047],[.60,1319]].forEach(([d,k])=>{chime(t+d,k,.7,.13*g);chime(t+d,k*2.01,.4,.04*g)})},
  'hall-click'(t,g,{n=0}={}){puff(t,n?1500:2100,.03,.30*g,{q:2,attack:.002});tone(t,n?300:520,.05,.14*g,{to:n?170:700,attack:.002})},
  'hall-hat'(t,g){tone(t,330,.12,.14*g,{to:780,attack:.01});puff(t+.10,600,.07,.12*g,{to:300,attack:.004})},
  'hall-squeak'(t,g){tone(t,880,.10,.11*g,{to:1500,type:'triangle',attack:.01});tone(t+.11,1400,.10,.09*g,{to:820,type:'triangle',attack:.01})},
  'hall-fold'(t,g){puff(t,1100,.16,.12*g,{to:420,attack:.01});tone(t+.13,420,.05,.08*g,{to:250,attack:.003})}
});

// ---- The things
const P={shut:0,open:1,flip:2,half:3,hat:4,slip:9,plate:11,rocker:14,feather:17},red=0xe2475c,sun=0xffc62e,milk=0xfff3dc,wood=0xb87443,night=0x4a3f7c,pink=0xff8fb0,teal=0x19b5c4,gold=0xffcf4a,ink=0x3a2c33;
function handle(g){rod(g,wood,[0,-.10,0],[0,.62,0],.010);for(let i=0;i<5;i++){const a=t=>[.034-.034*cos(t),-.10-.034*sin(t),0];rod(g,wood,a(i*PI/5),a((i+1)*PI/5),.011)}ball(g,gold,0,.74,0,.012,.03,.012)}
// Eight sectors of cloth in two colours. `r` how wide, `h` how high the top is over the edge; below nought: inside out.
function cloth(g,r,h,y){
  const n=8,rows=3,pos=[[],[]],put=(c,...v)=>{for(const q of v)pos[c].push(...q)},at=(a,k)=>[r*sin(k*half)*sin(a),y-h*(1-cos(k*half))-(k===1?0:0),r*sin(k*half)*cos(a)];
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++){const a=i*2*PI/n,b=(i+1)*2*PI/n,m=(a+b)/2,k=j/rows,l=(j+1)/rows,sag=q=>1-.06*q,p=(t,q)=>{const v=at(t,q);if(t===m){v[0]*=sag(q)*.97;v[2]*=sag(q)*.97;v[1]+=.05*q*q*Math.sign(h)}return v};for(const [u,v] of [[a,m],[m,b]]){put(i%2,p(u,k),p(u,l),p(v,l),p(u,k),p(v,l),p(v,k))}}
  for(let c=0;c<2;c++){const f=new T.BufferGeometry(),v=pos[c],w=v.slice();for(let i=0;i<v.length;i+=9)w.push(v[i],v[i+1]-.004,v[i+2],v[i+6],v[i+7]-.004,v[i+8],v[i+3],v[i+4]-.004,v[i+5]);f.setAttribute('position',new T.Float32BufferAttribute(w,3));f.computeVertexNormals();g.add(new T.Mesh(f,new T.MeshLambertMaterial({color:c?sun:red})))}
}
function models(){
  const list=[
    g=>{handle(g);cyl(g,red,0,.42,0,.018,.045,.50,8);torus(g,sun,0,.26,0,.040,.007).rotation.x=half},
    g=>{handle(g);cloth(g,.56,.30,.72);for(let i=0;i<8;i++){const a=i*PI/4;ball(g,milk,.56*sin(a),.42,.56*cos(a),.014)}},
    g=>{handle(g);cloth(g,.50,-.32,.50);for(let i=0;i<8;i++){const a=i*PI/4;ball(g,milk,.50*sin(a),.82,.50*cos(a),.014)}},
    // Half open: whoever is under it sees nothing.
    g=>{handle(g);cloth(g,.25,.62,.72);for(let i=0;i<8;i++){const a=i*PI/4;ball(g,milk,.25*sin(a),.10,.25*cos(a),.012)}},
    // Hats: each stands on y 0 and is made for a head of .09.
    g=>{for(let i=0;i<5;i++)cyl(g,i%2?sun:teal,0,.022+i*.044,0,.080-(i+1)*.0155,.080-i*.0155,.044,12);ball(g,red,0,.236,0,.028);for(let i=0;i<6;i++)ball(g,milk,.080*sin(i*PI/3),.006,.080*cos(i*PI/3),.012)},
    g=>{cyl(g,night,0,.006,0,.135,.135,.012,20);cyl(g,night,0,.085,0,.092,.080,.150,18);cyl(g,red,0,.032,0,.0835,.082,.034,18);ball(g,sun,.08,.032,.03,.014)},
    g=>{ball(g,ink,0,.045,0,.100,.070,.088);for(const s of [-1,1]){const w=box(g,ink,s*.052,.070,.066,.135,.110,.020,.008);w.rotation.z=-s*.42;const v=box(g,ink,s*.052,.070,-.066,.135,.110,.020,.008);v.rotation.z=-s*.42;const t=box(g,gold,s*.056,.122,.068,.130,.012,.024);t.rotation.z=-s*.42}ball(g,milk,0,.078,.080,.027,.027,.012);for(const s of [-1,1])ball(g,ink,s*.011,.080,.091,.007);rod(g,milk,[-.036,.042,.080],[.036,.058,.080],.006);rod(g,milk,[.036,.042,.080],[-.036,.058,.080],.006)},
    g=>{cyl(g,0xffffff,0,.045,0,.082,.080,.09,18);for(let i=0;i<7;i++)ball(g,0xffffff,.060*sin(i*.9),.120+.01*(i%2),.060*cos(i*.9),.050);ball(g,0xffffff,0,.150,0,.062)},
    g=>{cyl(g,gold,0,.028,0,.088,.082,.056,18);for(let i=0;i<7;i++){const a=i*2*PI/7,q=group(g,.084*sin(a),.074,.084*cos(a),a);cyl(q,gold,0,0,0,.001,.026,.060,4);ball(q,i%2?red:teal,0,.036,0,.013)}torus(g,red,0,.010,0,.084,.010).rotation.x=half}
  ];
  // Slippers with ears, left and right.
  for(const s of [-1,1])list.push(g=>{box(g,0xd98aa0,0,.010,0,.088,.020,.205,.008);ball(g,pink,0,.040,.042,.048,.038,.066);torus(g,milk,0,.044,-.022,.040,.012).rotation.x=half+.35;for(const k of [-1,1]){const e=ball(g,milk,k*.024,.100,.044,.013,.045,.010);e.rotation.z=-k*.30+s*.1;ball(g,ink,k*.017,.056,.094,.006)}ball(g,red,0,.046,.106,.009)});
  for(let i=0;i<3;i++)list.push(g=>{box(g,0xfffaf0,0,0,.005,.105,.135,.010,.004);box(g,0xd8c5ae,0,0,.0105,.066,.092,.004,.002)});
  for(let i=0;i<3;i++)list.push(g=>{box(g,milk,0,0,.012,.056,.082,.014,.005);ball(g,pink,0,-.010,.019,.013,.011,.004);for(const x of [-.014,0,.014])ball(g,pink,x,.010+(x?0:.005),.019,.006,.007,.004)});
  list.push(g=>{rod(g,milk,[0,-.14,0],[0,.10,0],.006);for(let i=0;i<7;i++){const y=.0+i*.03,r=.042*sin((i+1)/8.2*PI);for(const s of [-1,1])ball(g,i%2?teal:0x7fdce4,s*r*.6,y,0,r*.72,.022,.007).rotation.z=s*.5}});
  return list
}

export function hallParts({scene,world,models:cast,lightDevice,reduced,loose,tools}){
  const set=pieces(scene,models(),'Hall things',tools.seen),M=new T.Matrix4(),N=new T.Matrix4(),V=new T.Vector3(),U=new T.Vector3(),W=new T.Vector3(),Q=new T.Quaternion(),E=new T.Euler(),ONE=new T.Vector3(1,1,1);
  const ring=loose('hall',[-1.26,1.28,1.02],[-.92,1.50,1.44]),pivot=new T.Matrix4();
  let time=0,room=-1,lastDim=-1,grown={},click=[9,9,9],lampSwing=9;
  // Lili's body is put into its place only after this, so it is reckoned.
  function bone(h,w,name){
    const m=cast[h],b=w.body(h);if(!m||!b)return null;fresh(m);const o=typeof name==='string'?joint(m,name):name(m.points);if(!o)return null;
    N.copy(o.matrixWorld);if(h==='dog'){M.copy(m.root.matrixWorld).invert();Q.setFromEuler(E.set(-(b.tilt||0),b.heading,b.bank||0,'YXZ'));M.premultiply(pivot.compose(V.set(b.x,b.y,b.z),Q,ONE));N.premultiply(M)}
    return N
  }
  const hatAt={girl:[0,-.028,0,1.02],dog:[0,-.012,0,1.05],cat:[0,.0,0,.74],red:[0,.0,0,.74]};
  function hat(n,h,w){
    const m=set.at(P.hat+n-1);if(!h||w.other(w.body(h))){place(m,0,-9,0);return}
    const o=bone(h,w,p=>p.crown);if(!o){place(m,0,-9,0);return}
    const [x,y,z,k]=hatAt[h],t=grown[h]||9,up=.30*max(0,1-t*3),s=k*(1+.25*max(0,sin(min(1,max(0,t-.3)*3)*PI)));
    M.compose(U.set(x,y+up,z),Q.setFromEuler(E.set(-.10+.04*sin(time*2.1),0,.12,'YXZ')),W.set(s,s,s));m.multiplyMatrices(o,M)
  }

  // ---- The umbrella
  function brolly(g,w){
    const u=g.umb,b=u.phase&&w.body(u.h),all=[P.shut,P.open,P.flip,P.half];let on=P.shut;
    if(b){
      const {FLYING,WEAK,FLIP,WIND}=umbrella;on=u.phase===FLYING?P.open:u.phase===FLIP?P.flip:u.phase===WEAK?P.half:P.shut;const h=u.h,m=set.at(on),tall=h==='girl'?1.36:h==='dog'?.86:.70;
      let k=1;if(u.phase===FLYING)k=.55+.45*soft(u.t/.12)+.10*sin(min(1,u.t*4)*PI);
      if(u.phase===WEAK)place(m,b.x,b.y+tall*.52,b.z,b.heading+.3*sin(time*3),.05*sin(u.t*9),.08*sin(u.t*7),1.12);
      else{
        // In the hand that holds it, wherever the wind blows him.
        const sway=u.phase===WIND?.05*sin(u.t*30)*u.t:.0,o=bone(h,w,p=>h==='girl'?p.palm[0]:p.paw||p.nose),n=h==='girl'?1:.94;if(o)U.setFromMatrixPosition(o);else U.set(b.x,b.y+tall,b.z);
        if(h!=='girl'){U.x=(U.x+b.x)/2;U.z=(U.z+b.z)/2;U.y=max(U.y,b.y+tall-.08)}place(m,U.x,U.y+.02,U.z,b.heading+(u.phase===FLIP?time*9:u.phase===FLYING?time*1.2:0),(b.tilt||0)*.4+sway,(b.bank||0)*.4+sway,n,n*k)}
    }else place(set.at(P.shut),canopy.x,canopy.y,canopy.z,-half,PI+.03*sin(time*1.4),0);
    for(const i of all)if(i!==on)set.hide(i)
  }

  const V3=new T.Vector3(),W3=new T.Vector3();
  // ---- Bubbles: a cloud over the head, and in it what he dreams of
  const bubbles={};
  function bubble(h){
    let q=bubbles[h];if(!q){const can=document.createElement('canvas');can.width=256;can.height=192;const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;q=bubbles[h]={can,map,s:new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthTest:false,depthWrite:false,toneMapped:false})),k:0,drawn:-1};q.s.renderOrder=64;q.s.visible=false;scene.add(q.s)}
    return q
  }
  const tint={girl:'#ffdcc3',dog:'#c9bfc5',cat:'#e9e3ea',red:'#f0a055'};
  function dish(c,food,x,y,k,turn){
    c.save();c.translate(x,y);c.rotate(turn);c.scale(k,k);c.lineWidth=3.4;c.strokeStyle='#5f3a30';c.lineJoin='round';const paint=(f,go)=>{c.fillStyle=f;c.beginPath();go();c.closePath();c.fill();c.stroke()};
    if(food===0)paint('#fff3dc',()=>{c.moveTo(-14,-6);c.lineTo(14,-6);c.arc(20,-9,8,PI*.8,PI*.35);c.arc(20,9,8,-PI*.35,PI*1.2);c.lineTo(-14,6);c.arc(-20,9,8,-PI*.2,PI*1.35);c.arc(-20,-9,8,PI*.65,PI*.2)});
    else if(food===1){paint('#ff9640',()=>{c.moveTo(-14,0);c.lineTo(-28,-11);c.lineTo(-28,11)});paint('#ff9640',()=>c.ellipse?c.ellipse(4,0,20,12,0,0,PI*2):c.arc(4,0,14,0,PI*2));c.fillStyle='#5f3a30';c.beginPath();c.arc(14,-3,2.6,0,PI*2);c.fill()}
    else if(food===2){paint('#e2a862',()=>{c.moveTo(-12,2);c.lineTo(12,2);c.lineTo(0,30)});paint('#ff8fb0',()=>c.arc(0,-6,15,0,PI*2));paint('#e2475c',()=>c.arc(3,-22,4.5,0,PI*2))}
    else{paint('#ff8fb0',()=>{c.moveTo(-20,-4);c.quadraticCurveTo(0,-20,20,-4);c.lineTo(20,16);c.lineTo(-20,16)});c.beginPath();c.strokeStyle='#fff3dc';c.moveTo(-18,6);c.lineTo(18,6);c.stroke();c.strokeStyle='#5f3a30';paint('#e2475c',()=>c.arc(0,-17,5,0,PI*2))}
    c.restore()
  }
  // My own dream is as big as the lens allows. In another's bubble one sees his face, and what goes past his mouth.
  function mydream(q,h,g){if(q.can.width!==DW){q.can.width=DW;q.can.height=DH;q.map.dispose()}paintDream(q.can.getContext('2d'),g.dream,h,heroes.filter(p=>p!==h&&g.napping(p)),dish,h==='dog'?0:h==='girl'?2:1);q.map.needsUpdate=true}
  function dreamt(q,h,g){
    if(q.can.width!==256){q.can.width=256;q.can.height=192;q.map.dispose()}
    const c=q.can.getContext('2d'),s=g.sleepers[h];c.clearRect(0,0,256,192);c.lineWidth=5;c.strokeStyle='#8a6f9e';c.fillStyle='#ffffff';
    const puffs=[[58,92,38],[98,58,42],[150,52,44],[198,84,40],[182,122,34],[128,128,40],[78,122,34]];for(const pass of [0,1]){for(const [x,y,r] of puffs){c.beginPath();c.arc(x,y,r+(pass?0:3)+1.5*sin(time*2+x),0,PI*2);if(pass)c.fill();else c.stroke()}}
    for(const [x,y,r] of [[60,166,10],[38,184,6]]){c.beginPath();c.arc(x,y,r,0,PI*2);c.fill();c.stroke()}
    const v=.5+.5*sin(time*2.0),full=s.bite<1.1&&s.hit,food=h==='dog'?0:h==='girl'?2:1,shown=full?s.food:food,near=abs(v-.5)<.16,open=full?.5+.5*sin(time*26):near?1:.45;
    c.lineWidth=4;c.strokeStyle='#5f3a30';c.fillStyle=tint[h];c.beginPath();c.arc(128,98,30,0,PI*2);c.fill();c.stroke();
    if(h!=='girl')for(const k of [-1,1]){c.beginPath();if(h==='dog')c.arc(128+k*29,92,11,0,PI*2);else{c.moveTo(128+k*27,84);c.lineTo(128+k*25,58);c.lineTo(128+k*8,71);c.closePath()}c.fill();c.stroke()}
    c.beginPath();for(const k of [-1,1]){c.moveTo(128+k*18,90);c.quadraticCurveTo(128+k*12,96,128+k*6,90)}c.stroke();
    c.fillStyle='#a8394d';c.beginPath();c.arc(128,109,3+11*open,0,PI*2);c.fill();c.stroke();
    if(full){const k=s.bite/1.1;dish(c,shown,128,72+34*min(1,k*3),1.1*(1-k),k*6)}else if(s.bite<1.2&&!s.hit)dish(c,shown,128+110*s.bite,60-60*s.bite*(1.2-s.bite)*2,.95,s.bite*9);else dish(c,shown,40+176*v,66+6*sin(time*5),near?1.12:.95,.2*sin(time*4));
    for(let i=0;i<3;i++){c.fillStyle=i<(s.n||0)?'#ffc62e':'#e8dff0';c.beginPath();c.arc(104+i*24,146,7,0,PI*2);c.fill();c.lineWidth=2.5;c.stroke()}
    q.map.needsUpdate=true
  }
  function dreams(g,w,dt,camera){
    for(const h of heroes){
      const s=g.sleepers[h],b=w.body(h),on=!!s&&!!b&&s.phase==='nap'&&(h===tools.own()||s.slot<2&&!(g.sleepers[tools.own()])),q=bubbles[h]||(on?bubble(h):null);if(!q)continue;
      q.k+=((on?1:0)-q.k)*(1-exp(-dt*6));q.s.visible=q.k>.03;if(!q.s.visible||!b)continue;
      const my=h===tools.own();if(on&&(my?g.dream.on:true)&&time-q.drawn>(my?lightDevice?.045:.015:lightDevice?.08:.045)){q.drawn=time;if(my)mydream(q,h,g);else dreamt(q,h,g)}
      if(my){
        // Before the lens, over the sleeper; when it bursts it swells and is gone.
        const wide=camera.aspect>=1,pop=g.dream.over?1+.5*min(1,g.dream.hurt/.5):1,low=camera.aspect>1.7,tall=(low?.66:wide?.70:.37)*pop*q.k,far=1.5,H=2*far*Math.tan(camera.fov*PI/360);V3.set(wide?.04:0,low?.07:wide?.10:.05,-1).multiply(W3.set(H*camera.aspect,H,far)).applyQuaternion(camera.quaternion).add(camera.position);
        q.s.position.copy(V3);q.s.scale.set(H*tall*DW/DH,H*tall,1);q.s.material.opacity=g.dream.over?max(0,1-g.dream.hurt/.55):1;continue
      }
      q.s.material.opacity=1;
      const big=(h===tools.own()?.98:.66)*(camera.aspect<1?.66:1)*q.k;q.s.scale.set(big,big*.75,1);q.s.position.set(b.x-.03,b.y+(h==='girl'?1.18:.78)+.015*sin(time*1.7),b.z-.05+(s&&s.slot===1?.30:s&&s.slot===0&&Object.keys(g.sleepers).length>1&&h!==tools.own()?-.30:0))
    }
  }

  // ---- In the dark: eyes, the little lights of the switches, stars on the walls; and the spots of the mirror ball
  const dot=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const x=c.getContext('2d'),r=x.createRadialGradient(32,32,1,32,32,31);r.addColorStop(0,'#fff');r.addColorStop(.45,'rgba(255,255,255,.95)');r.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=r;x.fillRect(0,0,64,64);return new T.CanvasTexture(c)})();
  const cloudOf=(n,size)=>{const f=new T.BufferGeometry();f.setAttribute('position',new T.BufferAttribute(new Float32Array(n*3),3));f.setAttribute('color',new T.BufferAttribute(new Float32Array(n*3),3));const p=new T.Points(f,new T.PointsMaterial({size,map:dot,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,toneMapped:false}));p.renderOrder=63;p.frustumCulled=false;p.visible=false;scene.add(p);return p};
  let glow=null,spots=null;const areas=[[-1.15,1.2,.1,5.0],[2.75,6.1,-4.8,-.15],[6.35,9.95,-5.3,-1.45]],glare={dog:[.6,1,.5],cat:[.5,1,.9],red:[1,.85,.3],girl:[.9,.95,1]},eyesAt={dog:[.049,.009,.102],cat:[.049,.008,.112],red:[.049,.008,.112],girl:[.034,.02,.105]};
  function dark(g,w){
    const b=w.body(tools.own()),r=b?g.roomOf(b):-1,off=r>=0&&!!(g.lights.bits&1<<r),show=r>=0&&g.party.left>0&&g.party.room===r,k=show?.34+.12*sin(time*9.7):off?.66:0;
    if(abs(k-lastDim)>.02||k===0&&lastDim!==0){lastDim=k;tools.dim(k,{seconds:show?.12:off?.16:.12,by:'hall'})}
    if(off&&!glow)glow=cloudOf(8+3+14,.085);
    if(glow){
      glow.visible=off;if(off){
        const a=glow.geometry.attributes.position.array,c=glow.geometry.attributes.color.array;let n=0;const put=(x,y,z,p,q)=>{a[n*3]=x;a[n*3+1]=y;a[n*3+2]=z;c[n*3]=p[0]*q;c[n*3+1]=p[1]*q;c[n*3+2]=p[2]*q;n++};
        for(const h of heroes)for(const s of [-1,1]){const o=w.here(h)&&!w.other(w.body(h))&&!g.sleepers[h]?bone(h,w,'Head'):null,e=eyesAt[h],blink=(time*.9+heroes.indexOf(h)*.7)%3.1>.14?1:0;if(o){U.set(s*e[0],e[1],e[2]).applyMatrix4(o);put(U.x,U.y,U.z,glare[h],h==='girl'?.35*blink:blink)}else put(0,-9,0,[0,0,0],0)}
        for(const s of switches)put(s.x+sin(s.a)*.03,s.y,s.z+cos(s.a)*.03,[1,.6,.3],.5+.2*sin(time*3));
        const [x0,x1,z0,z1]=areas[r];for(let i=0;i<14;i++){const u=(i*.618)%1,v=.55+.45*sin(time*(1+.2*i)+i);if(i%2)put(x0+(x1-x0)*u,2.2+.35*((i*.37)%1),z0+.03,[1,.95,.5],.75*v);else put(x0+.03+(r===0?.30:0),2.2+.35*((i*.53)%1),z0+(z1-z0)*u,[.7,.9,1],.75*v)}
        glow.geometry.attributes.position.needsUpdate=glow.geometry.attributes.color.needsUpdate=true
      }
    }
    if(show&&!spots)spots=cloudOf(lightDevice?16:30,.36);
    if(spots){
      spots.visible=show;if(show){
        const a=spots.geometry.attributes.position.array,c=spots.geometry.attributes.color.array,n=a.length/3,[x0,x1,z0,z1]=areas[r],hues=[[1,.3,.6],[.3,.8,1],[1,.85,.3],[.5,1,.4]],cx=(x0+x1)/2,cz=(z0+z1)/2;
        for(let i=0;i<n;i++){const t=time*1.1+i*2.4,x=sin(t),z=cos(t),up=((i*.618)%1)*3,d=min(abs(x)>.01?(x1-x0)/2/abs(x):99,abs(z)>.01?(z1-z0)/2/abs(z):99),l=up<1?d*up:d,q=hues[i%4],s=min(1,g.party.left)*(.55+.45*sin(time*8+i));a[i*3]=cx+x*l*.98;a[i*3+1]=up<1?.03:.3+(up-1)*1.1;a[i*3+2]=cz+z*l*.98;c[i*3]=q[0]*s;c[i*3+1]=q[1]*s;c[i*3+2]=q[2]*s}
        spots.geometry.attributes.position.needsUpdate=spots.geometry.attributes.color.needsUpdate=true
      }
    }
  }

  function update(dt,t,g,w,camera){
    if(!g||!g.umb)return;time+=dt;g.now.aspect=camera.aspect;const me=w.body(tools.own()),near=!!me&&me.z>-1.6&&me.x<3.2;
    for(const h in grown)grown[h]+=dt;for(let i=0;i<3;i++)click[i]+=dt;
    brolly(g,w);
    const on={};for(const h of heroes)if(g.hat[h]&&w.here(h))on[g.hat[h]]=h;
    for(let i=1;i<hats.length;i++)if(on[i])hat(i,on[i],w);else{const [x,z,y,r]=[[.10,.06,0,.2],[-.03,.09,0,1.1],[-.06,-.08,0,-.6],[.09,-.12,0,.4],[-.02,.02,.105,.9]][i-1];place(set.at(P.hat+i-1),pile.x+x,pile.y+y,pile.z+z,r,0,0,.92)}
    g.toss.items.forEach((o,i)=>{const p=g.toss.where(o,V),m=set.at(P.slip+i),b=o.who&&w.body(o.who);
      if(o.kind===0)place(m,p.x,p.y,p.z,half+.12*(i?1:-1));else if(o.kind===3)place(m,p.x,.02,p.z,o.x*9,0,0);else if(o.kind===2)place(m,p.x,p.y,p.z,time*3,time*13,0);
      else if(o.kind===4&&b){const k=bone(o.who,w,q=>q.crown);if(k){M.compose(U.set(0,-.005,-.01),Q.setFromEuler(E.set(-.15,.5,.1+.08*sin(o.t*14)*max(0,1-o.t),'YXZ')),ONE);m.multiplyMatrices(k,M)}}
      else place(m,p.x,p.y-.06,p.z,b?b.heading+half:0,.12*sin(time*11),.5)});
    switches.forEach((s,i)=>{place(set.at(P.plate+i),s.x,s.y,s.z,s.a);place(set.at(P.rocker+i),s.x,s.y,s.z,s.a,(g.lights.bits&1<<i?1:-1)*.10)});
    const k=g.tickle.h&&me?1:0;if(k){const v=w.body(g.tickle.h);if(v){const s=sin(time*17);place(set.at(P.feather),v.x-.10+.05*s,v.y+.36,v.z+.16+.03*s,.4,1.9+.3*s,.4*s)}}else set.hide(P.feather);
    // The keys on their hook.
    const r=g.ring.t,a=r<2.4?.55*sin(r*15)*exp(-r*1.6):0;ring.makeTranslation(-1.157,1.50,1.32).multiply(pivot.makeRotationX(a)).multiply(M.makeTranslation(1.157,-1.50,-1.32));
    set.mesh.visible=set.out();dreams(g,w,dt,camera);dark(g,w)
  }
  const voice=h=>max(0,heroes.indexOf(h));
  function event(what,d,q){
    const at={x:d.x===undefined?0:d.x,z:d.z===undefined?3:d.z};
    if(what==='lie'){q.play('hall-hop',at,1)}
    else if(what==='plop'){q.play('hall-plop',at,1);q.burst('puffs',d.x,d.y+.1,d.z,.4)}
    else if(what==='snore')q.play(d.h==='cat'||d.h==='red'?'purr':'hall-snore',at,.75,{n:voice(d.h)});
    else if(what==='bite'){q.play('hall-bite',at,1,{n:d.n});q.burst('stars',d.x,d.y+.6,d.z,.5)}
    else if(what==='miss')q.play('hall-alarm',at,1);
    else if(what==='pillow'){q.play('hall-hat',at,1);q.burst('hearts',d.x,d.y+.5,d.z)}
    else if(what==='burst'){q.play('hall-pop',at,1);q.burst('puffs',d.x,d.y+.8,d.z,1);q.burst('stars',d.x,d.y+.9,d.z,.8);if(!d.called)q.say(d.record?'Дзынь! Рекорд: '+d.n+'!':'Дзынь! Вкусняшек: '+d.n,3)}
    else if(what==='feast'){q.play('hall-bite',at,1,{n:3});q.play('hall-feast',at,1);q.burst('hearts',d.x,d.y+.6,d.z)}
    else if(what==='startled'){if(d.quiet)q.play('gasp',at,.6);else if(d.h==='dog')q.woof(.8);else if(d.h!=='girl')q.meow(d.h,.8);else q.play('gasp',at,1)}
    else if(what==='feather')q.play('hall-feather',at,1,{n:d.n});
    else if(what==='tickled'){if(d.res)q.play('giggle',at,.9,{voice:voice(d.res===1?d.h:d.by)});else q.play('squeak',at,.5)}
    else if(what==='umbrella'){
      const {FLYING,WEAK,FLIP,WIND}=umbrella;if(d.phase===FLYING){q.play('hall-pop',at,d.n?.75:1);q.burst('puffs',d.x,d.y+.9,d.z,.8);if(!d.n)q.burst('stars',d.x,d.y+1.2,d.z,.7)}else if(d.phase===WEAK)q.play('hall-weak',at,1);else if(d.phase===FLIP)q.play('hall-flip',at,1);else if(d.phase===WIND)q.play('hall-wind',at,1,{n:4})
    }
    else if(what==='fold')q.play('hall-fold',at,.7);
    else if(what==='lamp'){q.play('hall-lamp',at,1);q.burst('stars',d.x,2.5,d.z)}
    else if(what==='ring')q.play('hall-bell',at,1);
    else if(what==='light'){click[d.i]=0;q.play('hall-click',at,1,{n:d.off?1:0})}
    else if(what==='disco')q.play('car-disco',at,.8);
    else if(what==='hat'){grown[d.h]=0;q.play('hall-hat',at,1);if(d.n===5)q.burst('stars',d.x,d.y+1,d.z,.5)}
    else if(what==='item')q.play(d.kind===2?'whoosh':'hall-squeak',at,d.kind===0?.5:.9);
    else if(what==='hit')q.play('oof',at,.7);
    else if(what==='film'){if(d.kind==='laugh')q.play('giggle',at,.6,{voice:voice(d.h)});else if(d.kind==='slip'||d.kind==='bonk')q.play('oof',at,.7);else if(d.kind==='oi')q.play('gasp',at,.6);else if(d.kind==='shake')q.play('flaps',at,.6)}
  }
  function clear(){set.clear();ring.identity();for(const h in bubbles){bubbles[h].s.visible=false;bubbles[h].k=0}if(glow)glow.visible=false;if(spots)spots.visible=false;lastDim=-1;grown={}}
  return {update,event,clear,things:set,dispose(){clear()}}
}
