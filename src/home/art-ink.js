// One size for the paper on every screen. Brushes are reproduced from the
// same integer samples in the room, in the gallery and in a downloaded PNG.
export const paints=['#473545','#e34457','#f57c33','#f9c328','#77b543','#009f85','#2c92dc','#514cb8','#a159cf','#f17fa8','#905336','#fffdf6'];
export const names=['Графит','Малина','Апельсин','Солнышко','Зелень','Мята','Небо','Черника','Сирень','Роза','Каштан','Снежок'];
const {cos,sin,PI,hypot,round,min,max}=Math;
export function sheet(width=960){
  const c=document.createElement('canvas');c.width=width;c.height=width*.75;return c
}
function star(c,x,y,r){
  c.beginPath();
  for(let i=0;i<10;i++){
    const angle=-PI/2+i*PI/5,d=i%2?r*.48:r;
    c.lineTo(x+d*cos(angle),y+d*sin(angle))
  }
  c.closePath();c.fill()
}
function stroke(c,l,end,secret){
  const kind=l[1],size=l[3],color=paints[l[2]];
  if(end<7||kind===4&&!secret)return;
  c.save();c.fillStyle=c.strokeStyle=color;c.lineJoin=c.lineCap='round';
  if(kind===3)c.globalCompositeOperation='destination-out';
  if(kind===2){
    const r=12+size*.76;let x=-500,y=-500;
    for(let j=4;j<end;j+=3){
      if(hypot(l[j]-x,l[j+1]-y)<2.25*r)continue;
      x=l[j];y=l[j+1];star(c,x,y,r)
    }
  }else{
    const width=p=>kind===1?size*2.1:kind===3?size*3:size*(.29+1.42*p/100);
    if(kind===1)c.globalAlpha=.44;
    if(end===7){
      c.beginPath();c.arc(l[4],l[5],width(l[6])/2,0,2*PI);c.fill()
    }else{
      let x=l[4],y=l[5],weight=l[6];
      c.beginPath();c.moveTo(x,y);
      for(let j=7;j<end;j+=3){
        const u=l[j],v=l[j+1],q=l[j+2],last=j+3>=end;
        const tx=last?u:(x+u)/2,ty=last?v:(y+v)/2;
        c.quadraticCurveTo(x,y,tx,ty);
        if(last||kind!==1&&kind!==3&&Math.abs(q-weight)>5){
          c.lineWidth=width((weight+q)/2);c.stroke();c.beginPath();c.moveTo(tx,ty);weight=q
        }
        x=u;y=v
      }
    }
  }
  c.restore()
}
// Erasers only rub out marks on their own sheet. Preserve the order of
// interleaved strokes on ordinary pages; isolate authors when there is a rubber.
const separate=lines=>lines.some(l=>l[1]===3)&&lines.some(l=>l[0]!==lines[0][0]);
export function draw(c,item,{paper=true,secret=false,limit=Infinity,grouped=false}={}){
  const w=c.canvas.width,h=c.canvas.height,lines=item.lines;
  c.save();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,w,h);
  const split=grouped||separate(lines);
  const layers=new Map();
  if(!split)c.scale(w/960,h/720);
  for(const l of lines){
    if(limit<=0)break;
    let dest=c;
    if(split){
      if(!layers.has(l[0])){
        const canvas=sheet(w);canvas.height=h;
        const g=canvas.getContext('2d');g.scale(w/960,h/720);layers.set(l[0],g)
      }
      dest=layers.get(l[0])
    }
    stroke(dest,l,min(l.length,4+3*Math.ceil(limit)),secret);
    limit-=(l.length-4)/3
  }
  for(const g of layers.values()){
    c.drawImage(g.canvas,0,0);g.canvas.width=g.canvas.height=1
  }
  if(paper){c.setTransform(1,0,0,1,0,0);c.globalCompositeOperation='destination-over';c.fillStyle='#fffdf6';c.fillRect(0,0,w,h)}
  c.restore()
}

// A cached base keeps long drawings out of the per-move path. On a remote
// change to an earlier stroke or undo, rebuild the base on the next frame.
export function deskInk(canvas){
  const base=sheet(canvas.width),c=canvas.getContext('2d');
  let prev=[],lengths=[],reveal=false,above=null,below=null,split=false;
  return (lines,secret)=>{
    const n=lines.length,l=lines[n-1];
    if(!l){prev=[];draw(c,{lines},{secret});return}
    if(prev.length!==n||reveal!==secret||l!==prev[n-1]||lines.some((q,i)=>i<n-1&&(q!==prev[i]||q.length!==lengths[i]))){
      prev=lines.slice();lengths=lines.map(q=>q.length);reveal=secret;
      // The live tip may be *under* a friend's ink. Keep the same stacking
      // order as the gallery and never erase a different painter's layer.
      const prior=lines.slice(0,-1);
      split=separate(lines);
      if(split){
        if(!above){above=sheet(canvas.width);below=sheet(canvas.width)}
        const authors=Array.from(new Set(lines.map(q=>q[0]))),i=authors.indexOf(l[0]);
        const side=(target,ids)=>draw(target.getContext('2d'),{lines:prior.filter(q=>ids.includes(q[0]))},{secret,paper:false,grouped:true});
        side(below,authors.slice(0,i));side(above,authors.slice(i+1))
      }
      draw(base.getContext('2d'),{lines:split?prior.filter(q=>q[0]===l[0]):prior},{secret,paper:false})
    }
    c.clearRect(0,0,canvas.width,canvas.height);c.drawImage(base,0,0);
    c.save();c.scale(canvas.width/960,canvas.height/720);stroke(c,l,l.length,secret);c.restore();
    if(split)c.drawImage(above,0,0);
    c.save();c.globalCompositeOperation='destination-over';
    if(split)c.drawImage(below,0,0);
    c.fillStyle='#fffdf6';c.fillRect(0,0,canvas.width,canvas.height);c.restore()
  }
}

export function bindPaper(canvas,pen){
  let live=null,prev=null,rect=null;
  function xy(e){
    return [max(0,min(960,round((e.clientX-rect.left)*960/rect.width))),max(0,min(720,round((e.clientY-rect.top)*720/rect.height)))]
  }
  function pressure(e){
    const p=e.pressure||e.force;
    return pen.input==='pen'&&p?min(100,max(1,round(p*100))):50
  }
  function down(e,id,type){
    if(type==='touch'&&pen.only)return;
    if(live!==null){
      if(type!=='pen'||pen.input!=='touch')return;
      pen.cancel();live=null
    }
    if(type==='pen'&&!pen.detected){pen.detected=pen.only=true;pen.detect()}
    rect=canvas.getBoundingClientRect();pen.input=type;
    const [x,y]=xy(e);
    if(!pen.begin(x,y,pressure(e)))return;
    live=id;prev=[x,y,performance.now()]
  }
  function move(e,id,end=false){
    if(id!==live)return;
    const [x,y]=xy(e),t=performance.now(),d=hypot(x-prev[0],y-prev[1]);
    if(d<1||!end&&d<5&&t-prev[2]<35||!end&&t-prev[2]<17&&d<26)return;
    pen.move(x,y,pressure(e));prev=[x,y,t]
  }
  function finish(){if(live!==null){live=null;pen.end()}}
  if(window.PointerEvent){
    canvas.onpointerdown=e=>{
      if(e.button!==0)return;
      down(e,e.pointerId,e.pointerType);
      if(live===e.pointerId){e.preventDefault();canvas.setPointerCapture(e.pointerId)}
    };
    canvas.onpointermove=e=>{if(e.pointerId===live)move(e,e.pointerId)};
    canvas.onpointerup=e=>{if(e.pointerId===live){move(e,e.pointerId,true);finish()}};
    canvas.onpointercancel=canvas.onlostpointercapture=e=>{if(e.pointerId===live)finish()}
  }else{
    canvas.ontouchstart=e=>{e.preventDefault();const t=e.changedTouches[0];down(t,t.identifier,t.touchType==='stylus'?'pen':'touch')};
    canvas.ontouchmove=e=>{e.preventDefault();for(let j=0;j<e.changedTouches.length;j++){const t=e.changedTouches[j];move(t,t.identifier)}};
    canvas.ontouchend=canvas.ontouchcancel=e=>{for(let j=0;j<e.changedTouches.length;j++)if(e.changedTouches[j].identifier===live)finish()};
    canvas.onmousedown=e=>down(e,'m','mouse');canvas.onmousemove=e=>move(e,'m');
    canvas.onmouseup=canvas.onmouseleave=finish
  }
  canvas.oncontextmenu=e=>e.preventDefault();
  return finish
}
