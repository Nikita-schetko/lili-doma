// «Жмурься!»: two big furry paws come up over the picture, as Lili sees them herself. Behind
// them it is warm and light, never dark, and one pad after the other begins to glow: that is
// the whole clock. Painted once on a canvas, moved by the page, no polygons.
// `look`: other paws, {tones,pads} in the words below, or {paint(c,W,H,tips)} for hands, see seek-hands.js.
const {PI,sin,cos,abs,min,max}=Math;
const clamp=x=>max(0,min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const W=640,H=1130;
// Four toes and the big pad: middle, half width, half height, turned by.
const toes=[[118,292,92,122,-.42],[236,176,94,132,-.12],[396,172,94,132,.12],[518,284,92,122,.42]];
const pads=[[134,276,46,62,-.36],[243,162,48,66,-.1],[391,158,48,66,.1],[504,268,46,62,.36],[320,412,128,100,0]];
const lili={under:'#5d5661',wool:'#77707b',tones:['#6f6872','#857e88','#9a939d','#b1abb4','#c9c4cb'],edge:'#4d3f4d',pad:['#8b7485','#62505f','#483a48'],shine:'#d9c5d2'};
export function pawArt(sharp=1){const work=painter(sharp);for(;;){const q=work.next();if(q.done)return q.value}}
// Curl by curl it takes a while on an old tablet: it stops for breath after every few rows.
function* painter(sharp,look=lili){
  const canvas=document.createElement('canvas');canvas.width=W*sharp;canvas.height=H*sharp;
  const c=canvas.getContext('2d');c.scale(sharp,sharp);c.lineCap='round';
  if(look.paint){look.paint(c,W,H,pads);return canvas}
  const {tones}=look;
  // The same fur every time.
  let q=7;const r=()=>{q=(q*16807)%2147483647;return q/2147483647};
  const curl=(x,y,s,color,a=1,w=.26)=>{c.globalAlpha=a;c.strokeStyle=color;c.lineWidth=s*w;c.beginPath();const t=r()*PI*2,d=r()<.5?1:-1;for(let i=0;i<=14;i++){const k=i/14,b=t+d*k*5.2,R=s*(1-.72*k);const X=x+cos(b)*R*.62,Y=y+sin(b)*R*.62;i?c.lineTo(X,Y):c.moveTo(X,Y)}c.stroke();c.globalAlpha=1};
  // Is a point inside the paw, and how deep: 0 at the edge, 1 in the middle.
  const inside=(x,y)=>{let d=0;for(const [X,Y,a,b,t] of toes){const u=(x-X)*cos(t)+(y-Y)*sin(t),v=-(x-X)*sin(t)+(y-Y)*cos(t);d=max(d,1-Math.hypot(u/a,v/b))}
    d=max(d,1-Math.hypot((x-320)/236,(y-440)/210));if(y>440)d=max(d,1-abs(x-320)/(212+(y-440)*.10));return d};
  // Evenly strewn, so that no bare skin shows: a point somewhere in every square of a net.
  const strew=function*(step,lo,f){for(let j=0;j*step<H+step;j++){if(j%9===8)yield;for(let i=0;i*step<W+step;i++){const x=(i+(j%2)*.5+(r()-.5)*.9)*step,y=(j+(r()-.5)*.9)*step,d=inside(x,y);if(d>lo)f(x,y,d)}}};
  // A dark woolly rim first, then curls from the shade to the light.
  c.fillStyle=look.under;yield* strew(17,.0,(x,y)=>{c.beginPath();c.arc(x,y,19+r()*7,0,PI*2);c.fill()});
  c.fillStyle=look.wool;yield* strew(15,.05,(x,y)=>{c.beginPath();c.arc(x,y,17,0,PI*2);c.fill()});
  // Round and lit from above on the left: every toe has its own light.
  const light=(x,y,d)=>{const e=inside(x-26,y-34);return clamp(.40+.52*min(d,.62)+1.15*(d-e<0?max(-.2,d-e):min(.2,d-e))*(y>480?.55:1)-.18*clamp((y-520)/380)+(r()-.5)*.34)};
  yield* strew(19,.0,(x,y,d)=>curl(x,y,17+r()*7,tones[min(3,max(0,light(x,y,d)*4.2-.9|0))],.95,.3));
  yield* strew(17,.03,(x,y,d)=>curl(x,y,14+r()*7,tones[min(4,max(0,light(x,y,d)*4.6-.5|0))],.95,.24));
  yield* strew(23,.10,(x,y,d)=>curl(x,y,11+r()*6,tones[min(4,max(1,light(x,y,d)*4.8|0))],.95,.2));
  // Between the toes the fur lies deep.
  for(const [x,y,X,Y] of [[176,300,196,214],[318,262,317,176],[462,296,440,210]])for(let i=0;i<26;i++){const k=i/26;curl(x+(X-x)*k+(r()-.5)*16,y+(Y-y)*k,11+r()*6,r()<.6?look.under:tones[0],.75)}
  // The pads: dark, soft and a little shiny.
  const pad=([x,y,a,b,t],i)=>{
    c.save();c.translate(x,y);c.rotate(t);
    const shape=k=>{c.beginPath();if(i<4)c.ellipse(0,0,a*k,b*k,0,0,PI*2);else{c.moveTo(0,-b*k);c.bezierCurveTo(a*.62*k,-b*1.04*k,a*.86*k,-b*.1*k,a*k,b*.36*k);c.bezierCurveTo(a*1.06*k,b*.94*k,a*.5*k,b*1.02*k,a*.36*k,b*.80*k);c.bezierCurveTo(a*.2*k,b*.98*k,-a*.2*k,b*.98*k,-a*.36*k,b*.80*k);c.bezierCurveTo(-a*.5*k,b*1.02*k,-a*1.06*k,b*.94*k,-a*k,b*.36*k);c.bezierCurveTo(-a*.86*k,-b*.1*k,-a*.62*k,-b*1.04*k,0,-b*k)}};
    c.shadowColor='rgba(50,38,50,.75)';c.shadowBlur=22*sharp;c.fillStyle=look.edge;shape(1);c.fill();c.shadowBlur=0;
    const g=c.createRadialGradient(-a*.25,-b*.35,4,0,0,max(a,b)*1.05);g.addColorStop(0,look.pad[0]);g.addColorStop(.55,look.pad[1]);g.addColorStop(1,look.pad[2]);c.fillStyle=g;shape(.95);c.fill();
    c.globalAlpha=.5;c.fillStyle=look.shine;c.beginPath();c.ellipse(-a*.3,-b*.5,a*.26,b*.13,-.5,0,PI*2);c.fill();c.restore()
  };
  pads.forEach(pad);
  // Some hairs lie over the edges of the pads.
  pads.forEach(([x,y,a,b,t],i)=>{const n=i<4?26:54;for(let j=0;j<n;j++){const u=j/n*PI*2,X=cos(u)*a*1.05,Y=sin(u)*b*1.05*(i<4?1:.95);curl(x+X*cos(t)-Y*sin(t),y+X*sin(t)+Y*cos(t),8+r()*6,tones[1+r()*3|0],.95,.24)}});
  return canvas
}
const css=`#yard-paws{position:absolute;left:0;top:0;width:100%;height:100%;overflow:hidden;pointer-events:none}
#yard-paws[hidden]{display:none}
#yard-paws>i{position:absolute;left:0;top:0;width:100%;height:100%;background:#ffe2c0;background:radial-gradient(ellipse at 50% 44%,#fff8e6 0,#ffe6c4 46%,#ffc9a8 100%)}
#yard-paws>div{position:absolute;left:0;top:0;transform-origin:50% 100%;will-change:transform}
#yard-paws canvas{position:absolute;left:0;top:0;width:100%;height:100%}
#yard-paws b{position:absolute;border-radius:50%;opacity:0;background:radial-gradient(ellipse,#fffdf0 0,#ffe08c 38%,#ffa48f 72%,#ff8fa0 100%);box-shadow:0 0 2.2em .5em rgba(255,190,120,.75)}
#yard-paws b:last-child{border-radius:50% 50% 38% 38%/68% 68% 32% 32%}
#hud.shut-eyes #wish,#hud.shut-eyes #crew-tags,#hud.shut-eyes #yard-prank,#hud.shut-eyes #friend-layer{opacity:0}`;
export function makeVeil({lightDevice=false,reduced=false,look}){
  let pane=null,back=null,pair=null,on=false,t=0,need=3.5,out=-1,lit=0,job=null,art=null;
  // Painted long before it is needed, in quiet moments, a few rows of curls at a time.
  function prepare(all=false){
    if(pane||art)return;
    job=job||painter(lightDevice?.6:1,look);
    do{const q=job.next();if(q.done){art=q.value;job=null}}while(all&&!art);
    if(art)build()
  }
  function build(){
    const hud=document.getElementById('hud');if(!hud)return;
    if(!document.getElementById('paws-style'))document.head.appendChild(Object.assign(document.createElement('style'),{id:'paws-style',textContent:css}));
    pane=document.createElement('div');pane.id='yard-paws';pane.hidden=true;pane.setAttribute('aria-hidden','true');
    back=pane.appendChild(document.createElement('i'));
    const one=art;
    pair=[-1,1].map((s,n)=>{
      const box=pane.appendChild(document.createElement('div')),inner=box.appendChild(document.createElement('div'));
      inner.style.cssText='position:absolute;left:0;top:0;width:100%;height:100%'+(s>0?';-webkit-transform:scaleX(-1);transform:scaleX(-1)':'');
      let paw=one;if(n){paw=document.createElement('canvas');paw.width=one.width;paw.height=one.height;paw.getContext('2d').drawImage(one,0,0)}
      inner.appendChild(paw);
      const glow=pads.map(([x,y,a,b,r],i)=>{const k=i<4?1.22:1.12,e=inner.appendChild(document.createElement('b'));e.style.cssText=`left:${(x-a*k)/W*100}%;top:${(y-b*k)/H*100}%;width:${a*k*2/W*100}%;height:${b*k*2/H*100}%;-webkit-transform:rotate(${r}rad);transform:rotate(${r}rad)`;return e});
      return {s,box,glow}
    });
    hud.parentNode.insertBefore(pane,hud)
  }
  function start(seconds){prepare(true);if(!pane)return;on=true;t=0;out=-1;need=seconds;lit=0;pane.hidden=false;eyes(true);for(const p of pair)for(const e of p.glow)e.style.opacity=0;draw(0)}
  function open(){if(on&&out<0)out=0}
  const eyes=v=>{const h=document.getElementById('hud');if(h)h.classList.toggle('shut-eyes',v)};
  function stop(){if(on)eyes(false);on=false;if(pane)pane.hidden=true}
  // The order in which the pads begin to glow: from one little finger to the other, then the big ones.
  const order=[[0,0],[0,1],[0,2],[0,3],[1,3],[1,2],[1,1],[1,0],[0,4],[1,4]];
  let gap=0;
  function draw(peek){
    const w=innerWidth,h=innerHeight,tall=h>w,up=ease(t/.42),gone=out<0?0:ease(out/.62);gap+=(peek-gap)*.35;
    const pw=tall?max(w*1.06,h*.52):max(w*.535,h*.72),ph=pw*H/W;
    pair.forEach(({s,box,glow},n)=>{
      const cx=w/2+s*(tall?w*.17:w*.235),top=tall?h*(n?.40:.17):-h*.02;
      const breath=1.4*sin(t*1.9+n),away=gap*(tall?.30:.27)+gone*.95;
      const x=cx-pw/2+s*away*w,y=top+(1-up)*(h-top+60)+gone*h*.34+h*(tall?(n?.10:.02):.05)*gap+breath*2,turn=s*(tall?7:5)+s*(gone*26+gap*7)+s*breath*.4;
      box.style.width=pw+'px';box.style.height=ph+'px';box.style.opacity=reduced?up*(1-gone):1;
      const move=reduced?`translate(${cx-pw/2+s*gap*w*.27}px,${top}px) rotate(${s*5}deg)`:`translate(${x}px,${y}px) rotate(${turn}deg)`;
      box.style.webkitTransform=move;box.style.transform=move
    });
    back.style.opacity=ease((t-.18)/.25)*(1-gone)*(1-.94*clamp(gap*1.5));
    const k=clamp((t-.5)/max(.5,need-.75))*10.6;let count=0;
    order.forEach(([p,i],j)=>{const a=ease(k-j);if(a>.5)count++;pair[p].glow[i].style.opacity=(a*(.86+.14*sin(t*4+j))).toFixed(3)});
    const fresh=count>lit?count:0;lit=max(lit,count);return fresh
  }
  return {prepare,start,open,stop,get on(){return on},get ready(){return !!pane},
    // `slow`: a paw is lifted, the clock waits. Tells which pad has just begun to glow.
    update(dt,peek,slow){
      if(!on)return 0;
      t+=slow?dt*.2:dt;if(out>=0){out+=dt;if(out>.36)eyes(false);if(out>.66){stop();return 0}}
      return draw(peek)
    },
    dispose(){if(pane)stop();if(pane&&pane.parentNode)pane.parentNode.removeChild(pane);pane=back=pair=art=job=null}
  }
}
