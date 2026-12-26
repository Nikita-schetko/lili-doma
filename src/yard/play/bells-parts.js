import * as T from 'three';
import {firm} from '../../kit.js';
import {sculpt} from '../items.js';
import {heightAt} from '../terrain.js';
import {people,answers} from './bells-words.js';
import {doors,spot,local,outward,panel,pane,things,FALL,LOOK} from './bells.js';
import {faces,drawn,paint,icons} from './bells-faces.js';
import {makeVoice,gaps,cook} from './bells-voice.js';

// What one sees and hears of the door phones, see bells.js: the six panels, the balloon with the face of
// whoever talks, the window that opens above the door, what flies out of it, the door that opens a crack.
// At rest it is one mesh, the panels; everything else is only drawn while somebody has rung.
export const bellsIcons=icons,bellsGaps=gaps,bellsRecipes=cook;
const {PI,sin,cos,abs,min,max,hypot,exp,floor}=Math;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x,smooth=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,k)=>a+(b-a)*k;
const back=x=>{x=clamp(x);return 1+2.2*Math.pow(x-1,3)+1.2*Math.pow(x-1,2)};
const $=id=>document.getElementById(id);

// ---- The panels: a friendly little box with a roof, a grille to talk into and one big yellow button.
function onePanel(){
  const m=sculpt();
  const box=(c,x,y,z,w,h,d,rx=0)=>m.add(new T.BoxGeometry(w,h,d).rotateX(rx).translate(x,y,z),c,null,.2);
  const disc=(c,x,y,z,r,d,n=14)=>m.add(new T.CylinderGeometry(r,r*1.06,d,n).rotateX(PI/2).translate(x,y,z),c,null,.12);
  box(0x4d5a72,0,1.30,.272,.265,.50,.03);box(0x7ccbd8,0,1.30,.292,.235,.465,.035);box(0xe8564a,0,1.565,.315,.29,.035,.115,.22);
  // The grille, and two little lamps above it like eyes.
  for(let i=0;i<4;i++)box(0x33405c,0,1.445-i*.026,.311,.13-.018*abs(i-1.5),.011,.006);
  for(const x of [-.06,.06])disc(0xfffdf2,x,1.505,.312,.017,.012,10);
  disc(0xfffdf2,0,panel.y,.314,.073,.014,18);disc(0xffc936,0,panel.y,.322,.057,.026,18);
  for(const x of [-.075,0,.075])box(0xfffdf2,x,1.107,.311,.055,.028,.005)
  return m.merge()
}
// ---- What flies: all of it soft and a size bigger than life, or nobody would see it from the lawn.
function models(){
  const out={};
  const sock=sculpt(),knit=(p,n,c)=>{if(floor(p.y*26+9)%2===0)c.set(0xfff4dc)};
  sock.add(new T.CylinderGeometry(.062,.056,.21,12,8).translate(0,.10,0),0xe8564a,knit);sock.oval(0xe8564a,0,-.015,.035,.058,.056,.082,12,8);sock.oval(0xffc936,0,-.022,.115,.054,.050,.055,12,8);sock.oval(0xffc936,0,-.02,-.02,.052,.052,.05,10,7);
  sock.add(new T.TorusGeometry(.061,.013,6,14).rotateX(PI/2).translate(0,.205,0),0xfff4dc);out.sock=sock.merge();
  const cookie=sculpt();cookie.add(new T.CylinderGeometry(.115,.105,.034,18,1),0xe0a255,null,.2);cookie.oval(0xeab469,0,.012,0,.112,.020,.112,18,6);
  for(let i=0;i<9;i++){const a=i*2.4,r=.03+.075*((i*7)%9)/9;cookie.oval(0x5f3420,r*cos(a),.030,r*sin(a),.016,.011,.016,7,5);cookie.oval(0x5f3420,r*cos(a+1),-.016,r*sin(a+1),.015,.008,.015,7,5)}out.cookie=cookie.merge();
  const duck=sculpt();duck.oval(0xffd23c,0,.075,-.01,.095,.075,.125,14,9);duck.oval(0xffd23c,0,.115,-.115,.035,.035,.05,8,6);duck.oval(0xffd23c,0,.185,.055,.068,.066,.068,14,9);duck.oval(0xff8a2e,0,.172,.130,.036,.014,.036,10,6);
  for(const s of [-1,1]){duck.oval(0xffc21f,s*.088,.085,-.02,.020,.042,.070,8,6);duck.oval(0x2f2430,s*.030,.205,.110,.012,.015,.010,8,6)}out.duck=duck.merge();
  const bolt=sculpt();bolt.add(new T.CylinderGeometry(.075,.075,.045,6).translate(0,.13,0),0xaebccb);bolt.add(new T.CylinderGeometry(.036,.036,.20,10,10).translate(0,.01,0),0xd5dde6,(p,n,c)=>{if(floor(p.y*60+20)%2)c.set(0x8e9cb0)});out.bolt=bolt.merge();
  return out
}
// One wing of the window, and the wing of the door. Hinge at x 0.
function casement(w,h){
  const m=sculpt(),b=(c,x,y,a,q,d,z=0)=>m.add(new T.BoxGeometry(a,q,d).translate(x,y,z),c,null,.12),r=.05;
  b(0xffffff,r/2,0,r,h,.05);b(0xffffff,w-r/2,0,r,h,.05);b(0xffffff,w/2,h/2-r/2,w,r,.05);b(0xffffff,w/2,-h/2+r/2,w,r,.05);b(0xffffff,w/2,.12,w,.03,.04);b(0xbfe4f4,w/2,0,w-.06,h-.06,.012);return m.merge()
}
function leaf(){
  const m=sculpt(),b=(c,x,y,z,a,q,d)=>m.add(new T.BoxGeometry(a,q,d).translate(x,y,z),c,null,.12);
  b(0x4b515a,.45,1.08,0,.90,1.94,.05);b(0xa9cbd8,.45,1.26,.028,.70,1.42,.006);b(0x737b84,.45,.26,.03,.74,.22,.008);m.add(new T.CylinderGeometry(.017,.017,.7,8).translate(.80,1.17,.09),0xdfe4e7);for(const y of [.86,1.48])b(0xdfe4e7,.80,y,.05,.02,.02,.09);return m.merge()
}
const bright=[0xff5f57,0xffc936,0x5fc36a,0x4fa8ee,0xb57be8,0xff8fc0];
// Where a mouth is, and where a hat sits: [ahead, how high].
const bites={girl:[.19,.985],dog:[.55,.66],cat:[.36,.37],red:[.36,.37]},place={girl:[.02,1.30],dog:[.40,.90],cat:[.20,.60],red:[.20,.60]},sizes={sock:1.25,cookie:1.15,duck:1.15,bolt:1.1};

const css=`#bells-talk{position:absolute;left:0;top:0;z-index:2;display:flex;align-items:center;max-width:92%;padding:.42em .95em .42em .42em;box-sizing:border-box;background:#fffdf6;border:4px solid #5f3a30;border-radius:1.7em;color:#4a2c25;font:900 21px/1.18 Nunito,Arial,sans-serif;pointer-events:none;box-shadow:0 5px 0 #5f3a3033;transform-origin:20% 100%}
#bells-talk[hidden],#bells-count[hidden]{display:none}#bells-talk svg{flex:none;width:4.1em;height:4.1em;margin-right:.55em;border-radius:50%;overflow:hidden}#bells-talk p{margin:0;max-width:16.500em;text-align:left}
#bells-talk>i{position:absolute;left:3.200em;bottom:-.95em;width:1.3em;height:.85em;overflow:hidden}#bells-talk>i:before{content:"";position:absolute;left:.15em;top:-.62em;width:.85em;height:.85em;background:#fffdf6;border:4px solid #5f3a30;transform:rotate(38deg) skew(12deg,12deg)}
#bells-talk.up>i{bottom:auto;top:-.95em;transform:scaleY(-1)}
#bells-talk>b{position:absolute;right:-.5em;top:-1.05em;padding:.12em .6em;background:#ffd04a;border:3px solid #5f3a30;border-radius:1em;font-size:.82em;white-space:nowrap}
#bells-talk ellipse.mouth{transform-origin:center;transform-box:fill-box}
#bells-count{position:absolute;left:50%;top:13%;z-index:2;width:3.300em;margin-left:-1.650em;text-align:center;font:900 46px/1 Nunito,Arial,sans-serif;color:#fffdf6;-webkit-text-stroke:3px #5f3a30;text-shadow:0 4px 0 #5f3a30;pointer-events:none}#bells-count svg{display:block;width:1.500em;height:1.500em;margin:0 auto -.1em}
#bells-talk s{text-decoration:none;white-space:nowrap}
@media(max-width:600px){#bells-talk{font-size:17px}#bells-count{font-size:38px}}@media(max-height:480px){#bells-talk{font-size:15px;border-width:3px}#bells-count{font-size:32px;top:19%}}`;

export function bellsParts({lightDevice}){
  const root=new T.Group(),solid=new T.MeshLambertMaterial({vertexColors:true}),plate=solid.clone();root.name='Bells';
  const box=new T.InstancedMesh(onePanel(),plate,doors.length),near=doors.map(()=>false),set=(i,k)=>{const at=spot(doors[i],panel.u,0);box.setMatrixAt(i,new T.Matrix4().makeRotationY(outward(doors[i])).scale(new T.Vector3(k,k,k)).setPosition(at.x,0,at.z));box.instanceMatrix.needsUpdate=true};
  doors.forEach((e,i)=>set(i,1));box.frustumCulled=false;root.add(box);
  // The panels at six doors: they are drawn when one of the doors is in the picture.
  box.userData.spots=new Float32Array(36);doors.forEach((e,i)=>{const p=spot(e,panel.u,0);box.userData.spots.set([p.x-.4,p.x+.4,0,2.4,p.z-.4,p.z+.4],i*6)});
  const voice=makeVoice(),geo=models();
  const show=(g,m,order)=>{const o=new T.Mesh(g,m);o.visible=false;o.frustumCulled=false;if(order)o.renderOrder=order;root.add(o);return o};
  // The button breathes when one could ring, and burns while it rings.
  const halo=(()=>{const c=document.createElement('canvas');c.width=c.height=64;const g=c.getContext('2d'),q=g.createRadialGradient(32,32,4,32,32,32);q.addColorStop(0,'rgba(255,236,150,1)');q.addColorStop(.35,'rgba(255,200,70,.55)');q.addColorStop(1,'rgba(255,180,40,0)');g.fillStyle=q;g.fillRect(0,0,64,64);const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t})();
  const glow=show(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:halo,transparent:true,depthWrite:false,blending:T.AdditiveBlending}),3);
  glow.frustumCulled=true;
  const mark=show(new T.RingGeometry(.80,1,28).rotateX(-PI/2),new T.MeshBasicMaterial({color:0xffd04a,transparent:true,depthWrite:false,opacity:.8}),2);
  const thing=show(geo.sock,solid),treats=[0,1,2,3].map(()=>show(geo.cookie,solid));
  // ---- The window: its room with a lamp and wallpaper, the two wings, and whoever looks out.
  const W=1.16,H=1.24,room=show(new T.PlaneGeometry(W,H),new T.MeshBasicMaterial({})),wing=casement(W/2,H),wings=[show(wing,solid),show(wing,solid)];
  const head=show(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({transparent:true,alphaTest:.35}),1);
  const door=show(leaf(),solid),gap_=show(new T.PlaneGeometry(.88,1.92),new T.MeshBasicMaterial({color:0x3c3140}));
  const confetti=(()=>{const n=lightDevice?40:70,m=new T.InstancedMesh(new T.PlaneGeometry(.075,.045),new T.MeshBasicMaterial({side:T.DoubleSide}),n),c=new T.Color();for(let i=0;i<n;i++)m.setColorAt(i,c.set(bright[i%6]));m.visible=false;m.frustumCulled=false;root.add(m);return m})();
  const canvas=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;const t=new T.CanvasTexture(firm(c));t.colorSpace=T.SRGBColorSpace;t.generateMipmaps=false;t.minFilter=T.LinearFilter;return {c,g:c.getContext('2d'),t}};
  const pic=canvas(256,256),wall=canvas(128,128);let face=-1;head.material.map=pic.t;room.material.map=wall.t;
  function portrait(p){
    if(face===p)return;face=p;const {id}=people[p],g=pic.g;
    // The yard has shrunk every canvas after the first upload, see prepare() in yard-stage.js.
    pic.c.width=pic.c.height=256;wall.c.width=wall.c.height=128;g.clearRect(0,0,256,256);paint(g,id,8,8,240,.7);pic.t.needsUpdate=true;
    const r=wall.g;r.fillStyle=faces[id].back;r.fillRect(0,0,128,128);r.fillStyle='rgba(255,176,90,.38)';for(let i=0;i<4;i++)r.fillRect(8+i*32,0,12,128);
    const q=r.createRadialGradient(64,30,4,64,30,92);q.addColorStop(0,'rgba(255,244,190,.95)');q.addColorStop(1,'rgba(255,206,120,0)');r.fillStyle=q;r.fillRect(0,0,128,128);
    r.fillStyle='#e8776a';for(const s of [0,1]){r.beginPath();const x=v=>s?128-v:v;r.moveTo(x(0),0);r.lineTo(x(40),0);r.quadraticCurveTo(x(26),52,x(6),84);r.lineTo(x(0),128);r.closePath();r.fill()}wall.t.needsUpdate=true
  }
  const m4=new T.Matrix4(),q4=new T.Quaternion(),e3=new T.Euler(),v3=new T.Vector3(),s3=new T.Vector3(1,1,1),eye=new T.Vector3();
  const facing=(o,e,u,v,y)=>{const p=spot(e,u,v);o.position.set(p.x,y,p.z);o.rotation.set(0,outward(e),0)};

  // ---- The balloon and the number, on the page.
  let talk=null,number=null,said='',shut=null,badge=null,fresh=0,counted=0,style=null,mouth=null,mouthAt=0;
  function page(){
    if(talk)return;const hud=$('hud');if(!hud)return;
    style=document.createElement('style');style.textContent=css;document.head.appendChild(style);
    talk=document.createElement('div');talk.id='bells-talk';talk.hidden=true;talk.setAttribute('role','status');hud.appendChild(talk);
    number=document.createElement('div');number.id='bells-count';number.hidden=true;number.innerHTML='<svg viewBox="0 0 64 64"><use href="#bells-hide-icon" xlink:href="#bells-hide-icon"/></svg><span></span>';hud.appendChild(number)
  }
  const hide=()=>{if(talk&&!talk.hidden)talk.hidden=true;if(number&&!number.hidden)number.hidden=true;said=''};
  const muted=()=>{const b=$('sound');return document.hidden||!!b&&b.classList.contains('off')};
  function balloon(L,w,walk,camera,t){
    page();if(!talk)return;
    const {id}=people[w.who];
    if(said!==w.key){
      said=w.key;talk.innerHTML=`<svg viewBox="0 0 64 64" style="background:${faces[id].back}">${drawn(id,.2)}</svg><p></p><i></i>`;
      // «Хр-р-р» stays in one piece.
      const p=talk.querySelector('p');w.text.split(' ').forEach((q,i)=>{if(i)p.appendChild(document.createTextNode(' '));const o=q.indexOf('-')>0?document.createElement('s'):null;if(o){o.textContent=q;p.appendChild(o)}else p.appendChild(document.createTextNode(q))});
      mouth=talk.querySelector('.mouth');talk.hidden=false;badge=null
    }
    if(fresh&&!badge&&w.t>.5){badge=document.createElement('b');badge.textContent=fresh===people.length?'Все соседи!':'Новый сосед! '+fresh+' из '+people.length;talk.appendChild(badge)}
    // The mouth goes with the voice, or as fast as one reads.
    const open=w.t<w.long-.5?abs(sin(w.t*11))*.75+abs(sin(w.t*4.3))*.25:.1,m=faces[id].mouth;
    if(mouth&&abs(open-mouthAt)>.08){mouthAt=open;mouth.setAttribute('ry',(1+open*m[2]*.95).toFixed(1))}
    const up=!!L.verdict,q=up?spot(L.e,.45,.2):spot(L.e,panel.u,panel.v);v3.set(q.x,up?pane.y-.78:1.62,q.z).project(camera);if(talk.classList.contains('up')!==up)talk.classList.toggle('up',up);
    const wide=talk.offsetWidth,high=talk.offsetHeight,sw=innerWidth,sh=innerHeight,seen=v3.z<1&&abs(v3.x)<1.15&&abs(v3.y)<1.3,x=(v3.x*.5+.5)*sw,y=(-v3.y*.5+.5)*sh;
    const top=sw<sh?sh*.13:sh<480?44:sh*.045+58,left=clamp(seen?x-wide*.24:(sw-wide)/2,8,max(8,sw-wide-8)),above=clamp(seen?up?y+20:y-high-14:top,min(top,sh*.2),sh*(up?.42:.52)),k=back(w.t/.28);
    talk.style.transform=`translate(${left.toFixed(1)}px,${above.toFixed(1)}px) scale(${max(.05,k).toFixed(3)}) rotate(${(1.2*sin(t*2.1)).toFixed(2)}deg)`
  }

  // ---- One thing on its way: out of the window in an arc, then it rocks down like a leaf.
  function drop(L,t){
    const a=L.t-L.fxAt;if(!L.fx||a<0)return;
    if(L.fx==='confetti'){
      if(a>3.4)return;confetti.visible=true;
      for(let i=0;i<confetti.count;i++){
        const r=(i*.618)%1,s=(i*.377)%1,h=(i*.147)%1,b=a-r*.35,p=spot(L.e,(s-.5)*(.6+3.6*(1-exp(-2*max(0,b)))),.2+(.4+3.1*h)*(1-exp(-1.7*max(0,b))));
        const y=max(.04,pane.y+1.5*max(0,b)*exp(-1.4*b)-.62*max(0,b)*max(0,b)*(.55+.5*r)-.5*b);
        e3.set(t*(3+4*r)+i,i,t*(2+5*s));q4.setFromEuler(e3);s3.setScalar(b<0||a>2.9&&y<.1?.001:1);m4.compose(eye.set(p.x+.10*sin(t*5+i),y+heightAt(p.x,p.z),p.z),q4,s3);confetti.setMatrixAt(i,m4)
      }
      confetti.instanceMatrix.needsUpdate=true;return
    }
    if(L.got){
      // A cookie is eaten in four bites, the rest sits on a head for a while.
      const b=game.body(L.got),c=L.t-L.gotAt,bite=L.fx==='cookie',f=(bite?bites:place)[L.got];if(!b||c>(bite?1.5:4.4))return;
      thing.geometry=geo[L.fx];thing.visible=true;const s=sin(b.heading),o=cos(b.heading),n=f[0],y=(b.y||0)+f[1]+heightAt(b.x,b.z);
      thing.position.set(b.x+s*n,y+.10*back(c*3)-.10,b.z+o*n);thing.rotation.set(bite?PI/2:.12*sin(t*6),b.heading+(bite?0:.4),bite?0:.22*sin(t*5.3));
      thing.scale.setScalar(sizes[L.fx]*(bite?max(.05,.78-.2*floor(c/.34)):c>4?max(.05,(4.4-c)/.4):1));return
    }
    if(a>FALL+9)return;
    const u=min(1,a/FALL),w=spot(L.e,0,.25),k=smooth(u*1.1),y=u<1?mix(pane.y,.13,u*u*(1.35-.35*u))+1.0*sin(PI*min(1,u*1.9))*(1-u):.13;
    thing.geometry=geo[L.fx];thing.visible=true;const sway=u<1?.22*sin(a*5.2)*(1-u)*smooth(u*4):0;
    const x=mix(w.x,L.land.x,k),z=mix(w.z,L.land.z,k),hop=a>FALL?.22*abs(sin(min(1,(a-FALL)/.45)*PI)):0;
    thing.position.set(x+sway,y+hop-(L.fx==='sock'||L.fx==='cookie'?.02:.10)*(u<1?0:1)+heightAt(x,z),z+sway);
    if(u<1)thing.rotation.set(a*4.1,a*2.3,sin(a*5.2)*.6);else thing.rotation.set(L.fx==='sock'?PI/2:L.fx==='bolt'?PI/2:0,1.1,0);
    // Bigger while it is far up there, or nobody sees it.
    thing.scale.setScalar(sizes[L.fx]*(a>FALL+8.6?max(.05,(FALL+9-a)/.4):mix(2,1.1,min(1,u*1.5))));
    if(u<1||a<FALL+8){mark.visible=true;mark.position.set(L.land.x,.035+heightAt(L.land.x,L.land.z),L.land.z);const r=u<1?mix(1.05,.42,u):.40+.04*sin(t*5);mark.scale.set(r,1,r);mark.material.opacity=(u<1?.45+.5*u:.55)*(.8+.2*sin(t*(u<1?12:5)))}
  }
  let game=null;
  function upstairs(L,t,camera){
    // From when to when it is open, and how far he has come up behind the sill.
    let from=0,to=0;if(L.look){from=L.look-.25;to=L.verdict?L.verdict.at+(L.verdict.text.length*.072+.9):L.look+LOOK+3}else if(L.fx){from=L.fxAt-.45;to=L.fxAt+1.7}
    if(!from||L.t<from||L.t>to+.35)return;
    const open=smooth((L.t-from)/.28)*(1-smooth((L.t-to)/.3)),up=back((L.t-from-.12)/.4)*(1-smooth((L.t-to+.2)/.3));portrait(answers[L.a].p);
    facing(room,L.e,0,-.075,pane.y);room.visible=true;
    wings.forEach((w,i)=>{const s=i?1:-1;facing(w,L.e,s*W/2,.03,pane.y);w.rotation.y+=i?PI+open*2.5:-open*2.5;w.visible=true});
    // He looks to the left, to the right, and right at us.
    const seek=L.look&&!L.verdict?.27*sin((L.t-L.look)*4.4):.03*sin(t*3),nod=L.verdict||!L.look?.035*abs(sin(t*8)):0;
    // He leans out, and turns his face to whoever looks at him from the side.
    const p=spot(L.e,0,0),o=outward(L.e);let side=0;if(camera){eye.setFromMatrixPosition(camera.matrixWorld);side=Math.atan2(eye.x-p.x,eye.z-p.z)-o;side=clamp(Math.atan2(sin(side),cos(side)),-1.15,1.15)}
    const lean=abs(side)*.34;facing(head,L.e,seek-sin(side)*.10,.13+lean,pane.y-.98+(.90+.12*abs(side))*up+nod);head.scale.setScalar(1.05);head.rotation.order='YXZ';head.rotation.y+=side*.9;head.rotation.z=-seek*.45+.05*sin(t*5);head.visible=up>.03
  }
  function downstairs(L,t){
    if(!L.crack)return;const a=L.t-L.crack,to=L.at.said+.5-L.crack;if(a<0||a>to+.3)return;
    const k=back(a/.4)*(1-smooth((a-to)/.28)),e=L.e;portrait(answers[L.a].p);
    // It swings wide open, or one could not look in from the panel. The dark covers the old handle.
    facing(gap_,e,0,-.695,1.10);gap_.visible=true;facing(door,e,-.45,-.665,0);door.rotation.y-=1.62*k+.04*sin(t*7)*k;door.visible=true;
    // Whoever lives there peeps round the edge.
    head.rotation.order='YXZ';facing(head,e,.50-.36*smooth((a-.2)/.4)*(1-smooth((a-to+.1)/.3))+.03*sin(t*2.2),-.62,1.02+.03*sin(t*6));head.rotation.y-=.35;head.scale.setScalar(.78);head.rotation.z=.10+.05*sin(t*4);head.visible=a>.2
  }
  function update(dt,t,g,walk,camera){
    if(!g||!g.core)return;game=g;const me=walk.lead(),lines=g.core.lines;
    // Whoever stands with his back to the wall has the lens right above a panel: that one steps aside.
    if(camera){eye.setFromMatrixPosition(camera.matrixWorld);for(let i=0;i<doors.length;i++){const p=spot(doors[i],panel.u,.3),off=hypot(p.x-eye.x,p.z-eye.z)<(near[i]?1.05:.9);if(off!==near[i]){near[i]=off;set(i,off?0:1)}}}
    glow.visible=mark.visible=thing.visible=room.visible=head.visible=door.visible=gap_.visible=wings[0].visible=wings[1].visible=confetti.visible=false;for(const c of treats)c.visible=false;
    // The nearest film is the one I see and hear. Two doors at once are far apart.
    let L=null,far=18;for(const id in lines){const d=hypot(lines[id].e.x-me.x,lines[id].e.z-me.z);if(d<far){far=d;L=lines[id]}}
    let e=L&&L.e,d=far;if(!e){d=6;for(const q of doors){const p=spot(q,panel.u,.5),k=hypot(p.x-me.x,p.z-me.z);if(k<d){d=k;e=q}}}
    if(e){
      const hot=L&&L.t>L.at.press&&L.t<L.at.said,k=hot?.75+.25*sin(t*14):L?.25:.42*(1-smooth((d-3)/3))*(.7+.3*sin(t*3.2));
      if(k>.02){const s=hot?.62:.40;facing(glow,e,panel.u,.345,hot&&L.t>L.at.talk?1.42:panel.y);glow.scale.set(s,s,1);glow.material.opacity=k;glow.visible=true}
    }
    const on=!!L&&far<11;let talks=false;
    if(L){
      drop(L,t);upstairs(L,t,camera);downstairs(L,t);
      // A cookie for everybody who was seen.
      if(L.verdict){let i=0;for(const h in L.fate)if(L.fate[h]===0){
        const a=L.t-L.verdict.at-.5,b=g.body(h),o=treats[i++];if(!b||!o||a<0||a>2.5)continue;
        const u=clamp(a),w=spot(L.e,0,.3),f=bites[h],s=sin(b.heading),c=cos(b.heading),X=b.x+s*f[0],Z=b.z+c*f[0],Y=(b.y||0)+f[1]+heightAt(b.x,b.z);
        o.position.set(mix(w.x,X,u),mix(pane.y,Y,u)+1.3*sin(PI*u)*(1-.3*u),mix(w.z,Z,u));if(u<1)o.rotation.set(a*9,a*5,0);else o.rotation.set(PI/2,b.heading,0);o.scale.setScalar(sizes.cookie*(u<1?mix(1.7,.78,u):max(.05,.78-.2*floor((a-1)/.34))));o.visible=true
      }}
      const w=g.words(L);
      if(w&&on){talks=true;if(said!==w.key){fresh=0;voice.say(w.who,w.text,clamp(1.15-far/13))}balloon(L,w,walk,camera,t)}
      const left=L.look?Math.ceil(L.look-L.t):0;
      if(on&&g.counting(L)&&left>0&&left<6){page();if(number){number.hidden=false;if(counted!==left){counted=left;number.lastChild.textContent=left}const u=1-(L.look-L.t)%1;number.style.transform='scale('+(1+.35*(1-smooth(u*3))).toFixed(2)+')'}}else if(number&&!number.hidden)number.hidden=true
    }else if(number&&!number.hidden)number.hidden=true;
    if(!talks&&said){said='';if(talk)talk.hidden=true;voice.stop()}
    voice.update(dt,talks&&!muted(),(note,n,who,gain)=>{if(kit)kit.play('bells-talk',{x:me.x,z:me.z},.9*gain,{note,n,voice:who})})
  }
  let kit=null;
  return {root,update,
    event(what,d,k){
      kit=k;const cat=h=>h==='cat'||h==='red',n=things.indexOf(d.thing);
      switch(what){
        case 'warm':if(!muted())voice.warm();break;
        case 'press':k.play('bells-key',d,1);k.burst('stars',d.x,d.y+.05,d.z,.35);break;
        case 'thud':k.play('bells-thud',d,.8);break;
        case 'scratch':k.play('bells-scratch',d,.9);break;
        case 'dial':k.play('bells-dial',d,1);break;
        case 'pick':k.play('bells-pick',d,1);break;
        case 'met':fresh=d.n;k.play('bells-met',{x:game.body(k.own()).x,z:game.body(k.own()).z},.6);break;
        case 'voice':if(d.who==='dog')k.woof();else if(cat(d.who))k.meow(d.who);else k.play('bells-hello',d,1);break;
        case 'window':k.play('bells-window',d,1);break;
        case 'creak':k.play('bells-creak',d,1);break;
        case 'throw':k.play('bells-throw',d,.8);if(d.thing==='confetti')k.play('bells-met',d,1);break;
        case 'plop':k.play('bells-plop',d,1,{n});k.burst('puffs',d.x,.1,d.z,.6);break;
        case 'got':k.play('bells-got',d,1,{n});k.burst(d.thing==='cookie'?'hearts':'stars',d.x,d.y,d.z,.8);
          if(d.me&&(!talk||talk.hidden))k.say(d.thing==='cookie'?'Ням! Вкусное печенье!':d.thing==='sock'?'Модная шапка! Из носка!':d.thing==='duck'?'Кря! Уточка на голове!':'Бум! Поймал винтик!',2.2);break;
        case 'alarm':k.play('bells-alarm',d,1);break;
        case 'count':k.play('bells-tick',d,1,{n:d.n});break;
        case 'snug':k.play('rustle',d,.7);break;
        case 'aha':k.play('bells-aha',d,1);break;
        case 'hm':k.play('bells-hm',d,1);break;
        case 'giggle':k.play('giggle',d,.9,{voice:['girl','dog','cat','red'].indexOf(d.who)});k.burst('hearts',d.x,.9,d.z,.5);break;
        case 'hush':voice.stop();hide();break
      }
    },
    clear(){voice.stop();hide()},
    dispose(){voice.stop();if(talk)talk.remove();if(number)number.remove();if(style)style.remove();talk=number=style=null;root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material){if(o.material.map)o.material.map.dispose();o.material.dispose()}});for(const id in geo)geo[id].dispose()}}
}
