import * as T from 'three';
import {anchor,W,H,cells,eyeOf,leanOf,rows,paintStrip} from './street-frame.js';
import {shapes,stamps} from './street-shapes.js';
import {makeStreetLife} from './street-life.js';

// Our own street behind the windows. The pictures were taken in the yard, thing by thing
// (scripts/street-photo.mjs), and stand here at their real distances: the parked cars move in
// front of the houses when one walks past a window. All of it, with the panes, the clouds, the
// snow and whoever comes by, is one mesh and one draw call. It is drawn after the walls and only
// where they leave a hole. How the flat and the yard belong together: street-frame.js.
const colors={
  summer:{sky:[0xcbe2ab,0xe4f4f2,0xbfe6f2,0x93d3f0,0x66bdec],air:0xf7f8ec,pale:.2,fog:0xd9eef0,ground:0x6e9d44},
  winter:{sky:[0xf7f9fd,0xeaf0f7,0xdde8f2,0xc8dbec,0xb2cde6],air:0xf3f7fb,pale:.1,fog:0xdce9f3,ground:0xebeff8}
};
// What a corner is: a place of the yard, a place of the flat, a card that turns to the lens, a
// flake at the window, a flake over the cars, somebody who comes by, a cloud. `what` tells more:
//   yard: 1 from the pictures, how deep in the haze, the room it is for; flat: 2 a pane of glass
//   card: steps to the side and up, the room it is for plus the haze; cloud: steps; flakes: steps and a dice; guest: corner, slot
const yard=0,flat=1,card=2,near=3,far=4,guest=5,cloud=6,guests=7;

const vertex=`
attribute vec4 what,ink;attribute vec3 spot;
uniform mat4 uYard;uniform vec3 uEye;uniform float uTime,uSide;
uniform vec4 uAt[${guests}];uniform vec4 uCell[${guests}];uniform vec4 uHow[${guests}];
varying vec3 vSpot;varying vec4 vInk;varying vec3 vKind;
void main(){
  vec3 p=position,uv=spot;vec4 tint=ink;float kind=what.x,out_=1.,mapped=1.;vec4 grown=vec4(0.);
  vKind=vec3(0.);
  vec2 d=normalize(p.xz-uEye.xz+vec2(1e-4,0.));
  if(kind<.5)vKind.xz=what.yz;
  else if(kind<1.5){out_=mapped=0.;vKind.xy=vec2(1.-step(1.5,what.y),step(1.5,what.y));}
  else if(kind<2.5){p+=vec3(-d.y*what.y,what.z,d.x*what.y);vKind.xz=vec2(1.,fract(what.w));}
  else if(kind<3.5){
    // Slowly down past the panes, each with its own swing.
    float t=uTime,s=what.w;
    p.y=mod(p.y-t*(.16+.14*s),3.8)-.4;p.x+=.22*sin(t*(.5+.3*s)+s*40.);p.z+=.1*sin(t*.4+s*70.);
    // The balcony stands out from the wall.
    p.z-=1.42*step(2.3,p.x)*step(p.x,6.55);
    tint.a*=smoothstep(-.4,-.1,p.y)*(1.-smoothstep(3.,3.4,p.y));out_=mapped=0.;grown=vec4(what.yz,0.,0.);
  }
  else if(kind<4.5){
    float t=uTime,s=what.w;p.y=mod(p.y-t*(.5+.35*s),13.);p.z+=.8*sin(t*.35+s*50.);
    p+=vec3(-d.y*what.y,what.z,d.x*what.y);
  }
  else if(kind<5.5){
    // uAt: place and height, uHow: turned over, in the flat, how clearly.
    vec4 at=vec4(0.),cell=vec4(0.),how=vec4(0.);
    for(int i=0;i<${guests};i++)if(abs(float(i)-what.w)<.5){at=uAt[i];cell=uCell[i];how=uHow[i];}
    float u=how.x>.5?1.-what.y:what.y,w=at.w*cell.z/max(cell.w,1e-4)*${(W/H).toFixed(3)}*(what.y-.5);
    uv=vec3(cell.x+cell.z*u,cell.y-cell.w*(1.-what.z),1.);tint.a*=how.z;vKind.x=1.;
    if(how.y>.5){out_=mapped=0.;d=normalize(at.xz-cameraPosition.xz);}else d=normalize(at.xz-uEye.xz);
    p=at.xyz+vec3(-d.y*w,what.z*at.w,d.x*w);
  }
  else{
    // Clouds go round very slowly. position: bearing, height, distance.
    float a=mod(p.x+uTime*.0032+1.9,3.8)-1.9;tint.a*=1.-smoothstep(1.55,1.9,abs(a));
    p=vec3(uEye.x-cos(a)*p.z+sin(a)*what.y,p.y+what.z,uEye.z-sin(a)*p.z-cos(a)*what.y);
  }
  if(mapped>.5)p=(uYard*vec4(p,1.)).xyz;
  vSpot=uv;vInk=tint;
  gl_Position=projectionMatrix*(viewMatrix*vec4(p,1.)+grown);
  // The street is farther than everything in the flat.
  if(out_>.5)gl_Position.z=gl_Position.w*.99999;
  // Near things have a picture of their own for some rooms, see street-photo-plan.js. uSide: 1 the
  // living room, 3 the nursery, 4 the kitchen and the balcony.
  float see=kind<2.5?floor(what.w):0.;
  bool mine=see<.5||(see<1.5||see>2.5&&see<4.5?abs(see-uSide)<.5:see<2.5?uSide>1.5:uSide<3.5);
  if(!mine||tint.a<=.002)gl_Position=vec4(2.,2.,2.,1.);
}`;
const fragment=`
precision highp float;
uniform sampler2D uColor,uVeil;uniform vec3 uAir,uFog;uniform vec2 uPale;uniform float uGleam;
varying vec3 vSpot;varying vec4 vInk;varying vec3 vKind;
void main(){
  vec2 uv=vSpot.xy/vSpot.z;uv.x+=vKind.y*uGleam;
  float late=step(.5,vKind.x);
  // The haze of the yard over far trees (the pictures have it already), and a little air over
  // everything out there.
  gl_FragColor=vec4(mix(mix(texture2D(uColor,uv).rgb*vInk.rgb,uFog,vKind.z),uAir,late*uPale.x),texture2D(uVeil,uv).g*vInk.a*mix(1.,uPale.y,late));
}`;

export function makeStreetView({scene,panes,lightDevice=false,reduced=false,season='summer',load}){
  const mesh=new T.Mesh(new T.BufferGeometry(),new T.ShaderMaterial({transparent:true,depthWrite:false,side:T.FrontSide,vertexShader:vertex,fragmentShader:fragment,
    uniforms:{uYard:{value:new T.Matrix4()},uEye:{value:new T.Vector3()},uTime:{value:0},uSide:{value:1},uColor:{value:null},uVeil:{value:null},uAir:{value:new T.Color()},uFog:{value:new T.Color()},uPale:{value:new T.Vector2(.13,0)},uGleam:{value:0},
      uAt:{value:[]},uCell:{value:[]},uHow:{value:[]}}}));
  const u=mesh.material.uniforms;for(let i=0;i<guests;i++){u.uAt.value.push(new T.Vector4());u.uCell.value.push(new T.Vector4());u.uHow.value.push(new T.Vector4())}
  mesh.name='Street';mesh.frustumCulled=false;mesh.castShadow=mesh.receiveShadow=false;mesh.renderOrder=-20;scene.add(mesh);
  let now='',there=false,wait=0,ask=null;const cast={};
  const life=makeStreetLife({reduced,sills:panes.filter(p=>p.room==='lounge'||p.room==='playroom').map(p=>({x:p.m.elements[12],z:p.m.elements[14]}))});

  // ---- The mesh
  function shape(full){
    const winter=now==='winter',pos=[],what=[],ink=[],spot=[],idx=[],c=new T.Color(),px=(x,y)=>[x/W,1-y/H,1],data=shapes[now]||[];
    const corner=(p,w,i,s)=>{pos.push(...p);what.push(...w);ink.push(...i);spot.push(...s);return pos.length/3-1};
    const quad=(a,b,c,d)=>idx.push(a,b,c,c,b,d);
    const white=[cells.white[0]+12,cells.white[1]+12],plainInk=(hex,a)=>{c.setHex(hex,T.LinearSRGBColorSpace);return [c.r,c.g,c.b,a]};
    // Sky: a wide band round the three open sides, blue overhead. Below it a breath of lawn or
    // snow, which is only seen while there are no pictures.
    const lift=[-500,-120,-20,8,60,170,1500],tones=[0,0,1,1,2,3,4],rim=[[-30,190],[-190,190],[-190,-190],[60,-190]];
    rim.forEach(([x,z],i)=>lift.forEach((y,j)=>{const k=corner([x,y,z],[yard,0,0,0],plainInk(colors[now].sky[tones[j]],1),px(...white));if(i&&j){const n=lift.length;quad(k-n-1,k-1,k-n,k)}}));
    const puff=(p,kind,w,h,cell,tone,a)=>{const [x,y,cw,ch]=cell;quad(...[[-1,0],[1,0],[-1,1],[1,1]].map(([i,j])=>corner(p,[kind,i*w/2,j*h,0],[...tone,a],px(x+cw*(i+1)/2,y+ch*(1-j)))))};
    // Heaps of cloud, wide overhead and small over the roofs.
    for(let i=0;i<13;i++){const k=(i*.618)%1,w=26+34*k;puff([-1.85+3.7*i/13+.1*((i*7)%3),13+46*k,160],cloud,w,w*(winter?.34:.46),cells.clouds[i%3],[1,1,1],winter?.75:.95)}
    // Pictures, from the farthest to the nearest.
    const haze=(x,z)=>{const k=Math.max(0,Math.min(1,(Math.hypot(x+16.5,z+9.5)-38)/127));return Math.min(.99,k*k*(3-2*k))},leaf=full?data.filter(q=>q.leaf):[];
    if(full)for(const q of data){
      if(q.trees)for(let i=0;i<q.trees.length;i+=9){
        const [,x,z,w,h,y,...tone]=q.trees.slice(i,i+9).map(n=>n/100),k=q.trees[i],[a,b,cw,ch]=leaf[k>>1].at,tint=tone.map(n=>Math.pow(n,.4545)).concat(1);
        quad(...[[0,0],[1,0],[0,1],[1,1]].map(([u,v])=>corner([x,0,z],[card,(u-.5)*w,y+v*h,haze(x,z)],tint,px(a+cw*(k&1?1-u:u),b+ch*(1-v)))))
      }
      if(q.ring){
        const [a,b,cw,ch]=leaf[leaf.length-1].at;
        for(let i=0;i<q.ring.length;i+=6){const r=q.ring.slice(i,i+6);quad(...[[0,0],[1,0],[0,1],[1,1]].map(([u,v])=>{const x=r[u*2]/100,z=r[u*2+1]/100;return corner([x,-.4+10.6*v,z],[yard,1,haze(x,z),0],[1,1,1,1],px(a+cw*r[4+u]/4,b+ch*(1-v)))}))}
      }
      if(q.id==='grove-64')who(6);
      if(!q.v)continue;
      const first=pos.length/3,m=q.m;
      if(q.card)for(const [x,z,k] of (q.also||[]).concat([q.card.concat(1)]))quad(...[0,3,6,9].map((n,i)=>corner([x,0,z],[card,q.v[n]/100*k,q.v[n+1]/100*k,q.see||0],[1,1,1,1],px(q.at[0]+(i%2?q.size[0]:0),q.at[1]+(i<2?q.size[1]:0)))));
      else{
        for(let i=0;i<q.v.length;i+=3){
          // The pixel stays right in every perspective: divided for every point of the picture.
          const x=q.v[i]/100,y=q.v[i+1]/100,z=q.v[i+2]/100,s=m.map(r=>r[0]*x+r[1]*y+r[2]*z+r[3]),k=1/40;
          corner([x,y,z],[yard,1,0,q.see||0],[1,1,1,1],[s[0]/W*k,(s[2]-s[1]/H)*k,s[2]*k])
        }
        for(const i of q.t)idx.push(first+i)
      }
      // Under everything a plain lawn, so that no seam ever shows the sky.
      if(q.id==='far-north'){const k=[[-14,16],[-14,-30],[-44,16],[-44,-30]].map(([x,z])=>corner([x,-.05,z],[yard,1,0,0],plainInk(colors[now].ground,1),px(...white)));quad(...k)}
      if(q.id==='fence')who(0);
      if(q.id==='shed')for(let i=1;i<4;i++)who(i);
      if(q.id==='kadjar-r')who(4);
      if(q.id==='lamp'&&winter)puff([q.card[0],2.2,q.card[1]],card,2.4,2.4,cells.clouds[1],[1,.91,.68],.75);
    }
    function who(i){quad(...[[0,0],[1,0],[0,1],[1,1]].map(([a,b])=>corner([0,0,0],[guest,a,b,i],[1,1,1,1],[0,0,1])))}
    ourWall(corner,quad,px(...white),plainInk,winter);
    if(full)who(5);
    if(winter&&!reduced)flakes(corner,quad,px);
    glass(corner,quad,px);
    const g=new T.BufferGeometry(),set=(n,a,s)=>g.setAttribute(n,new T.BufferAttribute(new Float32Array(a),s));
    set('position',pos,3);set('what',what,4);set('ink',ink,4);set('spot',spot,3);g.setIndex(idx);
    mesh.geometry.dispose();mesh.geometry=g
  }
  // The wall of our own house, seen along from the side windows of the balcony, with the
  // neighbours' windows above and below. It stands in the flat, right in front of its rooms.
  function ourWall(corner,quad,spot,plainInk,winter){
    const z=-5.62,[left,right]=[2.6,6.25],rnd=(i,j)=>((i*7+j*13)*37%101)/101;
    const face=(x0,x1,y0,y1,color)=>quad(...[[x1,y0],[x0,y0],[x1,y1],[x0,y1]].map(([x,y])=>corner([x,y,z],[flat,0,0,0],plainInk(color,1),spot)));
    const row=(x,dir,n,paint)=>{
      for(let i=0;i<n;i++){
        const a=x+dir*i*2.35,b=a+dir*2.35,[x0,x1]=dir>0?[a,b]:[b,a],c=(x0+x1)/2;
        face(x0,x1,-anchor.high,17,paint[i%paint.length]);
        // Panels with their seams.
        for(let k=-3;k<7;k++)for(const h of [-.95,-.2,.62,1.42])face(x0,x1,k*2.3+.9+h,k*2.3+.9+h+.022,0x8d99a8);
        for(const h of [0,.28,.72])face(x0+h*2.35,x0+h*2.35+.022,-anchor.high,17,0x8d99a8);
        for(let k=-3;k<6;k++){
          const y=k*2.3+.9;if(k===-3)continue;
          face(c-.72,c+.72,y-.1,y+1.42,0xf4f4f2);face(c-.8,c+.8,y-.17,y-.09,winter?0xffffff:0xdcdfe4);
          for(const s of [-1,1])face(c+s*.33-.27,c+s*.33+.27,y,y+1.32,winter&&rnd(i,k)<.45?0xffdf9a:rnd(k,i)<.5?0x86a9bd:0x9dbccd)
        }
      }
    };
    row(left,-1,7,[0xb9bfcb,0xb9bfcb,0x8fb2ab]);row(right,1,3,[0x8fb2ab,0x8fb2ab,0xc6cad2]);
    // Where a pane of the balcony stands against the corner of a room.
    for(const [x,w,color] of [[left+.003,1,0xb9bfcb],[right-.003,-1,0x8fb2ab]]){
      const side=(y0,y1,c,e)=>{const k=[[-4.8,y0],[z,y0],[-4.8,y1],[z,y1]].map(([q,y])=>corner([x+w*e,y,q],[flat,0,0,0],plainInk(c,1),spot));w>0?quad(...k):quad(k[1],k[0],k[3],k[2])};
      side(-.1,2.9,color,0);for(const y of [-.05,.7,1.52,2.32])side(y,y+.022,0x8d99a8,.002)
    }
  }
  function flakes(corner,quad,px){
    let n=1225;const r=()=>(n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296,[a,b,w,h]=cells.flake;
    const one=(p,kind,size,alpha)=>{const s=r(),k=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([x,y])=>corner(p,[kind,x*size,y*size,s],[1,1,1,alpha],px(a+w*(x+1)/2,b+h*(1-y)/2)));quad(...k)};
    for(let i=0;i<130;i++)one([-49+r()*26,r()*13,-32+r()*44],far,.07+r()*.07,.95);
    for(let i=0;i<96;i++)one([-3.4+r()*14,r()*3.8,-5.75-Math.pow(r(),1.5)*2.6],near,.02+r()*.028,.9)
  }
  function glass(corner,quad,px){
    const [a,b,w,h]=cells.glass;
    for(const {m,w:width,h:height} of panes){
      const v=new T.Vector3(),n=Math.max(1,Math.round(width/1.7));
      for(let i=0;i<n;i++){const k=[[0,0],[1,0],[0,1],[1,1]].map(([x,y])=>{v.set((x+i)/n*width-width/2,(y-.5)*height,0).applyMatrix4(m);return corner(v.toArray(),[flat,2,0,0],[1,1,1,1],px(a+w*(.25+.5*x),b+1+(h-2)*(1-y)))});quad(...k)}
    }
  }

  // ---- Pictures
  const sheet=(c,sharp)=>{const t=new T.CanvasTexture(c);t.colorSpace=T.NoColorSpace;t.generateMipmaps=sharp;t.minFilter=sharp?T.LinearMipmapLinearFilter:T.LinearFilter;t.anisotropy=sharp&&!lightDevice?4:1;t.onUpdate=()=>{c.width=c.height=1;t.onUpdate=null};return t};
  const board=(w,h)=>{const c=document.createElement('canvas');c.width=w;c.height=h;return c};
  function dress(color,veil,sharp){
    for(const k of ['uColor','uVeil'])if(u[k].value)u[k].value.dispose();
    u.uColor.value=sheet(color,sharp);u.uVeil.value=sheet(veil,sharp)
  }
  // Before the pictures are there, and if they never come: the painted sky, at half the size.
  function bare(){
    const a=board(W/2,H/2),b=board(W/2,H/2),x=a.getContext('2d'),y=b.getContext('2d');x.scale(.5,.5);y.scale(.5,.5);
    y.fillStyle='#000';y.fillRect(0,0,W,H);paintStrip(x,y,now==='winter');dress(a,b,false);there=false;shape(false)
  }
  // The file of a season waits here until it is on the panes. A lost line: once more later.
  const files={};let lost=0;
  const have=s=>files[s]&&files[s].complete&&files[s].naturalWidth>0;
  function order(s){
    if(files[s])return;
    const img=files[s]=new Image();img.onerror=()=>{if(files[s]===img)files[s]=null;wait=[4,12,30][Math.min(lost++,2)]};
    img.src=load(s)+'?v='+stamps[s]
  }
  function hang(shown){
    const img=files[now],k=lightDevice?2:1,a=board(W/k,H/k),b=board(W/2/k,H/2/k);files[now]=null;lost=0;
    a.getContext('2d').drawImage(img,0,0,W,H,0,0,a.width,a.height);b.getContext('2d').drawImage(img,0,H,W/2,H/2,0,0,b.width,b.height);
    dress(a,b,true);there=true;u.uPale.value.y=shown;shape(true)
  }
  function turn(s){
    if(s===now||!colors[s])return;
    now=s;const c=colors[s];for(const k in cast)delete cast[k];for(const q of shapes[s]||[])if(q.f)cast[q.id]=q;
    u.uAir.value.setHex(c.air,T.LinearSRGBColorSpace);u.uFog.value.setHex(c.fog,T.LinearSRGBColorSpace);u.uPale.value.set(c.pale,0);
    // Brought along from the yard: the street is there at once.
    if(have(s))hang(1);else{bare();wait=.5}
  }

  // While one is out in the yard: the picture for coming home, should the season be another one.
  let next='';
  function ahead(dt){
    const s=ask?ask():now;if(s===now&&there||!colors[s])return;
    if(s!==next){next=s;wait=3}else if((wait-=dt)<=0)order(s)
  }

  const e={},m=[];
  function update(dt,camera,s){
    if(ask)turn(ask());
    const p=camera.position;
    if(!there&&(wait-=dt)<=0){order(now);if(have(now))hang(0)}
    if(there&&u.uPale.value.y<1)u.uPale.value.y=Math.min(1,u.uPale.value.y+dt/.7);
    eyeOf(p,e);rows(p,leanOf(p),m);for(let i=0;i<12;i++)u.uYard.value.elements[i%4*4+(i>>2)]=m[i];u.uEye.value.set(e.x,e.y,e.z);
    u.uTime.value+=dt;u.uSide.value=p.x<2.1?1:p.x>6.35?3:4;u.uGleam.value=.018*Math.sin(p.x*.8+p.z*.5);
    if(!there)return;
    const list=life.update(dt,s,e);
    for(let i=0;i<guests;i++){
      const q=list[i],c=q.on>0&&cast[q.cell],how=u.uHow.value[i];how.z=c?q.on:0;
      if(!c)continue;
      const r=c.at,k=q.size/c.f;
      u.uAt.value[i].set(q.x,q.y+c.low*q.size,q.z,r[3]*k);u.uCell.value[i].set(r[0]/W,1-r[1]/H,r[2]/W,r[3]/H);how.x=+q.turned;how.y=+q.flat
    }
  }
  turn(season);
  // `follow`: whom to ask for the season, see outing.js.
  return {mesh,update,ahead,life,follow(f){ask=f},
    // In the dark flat the street stays bright: it is drawn after the darkness then, see dim() in stage.js.
    over(on){mesh.renderOrder=on?60:-20},ready:()=>there&&u.uPale.value.y>=1,season:()=>now}
}
