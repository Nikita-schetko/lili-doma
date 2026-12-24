import {go,bump,hold,mix,way,sin,cos,max,min,abs,PI,toes} from './nook-acts.js';
import {spring,laid} from './nook-a-kit.js';

// The wardrobe in the living room, its left door. The door creaks, a jump, coats and dresses
// swing, and half of him did not get in: a round bottom, a tail, two legs that paddle in the air.
// Whoever looks out comes from between the dresses with something on his head, and every time it
// is something else. Of the girl one sees two feet. The baked front of the wardrobe steps back meanwhile, so there is room behind the door.
// Its own space: x along the room, z out of the door.
const at={x:1.792,z:-2.214},base={x:-at.z,y:0,z:-2.7+at.x,turn:-PI/2,pitch:0,roll:0},floor=.588;
const spot={x:1.10,z:-1.33,h:PI/2};
const time={in:h=>h==='girl'?2.8:2.3,out:h=>h==='girl'?1.9:1.7};
const P={x:0,y:0,z:0,yaw:0,pitch:0,roll:0};

function pet(q,o,f){
  const {t,phase,time:c,cats:p,dog}=q,live=phase==='stay',out=live?q.peek:0,cx=-.17,small=dog?.90:.97;let k=1,up=0,sit=0,round=0,door=1.40,hat=0,part=0;
  // Stuck: the belly on the edge, everything before it deep in the clothes.
  const hang=dog?.30:.385,far=dog?.37:.33;let y=hang,z=far;
  if(phase==='in'){
    // The paw at the door, it creaks. A jump, and the door comes back at him: thump.
    const hook=hold(t,.06,.52,.16,.12),aim=hold(t,.4,.86,.12,.08);f.paw=hook;f.px=-.04;f.py=dog?.44:.32;f.pz=(dog?.40:.32)-.14*go(t,.25,.5);f.hx=-.1*hook;f.wide=.4*hook;f.wag=1;
    p.crouch=aim;p.launch=bump(t,.82,1.0);p.rise=bump(t,.88,1.14);p.reach=bump(t,1.0,1.24);
    k=go(t,.84,1.22);up=.10*bump(t,.84,1.26);door=way(t,[.24,0],[.62,1.75],[1.35,1.75],[1.66,1.26],[1.80,1.56],[2.05,1.40]);part=hold(t,.95,1.6,.1,.3);
    f.squash=-.45*bump(t,1.64,1.92);o.pace=.9*hold(t,1.2,2.3,.1,.01)
  }else if(phase==='out'){
    // He slides out backwards, sits, and looks round as if nothing had been.
    k=1-go(t,.14,.58);up=.05*bump(t,.10,.6);door=way(t,[0,1.40],[.3,1.75],[.9,1.6],[1.5,0]);part=hold(t,0,.5,.1,.2);o.pace=.8*hold(t,0,.4,.05,.1)+.5*hold(t,.62,1.05,.08);
    f.sit=hold(t,.5,.8,.1,.15);f.squash=-.35*bump(t,.5,.74);f.hz=.3*sin(t*32)*hold(t,1.05,1.5,.1);f.shut=.6*hold(t,1.05,1.5,.1)
  }else{
    // In with the rest, round in the dark, and a face comes out between the dresses.
    const deep=go(out,.02,.34);round=go(out,.18,.52);y=mix(hang,floor,deep);z=mix(far,.02,deep)+.09*go(out,.5,1);sit=go(out,.2,.5);
    door=mix(1.40+.05*sin(c*2.3)+.14*q.stir*sin(c*17)+.10*q.found*sin(c*24),mix(.55,1.8,go(out,.45,.85)),go(out,.12,.40))+.35*sin(PI*q.knock)+.32*q.crowd*(1-out);hat=go(out,.36,.44);part=go(out,.4,.85);
    const g=go(out,.5,1);f.hy=(.10+.34*sin(c*1.0))*g;f.hz=(.14*sin(c*1.3)+.10)*g;f.wide=(.35+.35*sin(c*1.6))*g;f.mouth=(dog?.3:0)*g;f.hx=.06*g;f.neck=.35*g;
    // Two hops to get in: nothing. When somebody stands there the legs hang quite still.
    const try1=Math.pow(max(0,sin(c*1.15)),6)*(1-deep)*(1-q.near);y+=.045*try1*abs(sin(c*9))+.05*sin(PI*q.knock)*(1-deep);z-=.03*try1;o.pace=(1-deep)*(.12+.85*try1+.8*q.stir)*(1-.85*q.near*(1-q.found));f.squash=.10*q.near*(1-deep)
  }
  const stuck=(live?1-go(out,.02,.3):phase==='in'?go(t,1.0,1.3):1-go(t,.1,.4));
  // The nose rummages at the bottom of it all.
  f.aim=max(f.aim,stuck);f.ax=.10*sin(c*1.4);f.ay=(dog?.50:.30)+.05*sin(c*2.1);f.az=dog?.50:.36;f.wag=max(f.wag,stuck);
  P.x=cx+.05*q.wig*(live?1:0);P.y=y;P.z=z;P.yaw=PI+PI*round+.12*sin(c*16)*q.stir*(live?1:0)+.10*sin(c*9)*stuck*(1-q.near);P.pitch=.10*stuck;P.roll=0;laid(q,o,base,P,k);o.y+=up;
  if(phase==='out')o.yaw=PI*go(t,.62,1.08);else if(phase==='in'&&k<1)o.yaw*=k;
  f.sit=max(f.sit,sit);o.size=mix(1,small,k);q.ground=k>.5&&!stuck?floor:0;q.shade=k>.04&&k<.96?0:.7;
  q.door=door*q.k;q.hat=hat;q.part=part;q.shown=k
}
function girl(q,o,f){
  const {t,phase,time:c}=q,live=phase==='stay',out=live?q.peek:0;let k=1,up=0,seat=1,turned=1,door=1.5,part=0,hat=0;
  if(phase==='in'){
    f.right=hold(t,.05,.7,.18,.15);f.rx=.08;f.ry=.86;f.rz=.36-.12*go(t,.25,.6);f.hy=.4*hold(t,.1,.6,.2);turned=go(t,.72,1.15);k=go(t,.95,1.5);up=.13*bump(t,.92,1.56);seat=go(t,1.05,1.5);
    door=way(t,[.24,0],[.7,1.85],[1.7,1.85],[2.2,1.44],[2.5,1.5]);part=hold(t,1.0,2.1,.2,.4);o.pace=.4*hold(t,.7,1.1,.08);o.crouch=.4*bump(t,.8,1.1);f.laugh=.8*hold(t,1.5,2.4,.12,.2);
    const hush=hold(t,2.0,2.8,.15,.01);f.right=max(f.right,hush);if(hush>f.right*.9&&t>1.5){f.rx=0;f.ry=.495;f.rz=.12}
  }else if(phase==='out'){k=1-go(t,.5,1.05);up=.13*bump(t,.46,1.1);seat=1-go(t,.55,.95);door=way(t,[0,1.5],[.3,1.85],[1.2,1.75],[1.75,0]);part=hold(t,0,1.1,.1,.3);f.laugh=.85*hold(t,.1,1.9,.12,.15);f.squash=-.3*bump(t,1.05,1.35);o.crouch=.3*bump(t,1.0,1.35)}
  else{
    door=1.5+.05*sin(c*2)+.3*go(out,.2,.7)+.25*sin(PI*q.knock)+.10*q.stir*sin(c*17);part=go(out,.3,.85);hat=go(out,.02,.08);const g=go(out,.45,1);
    // She pushes the dresses aside with both hands.
    f.right=f.left=g;f.rx=-.20;f.lx=.20;f.ry=f.ly=.40;f.rz=f.lz=.16;f.lean=.85*g;f.hy=.32*sin(c*1.0)*g;f.hz=.12*sin(c*1.3)*g;f.laugh=max(.7*q.stir,.8*q.found,g*.7*hold((c*.24)%1,.4,.85,.08));f.wide=.5*g*(1-f.laugh)
  }
  P.x=-.21+.05*q.wig*(live?1:0);P.y=mix(floor,floor-.075,seat);P.z=mix(-.02,-.005,seat);P.pitch=P.roll=0;P.yaw=phase==='in'?mix(PI,2*PI,turned):2*PI;laid(q,o,base,P,k);o.y+=up;
  if(phase==='in'&&k<1)o.yaw=PI*turned;else if(phase==='out')o.yaw=PI;
  f.seat=seat;q.toes=(live?1:phase==='in'?go(t,2,2.6):1-go(t,0,.2));q.ground=k>.5?floor:0;q.shade=k>.04&&k<.96?0:.7;q.door=door*q.k;q.hat=hat;q.part=part;q.shown=k
}

// How each of them sits on whose head: size, up, ahead, tipped back.
const fits={girl:[[1.20,.130,-.010,-.16],[1.28,.095,-.004,-.10],[1.16,.092,-.010,-.14]],dog:[[1.0,.108,-.012,-.16],[1.0,.105,-.012,-.14],[1.0,.105,-.012,-.16]],cat:[[.86,.070,-.022,-.18],[.90,.062,-.022,-.16],[.88,.064,-.022,-.18]]};
export const closet={
  id:'closet',room:'lounge',label:'В шкаф!',icon:'nook-closet',time,
  spots:[spot],near:.8,finger:[[1.84,1.5,-1.15,.3],[1.84,1.0,-1.15,.26],[1.84,1.95,-1.15,.26],[1.84,1.5,-.68,.26],[1.84,1.95,-.68,.26]],
  finders:[[0,0],[-.26,.02],[-.42,.10]],
  look:[[.60,-1.62],[.50,-2.25],[1.12,-2.35],[.92,-2.98]],
  grab:q=>q.girl?[.49,.02,.64]:[.53,-.24,q.dog?.80:.78],
  pose(q,o,f){q.door=q.hat=q.part=0;(q.girl?girl:pet)(q,o,f)},after:toes,
  shot(q,wide){
    const k=q.crowd,m=(a,b)=>a+(b-a)*k,p=q.phase==='stay'?go(q.peek,.1,.9):0,g=q.girl?1:0,r=q.phase==='stay'?1:q.phase==='in'?go(q.t,1.1,2.0):1-go(q.t,.1,.6),b=(a,c)=>a+(c-a)*r;
    // He comes out towards the lens: back, and down.
    const e=q.phase==='out'?go(q.t,.12,.8):q.phase==='in'?.5*(1-go(q.t,.75,1.4)):0,away=(v,w)=>mix(v,w,e);
    // With friends about one sees the room where they look too: past the hood of the pram, the open leaf
    // is in nobody's way.
    return wide?[m(away(b(-.28,.44+.12*p),-.92),-.40-.5*e),m(b(1.18,1.10+.10*p),1.52),m(away(b(-1.12,-1.34+.14*p),-1.0),-.95),m(away(b(1.6,1.84),1.25),1.36),m(away(b(.68+.08*g,.78+.29*p),.46+.12*g),.74-.16*e),m(away(b(-1.18,-1.10-.04*p),-1.26),-1.66),m(b(57,46-4*p+4*g),54)]:[m(away(b(-.38,.26+.10*p),-.9),.10-.6*e),m(b(1.32,1.25+.05*p),1.45),m(-1.20,-.55),m(away(b(1.5,1.8),1.2),1.58-.2*e),m(away(b(.72,.82+.26*p),.50+.1*g),.82-.2*e),m(-1.13,-1.14),m(b(67,57-4*p),62)]
  },
  prop(kit){
    const T=kit.T,box=(a,b)=>[[at.x+a[0],a[1],at.z+a[2]],[at.x+b[0],b[1],at.z+b[2]]],leaf=box([-.4812,.585,.300],[-.0025,2.449,.47]);
    const door=kit.loose('lounge',leaf[0],leaf[1]),front=[box([-.545,.05,.2985],[.545,.115,.3228]),box([-.545,2.452,.2985],[.545,2.5,.3228])].map(([a,b])=>kit.loose('lounge',a,b));
    const hinge=new T.Matrix4(),turn=new T.Matrix4(),decor=kit.decor('lounge');decor.updateWorldMatrix(true,false);
    const inside=wardrobe(T),hats=[ushanka(T),straw(T),bobble(T)],swing=spring(60,3.2),aside=spring(170,18),gate=spring(210,17),heads={},V=new T.Vector3(),size=new T.Vector3(),turned=new T.Quaternion(),M=new T.Matrix4(),e=new T.Euler();
    inside.matrixAutoUpdate=false;inside.matrix.copy(decor.matrixWorld).multiply(M.makeTranslation(at.x,0,at.z));kit.scene.add(inside);for(const h of hats){h.visible=false;h.matrixAutoUpdate=false;h.frustumCulled=false;h.name='Nook hat';kit.scene.add(h)}inside.visible=false;inside.name='Nook wardrobe';
    let open=false,which=0,worn=false,last=0;
    function room(v){if(open===v)return;open=v;inside.visible=v;for(const q of front)v?q.makeTranslation(0,0,-.55):q.identity()}
    function shut(){room(false);door.identity();for(const h of hats)h.visible=false;gate.zero();swing.zero();aside.zero();worn=false}
    return {
      update(list,dt,t){
        const q=list[0];if((!q||!q.model)&&!open)return;
        const to=q&&q.model?q.door:0,a=max(0,gate.step(to,dt));
        if(!q&&a<.012&&gate.still()){shut();return}
        room(true);
        hinge.makeTranslation(at.x-.4805,0,at.z+.332);turn.makeRotationY(-a);door.copy(hinge).multiply(turn);hinge.makeTranslation(-(at.x-.4805),0,-(at.z+.332));door.multiply(hinge);
        // What hangs in there swings with everything, and makes way for a face.
        const wild=q?.7*q.stir+.8*q.found+sin(PI*q.knock):0;last+=(((q?q.shown:0)>.5?1:0)-last)*(1-Math.exp(-dt*14));
        swing.step(.06*last+.05*wild*sin(t*15),dt);inside.hang(swing.x+.012*sin(t*1.7)*(q?1:0),aside.step(q?q.part:0,dt),q&&q.girl?-.235:-.17,t);
        const on=!!q&&q.hat>.01;if(on&&!worn)which=(which+1)%hats.length;worn=on;
        for(let i=0;i<hats.length;i++)hats[i].visible=on&&i===which;
        if(on){
          let h=heads[q.h];if(!h||h.of!==q.model)h=heads[q.h]={of:q.model,at:q.model.root.getObjectByName('Head')};q.model.root.updateMatrixWorld(true);
          const fit=(q.girl?fits.girl:q.dog?fits.dog:fits.cat)[which],s=fit[0]*q.hat,hop=.10*sin(PI*q.knock);
          hats[which].matrix.copy(h.at.matrixWorld).multiply(M.compose(V.set(0,fit[1]+hop,fit[2]),turned.setFromEuler(e.set(fit[3]+.04*sin(t*2),0,.06*sin(t*1.3))),size.setScalar(s)));hats[which].matrixWorldNeedsUpdate=true
        }
      },
      reset:shut
    }
  },
  cues:h=>h==='girl'?[['in',.26,'creak',.6],['in',1.0,'boing',.4],['in',1.5,'thump',.5],['in',1.55,'rustle',.7],['in',2.2,'creak',.4],['stay',1.2,'giggle',.5],['out',.05,'rustle',.7],['out',1.02,'thump',.5,'puffs'],['out',1.7,'door',.5]]:
    [['in',.26,'creak',.6],['in',.84,'boing',.45],['in',1.28,'rustle',.8],['in',1.66,'thump',.7,'puffs'],['out',.04,'rustle',.7],['out',.55,'thump',.6,'puffs'],['out',1.46,'door',.5]]
};

// ---- Things, each one a single mesh with painted corners.
function paint(T){
  const pos=[],nor=[],col=[],index=[],C=new T.Color();
  return {
    pos,
    add(g,c,shade){const n=pos.length/3,p=g.attributes.position,q=g.attributes.normal;for(let i=0;i<p.count;i++){const k=typeof c==='function'?c(p.getX(i),p.getY(i),p.getZ(i)):c;C.set(k);const s=shade?shade(p.getX(i),p.getY(i),p.getZ(i)):1;pos.push(p.getX(i),p.getY(i),p.getZ(i));nor.push(q.getX(i),q.getY(i),q.getZ(i));col.push(C.r*s,C.g*s,C.b*s)}
      if(g.index)for(const i of g.index.array)index.push(n+i);else for(let i=0;i<p.count;i++)index.push(n+i);g.dispose()},
    mesh(side){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('normal',new T.Float32BufferAttribute(nor,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(index);return new T.Mesh(g,new T.MeshLambertMaterial({vertexColors:true,side:side||T.FrontSide}))}
  }
}
function wardrobe(T){
  const k=paint(T),wood=0xf0d5b4,dim=(x,y,z)=>.50+.34*max(0,min(1,(z+.24)/.52)),slab=(x,y,z,w,h,d,c,s=dim)=>k.add(new T.BoxGeometry(w,h,d,1,2,2).translate(x,y,z),c,s);
  slab(0,1.52,-.235,.97,1.92,.012,wood);slab(0,.572,.03,.97,.022,.54,wood);slab(0,2.45,.03,.97,.016,.54,wood);slab(-.482,1.52,.03,.008,1.92,.54,wood);slab(.482,1.52,.03,.008,1.92,.54,wood);
  k.add(new T.CylinderGeometry(.013,.013,.96,8).rotateZ(PI/2).translate(0,2.22,.03),0x9a7a63);
  const clothes=[],list=[[-.44,.94,0xf26d6d,0xffb9a8],[-.355,1.12,0x3f6fa8,0x3f6fa8],[-.27,.86,0xffd05a,0xffd05a],[-.19,1.05,0x7cc9ae,0xeafaf2],[-.105,.9,0xf59ac0,0xf59ac0],[-.02,1.2,0x7b5ea7,0x7b5ea7],[.07,.95,0xffffff,0xf07f7f],[.17,1.1,0x5d7f55,0x5d7f55],[.28,.95,0xe2925a,0xe2925a]];
  list.forEach(([x,low,c,d],n)=>{
    // Shoulders over a hanger, wide and in folds at the hem.
    const rows=8,around=10,g=new T.CylinderGeometry(1,1,1,around,rows,true),p=g.attributes.position,top=2.17,from=k.pos.length/3;
    for(let i=0;i<p.count;i++){const u=.5-p.getY(i),a=Math.atan2(p.getX(i),p.getZ(i)),neck=min(1,u*9),w=mix(.012,mix(.030,.052,u),neck),dz=mix(.03,mix(.15,.215,u),neck),fold=1+.16*u*cos(a*4+n);p.setXYZ(i,x+Math.sin(a)*w*fold,top-u*(top-low)-.03*(1-neck),.045+Math.cos(a)*dz*fold)}
    g.computeVertexNormals();k.add(g,(px,py)=>Math.floor((top-py)*11)%2?c:d,(a,b,z)=>.66+.34*max(0,min(1,(z+.12)/.34)));clothes.push({from,to:k.pos.length/3,x,low,top,phase:n*1.7})
  });
  const m=k.mesh(T.DoubleSide),at=m.geometry.attributes.position,home=at.array.slice();
  m.hang=(sway,part,mid,t)=>{
    const a=at.array;
    for(const q of clothes){
      const away=(q.x<mid?-1:1)*max(0,.27-abs(q.x-mid))*part;
      for(let i=q.from;i<q.to;i++){const o=3*i,u=(q.top-home[o+1])/(q.top-q.low),k=u*u;a[o]=max(-.47,min(.47,home[o]+(sway*(1+.3*sin(q.phase))+.008*sin(t*2+q.phase))*k+away*min(1,u*2.4)));a[o+2]=home[o+2]+(.5*sway*sin(q.phase*2)-.05*part*(away?1:0))*k}
    }
    at.needsUpdate=true
  };
  return m
}
// The big fur hat with flaps, a straw hat with a flower, a knitted one with a bobble. The brow is
// at 0, the head comes from below.
function ushanka(T){
  const k=paint(T),fur=0x9a6843,dark=0x74492f,tuft=(g,n)=>{const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),s=1+n*sin(x*150+y*90)*sin(z*140+y*60);p.setXYZ(i,x*s,y*s,z*s)}g.computeVertexNormals();return g},lit=(px,py)=>.80+.20*max(0,min(1,(py+.05)*5));
  k.add(new T.SphereGeometry(1,16,7,0,2*PI,0,PI/2).scale(.150,.147,.150).translate(0,0,-.008),0x4b7298,lit);k.add(tuft(new T.TorusGeometry(.136,.046,8,26).rotateX(PI/2).scale(1,.92,1),.035).translate(0,-.002,-.006),fur,lit);
  // The flap over the brow, a badge, two ears that hang and swing.
  k.add(tuft(new T.SphereGeometry(1,14,10).scale(.112,.068,.046),.05).translate(0,.052,.126),fur,lit);
  for(const s of [-1,1]){k.add(tuft(new T.SphereGeometry(1,10,9).scale(.036,.098,.066),.05).rotateZ(.16*s).translate(.166*s,-.082,.004),fur,lit);k.add(new T.SphereGeometry(1,8,6).scale(.024,.030,.036).translate(.184*s,-.172,.006),dark)}
  k.add(new T.SphereGeometry(1,8,6).scale(.023,.023,.012).translate(0,.058,.172),0xffce4a);return k.mesh()
}
function straw(T){
  const k=paint(T),pts=[[0,.125],[.06,.122],[.115,.10],[.138,.055],[.142,.004],[.20,-.012],[.265,-.034],[.262,-.042],[.196,-.022],[.136,-.008]].map(([x,y])=>new T.Vector2(x,y));
  k.add(new T.LatheGeometry(pts,22),(x,y,z)=>Math.floor(Math.hypot(x,z)*70)%2?0xf6d88c:0xeac671);k.add(new T.TorusGeometry(.143,.016,6,22).rotateX(PI/2).scale(1,1.3,1).translate(0,.022,0),0xf0607c);
  for(let i=0;i<6;i++){const a=PI*i/3;k.add(new T.SphereGeometry(1,8,6).scale(.030,.030,.013).translate(.088+.036*cos(a),.052+.036*sin(a),.128),0xffffff)}k.add(new T.SphereGeometry(1,8,6).scale(.022,.022,.018).translate(.088,.052,.136),0xffc23d);return k.mesh(T.DoubleSide)
}
function bobble(T){
  const k=paint(T),stripes=[0xe9506a,0xfff3e2,0x55b7ad],pts=[];for(let i=0;i<=9;i++){const a=PI/2*i/9;pts.push(new T.Vector2(.156*cos(a)+.0001,-.02+.190*sin(a)))}
  k.add(new T.LatheGeometry(pts,20),(x,y)=>stripes[Math.floor((y+.03)*26)%3]);k.add(new T.TorusGeometry(.154,.028,8,22).rotateX(PI/2).translate(0,-.018,0),0xfff3e2);
  for(let i=0;i<11;i++){const a=i*2.4,h=1-2*i/10,r=Math.sqrt(1-h*h);k.add(new T.SphereGeometry(.026,7,5).translate(.030*r*cos(a),.198+.030*h,.030*r*sin(a)),i%2?0xffd05a:0xffe08a)}return k.mesh()
}
