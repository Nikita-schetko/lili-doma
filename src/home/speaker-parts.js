import * as T from 'three';
import {texture} from '../kit.js';
import {styleOf,place} from './speaker.js';

// The blue speaker, see speaker.js: its music, how it hops on the shelf, coloured lights that wander over the kitchen, notes.
const ink='#5f3a30',line=`stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"`,pic=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64">${body}</symbol>`;
const can=`<rect x="4" y="22" width="56" height="28" rx="14" fill="#2f7fc4" ${line}/><circle cx="18" cy="36" r="9" fill="#17456b" ${line}/><circle cx="46" cy="36" r="9" fill="#17456b" ${line}/><circle cx="18" cy="36" r="3" fill="#8fd0ff"/><circle cx="46" cy="36" r="3" fill="#8fd0ff"/><rect x="29" y="32" width="7" height="8" rx="2" fill="#f0433f"/>`;
const note=(x,y,c)=>`<path d="M${x} ${y}V${y-15}l9-3v13" fill="none" ${line}/><circle cx="${x-3}" cy="${y}" r="4" fill="${c}" ${line}/><circle cx="${x+6}" cy="${y-4}" r="4" fill="${c}" ${line}/>`;
export const speakerIcons=[
  pic('speaker',can+note(22,18,'#ffd93d')+note(44,17,'#7fd06a')),
  pic('speaker-next',`<g transform="translate(-3 -8) scale(.84)">${can}</g><path d="M24 44l14 9-14 9zM40 44l14 9-14 9z" fill="#5fcf5a" ${line}/>`),
  pic('speaker-home',`<path d="M3 47H61V55H3Z" fill="#e2a862" ${line}/><g transform="translate(9 6) scale(.80)">${can}</g><path d="M32 2L21 13H27V20H37V13H43Z" fill="#ffd93d" ${line}/>`),
  pic('speaker-dance',`<g ${line}><path d="M32 26c-7 0-11 8-9 17l-7 13M37 41c6 2 9 7 10 15" fill="none" stroke-width="6"/><path d="M27 30L12 20M39 29l13-13" fill="none" stroke-width="6"/><path d="M25 28h14l-1 16H26z" fill="#ff7fb8"/><circle cx="33" cy="15" r="9" fill="#ffd9bd"/></g><path d="M6 36l3 6M58 34l-3 6M54 48l5 4" stroke="#ffb52e" stroke-width="4" stroke-linecap="round"/>`)
].join('');
export const speakerGaps={'speaker-knock':.2,'speaker-step':.12,'speaker-oops':.3,'speaker-party':.8,'speaker-click':.2};
export const speakerRecipes=({tone,puff,chime})=>({
  'speaker-knock'(t,g){[0,.09].forEach(d=>{tone(t+d,170,.1,.4*g,{to:82,attack:.003});puff(t+d,700,.05,.26*g,{to:320,attack:.003})});tone(t+.2,880,.07,.07*g,{to:1175,type:'triangle'})},
  'speaker-step'(t,g){tone(t,120,.09,.22*g,{to:64,attack:.004});puff(t,1500,.05,.10*g,{to:700,attack:.004})},
  'speaker-oops'(t,g){tone(t,300,.28,.13*g,{to:120,type:'triangle',attack:.01});tone(t+.27,95,.12,.28*g,{to:60,attack:.004})},
  'speaker-party'(t,g){[784,988,1175,1568].forEach((k,i)=>chime(t+i*.06,k,.4,.05*g));for(let i=0;i<10;i++)puff(t+i*.07,1200+Math.random()*700,.05,.13*g,{attack:.003})},
  'speaker-click'(t,g){tone(t,1175,.06,.08*g,{to:880,type:'triangle'});tone(t+.08,660,.09,.08*g,{to:440,type:'triangle'})}
});
const {sin,cos,abs,min,max,hypot,exp,floor,PI}=Math;
export function speakerParts({scene,lightDevice,reduced,loose,decor,tools}){
  const room=decor('kitchen'),root=new T.Group();root.name='Speaker';
  // Its corner of the shelf, in metres of the kitchen: everything that lies in this box hops.
  const here={x:place.x-4.425,y:place.y,z:place.z+2.45},m=loose('kitchen',[here.x-.095,here.y-.075,here.z-.182],[here.x+.095,here.y+.09,here.z+.182]);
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
      if(g&&g.see)g.see(camera.position);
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
      if(seen){const k=force*exp(-hop*5),y=(live?.012*beat:0)+.07*k*abs(sin(hop*13)),r=(live?.05*sin(floor(p?p.x:0)*PI+PI/2)*beat:0)+.25*k*sin(hop*17),moved=at&&(at.held||at.yaw||at.spin||abs(at.y-place.y)>.01);
        if(moved||y>1e-4||abs(r)>1e-4){m.makeTranslation(at?at.x-4.425:here.x,(at?at.y:here.y)+y,at?at.z+2.45:here.z);if(moved){m.multiply(M.makeRotationY(at.yaw));if(at.spin)m.multiply(M.makeRotationZ(at.spin))}m.multiply(M.makeRotationX(r));m.multiply(M.makeTranslation(-here.x,-here.y,-here.z))}else m.identity()}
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
      else if(what==='step'){q.play('speaker-step',d,d.mine?.9:.4);fly(d.x,d.y+.5,d.z)}
      else if(what==='oops')q.play('speaker-oops',d,d.mine?.9:.45);
      else if(what==='party'){q.play('speaker-party',d,1);q.burst('stars',d.x,1.2,d.z,.9);q.hearts(d.x,1.1,d.z);for(let i=0;i<4;i++)fly(d.x+.3*sin(i*2),.7,d.z+.3*cos(i*2))}
      else if(what==='combo'&&d.n>1)q.play('tunes-spark',null,1,{n:min(4,d.n>>1)})
    },
    clear(){hush();glow=0;m.identity();spots.visible=false;for(const n of flying){n.t=9;n.s.visible=false}},dispose(){hush()}}
}
