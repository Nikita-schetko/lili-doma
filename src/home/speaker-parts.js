import * as T from 'three';
import {texture,group,ball,cyl,rod,box as brick,bake} from '../kit.js';
import {styleOf,place,stage} from './speaker.js';
import {count as moved} from './dance.js';

// The blue speaker, see speaker.js: its music, how it hops on the shelf, coloured lights that wander over the kitchen, notes.
const ink='#5f3a30',line=`stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`,pic=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64">${body}</symbol>`;
const can=`<rect x="4" y="22" width="56" height="28" rx="14" fill="#2f7fc4" ${line}/><circle cx="18" cy="36" r="9" fill="#17456b" ${line}/><circle cx="46" cy="36" r="9" fill="#17456b" ${line}/><circle cx="18" cy="36" r="3" fill="#8fd0ff"/><circle cx="46" cy="36" r="3" fill="#8fd0ff"/><rect x="29" y="32" width="7" height="8" rx="2" fill="#f0433f"/>`;
const note=(x,y,c)=>`<path d="M${x} ${y}V${y-15}l9-3v13" fill="none" ${line}/><circle cx="${x-3}" cy="${y}" r="4" fill="${c}" ${line}/><circle cx="${x+6}" cy="${y-4}" r="4" fill="${c}" ${line}/>`;
// The four moves of the game: always the same little dancer with long ears.
const doll=(x,y,s=1,face='')=>`<g transform="translate(${x} ${y}) scale(${s})"><path d="M-8-4c-7 0-9 7-7 14 4 1 7-2 8-7M8-4c7 0 9 7 7 14-4 1-7-2-8-7" fill="#6f7078" ${line}/><circle r="10" fill="#c9c9cf" ${line}/>${face||'<circle cx="-4" cy="-1" r="1.8" fill="#3a2320"/><circle cx="4" cy="-1" r="1.8" fill="#3a2320"/><path d="M-4 4c2 4 6 4 8 0z" fill="#ff7f8d" stroke="#3a2320" stroke-width="1.500"/>'}</g>`;
const limb=(d,w=8)=>`<path d="${d}" fill="none" stroke="${ink}" stroke-width="${w+5}" stroke-linecap="round" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="#a9a9b0" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`,fast=(d,c='#ff8a1f')=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
const steps=[
  pic('speaker-hop',`<ellipse cx="32" cy="59" rx="15" ry="3.500" fill="#5f3a3055"/>`+limb('M26 38l-8 4 5 7M38 38l8 4-5 7')+limb('M24 28L12 24M40 28l12-4')+`<ellipse cx="32" cy="32" rx="10" ry="10" fill="#c9c9cf" ${line}/>`+doll(32,15)+fast('M8 56V42M3 47l5-5 5 5M56 56V42M51 47l5-5 5 5','#e8437f')),
  pic('speaker-spin',limb('M27 46v10M37 46v10')+`<ellipse cx="32" cy="38" rx="10" ry="12" fill="#c9c9cf" ${line}/>`+doll(32,16)+`<path d="M12 33c-14 8 0 20 22 20 14 0 25-5 25-11 0-4-4-7-9-9" fill="none" stroke="#fff5dc" stroke-width="10" stroke-linecap="round"/>`+fast('M12 33c-14 8 0 20 22 20 14 0 25-5 25-11 0-4-4-7-9-9M59 26l-9 7 9 7','#1f7fd0')),
  pic('speaker-rump',limb('M23 48v9M41 48v9')+doll(32,13,.95)+`<path d="M32 22c-15 0-21 9-21 18s8 13 21 13 21-4 21-13-6-18-21-18z" fill="#c9c9cf" ${line}/><path d="M32 41v11" ${line}/>`+limb('M32 36c-1-8 2-12 8-13',6)+`<circle cx="42" cy="21" r="5.500" fill="#f4f1ec" ${line}/>`+fast('M4 30c-3 6-3 12 0 18M60 30c3 6 3 12 0 18','#3f9a35')),
  pic('speaker-paws',limb('M27 48v9M37 48v9')+limb('M25 36L13 17M39 36l12-19')+`<ellipse cx="32" cy="42" rx="10" ry="11" fill="#c9c9cf" ${line}/>`+doll(32,26,.9)+`<g fill="#f4f1ec" ${line}><circle cx="11" cy="13" r="8.500"/><circle cx="53" cy="13" r="8.500"/></g><g fill="#ff8fa3"><circle cx="11" cy="15" r="3.500"/><circle cx="7" cy="9.500" r="1.800"/><circle cx="11" cy="8" r="1.800"/><circle cx="15" cy="9.500" r="1.800"/><circle cx="53" cy="15" r="3.500"/><circle cx="49" cy="9.500" r="1.800"/><circle cx="53" cy="8" r="1.800"/><circle cx="57" cy="9.500" r="1.800"/></g>`)
];
const tints4=['#ffc2d4','#bfe4ff','#d3f2b8','#ffe49a'];
export const speakerIcons=[
  pic('speaker',can+note(22,18,'#ffd93d')+note(44,17,'#7fd06a')),
  pic('speaker-next',`<g transform="translate(-3 -8) scale(.84)">${can}</g><path d="M24 44l14 9-14 9zM40 44l14 9-14 9z" fill="#5fcf5a" ${line}/>`),
  pic('speaker-home',`<path d="M3 47H61V55H3Z" fill="#e2a862" ${line}/><g transform="translate(9 6) scale(.80)">${can}</g><path d="M32 2L21 13H27V20H37V13H43Z" fill="#ffd93d" ${line}/>`),
  pic('speaker-dance',`<g ${line}><path d="M32 26c-7 0-11 8-9 17l-7 13M37 41c6 2 9 7 10 15" fill="none" stroke-width="6"/><path d="M27 30L12 20M39 29l13-13" fill="none" stroke-width="6"/><path d="M25 28h14l-1 16H26z" fill="#ff7fb8"/><circle cx="33" cy="15" r="9" fill="#ffd9bd"/></g><path d="M6 36l3 6M58 34l-3 6M54 48l5 4" stroke="#ffb52e" stroke-width="4" stroke-linecap="round"/>`)
].concat(steps).join('');
export const speakerGaps={'speaker-knock':.2,'speaker-step':.12,'speaker-oops':.3,'speaker-party':.8,'speaker-click':.2,'speaker-move':.03,'speaker-scratch':.4,'speaker-clap':.1,'speaker-row':.3,'speaker-fall':.5,'speaker-wake':.4,'speaker-turn':.4,'speaker-chuckle':.6};
export const speakerRecipes=({tone,puff,chime})=>({
  // A sound for every move, none of them a note: they have to go with every tune. n: 0 a spring, 1 a whirl, 2 a rattle, 3 two claps.
  'speaker-move'(t,g,{n=0}={}){
    if(n===0){tone(t,190,.2,.26*g,{to:520,type:'triangle',attack:.004});tone(t+.03,95,.1,.2*g,{to:180,attack:.004})}
    else if(n===1){puff(t,500,.24,.30*g,{to:2600,attack:.05});tone(t,620,.26,.07*g,{to:1240,type:'triangle',attack:.03})}
    else if(n===2)[0,.06,.12,.18].forEach((d,i)=>{puff(t+d,4200,.035,(i%2?.17:.26)*g,{to:3000,attack:.003});tone(t+d,i%2?150:210,.05,.12*g,{to:110,attack:.003})});
    else [0,.13].forEach(d=>{puff(t+d,1500,.05,.42*g,{to:900,attack:.002});puff(t+d+.012,2300,.04,.22*g,{to:1500,attack:.002})})
  },
  // The needle slides over the record, and somebody lands on his bottom.
  'speaker-scratch'(t,g){tone(t,900,.09,.10*g,{to:240,type:'sawtooth',attack:.004});puff(t,2600,.10,.34*g,{to:700,attack:.004});tone(t+.11,260,.13,.10*g,{to:1100,type:'sawtooth',attack:.004});puff(t+.11,800,.13,.32*g,{to:3000,attack:.01});tone(t+.27,110,.14,.42*g,{to:58,attack:.004});puff(t+.27,500,.08,.2*g,{to:200,attack:.003})},
  'speaker-fall'(t,g){tone(t+.24,760,.42,.13*g,{to:170,type:'triangle',attack:.02});tone(t+.66,120,.18,.5*g,{to:52,attack:.004});puff(t+.66,620,.12,.32*g,{to:180,attack:.004});[1319,1047,1568].forEach((k,i)=>chime(t+.82+i*.11,k,.3,.03*g))},
  'speaker-clap'(t,g){for(let i=0;i<6;i++)puff(t+i*.045+Math.random()*.02,1300+Math.random()*900,.045,.16*g,{attack:.003})},
  'speaker-row'(t,g,{n=1}={}){[659,784,988,1319].slice(0,n>3?4:3).forEach((k,i)=>chime(t+i*.055,k,.32,.045*g));for(let i=0;i<5;i++)puff(t+.08+i*.05,1400+Math.random()*700,.045,.13*g,{attack:.003})},
  'speaker-turn'(t,g){chime(t,1319,.22,.035*g);chime(t+.09,1760,.3,.035*g)},
  // It laughs as a loudspeaker does.
  'speaker-chuckle'(t,g){[0,.11,.22,.33,.50,.61,.72].forEach((d,i)=>tone(t+.25+d,520-26*i,.085,.12*g,{to:640-30*i,type:'triangle',attack:.006}))},
  'speaker-wake'(t,g){tone(t,240,.12,.16*g,{to:480,type:'triangle',attack:.006});tone(t+.12,360,.16,.16*g,{to:900,type:'triangle',attack:.006})},
  'speaker-knock'(t,g){[0,.09].forEach(d=>{tone(t+d,170,.1,.4*g,{to:82,attack:.003});puff(t+d,700,.05,.26*g,{to:320,attack:.003})});tone(t+.2,880,.07,.07*g,{to:1175,type:'triangle'})},
  'speaker-step'(t,g){tone(t,120,.09,.22*g,{to:64,attack:.004});puff(t,1500,.05,.10*g,{to:700,attack:.004})},
  'speaker-oops'(t,g){tone(t,300,.28,.13*g,{to:120,type:'triangle',attack:.01});tone(t+.27,95,.12,.28*g,{to:60,attack:.004})},
  'speaker-party'(t,g){[784,988,1175,1568].forEach((k,i)=>chime(t+i*.06,k,.4,.05*g));for(let i=0;i<10;i++)puff(t+i*.07,1200+Math.random()*700,.05,.13*g,{attack:.003})},
  'speaker-click'(t,g){tone(t,1175,.06,.08*g,{to:880,type:'triangle'});tone(t+.08,660,.09,.08*g,{to:440,type:'triangle'})}
});
const css=`#hud.dancing #tip{visibility:hidden}@media(max-height:520px) and (orientation:landscape){#hud.dancing #center{visibility:hidden}}#dance-bubble,#dance-hand,#dance-count{position:absolute;left:0;top:0;pointer-events:none;will-change:transform}#dance-bubble[hidden],#dance-hand[hidden],#dance-count[hidden]{display:none}
#dance-bubble i{display:block;width:calc(var(--b)*1.5);height:calc(var(--b)*1.5);margin:calc(var(--b)*-1.86) 0 0 calc(var(--b)*-.75);border-radius:50%;position:relative;border:4px solid #a4603d;box-shadow:0 4px 0 #a4603d;animation:danceIn .16s cubic-bezier(.2,1.8,.5,1)}
#dance-bubble i:after{content:"";position:absolute;left:50%;top:100%;margin:5px 0 0 -9px;border:9px solid transparent;border-top:14px solid #a4603d;border-bottom:0}
#dance-bubble svg{position:absolute;left:calc(var(--b)*-.58);top:calc(var(--b)*-1.69);width:calc(var(--b)*1.2);height:calc(var(--b)*1.2)}
#dance-hand svg{width:calc(var(--b)*1.5);height:calc(var(--b)*1.5);margin-left:calc(var(--b)*-.42);animation:danceHand .9s ease-in-out infinite}
#dance-count b{display:block;transform:translate(-50%,-100%);font-size:calc(var(--b)*1.15);line-height:1;color:#fff;text-shadow:0 3px 0 #a4603d,0 -2px 0 #a4603d,3px 0 0 #a4603d,-3px 0 0 #a4603d,2px 2px 0 #a4603d,-2px 2px 0 #a4603d,2px -2px 0 #a4603d,-2px -2px 0 #a4603d,0 6px 12px #4a1e1a60;animation:danceUp .75s ease-out both}
@keyframes danceIn{0%{transform:scale(.4)}100%{transform:none}}
@keyframes danceHand{0%,100%{transform:translateY(0)}50%{transform:translateY(-26%) rotate(-5deg)}}
@keyframes danceUp{0%{transform:translate(-50%,-60%) scale(.3);opacity:0}35%{transform:translate(-50%,-105%) scale(1.15);opacity:1}75%{opacity:1}100%{transform:translate(-50%,-165%) scale(1);opacity:0}}
@media(prefers-reduced-motion:reduce){#dance-bubble i,#dance-hand svg{animation:none}}`;
const hand=`<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 6c4-2 8 0 9 4l5 17c2-3 7-3 8 1 3-2 7 0 7 4 4-1 7 2 7 6v10c0 9-7 14-17 14-8 0-13-3-17-9L12 41c-2-4 3-8 7-5l5 4-6-27c-1-3 1-6 4-7z" fill="#ffe0c2" ${line}/><path d="M37 29l2 10M45 30l1 9" fill="none" ${line}/></svg>`;
const {sin,cos,abs,min,max,hypot,exp,floor,sqrt,PI}=Math;
export function speakerParts({scene,lightDevice,reduced,loose,decor,tools}){
  const room=decor('kitchen'),root=new T.Group();root.name='Speaker';
  // Its corner of the shelf, in metres of the kitchen: everything that lies in this box hops.
  const here={x:place.x-4.425,y:place.y,z:place.z+2.45},m=loose('kitchen',[here.x-.095,here.y-.075,here.z-.182],[here.x+.095,here.y+.09,here.z+.182]);
  // What it has when it is awake: two eyes, two hands in gloves, two boots. Nothing of it is drawn while it is only a speaker.
  const puppet=new T.Group(),body=new T.Matrix4(),part=f=>{const q=new T.Group();f(q);const a=bake(q);a.castShadow=a.receiveShadow=false;return q};puppet.name='Speaker puppet';puppet.matrixAutoUpdate=false;puppet.visible=false;root.add(puppet);
  const eyes=part(q=>{for(const s of [-1,1]){ball(q,0x24659a,-.004,-.006,s*.046,.036,.044,.044);ball(q,0xffffff,.012,0,s*.046,.030,.038,.038);ball(q,0x2b1c1c,.034,-.002,s*.042,.012,.019,.017);ball(q,0xffffff,.043,.008,s*.040,.004,.006,.006)}}),
    arm=()=>part(q=>{rod(q,0x17456b,[0,0,0],[0,.105,0],.012);ball(q,0xfff7ea,0,.125,0,.030,.034,.030);ball(q,0xfff7ea,.018,.112,.014,.012,.016,.012)}),leg=()=>part(q=>{rod(q,0x17456b,[0,0,0],[0,-.045,0],.012);ball(q,0xffc53d,.010,-.053,0,.036,.017,.023)}),
    arms=[arm(),arm()],legs=[leg(),leg()],up=new T.Vector3(0,1,0),way=new T.Vector3();
  eyes.position.set(.040,.066,0);for(const q of [eyes].concat(arms,legs))puppet.add(q);
  let awake=0,blink=3;
  function reach(i,x,y,z){const q=arms[i];q.position.set(.012,.005,i?.158:-.158);way.set(x,y,z).sub(q.position);const l=way.length()||1e-3;q.quaternion.setFromUnitVectors(up,way.multiplyScalar(1/l));q.scale.set(1,max(.5,min(1.6,l/.13)),1)}
  function pal(dt,t,g,at,y,wake){
    puppet.visible=wake>.02&&!!at;if(!puppet.visible){awake=0;return}
    puppet.matrix.makeTranslation(at.x,at.y+y,at.z).multiply(body);puppet.matrixWorldNeedsUpdate=true;
    const s=wake*wake*(3-2*wake),q=g.pal,u=q.m>=0||q.m<-1?min(1,q.t/q.d):0,v=u?min(1,u*6,(1-u)*6):0,name=q.m===-2?'drop':q.m===-3?'clap':['spin','flip','','paws','','','hop','rump','giggle','ask'][q.m]||'',a=sin(t*5);
    blink-=dt;if(blink<-.12)blink=1.6+2.4*((t*7.3)%1);
    const shut=blink<0||name==='giggle'&&v>.5,big=name==='hop'||name==='paws'?1.18:1;eyes.scale.set(s*big,s*big*(shut?.16:1),s*big);
    for(let i=0;i<2;i++){
      const o=i?1:-1;let x=.05,yy=-.035+.012*a*o,z=o*.215;
      if(name==='hop'){x=.02;yy=.03+.05*v;z=o*.27}else if(name==='spin'){x=0;yy=.02;z=o*.29}else if(name==='rump'){x=.09;yy=-.05;z=o*.12}else if(name==='paws'||name==='flip'){x=.03;yy=.21+.02*sin(u*25+i*2);z=o*.15}else if(name==='giggle'){x=.088;yy=.066;z=o*.046}else if(name==='clap'){x=.12;yy=.0;z=o*(.035+.07*abs(sin(u*14)))}else if(name==='drop'){x=.05;yy=.10*sin(u*30+i*3);z=o*.24}
      const k=name?v:0,rx=.05+(x-.05)*k,ry=-.035+(yy+.035)*k,rz=o*.215+(z-o*.215)*k;reach(i,rx,ry+(k?0:.012*a*o),rz);arms[i].scale.multiplyScalar(s);
      const lift=name==='hop'?.4*v:name==='rump'?.35*max(0,sin(u*22+i*PI)):0;legs[i].position.set(0,-.052+.02*lift,o*.062);legs[i].rotation.set(name==='hop'?o*-.3*v:0,0,name==='hop'?.5*v:lift*.5);legs[i].scale.setScalar(s)
    }
    awake=s
  }
  // ---- On the page: the picture of the move in a bubble over the one who shows, a drawn hand for the first time, how many it was.
  document.head.appendChild(Object.assign(document.createElement('style'),{textContent:css}));
  const hud=document.getElementById('hud'),make=id=>{const e=document.createElement('div');e.id=id;e.hidden=true;e.setAttribute('aria-hidden','true');hud.appendChild(e);return e},bubble=make('dance-bubble'),finger=make('dance-hand'),sum=make('dance-count'),V=new T.Vector3();finger.innerHTML=hand;
  let shown=-1,since=0,pointing=-1,dancing=false,counted=9;
  const tops={girl:1.34,dog:.86,cat:.62,red:.62},pin=(e,x,y,z,camera,right=0,room=0)=>{V.set(x,y,z).project(camera);const u=(V.x*.5+.5)*innerWidth+right,v=(-V.y*.5+.5)*innerHeight;e.style.transform='translate('+Math.round(room?max(room,min(innerWidth-room-(innerWidth<innerHeight?52:0),u)):u)+'px,'+Math.round(room?max(room*2.4+(innerWidth<innerHeight?room*2:0),v):v)+'px)'};
  function signs(dt,g,w,camera){
    const q=g&&w&&g.bubble?g.bubble():null,i=q?q.m:-1;since=i>=0&&i===shown?since+dt:0;
    if(i!==shown){shown=i;bubble.hidden=i<0;if(i>=0){const id='speaker-'+['hop','spin','rump','paws'][i]+'-icon';bubble.innerHTML='<i style="background:'+tints4[i]+'"></i><svg viewBox="0 0 64 64"><use href="#'+id+'" xlink:href="#'+id+'"/></svg>'}}
    if(i>=0||counted<.9)camera.updateMatrixWorld();
    if(i>=0){
      const b=q.h&&w.body(q.h),r=bubble.firstChild.offsetWidth*.56;
      // Over the head of a friend; beside the speaker, for over that there are the buttons of the page.
      // Is there no room over him, on a phone that lies, it goes beside him: he hops. And over the speaker it goes higher where the girl's face is.
      if(b){const y=b.floor+tops[q.h]+(q.h==='girl'?0:.36),low=V.set(b.x,y,b.z).project(camera).y>1-r*3.8/innerHeight;pin(bubble,b.x,y,b.z,camera,q.h==='girl'||low?-r*2:-r*.3,r)}
      else pin(bubble,stage.box.x,w.me()==='girl'||(w.live('girl')||innerWidth<innerHeight)&&w.here('girl')&&w.roomOf(w.body('girl'))==='kitchen'?1.20:.98,stage.box.z,camera,r+.36*innerHeight/(2*Math.tan(camera.fov*PI/360)*max(.5,camera.position.distanceTo(V.set(stage.box.x,.98,stage.box.z)))),r)
    }
    const on=!!g&&!!g.pads&&!!g.pads();if(on!==dancing){dancing=on;hud.classList.toggle('dancing',on)}
    const f=g&&g.hand?g.hand():-1,pad=f>=0&&document.getElementById('play-pads').children[f];if((pad?f:-1)!==pointing){pointing=pad?f:-1;finger.hidden=!pad}
    if(pad){const r=pad.getBoundingClientRect();finger.style.transform='translate('+Math.round(r.left+r.width*.5)+'px,'+Math.round(r.top+r.height*.52)+'px)'}
    counted+=dt;if(counted<.8){const b=w&&w.lead();if(b)pin(sum,b.x+.22,b.floor+tops[w.me()]-.05,b.z,camera)}else if(!sum.hidden)sum.hidden=true
  }
  let wire=null,box=null,asked=9,vol=-1,clock=0,hop=9,force=1,idle=2.5,glow=0,lost=0;
  function player(){
    const q=tools.wire&&tools.wire();if(!q){wire=null;return null}
    if(!box)box=tools.band.makeJukebox({context:()=>wire&&wire.ctx,out:()=>wire&&wire.out});
    // Muted and back again: the yard's sounds have a new pipe then, and the music has to flow into it.
    if(wire&&wire.out!==q.out&&box.playing()){box.stop(.02);box=tools.band.makeJukebox({context:()=>wire&&wire.ctx,out:()=>wire&&wire.out})}
    wire=q;return box
  }
  // ---- Spots of light: one mesh, soft circles on the floor and the walls. They drift, nothing flashes.
  const map=texture(64,64,c=>{const g=c.createRadialGradient(32,32,2,32,32,31);g.addColorStop(0,'#fff');g.addColorStop(.6,'#ffffffb0');g.addColorStop(1,'#fff0');c.fillStyle=g;c.fillRect(0,0,64,64)});
  const count=lightDevice?10:18,spots=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0}),count),tints=[0xff5f8f,0xffc94d,0x5fd0ff,0x8f7bff,0x6fe08a].map(c=>new T.Color(c));
  spots.name='Speaker lights';spots.frustumCulled=false;spots.visible=false;spots.renderOrder=6;root.add(spots);for(let i=0;i<count;i++)spots.setColorAt(i,tints[i%5]);
  const M=new T.Matrix4(),Q=new T.Quaternion(),E=new T.Euler(),P=new T.Vector3(),S=new T.Vector3();
  function lights(t,beat){
    for(let i=0;i<count;i++){
      const a=i*2.4+t*(i%2?.22:-.17),wall=i%3===2,s=(.30+.10*sin(i*7))*(1+.14*beat);
      if(wall){const u=(i*.37+t*.05)%1;P.set(6.18,1.25+.5*sin(a*1.3),-4.6+4.3*u);E.set(0,-PI/2,0)}else{P.set(4.5+1.0*sin(a)+.25*sin(i),.024+.0006*i,-1.9+1.5*cos(a*.8+i));E.set(-PI/2,0,0)}
      M.compose(P,Q.setFromEuler(E),S.set(s,s,s));spots.setMatrixAt(i,M)
    }
    spots.instanceMatrix.needsUpdate=true
  }
  // ---- Notes out of the speaker
  const pictures=texture(64,64,c=>{c.lineCap=c.lineJoin='round';const draw=()=>{c.beginPath();c.moveTo(22,48);c.lineTo(22,18);c.lineTo(48,12);c.lineTo(48,42);c.stroke()};c.strokeStyle='#24406b';c.lineWidth=12;draw();for(const [x,y] of [[16,49],[42,43]]){c.beginPath();c.ellipse(x,y,10,8,-.3,0,7);c.fillStyle='#24406b';c.fill()}c.strokeStyle='#fff';c.lineWidth=6;draw();for(const [x,y] of [[16,49],[42,43]]){c.beginPath();c.ellipse(x,y,7,5.5,-.3,0,7);c.fillStyle='#fff';c.fill()}});
  const flying=[];for(let i=0;i<(lightDevice?5:8);i++){const s=new T.Sprite(new T.SpriteMaterial({map:pictures,transparent:true,depthWrite:false}));s.visible=false;root.add(s);flying.push({s,t:9,x:0,y:0,z:0,way:0})}
  let turn=0,pulse=-1;
  function fly(x,y,z){const n=flying[turn++%flying.length];n.t=0;n.x=x;n.y=y;n.z=z;n.way=(turn%2?1:-1)*(.12+.08*(turn%3));n.s.material.color.copy(tints[turn%5])}
  function hush(){if(box&&box.playing())box.stop(.3);asked=9}
  return {root,
    box:()=>box,
    update(dt,t,g,w,camera){
      if(g&&g.see)g.see(camera.position,camera.aspect);
      clock+=dt;hop+=dt;const live=g&&g.now&&g.now(),seen=room.visible!==false;
      if(!live||!w){hush();glow=max(0,glow-dt*2)}
      else{
        // The music: the sound has the better clock, the picture follows it. Only a word from a friend moves the sound.
        asked+=dt;const b=w.lead(),d=b?hypot(b.x-4.5,b.z+2.2):9,hud=document.getElementById('hud').classList,busy=hud.contains('strings-on')||hud.contains('tunes-on'),to=(busy?.10:1)*max(.05,min(1,1.25-d/6.5))*.62;
        if(asked>.25){
          asked=0;const p=player();
          if(p&&wire.ctx.state==='running'){
            if(p.count()!==g.list.length)p.songs(g.list);
            const at=p.place(),force=g.follow();
            if(!at||force)p.sync(live.n,styleOf(live.n),live.t);else g.clock(at.song,at.at);
            const now=p.place();if(now&&g.now()&&(now.song!==g.now().n||now.style!==styleOf(now.song))){lost+=.25;if(lost>1.6||now.song===g.now().n){lost=0;p.start(g.now().n,styleOf(g.now().n),g.now().t)}}else lost=0;
            if(abs(to-vol)>.02){vol=to;p.volume(to)}
          }
        }
        glow=min(1,glow+dt*1.5)
      }
      const p=g&&g.pulse&&g.pulse(),beat=p?exp(-p.k*p.each*5):0;
      // It hops to the beat, and jumps when somebody bangs from below.
      const at=g&&g.box?g.box():null;
      // Nobody has touched it for a while: it stirs by itself and lets a note go, so that one sees there is something in it.
      if(at&&w&&!live&&!at.held&&seen&&!reduced){const b=w.lead();if(b&&w.roomOf(b)==='kitchen'&&(idle-=dt)<0){idle=4.6;hop=0;force=.55;fly(at.x+.08,at.y+.08,at.z);fly(at.x+.08,at.y+.06,at.z+.1)}}
if(seen){const k=force*exp(-hop*5),wake=g&&g.pal?g.pal.k:0,y=(live?.012*beat:0)+.07*k*abs(sin(hop*13)),r=(live?.05*sin(floor(p?p.x:0)*PI+PI/2)*beat:0)+.25*k*sin(hop*17)+(at?at.roll:0),moved=at&&(at.held||at.yaw||at.spin||wake||abs(at.y-place.y)>.01);
        body.makeRotationY(at?at.yaw:0);if(at&&at.spin)body.multiply(M.makeRotationZ(at.spin));body.multiply(M.makeRotationX(r));if(at&&(at.size!==1||at.tall!==1))body.multiply(M.makeScale(at.size/sqrt(at.tall),at.size*at.tall,at.size/sqrt(at.tall)));
        if(moved||y>1e-4||abs(r)>1e-4){m.makeTranslation(at?at.x-4.425:here.x,(at?at.y:here.y)+y,at?at.z+2.45:here.z);m.multiply(body);m.multiply(M.makeTranslation(-here.x,-here.y,-here.z))}else m.identity();
        pal(dt,t,g,at,y,wake)}else puppet.visible=false;
      signs(dt,g,w,camera);
      if(p){const x=floor(p.x);if(x!==pulse&&x>=0){pulse=x;if(seen&&at)fly(at.x+(at.yaw?(x%2?.1:-.1):.08),at.y+.07,at.z+(at.yaw?.08:x%2?.1:-.1))}}else pulse=-1;
      spots.visible=glow>.01&&seen&&!reduced;if(spots.visible){spots.material.opacity=glow*(.34+.16*beat);lights(t,beat)}
      for(const n of flying){if(n.t>1.6){n.s.visible=false;continue}n.t+=dt;const k=n.t/1.6;n.s.visible=k<1&&seen;n.s.position.set(n.x+.35*k,n.y+.45*k,n.z+n.way*k+.05*sin(k*9));n.s.scale.setScalar(.15*min(1,k*6));n.s.material.opacity=min(1,(1-k)*2.4)}
    },
    event(what,d,q){
      if(what==='knock'){hop=0;force=1;q.play('speaker-knock',d,1)}
      else if(what==='grab')q.play('hup',d,.7);
      else if(what==='laid'){hop=0;force=.7;q.play('speaker-knock',d,.6);q.burst('puffs',d.x,d.y-.05,d.z,.4)}
      else if(what==='switch'||what==='next'){hop=0;force=1;asked=9;q.play('speaker-click',d,1);q.burst('stars',d.x,d.y+.12,d.z,.5);for(let i=0;i<3;i++)fly(d.x-.1+.1*i,d.y+.1,d.z+.05)}
      else if(what==='off')q.play('speaker-click',d,1);
      else if(what==='song')asked=9;
      else if(what==='step'){q.play(d.m>=0&&d.game?'speaker-move':'speaker-step',d,d.mine?.9:.5,{n:d.m});fly(d.x,d.y+.5,d.z)}
      else if(what==='show'){if(!d.h){q.play('speaker-move',{x:3.7,z:-3.2},.75,{n:d.m});fly(3.7,1.15,-3.2)}}
      else if(what==='right'){q.burst('stars',d.x,.75,d.z,d.beat?.75:.35);if(d.beat)q.play('speaker-clap',d,.8)}
      else if(what==='row'){q.play('speaker-row',d,1,{n:d.n});q.burst('stars',d.x,1.0,d.z,.9);sum.innerHTML='<b>'+d.n+'</b>';sum.hidden=false;counted=0}
      else if(what==='turn')q.play('speaker-turn',d,1);
      else if(what==='slip'){q.play(d.last?'speaker-fall':'speaker-scratch',d,1);if(d.last)q.play('speaker-scratch',d,.7);q.burst('stars',d.x,.8,d.z,d.last?1:.5)}
      else if(what==='fall')q.say(d.won?'Ура! '+moved(d.n)+'!':d.record?'Рекорд: '+moved(d.n)+'!':d.n?moved(d.n)+'!':'Ой-ой-ой!',3);
      else if(what==='chuckle')q.play('speaker-chuckle',d,1);
      else if(what==='giggle')q.play('giggle',d,.8,{voice:max(0,['girl','dog','cat','red'].indexOf(d.h))});
      else if(what==='begin')q.play('speaker-wake',{x:3.7,z:-3.2},1);
      else if(what==='oops'){if(!d.mine)q.play('speaker-oops',d,.45)}
      else if(what==='party'){q.play('speaker-party',d,1);q.burst('stars',d.x,1.2,d.z,.9);q.hearts(d.x,1.1,d.z);for(let i=0;i<4;i++)fly(d.x+.3*sin(i*2),.7,d.z+.3*cos(i*2))}
    },
    clear(){hush();puppet.visible=false;shown=pointing=-1;dancing=false;hud.classList.remove('dancing');bubble.hidden=finger.hidden=sum.hidden=true;counted=9;glow=0;m.identity();spots.visible=false;for(const n of flying){n.t=9;n.s.visible=false}},dispose(){hush()}}
}
