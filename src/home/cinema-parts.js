import * as T from 'three';
import {group,box,ball,cyl,torus,rod,bake,texture} from '../kit.js';
import {cinemaIcons} from './cinema-icons.js';
import {cinemaGaps,cinemaRecipes} from './cinema-sounds.js';
import {HOME,HELD,FLOOR,lamp,lens,wall,shelf,cord,huge,arrow,cell,titles} from './cinema.js';
import {drawWall} from './paint-paper.js';
import {paint,films,runaway,chooser,W,H} from './cinema-shows.js';

// The cinema in the nursery, see cinema.js: the projector that has come down from its shelf, the blinds and their
// cord, the picture on the wall, the light in the air. The shadows on the picture are real ones: a second camera
// stands where the lamp is and draws whoever is in the light as a plain white shape, that is laid over the picture.
// At rest there are only the cord and its knob.
export {cinemaIcons,cinemaGaps,cinemaRecipes};
const {PI,sin,cos,min,max,abs,exp}=Math,soft=x=>{x=max(0,min(1,x));return x*x*(3-2*x)},glow=(m,order)=>{m.renderOrder=order;m.frustumCulled=false;return m};
const slats=15,topY=2.37,low=.92,layer=5,width=2.12;

export function cinemaParts({scene,world,models,lightDevice,reduced,loose,tools}){
  const root=group(scene);root.name='Cinema';
  // ---- The one on the kitchen shelf is baked into the room: shrunk to nothing while mine is about.
  const baked=loose('kitchen',[-1.76,1.7015,-1.18],[-1.515,1.80,-.94]),gone=new T.Matrix4().makeScale(0,0,0).setPosition(-1.65,1.68,-1.06);
  let hidden=false;const hide=on=>{if(on!==hidden){hidden=on;world.cinema=on;if(on)baked.copy(gone);else baked.identity()}};

  let body=null,strap,books,eye,blot;
  function build(){
    body=group(root);const g=group(body);
    box(g,0xf1efe6,0,0,0,.30,.13,.24,.022);box(g,0x2b303c,0,0,.117,.286,.112,.014,.012);
    cyl(g,0x1b1a21,-.062,0,.128,.056,.056,.02,20).rotation.x=PI/2;cyl(g,0xbac8c9,-.062,0,.139,.050,.050,.012,20).rotation.x=PI/2;cyl(g,0x3f8fb8,-.062,0,.146,.038,.038,.010,18).rotation.x=PI/2;cyl(g,0x14283a,-.062,0,.151,.022,.022,.006,14).rotation.x=PI/2;ball(g,0xffffff,-.073,.013,.153,.009);
    for(let i=0;i<4;i++)box(g,0x11141b,.045+i*.024,0,.126,.010,.060,.004);box(g,0x8ae8d3,.128,.040,.126,.014,.006,.004);
    for(const s of [-1,1])for(const e of [-1,1])ball(g,0xff8fb0,s*.115,-.074,e*.085,.026,.018,.034);
    for(let i=0;i<3;i++)ball(g,[0xff8fb0,0xffc62e,0x19b5c4][i],-.02+i*.042,.070,.02,.013,.010,.013);bake(g).castShadow=false;
    strap=group(body);for(const s of [-1,1])rod(strap,0xe2a862,[s*.13,.05,0],[s*.02,.27,0],.010);ball(strap,0xe2a862,0,.27,0,.030,.014,.014);bake(strap).castShadow=false;
    books=group(root,lamp.x-.02,0,lamp.z);box(books,0xe2475c,0,.040,0,.27,.045,.36,.006).rotation.y=.08;box(books,0xffe9c4,.012,.040,0,.268,.034,.345).rotation.y=.08;box(books,0x4f8fd0,0,.088,0,.25,.046,.33,.006).rotation.y=-.10;box(books,0xffe9c4,.012,.088,0,.248,.034,.316).rotation.y=-.10;box(books,0x74bf52,0,.135,0,.24,.044,.31,.006).rotation.y=.05;bake(books).castShadow=false;
    const spotMap=texture(64,64,c=>{const q=c.createRadialGradient(32,32,2,32,32,31);q.addColorStop(0,'#fff');q.addColorStop(.35,'rgba(220,250,255,.75)');q.addColorStop(1,'rgba(180,240,255,0)');c.fillStyle=q;c.fillRect(0,0,64,64)});
    eye=glow(new T.Sprite(new T.SpriteMaterial({map:spotMap,transparent:true,depthWrite:false,blending:T.AdditiveBlending})),64);root.add(eye);
    blot=new T.Mesh(new T.CircleGeometry(.20,18),new T.MeshBasicMaterial({color:0x3a2418,transparent:true,opacity:.20,depthWrite:false}));blot.rotation.x=-PI/2;blot.renderOrder=3;root.add(blot)
  }

  // ---- The blinds: slats in one draw call, and a cord with a pompon
  const line=new T.Mesh(new T.CylinderGeometry(.0065,.0065,1,6),new T.MeshLambertMaterial({color:0xc98f52})),knob=new T.Mesh(new T.SphereGeometry(.042,12,8),new T.MeshLambertMaterial({color:0xff7fa0})),hang=group(root,cord.x,2.62,cord.z);
  hang.add(line,knob);line.castShadow=knob.castShadow=false;
  let blinds=null,shown=-1,swing=0,kick=0,ropeAt=0,turns=0;const M=new T.Matrix4(),Q=new T.Quaternion(),P=new T.Vector3(),ONE=new T.Vector3(1,1,1),X=new T.Vector3(1,0,0);
  function roller(p){
    if(p<.012){if(blinds)blinds.visible=false;shown=-1;return}
    if(!blinds){blinds=new T.InstancedMesh(new T.BoxGeometry(width,.092,.010),new T.MeshLambertMaterial({color:0xffffff}),slats);const c=new T.Color();for(let i=0;i<slats;i++)blinds.setColorAt(i,c.setHex(i===slats-1?0xff8fb0:i%2?0xffe3b0:0xfff6e2));blinds.frustumCulled=false;blinds.castShadow=false;root.add(blinds)}
    blinds.visible=true;if(abs(p-shown)<.0004)return;shown=p;Q.setFromAxisAngle(X,.30+.75*(1-soft(p*1.6-.6)));
    for(let i=0;i<slats;i++){P.set(8.15,topY-(topY-low)*p*(i+1)/slats,-5.298);M.compose(P,Q,ONE);blinds.setMatrixAt(i,M)}blinds.instanceMatrix.needsUpdate=true
  }

  // ---- The picture, the shadows upon it, the light on its way there
  let screen=null,shade,beam,dust,spots,can,target,eyeCam,plain,drawn=-9,count=0,sheet=0,flip=false;const specks=lightDevice?22:44,rand=(i,k)=>{const v=sin(i*91.7+k*37.1)*917.3;return v-Math.floor(v)};
  function unroll(){
    can=document.createElement('canvas');can.width=W;can.height=H;const map=new T.CanvasTexture(can);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
    const w=wall.z1-wall.z0,h=wall.y1-wall.y0,geo=new T.PlaneGeometry(w,h),y=(wall.y0+wall.y1)/2,z=(wall.z0+wall.z1)/2;
    screen=glow(new T.Mesh(geo,new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})),62);screen.name='CinemaWall';screen.position.set(wall.x,y,z);screen.rotation.y=-PI/2;root.add(screen);
    const n=lightDevice?192:384;target=new T.WebGLRenderTarget(n,Math.round(n*.6),{minFilter:T.LinearFilter,magFilter:T.LinearFilter,generateMipmaps:false});
    shade=glow(new T.Mesh(geo,new T.MeshBasicMaterial({color:0x1d1233,alphaMap:target.texture,transparent:true,depthWrite:false,opacity:.8,toneMapped:false})),63);shade.position.set(wall.x-.004,y,z);shade.rotation.y=-PI/2;root.add(shade);
    // Not in the middle before the wall: a skewed pyramid, as with a real lens that is shifted.
    eyeCam=new T.PerspectiveCamera();eyeCam.position.set(lens.x,lens.y,lens.z);eyeCam.rotation.y=-PI/2;eyeCam.updateMatrixWorld(true);eyeCam.layers.set(layer);
    const D=wall.x-lens.x,k=.16/D;eyeCam.near=.16;eyeCam.far=D-.03;eyeCam.projectionMatrix.makePerspective((wall.z0-lens.z)*k,(wall.z1-lens.z)*k,(wall.y1-lens.y)*k,(wall.y0-lens.y)*k,.16,D-.03);eyeCam.projectionMatrixInverse.copy(eyeCam.projectionMatrix).invert();
    plain=new T.MeshBasicMaterial({color:0xffffff,side:T.DoubleSide,fog:false,toneMapped:false});
    const a=[lens.x+.02,lens.y,lens.z],c=[[wall.y0,wall.z0],[wall.y1,wall.z0],[wall.y1,wall.z1],[wall.y0,wall.z1]],pos=[],col=[];
    for(let i=0;i<4;i++){const u=c[i],v=c[(i+1)%4];pos.push(...a,wall.x-.03,u[0],u[1],wall.x-.03,v[0],v[1]);col.push(1,1,1,.10,.12,.16,.10,.12,.16)}
    const bg=new T.BufferGeometry();bg.setAttribute('position',new T.Float32BufferAttribute(pos,3));bg.setAttribute('color',new T.Float32BufferAttribute(col,3));
    beam=glow(new T.Mesh(bg,new T.MeshBasicMaterial({color:0xcfeaff,vertexColors:true,transparent:true,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide,forceSinglePass:true,toneMapped:false})),61);root.add(beam);
    const dg=new T.BufferGeometry();dg.setAttribute('position',new T.BufferAttribute(new Float32Array(specks*3),3));dust=glow(new T.Points(dg,new T.PointsMaterial({color:0xfff4d6,size:.022,map:eye.material.map,transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:.7,toneMapped:false})),61);root.add(dust);
    const n2=20,pg=new T.BufferGeometry(),pc=[];for(let i=0;i<n2;i++)pc.push(...[[1,.35,.65],[.3,.8,1],[1,.85,.3],[.55,1,.45]][i%4]);pg.setAttribute('position',new T.BufferAttribute(new Float32Array(n2*3),3));pg.setAttribute('color',new T.Float32BufferAttribute(pc,3));
    spots=glow(new T.Points(pg,new T.PointsMaterial({vertexColors:true,size:.44,map:eye.material.map,transparent:true,depthWrite:false,depthTest:false,blending:T.AdditiveBlending,opacity:0,toneMapped:false})),61);root.add(spots)
  }
  // The arrows and the strip of film, one plane before the lower edge of the picture. Drawn anew only when it changes.
  let pick=null,open=0,wrote='',older=null,newer=null,slip=9,way=1,ran0=-1;const press=[0,0],size=lightDevice?210:360,band=.48,screenSize=new T.Vector2();
  const spotOn=r=>i=>{const p=i<2?arrow(i,r):cell(i-2,r);return {x:p.z-wall.z0,y:p.y-wall.y0}};
  function chooserOn(g,k,dt,camera){
    if(!(k>.02)){if(pick)pick.visible=false;return}
    if(!pick){const q=document.createElement('canvas'),w=wall.z1-wall.z0;q.width=Math.round(w*size);q.height=Math.round(band*size);const map=new T.CanvasTexture(q);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;
      pick=glow(new T.Mesh(new T.PlaneGeometry(w,band),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,toneMapped:false})),64);pick.can=q;pick.name='CinemaPick';pick.position.set(wall.x-.02,wall.y0+band/2,(wall.z0+wall.z1)/2);pick.rotation.y=-PI/2;root.add(pick)}
    // Where a metre on the wall is only a few pixels the arrows are bigger: a finger has to hit them.
    world.renderer.getSize(screenSize);g.now.knob=screenSize.y/(2*Math.tan(camera.fov*PI/360)*2.95)<175?.21:.16;
    open+=((g.now.strip>.35?1:0)-open)*(1-exp(-dt*9));if(open<.01)open=0;for(const i of [0,1])press[i]=max(0,press[i]-dt*3.5);
    pick.visible=true;pick.material.opacity=k;const now=[g.film.n,g.now.knob,open.toFixed(2),press[0].toFixed(1),press[1].toFixed(1)].join();if(now===wrote)return;wrote=now;
    chooser(pick.can.getContext('2d'),pick.can.width,pick.can.height,size,g.now.knob,spotOn(g.now.knob),g.film.n,soft(open),press);pick.material.map.needsUpdate=true
  }
  // Another show comes: the film runs on by one picture, the old one goes out on one side, the new one comes in.
  function runOn(n){if(!can||n===ran0)return;way=ran0<0||(n-ran0+9)%9<5?1:-1;ran0=n;if(!older){older=document.createElement('canvas');newer=document.createElement('canvas');for(const q of [older,newer]){q.width=W;q.height=H}}const c=older.getContext('2d');c.clearRect(0,0,W,H);c.drawImage(can,0,0);slip=0;press[way>0?1:0]=1}
  function slide(){
    const e=soft(slip/.42),gap=26,c=can.getContext('2d'),n=newer.getContext('2d');n.clearRect(0,0,W,H);n.drawImage(can,0,0);c.fillStyle='#17101f';c.fillRect(0,0,W,H);c.drawImage(older,-way*e*(W+gap),0);c.drawImage(newer,way*(1-e)*(W+gap),0);
    c.fillStyle='#fff3dc';for(let i=0;i<11;i++)c.fillRect(way*(1-e)*(W+gap)-way*(way>0?gap*.68:-W-gap*.32),i*28+6,gap*.36,14)
  }
  // In the show of the mouse one of them has run out of the picture: it tears round it, on the wall.
  let mouse=null,ran=0,step=-1;
  function scamper(k,dt){
    if(!(k>.02)){if(mouse)mouse.visible=false;return}
    if(!mouse){const q=document.createElement('canvas');q.width=128;q.height=80;const map=new T.CanvasTexture(q);map.colorSpace=T.SRGBColorSpace;map.generateMipmaps=false;map.minFilter=T.LinearFilter;mouse=glow(new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,toneMapped:false})),62);mouse.can=q;mouse.scale.set(.40,.25,1);root.add(mouse)}
    // Runs, stops, puts out its tongue, runs. Its feet are always on the edge of the picture.
    const c=clock%5,go=c<4?1:0,out=.10,w=wall.z1-wall.z0+2*out,h=wall.y1-wall.y0+2*out;ran=(ran+dt*go*1.5)%(2*w+2*h);
    const e=ran<w?0:ran<w+h?1:ran<2*w+h?2:3,u=ran-[0,w,w+h,2*w+h][e],hop=.02*abs(sin(clock*15))*go,z0=wall.z0-out,z1=wall.z1+.03,y0=wall.y0-out,y1=wall.y1+out;
    mouse.visible=true;mouse.material.opacity=k;mouse.material.rotation=-e*PI/2;mouse.position.set(wall.x-.02,e===0?y1+hop:e===1?y1-u:e===2?y0-hop:y0+u,e===0?z0+u:e===1?z1+hop:e===2?z1-u:z0-hop);
    const n=Math.floor(clock*12);if(n!==step){step=n;runaway(mouse.can.getContext('2d'),go?n*1.4:0,!go);mouse.material.map.needsUpdate=true}
  }
  // The mirror ball of the disco throws its spots all over the room.
  function whirl(k){
    spots.visible=k>.01;if(!spots.visible)return;spots.material.opacity=k;const a=spots.geometry.attributes.position.array,n=a.length/3;
    for(let i=0;i<n;i++){const w=clock*.55+i*2.4,x=sin(w),z=cos(w),y=.16+.9*abs(sin(i*1.7+clock*.2)),d=min(abs(x)>.01?(x>0?1.78:1.30)/abs(x):9,abs(z)>.01?(z>0?1.3:2.6)/abs(z):9)*(.45+.55*rand(i,6));a[i*3]=8.15+x*d;a[i*3+1]=d>1.5?y*2.2:.03;a[i*3+2]=-2.7+z*d}
    spots.geometry.attributes.position.needsUpdate=true
  }
  const tagged={};
  function shadows(g){
    let any=false;
    for(const h of ['girl','dog','cat','red']){
      const b=g.here(h)&&g.bodyOf(h);if(!b||b.x<lens.x+.2||b.x>9.9||b.z<-4.6||b.z>-1.1)continue;any=true;
      const m=models[h];if(m&&(tagged[h]!==m.root||count%90===0)){tagged[h]=m.root;m.root.traverse(o=>{if(o.isMesh)o.layers.enable(layer)})}
    }
    count++;shade.visible=any;if(!any)return;
    // Half as often is enough for an old one.
    if(lightDevice&&(flip=!flip))return;
    const r=world.renderer,bg=scene.background,over=scene.overrideMaterial,color=r.getClearColor(new T.Color()),alpha=r.getClearAlpha(),was=r.getRenderTarget(),auto=r.shadowMap.needsUpdate;
    scene.background=null;scene.overrideMaterial=plain;r.setClearColor(0x000000,1);r.setRenderTarget(target);r.shadowMap.needsUpdate=false;r.clear();r.render(scene,eyeCam);
    r.setRenderTarget(was);r.setClearColor(color,alpha);r.shadowMap.needsUpdate=auto;scene.background=bg;scene.overrideMaterial=over
  }

  // ---- Where the projector is
  const at={x:0,y:0,z:0},V=new T.Vector3();let awake=0,facing=0,wasDim=0,clock=0,bright=0;
  function carry(g,w,dt){
    const p=g.proj,out=p.kind!==HOME||awake>0||p.t<.6;if(!out){hide(false);if(body){body.visible=books.visible=eye.visible=blot.visible=false}return}
    if(!body)build();hide(true);body.visible=true;g.place(at);const set=g.set();books.visible=set;
    let turn=facing,tilt=0,roll=0,hold=p.kind===HELD?g.bodyOf(p.who):null,s=.35;
    if(p.kind===HOME){turn=PI/2;at.y+=awake>0?.05*abs(sin(clock*13)):0;roll=awake>0?.10*sin(clock*19):0}
    else if(hold){
      turn=hold.heading;const step=min(1,hold.pace||0);
      if(p.who==='dog'){const m=world.grip;m.updateWorldMatrix(true,false);m.getWorldPosition(V);at.x=V.x+sin(turn)*.03;at.z=V.z+cos(turn)*.03;at.y=max(.12,V.y-.27);s=1;roll=.16*sin(clock*8)*step;turn+=.12*sin(clock*5.3)*step}
      else if(p.who==='girl'){at.y+=.012*sin(clock*14)*step;tilt=-.10}
      else{at.y+=.012*abs(sin(clock*12))*step;roll=.05*sin(clock*12)*step}
    }else if(set){turn=PI/2;tilt=-.24;const n=g.film.on?1:0;roll=.012*sin(clock*31)*n;s=.30}
    const k=min(1,p.t/.52);if(p.from&&k<1){const e=soft(k),y=.34*sin(PI*k);at.x=p.from.x+(at.x-p.from.x)*e;at.z=p.from.z+(at.z-p.from.z)*e;at.y=p.from.y+(at.y-p.from.y)*e+y;roll+=.5*sin(PI*k)}
    let d=turn-facing;d=Math.atan2(sin(d),cos(d));facing+=d*(1-exp(-dt*14));
    body.position.set(at.x,at.y,at.z);body.rotation.set(tilt,facing,roll,'YXZ');strap.scale.y=s;
    blot.visible=!set&&at.y<1.2;blot.position.set(at.x,.024,at.z);blot.material.opacity=.24*(1-min(.8,at.y*.7));
    const lit=g.film.on||awake>0;eye.visible=lit;if(lit){V.set(-.062,0,.19).applyEuler(body.rotation);eye.position.set(at.x+V.x,at.y+V.y,at.z+V.z);eye.scale.setScalar((g.film.on?.34:.22)+.02*sin(clock*23));eye.material.opacity=.85}
  }

  // The album temporarily borrows just the lamp and its light. Never move the real cinema's
  // projector or change its film, clock, scores, controls or blind when a child shows a picture.
  let picture=null,version=-1;
  const stand={proj:{kind:FLOOR,t:1},set:()=>true,place(p){p.x=lamp.x;p.z=lamp.z;p.y=.248},
    film:{on:true,n:0,count:0},blind:{p:1,shut:1},now:{},pulls:{}};
  function update(dt,t,g,w,camera){
    const paper=w.picture&&w.picture();
    if(paper!==picture){if(!paper)bright=0;picture=paper;version=-1;drawn=-9;slip=9}
    if(paper){stand.bodyOf=w.body;stand.here=w.here;g=stand}
    if(!g||!g.film)return;clock+=dt;awake=max(0,awake-dt);g.now.aspect=camera.aspect;const f=g.film,p=g.blind.p;
    carry(g,w,dt);roller(p);
    // The cord goes down with the hand and dances afterwards.
    let pull=0,held=false;for(const h in g.pulls){const q=g.pulls[h];pull=max(pull,q.p);if(q.hold)held=true}
    kick=max(0,kick-dt*.8);swing=.16*kick*sin(clock*9)+(reduced?0:.008*sin(t*1.1));const long=1.44+.36*(held||pull?pull:0)-.30*soft(kick*1.5-.5);
    line.scale.y=long;line.position.y=-long/2;knob.position.y=-long-.02;hang.rotation.x=swing*.4;hang.rotation.z=swing;
    if(held&&(ropeAt-=dt)<0){ropeAt=.13;tools.play('cinema-rope',cord,.9,{n:turns++})}else if(!held)turns=0;
    // Dark only for those who are in the room.
    const me=g.bodyOf(tools.own()),inside=!!me&&me.x>6.25&&me.z<-1.36&&me.z>-5.4,face=f.count>=5&&f.since>2.9&&f.since<4.9&&g.now.inn,want=inside&&g.blind.shut&&p>.35?(f.on?face?.42:.66:.46):0;
    if(want!==wasDim){wasDim=want;tools.dim(want,{seconds:want&&!face?.7:.35})}
    // From other rooms nobody sees it.
    const near=!!me&&me.x>5.2&&me.z<1.9,on=f.on&&near;if(!on&&!screen)return;if(!screen){if(!eye)return;unroll()}
    bright+=((on?1:0)-bright)*(1-exp(-dt*7));const show=bright>.02&&near;screen.visible=beam.visible=dust.visible=show;if(!show){shade.visible=spots.visible=false;scamper(0,0);chooserOn(g,0);return}
    const night=soft(p*1.25-.25);
    screen.material.opacity=bright*(.13+.87*night);beam.material.opacity=bright*(.02+.055*night)*(1+.05*sin(clock*17));dust.material.opacity=face?0:.75*night*bright;
    sheet+=dt;slip+=dt;if(ran0<0)ran0=f.n;
    if(paper){
      if(version!==paper.version){
        version=paper.version;
        const c=can.getContext('2d');
        if(paper.canvas){
          // A 4:3 storybook on the wide wall. Keep the whole sheet, including the edges.
          const page=paper.canvas,k=min(can.width/page.width,can.height/page.height);
          const width=page.width*k,height=page.height*k;
          c.save();c.setTransform(1,0,0,1,0,0);c.fillStyle='#29365d';c.fillRect(0,0,can.width,can.height);
          c.drawImage(page,(can.width-width)/2,(can.height-height)/2,width,height);c.restore()
        }else drawWall(c,paper);
        screen.material.map.needsUpdate=true
      }
    }else if(sheet-drawn>(lightDevice?.09:.045)||drawn<0||slip<.5){drawn=sheet;paint(can.getContext('2d'),g,tools.own());if(slip<.42&&older)slide();screen.material.map.needsUpdate=true}
    chooserOn(g,!paper&&inside&&!face&&night>.5?bright*soft(night*2-1):0,dt,camera);
    const a=dust.geometry.attributes.position.array;for(let i=0;i<specks;i++){const s=.12+.86*rand(i,1),u=((rand(i,2)+clock*.014*(1+rand(i,4))+.02*sin(clock*.6+i))%1),v=((rand(i,3)+clock*.010)%1);a[i*3]=lens.x+(wall.x-lens.x)*s;a[i*3+1]=lens.y+(wall.y0+(wall.y1-wall.y0)*v-lens.y)*s;a[i*3+2]=lens.z+(wall.z0+(wall.z1-wall.z0)*u-lens.z)*s}dust.geometry.attributes.position.needsUpdate=true;
    scamper(films[f.n].id==='mouse'?night*bright*.92:0,dt);whirl(films[f.n].id==='disco'?.55*night*bright:0);
    if(night>.25){shade.material.opacity=(paper?.44:.66)*night*bright;shadows(g)}else shade.visible=false
  }
  const giggles={girl:1,dog:.9,cat:1.1,red:.95};
  function event(what,d,q){
    if(what==='wake'){awake=.85;q.play('cinema-wake',d,1);if(d.h==='dog')q.woof(.5);else if(d.h!=='girl')q.meow(d.h,.6)}
    else if(what==='proj'){awake=0;q.play(d.kind===HELD?'cinema-hop':'cinema-down',d,1)}
    else if(what==='on')q.play('cinema-on',d,1);
    else if(what==='next'){runOn(d.n);q.play('cinema-on',d,.8)}
    else if(what==='title')q.say(titles[d.n],1.6);
    else if(what==='whip'||what==='open'){kick=1;q.play('cinema-roll',d,1)}
    else if(what==='shut'){kick=.5;q.play(d.how===2?'cinema-dust':'cinema-click',d,1);if(d.how===2)for(const x of [7.5,8.2,8.9])q.burst('puffs',x,.95,-5.1)}
    else if(what==='land')q.play('oof',d,.7);
    else if(what==='act'){
      if(d.kind==='swat')q.play('cinema-swat',d,1);else if(d.kind==='sneeze')q.play('sneeze',d,.7);else if(d.kind==='laugh')q.play('giggle',d,.55*(giggles[d.h]||1),{voice:['girl','dog','cat','red'].indexOf(d.h)});
      else if(d.kind==='whip')q.play('gasp',d,.8)
    }
    else if(what==='hit'){q.play('cinema-hit',d,1,{n:d.k-1+(d.n%3)});q.burst('stars',wall.x-.15,d.y,d.z)}
    else if(what==='miss')q.play('cinema-tongue',d,.9);
    else if(what==='huge'||what==='startle')q.play('gasp',d,.9);
    else if(what==='finale'){q.play('cinema-fin',d,1);for(const z of [-3.5,-2.6,-1.7])q.burst('stars',wall.x-.2,2.3,z)}
  }
  function clear(){
    hide(false);picture=null;version=-1;drawn=-9;awake=0;kick=0;wasDim=0;bright=0;roller(0);if(body)body.visible=books.visible=eye.visible=blot.visible=false;if(screen)screen.visible=shade.visible=beam.visible=dust.visible=false;if(pick)pick.visible=false;slip=9;ran0=-1;open=0;scamper(0,0)
  }
  return {root,update,event,clear,dispose(){clear();if(target)target.dispose()}}
}
