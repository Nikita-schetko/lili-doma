import * as T from 'three';
import {seed} from '../kit.js';
import {drift,shed,heap,roofY,rim,cards,entry} from './slide.js';
import {floorY} from './layout.js';

// The drift in front of the bicycle shed (in summer a heap of hay with daisies), the soft
// coat on its roof and everything that flies about while the cats slide, see slide.js.
// `land` is always there, one draw. `loose` is only drawn while something moves: lumps of
// snow or straw, the snowball with eyes, a cap of snow. No frame allocates anything.
const {PI,sin,cos,abs,min,max,hypot,sqrt,pow,exp,round,floor,random}=Math,tau=PI*2;
const clamp=(x,a=0,b=1)=>x<a?a:x>b?b:x;
const mix=(a,b,t)=>a+(b-a)*t;
const ease=(a,b,x)=>{const k=clamp((x-a)/(b-a));return k*k*(3-2*k)};
const spring=x=>x<=0?0:1-exp(-6.5*x)*cos(15*x);
const rgb=c=>new T.Color(c);

// ---- One picture for all of it: the drift from above, the coat of the roof, a few small things.
const W=1024,H=512,field={x:drift.x-1.42,z:drift.z-1.18,w:2.84,d:2.36,px:616},coat={px:620,w:320,z:9.1,d:3.6,x:-10.65,wide:2.5},tiles={px:944,size:78};
const onField=(x,z,out)=>{out.u=(x-field.x)/field.w*field.px/W;out.v=(z-field.z)/field.d;return out};

// Whoever has gone in leaves his picture. One unit is a metre, his head looks along +x.
const limb=(g,w,...p)=>{g.lineWidth=w;g.beginPath();g.moveTo(p[0],p[1]);if(p.length>4)g.quadraticCurveTo(p[2],p[3],p[4],p[5]);else g.lineTo(p[2],p[3]);g.stroke()};
const blob=(g,x,y,a,b,turn=0)=>{g.beginPath();g.ellipse(x,y,a,b,turn,0,tau);g.fill()};
const tri=(g,...p)=>{g.beginPath();g.moveTo(p[0],p[1]);g.lineTo(p[2],p[3]);g.lineTo(p[4],p[5]);g.closePath();g.fill();g.lineWidth=.02;g.stroke()};
const face=(g,x)=>{blob(g,x,0,.115,.125);for(const s of [-1,1])tri(g,x-.01,s*.115,x+.17,s*.185,x+.105,s*.03)};
const figures=[
  // Flat on his belly, all fours apart.
  g=>{blob(g,-.02,0,.25,.13);face(g,.27);for(const s of [-1,1]){limb(g,.085,.12,s*.08,.2,s*.28);limb(g,.09,-.17,s*.08,-.27,s*.26)}limb(g,.055,-.25,0,-.42,.02,-.5,-.13)},
  // Head first.
  g=>{blob(g,0,0,.2,.18);tri(g,.1,-.16,.27,-.17,.2,-.05);tri(g,.1,.16,.27,.17,.2,.05);limb(g,.08,.02,-.14,.09,-.26);limb(g,.08,.02,.14,.09,.26)},
  // On his back, and the tail has swept to and fro.
  g=>{blob(g,-.06,0,.23,.165);face(g,.27);for(const s of [-1,1]){limb(g,.075,.06,s*.1,.1,s*.215);limb(g,.08,-.17,s*.1,-.24,s*.2)}limb(g,.05,-.26,0,-.42,-.1,-.36,-.25)},
  // Rolled up.
  g=>{blob(g,0,0,.235,.225)},
  // ---- What nobody has seen happen. One of them every morning.
  // Lili, that must have been. Such ears!
  g=>{blob(g,-.05,0,.29,.17);blob(g,.29,0,.15,.13);for(const s of [-1,1]){blob(g,.23,s*.19,.14,.07,s*.5);limb(g,.1,.12,s*.1,.2,s*.33);limb(g,.1,-.24,s*.1,-.36,s*.3)}limb(g,.085,-.32,0,-.44,.03,-.5,.12)},
  // A pigeon with its wings spread.
  g=>{blob(g,0,0,.16,.075);blob(g,.17,0,.06,.055);tri(g,.21,-.02,.27,0,.21,.02);for(const s of [-1,1])for(let i=0;i<4;i++)limb(g,.045,.06-i*.035,s*.05,.02-i*.07,s*(.34-i*.035));for(const a of [-.4,0,.4])limb(g,.04,-.12,0,-.12-.17*cos(a),.17*sin(a))},
  // An angel, as only children leave them.
  g=>{blob(g,.34,0,.1,.095);blob(g,.1,0,.18,.1);for(const s of [-1,1]){for(let i=0;i<7;i++)limb(g,.06,.17,s*.07,.17+.27*cos(.5+i*.3),s*(.07+.27*sin(.5+i*.3)));for(let i=0;i<4;i++)limb(g,.07,-.03,s*.04,-.36,s*(.05+i*.055))}},
  // And the longest dachshund of the town.
  g=>{blob(g,0,0,.42,.085);blob(g,.46,0,.09,.07);blob(g,.56,0,.06,.04);for(const s of [-1,1]){blob(g,.43,s*.085,.07,.04,s*.4);limb(g,.06,.33,s*.06,.37,s*.16);limb(g,.06,-.33,s*.06,-.37,s*.16)}limb(g,.035,-.4,0,-.52,.02,-.6,-.07)}
];
function makePictures(winter,small){
  const k=small?.5:1,canvas=()=>document.createElement('canvas'),sheet=canvas(),base=canvas(),rnd=seed(77);
  for(const c of [sheet,base]){c.width=W*k;c.height=H*k}
  const g=base.getContext('2d'),out=sheet.getContext('2d');g.scale(k,k);
  // ---- Snow, a little blue in every hollow. Or hay: thousands of straws.
  const straws=(x0,y0,w,h,n,long,wide,over=0)=>{
    const tint=['#f4dc92','#e3bf62','#cf9f43','#b9852f','#f7e7ae','#d6c069','#aeb45c'];
    g.save();g.beginPath();g.rect(x0-over,y0-over,w+2*over,h+2*over);g.clip();g.lineCap='round';
    for(let i=0;i<n;i++){
      const x=x0+rnd()*w,y=y0+rnd()*h,a=rnd()*PI,l=long*(.5+rnd()),b=(rnd()-.5)*l*.5;
      g.strokeStyle=tint[floor(rnd()*rnd()*7*1.25)%7];g.globalAlpha=.55+.45*rnd();g.lineWidth=wide*(.6+rnd()*.8);
      g.beginPath();g.moveTo(x-cos(a)*l,y-sin(a)*l);g.quadraticCurveTo(x+b*sin(a),y-b*cos(a),x+cos(a)*l,y+sin(a)*l);g.stroke()
    }
    g.restore();g.globalAlpha=1
  };
  g.fillStyle=winter?'#f3f7fd':'#c99b45';g.fillRect(0,0,W,H);
  if(winter){for(let i=0;i<260;i++){
    const x=rnd()*940,y=rnd()*H,r=6+rnd()*26,q=g.createRadialGradient(x,y,0,x,y,r),up=rnd()<.5;
    q.addColorStop(0,up?'rgba(255,255,255,.5)':'rgba(206,224,247,.42)');q.addColorStop(1,up?'rgba(255,255,255,0)':'rgba(206,224,247,0)');g.fillStyle=q;g.fillRect(x-r,y-r,2*r,2*r)}
    // The wind has combed the roof, and a tit was there before him.
    g.save();g.beginPath();g.rect(618,0,324,H);g.clip();g.lineCap='round';
    for(let i=0;i<46;i++){const y=rnd()*H,x=618+rnd()*300,l=30+rnd()*70;g.strokeStyle=i%2?'rgba(176,203,238,.5)':'rgba(255,255,255,.8)';g.lineWidth=3+rnd()*5;g.beginPath();g.moveTo(x,y);g.quadraticCurveTo(x+l*.5,y-9+rnd()*18,x+l,y+(rnd()-.5)*16);g.stroke()}
    g.strokeStyle='rgba(98,130,180,.8)';g.lineWidth=1.8;for(let i=0;i<9;i++){const x=690+i*13+(i%2)*4,y=70+i*17+(i%2)*9,a=.9;for(const b of [-.55,0,.55,PI]){g.beginPath();g.moveTo(x,y);g.lineTo(x+cos(a+b)*(b===PI?4:7),y+sin(a+b)*(b===PI?4:7));g.stroke()}}
    g.restore()
  }else{straws(0,0,618,H,3300,19,2.5);
    // On the roof the hay is frayed at its edges: single straws and nothing between them.
    g.clearRect(619,0,323,H);g.fillStyle='#c99b45';g.beginPath();g.moveTo(942,56);for(let y=56;y<=410;y+=9)g.lineTo(744+7*sin(y*.031)+5*sin(y*.09)+4*rnd(),y);g.lineTo(942,410);g.closePath();g.fill();
    straws(738,50,204,366,2300,11,1.6,12)}
  const flower=(x,y,r,petal,n=9)=>{
    g.fillStyle=petal;for(let i=0;i<n;i++){const a=i/n*tau+x;g.beginPath();g.ellipse(x+cos(a)*r*.62,y+sin(a)*r*.62,r*.4,r*.19,a,0,tau);g.fill()}
    g.fillStyle='#ffc21a';g.beginPath();g.arc(x,y,r*.3,0,tau);g.fill();g.fillStyle='#f09a12';g.beginPath();g.arc(x,y+r*.08,r*.17,0,tau);g.fill()
  };
  // ---- The small things: a plain patch, a tuft, a daisy, a cornflower.
  g.clearRect(941,0,W-941,H);g.fillStyle='#fff';g.fillRect(948,8,68,62);
  if(!winter){
    const cx=tiles.px+tiles.size/2;g.lineCap='round';
    for(let i=0;i<34;i++){const a=(i/33-.5)*2.1+(rnd()-.5)*.12,l=(.72+.28*rnd())*74*(1-.35*abs(a));g.strokeStyle=['#f4dc92','#e3bf62','#c4923a','#aeb45c'][floor(rnd()*3.3)];g.lineWidth=2.2+rnd()*1.4;g.beginPath();g.moveTo(cx+a*7,160);g.quadraticCurveTo(cx+sin(a)*l*.45,160-cos(a)*l*.7,cx+sin(a*1.25)*l*.62,160-cos(a)*l);g.stroke()}
    flower(cx,205,37,'#ffffff');flower(cx,285,34,'#7f8df0',8)
  }
  // The holes, each painted once.
  const S=round(230*k),unit=field.px/field.w*k,mask=canvas(),work=canvas(),stamps=[];
  const paint=(c,color,f)=>{const q=c.getContext('2d');q.save();q.clearRect(0,0,S,S);f(q);q.setTransform(1,0,0,1,0,0);q.globalCompositeOperation='source-in';q.fillStyle=color;q.fillRect(0,0,S,S);q.restore()};
  for(const c of [mask,work])c.width=c.height=S;
  const [deep,wall,lip]=winter?['#5f83b8','#9dbde6','#ffffff']:['#5e4115','#9c7430','#f8e6ab'];
  figures.forEach((figure,n)=>{
    const c=canvas(),q=c.getContext('2d');c.width=c.height=S;
    paint(mask,deep,m=>{m.translate(S/2,S/2);m.scale(unit,unit);m.lineCap=m.lineJoin='round';m.fillStyle=m.strokeStyle='#000';figure(m)});
    // A rim of what was pushed up, the far wall in the light, and the dark of the hole.
    const thick=(r,color)=>{paint(work,color,m=>{for(let i=0;i<16;i++)m.drawImage(mask,cos(i/16*tau)*r,sin(i/16*tau)*r)});q.drawImage(work,0,0)};
    if(winter){q.globalAlpha=.5;thick(9*k,'#c4d9f4');q.globalAlpha=1}thick(5*k,lip);
    q.drawImage(mask,0,0);
    paint(work,wall,m=>{m.drawImage(mask,0,0);m.globalCompositeOperation='destination-out';m.drawImage(mask,0,-8*k)});q.drawImage(work,0,0);
    if(!winter){
      // Straws hang over the edge.
      q.lineCap='round';for(let i=0;i<46;i++){const a=rnd()*tau,r=(.17+.12*rnd())*unit,x=S/2+cos(a)*r*1.5,y=S/2+sin(a)*r;q.strokeStyle=i%3?'#f0d383':'#c8973e';q.lineWidth=(1.4+rnd())*k;const b=a+rnd()-.5,l=(9+rnd()*11)*k;q.beginPath();q.moveTo(x-cos(b)*l,y-sin(b)*l);q.lineTo(x+cos(b)*l,y+sin(b)*l);q.stroke()}
    }
    stamps.push(c)
  });
  const map=new T.CanvasTexture(sheet);map.flipY=false;map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;map.onUpdate=()=>{sheet.width=sheet.height=1};
  const at={u:0,v:0};
  function put(p,size=1,seen=1){
    onField(p.x,p.z,at);const x=at.u*W*k,y=at.v*H*k;
    out.save();out.globalAlpha=seen;out.translate(x,y);
    if(p.track){
      // He has rolled out of it.
      const l=.98*H*k/field.d,w=30*k,q=out.createLinearGradient(-w,0,w,0);const [a,b]=winter?['rgba(120,156,206,0)','rgba(120,156,206,.62)']:['rgba(110,78,24,0)','rgba(110,78,24,.6)'];
      q.addColorStop(0,a);q.addColorStop(.28,b);q.addColorStop(.72,b);q.addColorStop(1,a);out.fillStyle=q;out.fillRect(-w,-l,2*w,l)
    }
    out.rotate(p.turn-PI/2);out.drawImage(stamps[p.shape],-S/2*size,-S/2*size,S*size,S*size);out.restore()
  }
  function draw(prints,strange){
    // The canvas is given back as soon as the card has the picture: Safari has few to spare.
    sheet.width=W*k;sheet.height=H*k;out.drawImage(base,0,0);
    out.save();out.beginPath();out.rect(0,0,field.px*k,H*k);out.clip();
    // The newest is deep and clear, into the older ones it has snowed already.
    const fresh=i=>max(.2,pow(.62,prints.length-1-i));
    if(strange)put(strange,.9,max(.45,pow(.88,prints.length)));prints.forEach((p,i)=>put(p,1,fresh(i)));
    out.restore();map.needsUpdate=true
  }
  return {map,draw,dispose(){map.dispose();for(const c of [sheet,base,mask,work,...stamps])c.width=c.height=0}}
}

// ---- The drift and the coat, one mesh
function makeLand(winter,pictures){
  const rows=[0,.14,.27,.39,.5,.6,.7,.79,.87,.94,1],N=36,pos=[],uv=[],idx=[],kind=[],at={u:0,v:0},rnd=seed(12);
  // kind 0: the drift, 1: the coat, 2: something that stands on the drift, 3: hay on the roof.
  const push=(x,y,z,k,u,v)=>{pos.push(x,y,z);uv.push(u,v);kind.push(k);return pos.length/3-1};
  const edge=a=>1+.05*sin(3*a+1)+.035*sin(5*a+2.3);
  const soil=(x,z)=>push(x,0,z,0,onField(x,z,at).u,at.v);
  soil(drift.x,drift.z);
  for(let j=1;j<rows.length;j++)for(let i=0;i<N;i++){const a=i/N*tau,r=rows[j]*edge(a);soil(drift.x+cos(a)*r*drift.rx,drift.z+sin(a)*r*drift.rz)}
  for(let i=0;i<N;i++){const k=(i+1)%N;idx.push(0,1+k,1+i);for(let j=0;j<rows.length-2;j++){const p=1+j*N,q=p+N;idx.push(p+i,p+k,q+i,p+k,q+k,q+i)}}
  // The coat: over the ridge, down to the eave and round its edge.
  const X=winter?[-10.615,-10.6,-10.3,-10,-9.7,-9.5,-9.4,-9.25,-9.0,-8.8,-8.6,-8.4,-8.27,-8.2,-8.185]:[-9.94,-9.62,-9.4,-9.2,-9.0,-8.8,-8.6,-8.4,-8.27,-8.2],z0=winter?9.2:9.34,z1=winter?12.6:12.14,M=28,first=pos.length/3;
  for(let j=0;j<=M;j++)X.forEach((x,i)=>{
    const u=winter?(j<20?j/20*.52:.52+(j-20)/(M-20)*.48):j/M,ends=!j||j===M,ragged=winter||ends||i<X.length-1?0:.03*sin(j*2.7),z=mix(z0,z1,u)+(ends?ragged:0),w=x+(ends?0:ragged);
    push(w,0,z,1,(coat.px+4+(w-coat.x)/coat.wide*(coat.w-8))/W,clamp((z-coat.z)/coat.d))
  });
  for(let j=0;j<M;j++)for(let i=0;i<X.length-1;i++){const a=first+j*X.length+i,b=a+X.length;idx.push(a,b,a+1,a+1,b,b+1)}
  const lip=X.length-1;
  // ---- What makes it real at its edge: lumps of snow that have rolled off, or tufts and flowers.
  const own=[],plain=(948+34)/W;
  if(winter)for(let i=0;i<9;i++){
    const a=[.35,1.05,1.9,2.75,3.6,4.25,4.7,5.35,5.95][i],r=edge(a)*(1.0+.09*(i%3)),x=drift.x+cos(a)*r*drift.rx,z=drift.z+sin(a)*r*drift.rz,s=.05+.045*rnd();
    if(x<-8.05)continue;
    const o=pos.length/3,m=9;push(x,floorY+s*1.02,z,2,plain,.07);own.push(0,1,0);
    for(let j=0;j<2;j++)for(let k=0;k<m;k++){const b=k/m*tau+j*.4+i,q=s*(j?1.2:.78)*(1+.1*sin(k*2.3+i)+.06*sin(k*4+i*2));push(x+cos(b)*q,floorY+(j?-.01:s*.74),z+sin(b)*q,2,plain,.07);own.push(cos(b)*(j?.9:.55),j?.35:.8,sin(b)*(j?.9:.55))}
    for(let k=0;k<m;k++){const n=(k+1)%m;idx.push(o,o+1+n,o+1+k,o+1+k,o+1+n,o+1+m+k,o+1+n,o+1+m+n,o+1+m+k)}
  }else{
    const card=(x,y,z,w,h,a,tilt,row,ny,k=2)=>{
      // A picture on a card. It takes the light of the ground it stands on.
      const o=pos.length/3,c=cos(a),s=sin(a),u0=tiles.px/W+.002,u1=(tiles.px+tiles.size)/W-.002,v0=(row*80+3)/H,v1=(row*80+80)/H;
      for(const [p,q] of [[-1,0],[1,0],[1,1],[-1,1]]){push(x+c*p*w/2+s*q*h*tilt,y+q*h*sqrt(1-tilt*tilt),z-s*p*w/2+c*q*h*tilt,k,p<0?u0:u1,q?v0:v1);own.push(s*.4,ny,c*.4)}
      idx.push(o,o+1,o+2,o,o+2,o+3)
    };
    for(let i=0;i<40;i++){const a=i/40*tau+rnd()*.12,r=edge(a)*[.97,.82,.6,.93][i%4],x=drift.x+cos(a)*r*drift.rx,z=drift.z+sin(a)*r*drift.rz;if(x>-8.12)card(x,heap(x,z)-.035,z,.26+.1*rnd(),.2+.08*rnd(),rnd()*PI,.45*(rnd()-.3),1,.95)}
    // Its edge on the roof is not cut with scissors.
    for(let i=0;i<17;i++){const z=9.5+i*.155+.05*sin(i*3),x=-9.78+.04*sin(i*5);card(x+.1,roofY(x+.1,false)+.004,z,.26+.08*rnd(),.2+.07*rnd(),-PI/2+.5*(rnd()-.5),.885,1,1,3)}
    for(let i=0;i<11;i++)card(-8.28,roofY(-8.28,false)+.004,9.6+i*.235+.05*sin(i*3),.24+.08*rnd(),.15+.06*rnd(),PI/2+.6*(rnd()-.5),.9,1,1,3);
    // Daisies and two cornflowers lie on top, their faces to the sky.
    [[-7.75,9.62,.14,2],[-7.3,9.42,.15,2],[-6.62,9.4,.16,2],[-6.1,9.72,.14,2],[-5.95,10.2,.13,2],[-7.86,10.35,.13,2],[-6.45,10.72,.15,2],[-7.35,10.78,.14,2],[-7.02,9.28,.12,3],[-6.2,10.5,.13,3],[-7.62,10.02,.12,3]].forEach(([x,z,s,row],i)=>{
      const o=pos.length/3,e=.05,nx=(heap(x-e,z)-heap(x+e,z))/(2*e),nz=(heap(x,z-e)-heap(x,z+e))/(2*e),y=heap(x,z)+.05,u0=tiles.px/W+.002,u1=(tiles.px+tiles.size)/W-.002,v0=(row===2?166:246)/H,v1=(row===2?244:324)/H,b=i*1.3;
      for(const [p,q] of [[-1,-1],[1,-1],[1,1],[-1,1]]){const dx=(p*cos(b)-q*sin(b))*s*.6,dz=(p*sin(b)+q*cos(b))*s*.6;push(x+dx,y-nx*dx-nz*dz,z+dz,2,p<0?u0:u1,q<0?v0:v1);own.push(nx*.6,1,nz*.6)}
      idx.push(o,o+2,o+1,o,o+3,o+2)
    })
  }
  const n=pos.length/3,P=new Float32Array(pos),rest=new Float32Array(n),Q=new Float32Array(n*3),C=new Float32Array(n*3).fill(1),geo=new T.BufferGeometry(),extra=n-own.length/3;
  const position=new T.BufferAttribute(P,3).setUsage(T.DynamicDrawUsage),normal=new T.BufferAttribute(Q,3),color=new T.BufferAttribute(C,3);
  geo.setAttribute('position',position);geo.setAttribute('normal',normal);geo.setAttribute('color',color);geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx);
  geo.boundingSphere=new T.Sphere(new T.Vector3(-7.7,1.2,10.6),3.1);
  const mat=new T.MeshLambertMaterial({map:pictures.map,vertexColors:true});
  if(!winter){mat.alphaTest=.45;mat.side=T.DoubleSide}
  const mesh=new T.Mesh(geo,mat);mesh.name='SlideLand';mesh.receiveShadow=true;mesh.castShadow=true;
  for(let i=0;i<n;i++)if(kind[i]>1){rest[i]=P[i*3+1];for(let k=0;k<3;k++)Q[i*3+k]=own[(i-extra)*3+k]}
  // Pressed in where somebody has lain. Hay is never smooth.
  let prints=[];
  const deep=(x,z)=>{let d=0;for(const p of prints){const u=(x-p.x)/(p.shape===1||p.shape===3?.26:.4),v=(z-p.z)/.24,q=u*u+v*v;if(q<1.6)d=max(d,.13*exp(-q*1.7));if(p.track&&z<p.z){const w=(x-p.x)/.17;d=max(d,.1*exp(-w*w)*ease(0,-.1,z-p.z))}}return d};
  const rough=(x,z)=>winter?.012*sin(x*9+z*4)*sin(z*8-1):.022*sin(x*17+3*z)*sin(z*19+1)+.014*sin(x*31-z*23);
  const top=(x,z)=>{const h=heap(x,z);return h<=0?0:max(.004,h-deep(x,z)*clamp(h*4)+rough(x,z)*clamp(h*5))};
  function heapUp(list){
    prints=list;const e=.05;
    for(let i=0;i<n;i++)if(kind[i]===0){
      const x=P[i*3],z=P[i*3+2],o=i>0&&i>=1+(rows.length-2)*N;
      rest[i]=o?-.015:floorY*.5+top(x,z);
      let nx=(top(x-e,z)-top(x+e,z))/(2*e),nz=(top(x,z-e)-top(x,z+e))/(2*e);if(o){nx*=.6;nz*=.6}
      const l=1/hypot(nx,1,nz);Q[i*3]=nx*l;Q[i*3+1]=l;Q[i*3+2]=nz*l;
      // A breath of shade at the foot of it and under the eave.
      const d=1-(winter?.1:.3)*ease(.8,1,rim(x,z))-(winter?.05:.14)*ease(-7.7,-8.2,x);C[i*3]=d*(winter?.985:1);C[i*3+1]=d*(winter?.99:1);C[i*3+2]=winter?min(1,d+.03):d*.96
    }
    normal.needsUpdate=color.needsUpdate=true
  }
  // ---- The coat. Every slide leaves a groove in it, and the avalanche takes most of it along.
  const groove=new Float32Array((M+1)*X.length),bare=new Float32Array((M+1)*X.length);
  const skin=(i,j)=>{const x=P[(first+j*X.length+i)*3];return roofY(x,winter)};
  function dress(){
    const cols=X.length,hOf=(i,j)=>{
      const g=groove[j*cols+i],b=bare[j*cols+i],x=P[(first+j*cols+i)*3],end=!j||j===M;
      let y=skin(i,j)+(winter?.006*sin(j*1.7+i*2.1):i&&!end?.014*sin(j*2.9+i*4.1):0)-.036*max(0,g)+.03*max(0,-g)-.03*b;
      if(i===lip||winter&&!i)y-=winter?.15:.09;else if(i===lip-1||winter&&i===1)y-=winter?.03:.02;if(end)y-=winter?(i<lip&&i?.13:0):.012;if(!winter&&!i)y-=.012;
      return y
    };
    for(let j=0;j<=M;j++)for(let i=0;i<cols;i++){
      const o=first+j*cols+i,a=min(cols-1,i+1),b=max(0,i-1),c=min(M,j+1),d=max(0,j-1);rest[o]=hOf(i,j);
      const nx=-(hOf(a,j)-hOf(b,j))/max(.02,P[(first+j*cols+a)*3]-P[(first+j*cols+b)*3]),nz=-(hOf(i,c)-hOf(i,d))/max(.02,P[(first+c*cols+i)*3+2]-P[(first+d*cols+i)*3+2]);
      const l=1/hypot(nx,1,nz);Q[o*3]=nx*l;Q[o*3+1]=l;Q[o*3+2]=nz*l;
      const g=max(0,groove[j*cols+i]),k=bare[j*cols+i],s=max(g*.62,k*.8);
      // The far side lies in the sun: a little less of everything, or one would see no snow at all.
      const dim=winter?.17*ease(-9.3,-9.7,P[o*3]):0;
      if(winter){C[o*3]=1-.2*s-dim;C[o*3+1]=1-.11*s-dim*.72;C[o*3+2]=1-.02*s-dim*.3}else{C[o*3]=1-.3*s;C[o*3+1]=1-.34*s;C[o*3+2]=1-.4*s}
      P[o*3+1]=rest[o]
    }
    position.needsUpdate=normal.needsUpdate=color.needsUpdate=true
  }
  // From the ridge down to x at the height z: 1 in the middle of the groove, below 0 what is pushed aside.
  function plough(z,x,from=-9.36){
    for(let j=0;j<=M;j++)for(let i=0;i<X.length;i++){
      const o=(first+j*X.length+i)*3,d=abs(P[o+2]-z),q=P[o];if(q>x+.03||q<from-.05||d>.34)continue;
      const w=d<.15?1-ease(.09,.15,d)*.6:d<.3?-.85*sin((d-.15)/.15*PI):0,k=j*X.length+i;groove[k]=w>0?max(groove[k],w):groove[k]>.3?groove[k]:min(groove[k],w)
    }
    dress()
  }
  function strip(z,k,all){
    for(let j=0;j<=M;j++)for(let i=0;i<X.length;i++){const o=j*X.length+i,q=P[(first+o)*3+2],w=(1-ease(.5,.95,abs(q-z)))*k*(i?1:0);bare[o]=all?bare[o]*k:max(bare[o],w);if(!all&&w>.3)groove[o]=0}
    dress()
  }
  // `flat` squashes the drift, `bump` moves it from inside at (x,z).
  function sway(flat,bump,x,z){
    for(let i=0;i<n;i++){
      if(kind[i]&1)continue;let y=rest[i]*flat;
      if(bump){const o=i*3,d=(P[o]-x)*(P[o]-x)+(P[o+2]-z)*(P[o+2]-z);if(d<.4)y+=bump*exp(-d*14)*min(1,rest[i]*4)}
      P[i*3+1]=y
    }
    position.needsUpdate=true
  }
  heapUp([]);dress();sway(1,0);
  return {mesh,heapUp,plough,strip,sway,dispose(){geo.dispose();mat.dispose()}}
}

// ---- What moves. Models are stamped into one buffer that is made once.
const pack=(pos,idx,col)=>{
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
  const out={n:pos.length/3,p:new Float32Array(pos),q:g.attributes.normal.array,c:new Float32Array(col),i:idx};g.dispose();return out
};
function lumpModel(top,low){
  const pos=[0,.84,0],idx=[],a=rgb(top),b=rgb(low),c=a.clone(),col=[c.r,c.g,c.b],n=7;
  for(let j=0;j<3;j++)for(let i=0;i<n;i++){const q=(i+j*.5)/n*tau,p=(j+1)/4*PI,k=1+.1*sin(i*2.3+j)+.07*cos(i*5.1-j*2);pos.push(cos(q)*sin(p)*k,cos(p)*.86*k,sin(q)*sin(p)*k);c.copy(b).lerp(a,ease(-.8,.35,cos(p)));col.push(c.r,c.g,c.b)}
  pos.push(0,-.8,0);col.push(b.r,b.g,b.b);const last=1+3*n;
  for(let i=0;i<n;i++){const k=(i+1)%n;idx.push(0,1+k,1+i,last,1+2*n+i,1+2*n+k);for(let j=0;j<2;j++){const o=1+j*n;idx.push(o+i,o+k,o+n+i,o+k,o+n+k,o+n+i)}}
  return pack(pos,idx,col)
}
function strawModel(){
  const pos=[],idx=[],col=[],a=rgb(0xf4dc92),b=rgb(0xb9852f);
  for(let j=0;j<3;j++)for(let i=0;i<3;i++){const q=i/3*tau;pos.push(cos(q)*.09,(j-1)*1,sin(q)*.09+.22*(1-abs(j-1)));const c=i?a:b;col.push(c.r,c.g,c.b)}
  for(let j=0;j<2;j++)for(let i=0;i<3;i++){const k=(i+1)%3,o=j*3;idx.push(o+i,o+3+i,o+k,o+k,o+3+i,o+3+k)}
  return pack(pos,idx,col)
}
// Straws laid into another model, `at(i,n)` gives [middle, direction, length].
function thatch(pos,idx,col,n,thick,at){
  const a=rgb(0xf7e3a2),b=rgb(0xc08a34),u=new T.Vector3(),w=new T.Vector3();
  for(let i=0;i<n;i++){
    const [x,y,z,p,q,r,l]=at(i,n),o=pos.length/3;u.set(p,q,r).normalize();w.set(-r,.3,p).cross(u).normalize();const c=i%3?a:b;
    for(const s of [-1,1])for(let k=0;k<3;k++){const e=k/3*tau,v=u.clone().cross(w).multiplyScalar(sin(e)).addScaledVector(w,cos(e)).multiplyScalar(thick);pos.push(x+u.x*l*s+v.x,y+u.y*l*s+v.y,z+u.z*l*s+v.z);col.push(c.r,c.g,c.b)}
    for(let k=0;k<3;k++){const e=(k+1)%3;idx.push(o+k,o+3+k,o+e,o+e,o+3+k,o+3+e)}
  }
}
// A handful of hay in the air.
function wadModel(){const pos=[],idx=[],col=[],rnd=seed(5);thatch(pos,idx,col,9,.05,()=>[(rnd()-.5)*.5,(rnd()-.5)*.4,(rnd()-.5)*.5,rnd()-.5,(rnd()-.5)*.7,rnd()-.5,.75+.5*rnd()]);return pack(pos,idx,col)}
function ballModel(winter,small){
  const u=small?12:16,v=small?8:11,pos=[],idx=[],col=[],a=rgb(winter?0xffffff:0xf0d27f),b=rgb(winter?0xa9c8f2:0xa87a2c),c=new T.Color();
  for(let j=0;j<=v;j++)for(let i=0;i<u;i++){
    const p=j/v*PI,q=i/u*tau,x=sin(p)*cos(q),y=cos(p),z=sin(p)*sin(q),d=.035*sin(x*7+1)*sin(y*8)+.03*sin(z*9+x*4),s=1+(winter?d:d*1.9)*sin(p);
    pos.push(x*s,y*s,z*s);c.copy(b).lerp(a,clamp((winter?.62:.45)+d*9+.32*y+(winter?0:.3*sin(i*2.7+j*4.1))));col.push(c.r,c.g,c.b)
  }
  for(let j=0;j<v;j++)for(let i=0;i<u;i++){const o=j*u+i,k=j*u+(i+1)%u;idx.push(o,k,o+u,k,k+u,o+u)}
  if(!winter){const rnd=seed(9);thatch(pos,idx,col,small?40:76,.024,(i,n)=>{const y=1-2*(i+.5)/n,q=i*2.4,k=sqrt(1-y*y),x=cos(q)*k,z=sin(q)*k,p=rnd()-.5,t=rnd()-.5;return [x*1.02,y*1.02,z*1.02,p+.25*x,t+.25*y,rnd()-.5+.25*z,.24+.2*rnd()]})}
  return pack(pos,idx,col)
}
// One eye looks along +z, half a unit wide. White, iris, pupil and the spark of light.
function eyeModel(iris,low){
  const pos=[],idx=[],col=[],disc=(x,y,z,rx,ry,c,d,n=12)=>{
    const o=pos.length/3,A=rgb(c),B=rgb(d);pos.push(x,y,z+.03);const m=A.clone().lerp(B,.5);col.push(m.r,m.g,m.b);
    for(let i=0;i<n;i++){const a=i/n*tau;pos.push(x+cos(a)*rx,y+sin(a)*ry,z);m.copy(A).lerp(B,.5-.5*sin(a));col.push(m.r,m.g,m.b);idx.push(o,o+1+i,o+1+(i+1)%n)}
  };
  disc(0,0,0,.56,.6,0x3a2a2c,0x3a2a2c);disc(0,0,.035,.48,.52,iris,low);disc(0,-.02,.07,.27,.37,0x17141d,0x17141d);disc(.15,.2,.11,.13,.14,0xffffff,0xffffff,8);disc(-.13,-.2,.11,.065,.07,0xffffff,0xffffff,6);
  return pack(pos,idx,col)
}
// Two sides of an ear, one unit high, its opening to +z.
function earModel(out,inside){
  const pos=[-.42,0,-.05,.42,0,-.05,0,1,-.02,0,.05,-.3],idx=[0,3,2,3,1,2],col=[];const a=rgb(out),b=rgb(inside);for(let i=0;i<4;i++)col.push(a.r,a.g,a.b);
  pos.push(-.42,0,-.04,.42,0,-.04,0,1,0,0,.12,-.18);for(let i=0;i<4;i++)col.push(...(i===3?[b.r,b.g,b.b]:[mix(a.r,b.r,.45),mix(a.g,b.g,.45),mix(a.b,b.b,.45)]));
  idx.push(4,7,6,7,5,6);return pack(pos,idx,col)
}
// A heap on somebody's head: it hangs down over the brow in soft tongues.
function capModel(winter){
  const n=14,r=[0,.55,.95,1.06,.92],y=[.86,.74,.36,-.02,-.24],pos=[0,y[0],0],idx=[],a=rgb(winter?0xffffff:0xf0d27f),b=rgb(winter?0xa9c8f2:0xa87a2c),col=[a.r,a.g,a.b],c=new T.Color();
  for(let j=1;j<5;j++)for(let i=0;i<n;i++){const q=i/n*tau,t=cos(q*4+.4),k=r[j]*(1+.07*t+.06*sin(q*3+1));pos.push(cos(q)*k,y[j]+.05*sin(q*3+.6)-(j>2?.12*(t+.3):0),sin(q)*k);c.copy(a).lerp(b,j>2?.55:j>1?.12:0);col.push(c.r,c.g,c.b)}
  for(let i=0;i<n;i++){const k=(i+1)%n;idx.push(0,1+k,1+i);for(let j=0;j<3;j++){const p=1+j*n,q=p+n;idx.push(p+i,p+k,q+i,p+k,q+k,q+i)}}
  if(!winter){const rnd=seed(3);thatch(pos,idx,col,20,.04,i=>{const q=i*2.4,k=.25+.75*rnd();return [cos(q)*k,.86-.6*k*k+.04,sin(q)*k,cos(q+1.2),(rnd()-.4)*.8,sin(q+1.2),.35+.35*rnd()]})}
  return pack(pos,idx,col)
}

export function makeSlideParts({season='winter',lightDevice=false,models}){
  const winter=season==='winter',pictures=makePictures(winter,lightDevice),land=makeLand(winter,pictures),root=new T.Group();root.name='Slide';root.add(land.mesh);
  const most=1500,many=3960,P=new Float32Array(most*3),Q=new Float32Array(most*3),C=new Float32Array(most*3),I=new Uint16Array(many);
  const geo=new T.BufferGeometry(),attr=[P,Q,C].map(a=>new T.BufferAttribute(a,3).setUsage(T.DynamicDrawUsage)),index=new T.BufferAttribute(I,1).setUsage(T.DynamicDrawUsage);
  ['position','normal','color'].forEach((n,i)=>geo.setAttribute(n,attr[i]));geo.setIndex(index);
  const mat=new T.MeshLambertMaterial({vertexColors:true}),mesh=new T.Mesh(geo,mat);mesh.name='SlideLoose';mesh.frustumCulled=false;mesh.visible=false;root.add(mesh);
  const lump=winter?lumpModel(0xffffff,0xb4d0f5):wadModel(),straw=strawModel(),ball=ballModel(winter,lightDevice),cap=capModel(winter);
  const eyes={cat:eyeModel(0x9beaff,0x3aa6de),red:eyeModel(0xe3ee62,0x7d9c1f)},ears={cat:earModel(0x6f5f5c,0xd9a9a2),red:earModel(0xe68a3a,0xf2b59c)};
  let vn=0,xn=0;
  const m4=new T.Matrix4(),q4=new T.Quaternion(),r4=new T.Quaternion(),v3=new T.Vector3(),s3=new T.Vector3(),eul=new T.Euler(),one=new T.Vector3(),head=new T.Matrix4();
  function stamp(m,M,tint=1){
    if(vn+m.n>most||xn+m.i.length>many)return;
    const e=M.elements,o=vn*3;
    for(let i=0;i<m.n;i++){
      const k=i*3,x=m.p[k],y=m.p[k+1],z=m.p[k+2],a=m.q[k],b=m.q[k+1],c=m.q[k+2];
      P[o+k]=e[0]*x+e[4]*y+e[8]*z+e[12];P[o+k+1]=e[1]*x+e[5]*y+e[9]*z+e[13];P[o+k+2]=e[2]*x+e[6]*y+e[10]*z+e[14];
      Q[o+k]=e[0]*a+e[4]*b+e[8]*c;Q[o+k+1]=e[1]*a+e[5]*b+e[9]*c;Q[o+k+2]=e[2]*a+e[6]*b+e[10]*c;
      C[o+k]=m.c[k]*tint;C[o+k+1]=m.c[k+1]*tint;C[o+k+2]=m.c[k+2]*tint
    }
    for(let i=0;i<m.i.length;i++)I[xn+i]=vn+m.i[i];
    vn+=m.n;xn+=m.i.length
  }
  const place=(x,y,z,rx,ry,rz,sx,sy=sx,sz=sx)=>m4.compose(v3.set(x,y,z),q4.setFromEuler(eul.set(rx,ry,rz,'YXZ')),s3.set(sx,sy,sz));

  // ---- Lumps and straws in the air
  const bits=[];for(let i=0;i<54;i++)bits.push({on:false,x:0,y:0,z:0,vx:0,vy:0,vz:0,r:0,a:0,b:0,s:0,age:0,life:1,wait:0,straw:false,roof:false});
  let next=0,live=0;
  function toss(x,y,z,vx,vy,vz,r,life=1.1,wait=0,roof=false){
    const b=bits[next];next=(next+1)%bits.length;live=max(live,wait+life+.1);
    Object.assign(b,{on:true,x,y,z,vx,vy,vz,r:r*(.7+.6*random()),a:random()*6,b:random()*6,s:(random()-.5)*14,age:0,life,wait,straw:!winter&&!roof&&random()<.55,roof})
  }
  // A crown of them out of (x,y,z).
  function crown(n,x,y,z,out,up,r,life=1){for(let i=0;i<n;i++){const a=(i+random()*.7)/n*tau,k=.55+.6*random();toss(x+cos(a)*.1,y,z+sin(a)*.1,cos(a)*out*k,up*(.6+.6*random()),sin(a)*out*k,r,life)}}
  function fly(b,dt){
    if(b.wait>0){b.wait-=dt;return b.roof}
    b.age+=dt;if(b.age>b.life){b.on=false;return false}
    if(b.roof){
      // Down the slope first, faster and faster.
      b.vx+=6.4*dt;b.x+=b.vx*dt;b.z+=b.vz*dt;b.a+=b.vx*dt*5;b.y=roofY(b.x,winter)+b.r*.5;if(b.x>shed.eave){b.roof=false;b.vy=-.55*b.vx;b.vx*=.72}
    }else{
      b.vy-=(b.straw?5.5:9.5)*dt;if(b.straw){const k=exp(-1.6*dt);b.vx*=k;b.vz*=k;b.vy=max(b.vy,-1.7)}
      b.x+=b.vx*dt;b.y+=b.vy*dt;b.z+=b.vz*dt;b.a+=b.s*dt;b.b+=b.s*.6*dt;
      const f=floorY+heap(b.x,b.z);if(b.y<f+b.r*.3&&b.vy<0){b.y=f+b.r*.3;b.vy=0;b.vx*=.6;b.vz*=.6;b.s=0;b.age=max(b.age,b.life-.35)}
    }
    return true
  }

  // ---- What the parts remember of a film
  const state={version:-1,squash:9,deep:.2,bump:null,shape:0,bump0:{x:0,z:0,t:9},caps:{cat:0,red:0,dog:0},ears:{cat:9,red:9},spray:0,bare:0,still:true,last:null,day:null};
  // One strange picture for every new day, the same for all players.
  const today=new Date(),day=today.getFullYear()*372+today.getMonth()*31+today.getDate();
  const strange={x:-6.22,z:9.98,turn:PI/2+[.5,-.35,.9,.15][day%4],shape:4+day%4};
  pictures.draw([],strange);
  const near=(h,name,n)=>{const m=h==='dog'?models.dog:h==='girl'?models.girl:h==='red'?models.red():models.cat;let p=m&&m.points&&m.points[name];if(Array.isArray(p))p=p[n||0];return p||null};
  const spotAt={dog:{x:0,y:0,z:0},girl:{x:0,y:0,z:0}};
  // Where her brow or her cheek is just now, for his tongue.
  function feel(h,name){const p=near(h,name,1)||near(h,'crown');if(!p)return null;p.updateWorldMatrix(true,false);const e=p.matrixWorld.elements,o=spotAt[h];o.x=e[12];o.y=e[13];o.z=e[14];return o}

  function update(dt,t,game,walk,camera){
    if(!game||!walk)return;
    const now=game.now;now.feel=feel;if(camera)now.aspect=camera.aspect;
    if(now.version!==state.version){state.version=now.version;const seen=!now.swept;pictures.draw(game.prints,seen?strange:null);land.heapUp(seen?[strange].concat(game.prints):game.prints);state.still=false}
    const g=now.groove;
    if(g&&(!state.last||state.last.n!==g.n||g.x>state.last.x+.02)){land.plough(g.z,g.x);state.last={n:g.n,x:g.x}}
    // The roof grows white again, slowly.
    if(state.bare>0){state.bare-=dt;if(state.bare<9&&(state.grow=(state.grow||0)+dt)>.25){state.grow=0;land.strip(0,.955,true);if(state.bare<=0)land.strip(0,0,true)}}
    // The drift gives way and springs back, and somebody digs inside.
    state.squash+=dt;state.bump0.t+=dt;
    if(state.squash<1.1||state.bump0.t<.75){
      const s=state.squash,b=state.bump0,k=s<1.1?1-state.deep*exp(-4.2*s)*cos(13*s)*ease(0,.05,s):1;
      land.sway(k,b.t<.7?.05*sin(b.t*26)*sin(PI*b.t/.7)+.05*sin(PI*b.t/.7):0,b.x,b.z);state.still=false
    }else if(!state.still){land.sway(1,0,0,0);state.still=true}
    vn=xn=0;let work=false;
    for(const h in game.acts){
      const a=game.acts[h],b=game.body(h);if(!a||!b)continue;work=true;
      const f=b.fun;
      if(a.kind==='dive'){
        const T0=entry(a),e=a.t-T0,card=cards[a.card];
        // A bow wave on both sides of him.
        if(!a.leap&&a.t<.62&&a.t>.05){state.spray+=dt*46;while(state.spray>1){state.spray--;const s=random()<.5?-1:1;toss(b.x+.16,b.y+.05,b.z+s*.12,1.1+random(),.8+random()*1.1,s*(.7+random()*.9),.028,.8)}}
        if(card==='ball'&&e<4.1){
          const s=e-1.5,out=e>.6,grown=e<0?ease(.1,.95,a.t/T0):1;
          if(s<1.62&&(e<.1||out)){
            // Round him, turning as he turns.
            const r=mix(.12,.34,grown),turnBy=(b.tumble||0)*tau,mid=mix(.24,.325,grown);
            const still=s>0?1:0,j=still*.012*sin(t*31)*ease(.86,.95,s)*(1-ease(1.05,1.15,s));
            place(b.x+j,b.y+mid,b.z,turnBy,b.heading,b.bank||0,r,r*(1+.05*sin(max(0,s)*22)*exp(-max(0,s)*5)),r);stamp(ball,m4);
            if(s>.3&&f){
              const open=clamp(ease(.34,.44,s)*(1-f.shut)+.06,.06,1),c=cos(b.heading),n=sin(b.heading),gaze=.1*sin(max(0,s-.5)*4)*(s<.95?1:0);
              for(const k of [-1,1]){const w=k*.36+gaze,x=sin(w)*cos(.2),y=sin(.2),z=cos(w)*cos(.2);place(b.x+(x*c+z*n)*r*.97,b.y+mid+y*r*.97,b.z+(z*c-x*n)*r*.97,-.2,b.heading+w,0,.155,.155*open,.155);stamp(eyes[h],m4)}
              state.ears[h]+=dt;const up=spring(state.ears[h]*1.7);
              if(state.ears[h]<5)for(const k of [-1,1]){const x=k*.46,y=.84,z=.05;place(b.x+(x*c+z*n)*r,b.y+mid+y*r,b.z+(z*c-x*n)*r,-.1,b.heading,-k*.28,.2,.21*up,.2);stamp(ears[h],m4)}
            }
          }
        }else if(card!=='ball')state.ears[h]=9
      }
    }
    // Caps: they sit on the crown and go with the head.
    for(const h in state.caps){
      if(!state.caps[h])continue;state.caps[h]+=dt;const p=near(h,'crown');if(!p||!work){state.caps[h]=0;continue}
      p.updateWorldMatrix(true,false);p.matrixWorld.decompose(v3,r4,one);const s=spring(state.caps[h]*1.5)*(h==='dog'?.115:.098);
      head.compose(v3.set(v3.x,v3.y-.018,v3.z),r4,s3.set(s,s*.8,s));stamp(cap,head)
    }
    if(live>0){live-=dt;for(const b of bits)if(b.on&&fly(b,dt)){const s=b.r*ease(0,.06,b.age+(b.roof?1:0))*(1-ease(b.life-.3,b.life,b.age));if(b.straw)place(b.x,b.y,b.z,b.a,b.b,0,b.r*.55,b.r*1.9,b.r*.55);else place(b.x,b.y,b.z,b.a,b.b,0,s);stamp(b.straw?straw:lump,m4)}}
    if(vn){for(const a of attr)a.needsUpdate=true;index.needsUpdate=true;geo.setDrawRange(0,xn)}
    mesh.visible=vn>0;
    if(!work)state.caps.dog=0
  }

  // ---- What the game says
  function event(what,d,k){
    const {x,y,z}=d,own=d.hero===k.own(),puffs=winter?'snow':'leaves',cloud=(g=.6)=>{if(winter)k.burst('puffs',x,y,z,g)};
    switch(what){
      case 'climb':k.play('climb',d,.6);break;
      case 'hop':k.play('slide-hop',d,.7);break;
      case 'grab':k.play('slide-grab',d,.8);k.play('boing',d,.22);crown(5,x+.05,y,z,.5,.4,.035,.9);break;
      case 'crumbs':k.play('slide-shuh',d,.4);for(let i=0;i<4;i++)toss(x+.03,y-.02,z+(random()-.5)*.4,.2,0,(random()-.5)*.3,.035,.9,i*.05);break;
      case 'scratch':k.play('slide-scrape',d,.7);for(let i=0;i<6;i++)toss(x+.05,y+.05,z+(random()-.5)*.3,.5+random()*.5,.5,(random()-.5)*.8,.036,.9,i*.05);break;
      case 'wiggle':k.play('slide-wiggle',d,.6,{n:d.n});for(let i=0;i<3;i++)toss(x-.1,y+.03,z+(random()-.5)*.2,-.5+random()*.3,.7,(random()-.5),.026,.6);break;
      case 'hurry':k.play('slide-hop',d,.4);break;
      case 'whoosh':k.play('slide-whee',d,1);break;
      case 'edge':crown(4,x+.1,y,z,.8,.3,.04,.9);break;
      case 'plop':
        state.squash=0;state.deep=.24;k.play('plop',d,.9);k.play('slide-flump',d,1);
        crown(winter?17:24,x,y+.05,z,1.7,2.5,winter?.062:.07,1.1);k.burst(puffs,x,y+.1,z,1.1);cloud(.9);if(own&&k.glass&&winter)k.glass(.4);break;
      case 'caught':k.play('oof',d,.5);k.play('friend',d,.5);crown(6,x,y,z,.8,1.1,.035,.9);break;
      case 'mmf':k.play('slide-mmf',d,.9);break;
      case 'rustle':k.play('slide-shuh',d,.6);state.bump0.x=x;state.bump0.z=z;state.bump0.t=0;for(let i=0;i<4;i++)toss(x+(random()-.5)*.2,y+.03,z+(random()-.5)*.2,(random()-.5),1.1,(random()-.5)-.3,.03,.8,i*.09);break;
      case 'pop':k.play('slide-uncork',d,1);state.squash=0;state.deep=-.1;crown(9,x,y+.05,z,.9,1.9,.05,1);if(d.card==='tail'||d.card==='snow')state.caps[d.hero]=.01;break;
      case 'sit':k.play('thump',d,.4);cloud(.25);break;
      case 'out':k.play('slide-hop',d,.8);crown(5,x,y,z,.7,1.2,.045,.9);break;
      case 'fluff':
        k.play('brr',d,.8);if(state.caps[d.hero])state.caps[d.hero]=0;for(let i=0;i<14;i++){const a=random()*tau,s=.8+random()*1.1;toss(x+cos(a)*.12,y+random()*.2,z+sin(a)*.12,cos(a)*s,.8+random()*1.3,sin(a)*s,.03,.9,i*.03)}
        if(winter)k.burst('snow',x,y,z,.6);break;
      case 'giggle':k.play('giggle',d,.7,{voice:d.who==='girl'?1:0});break;
      case 'roll':state.ears[d.hero]=9;k.play('slide-roll',d,.8);crown(6,drift.x,.5,drift.z-.4,.8,1,.05,.9);break;
      case 'blink':k.play('slide-blink',d,.8);break;
      case 'ears':state.ears[d.hero]=0;k.play('slide-uncork',d,.5);crown(3,x,y+.1,z,.4,1,.025,.6);break;
      case 'burst':k.play('slide-flump',d,.6);k.play('slide-uncork',d,.7);crown(20,x,y,z,1.7,2.1,.062,1.1);if(winter)k.burst('snow',x,y,z,.8);break;
      case 'rumble':k.play('slide-rumble',d,.9);for(let i=0;i<30;i++)toss(-9.3+1.0*random(),0,z+(random()-.5)*1.1,.15,0,(random()-.5)*.2,.075+.075*random(),2.2,.08+.12*random(),true);state.bare=26;break;
      case 'whomp':k.play('slide-whomp',d,1);land.strip(z,1);state.squash=0;state.deep=-.32;crown(10,x,y+.05,z,1.5,1.4,.07,1);k.burst(puffs,x,y+.15,z,1.3);cloud(1.3);if(own&&k.glass&&winter)k.glass(.7);break;
      case 'sniff':k.play('sniffs',d,.8);state.bump0.x=x;state.bump0.z=z+.1;state.bump0.t=0;for(let i=0;i<6;i++)toss(x+(random()-.5)*.3,y,z+.3,(random()-.5)*1.4,1.4,.6+random(),.04,.9,i*.16);break;
      case 'dig':k.play('slide-shuh',d,.6);for(let i=0;i<5;i++)toss(x+(random()-.5)*.3,y,z+.25,(random()-.5)*1.6,1.7,.5+random(),.042,.9,i*.03);break;
      case 'where':state.caps.dog=.01;k.play('slide-huh',d,.7);break;
      case 'lick':k.play('slurp',d,.9,{voice:1});if(d.on==='dog'&&state.caps.dog){state.caps.dog=0;crown(5,x,y,z,.6,.9,.035,.8)}break;
      case 'love':k.hearts(x,y,z);k.play('purr',d,.6);break;
      case 'purr':k.play('purr',d,.8);break;
      case 'woof':if(k.woof)k.woof();break;
      case 'answer':k.play('friend',d,.5);break;
      // Somebody has run into it: up to the ankles, and a handful of it flies back at him.
      case 'bump':k.play('slide-shuh',d,.45);state.bump0.x=x-d.nx*.2;state.bump0.z=z-d.nz*.2;state.bump0.t=0;for(let i=0;i<9;i++)toss(x+(random()-.5)*.34,y,z+(random()-.5)*.34,d.nx*(.4+random()*.8)+(random()-.5)*.7,1+random()*.9,d.nz*(.4+random()*.8)+(random()-.5)*.7,.034+.014*random(),.9,i*.012);cloud(.25);break;
      // Near a cat some of it comes down by itself: look, one can slide here.
      case 'hush':k.play('slide-shuh',d,.5);for(let i=0;i<7;i++)toss(-9.05+.4*random(),0,z+(random()-.5)*.34,.25,0,0,.045+.03*random(),1.7,i*.03,true)
    }
  }
  return {root,update,event,dispose(){land.dispose();pictures.dispose();geo.dispose();mat.dispose()},
    cost:()=>({land:land.mesh.geometry.index.count/3,loose:mesh.visible?xn/3:0})}
}
