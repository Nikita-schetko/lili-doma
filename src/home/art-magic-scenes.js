// Drawn once per sheet, then reused while the light travels or the paper toy hops about.
const {PI,sin,cos,min,max,round,floor,sqrt}=Math;
const outline='#6e4438';
export function surface(w=960,h=720){
  const canvas=document.createElement('canvas');canvas.width=w;canvas.height=h;
  return canvas.getContext('2d')
}
export function free(c){c.canvas.width=c.canvas.height=1}

function fill(c,color,stroke='',width=4){
  c.fillStyle=color;c.fill();
  if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke()}
}
function oval(c,x,y,w,h,color,stroke='',width=4){
  c.beginPath();c.ellipse(x,y,w,h,0,0,PI*2);fill(c,color,stroke,width)
}
function block(c,x,y,w,h,color){c.fillStyle=color;c.fillRect(x,y,w,h)}
function heart(c,x,y,r,color,stroke=''){
  c.save();c.translate(x,y);c.scale(r,r);
  c.beginPath();c.moveTo(0,.91);c.bezierCurveTo(-2,-.62,-.48,-1.37,0,-.48);
  c.bezierCurveTo(.48,-1.37,2,-.62,0,.91);fill(c,color,stroke,.08);
  c.restore()
}
function spark(c,x,y,s,color){
  c.beginPath();c.moveTo(x,y-s);
  for(let i=0;i<4;i++)c.quadraticCurveTo(x,y,x+s*cos(i*PI/2),y+s*sin(i*PI/2));
  fill(c,color)
}
function gradient(c,a,b){
  const g=c.createLinearGradient(0,0,0,720);g.addColorStop(0,a);g.addColorStop(1,b);return g
}
function confetti(c,x,y,f){
  if(f<0||f>1)return;
  c.save();c.globalAlpha=1-f*f;
  for(let i=0;i<16;i++){
    const angle=i*2*PI/16,d=40+(i%3+2)*60*sqrt(f),a=x+d*sin(angle),b=y+d*cos(angle)-f*38;
    if(i%3===0)heart(c,a,b,15+5*sin(i),'#ff8097',outline);
    else spark(c,a,b,17+i%4*6,i%2?'#fffce9':'#ffe680')
  }
  c.restore()
}
function butterfly(c,x,y,time){
  c.save();c.translate(x,y);c.rotate(-.3+.15*sin(time*4));c.lineJoin=c.lineCap='round';
  for(const sign of [-1,1]){
    c.save();c.scale(sign*(.81+.19*sin(15*time)),1);
    c.beginPath();c.moveTo(1,1);c.bezierCurveTo(7,-54,68,-56,39,-17);
    c.bezierCurveTo(29,-3,12,7,1,1);fill(c,'#fc79a3',outline);
    oval(c,30,-27,7,7,'#fff0ac');
    c.beginPath();c.moveTo(5,1);c.bezierCurveTo(62,-23,38,49,8,18);c.closePath();fill(c,'#ffc034',outline);
    c.beginPath();c.moveTo(0,-6);c.quadraticCurveTo(5,-29,14,-29);c.stroke();oval(c,14,-29,3,3,outline);
    c.restore()
  }
  oval(c,0,6,7,20,'#965947',outline);oval(c,0,-8,9,9,'#ffd69f',outline);
  c.restore()
}

// Keep the back of the cutout white even when the drawing itself is a thin pencil line.
function cutout(ink){
  const a=ink.getImageData(0,0,960,720).data;
  let left=960,top=720,right=-1,bottom=-1;
  for(let i=3;i<a.length;i+=4)if(a[i]>8){
    const x=(i>>2)%960,y=floor((i>>2)/960);
    left=min(left,x);right=max(right,x);top=min(top,y);bottom=max(bottom,y)
  }
  if(right<0)return null;
  const w=right-left+1,h=bottom-top+1,scale=min(320/w,263/h,8);
  const width=max(1,round(w*scale)),height=max(1,round(h*scale)),c=surface(width+32,height+32);
  c.drawImage(ink.canvas,left,top,w,h,16,16,width,height);
  for(let i=0;i<20;i++){
    const a=PI*i/10;c.drawImage(ink.canvas,left,top,w,h,16+11*cos(a),16+11*sin(a),width,height)
  }
  c.globalCompositeOperation='source-in';block(c,0,0,width+32,height+32,'#fffdf4');c.globalCompositeOperation='source-over';
  c.drawImage(ink.canvas,left,top,w,h,16,16,width,height);
  // The middle may be empty, for example under a rainbow. Glue the stick to the closest ink.
  const pixels=c.getImageData(16,16,width,height).data;
  let reach=Infinity,handleX=0,handleY=0;
  for(let i=3;i<pixels.length;i+=4)if(pixels[i]>128){
    const x=(i>>2)%width-width/2,y=floor((i>>2)/width)-height/2,d=x*x+y*y;
    if(d<reach){reach=d;handleX=x;handleY=y}
  }
  return {c,handleX,handleY}
}
function field(){
  const c=surface();block(c,0,0,960,720,gradient(c,'#69cce2','#fff9cd'));
  oval(c,765,154,70,70,'#ffe989','#ffd46b',7);
  for(const [x,y] of [[132,184],[488,272],[885,236]]){
    oval(c,x,y,99,32,'#fffdec');oval(c,x-25,y-22,42,40,'#fffdec');oval(c,x+29,y-10,43,36,'#fffdec')
  }
  for(const [x,y,r,color] of [[-30,692,347,'#87ce9c'],[860,692,298,'#78bb91'],[472,767,276,'#b6dc83']]){
    oval(c,x,y,r*1.55,r,color,'#ecffb9',6)
  }
  block(c,0,614,960,106,'#99cc6a');
  for(let i=0;i<12;i++){
    const x=27+i*84,y=658+17*sin(i*3.6);
    block(c,x-3,y,6,710-y,'#558d56');oval(c,x+8,y+24,11,5,'#467c55');
    for(let j=0;j<5;j++)oval(c,x+12*cos(2*PI*j/5),y+12*sin(2*PI*j/5),10,10,i%3?'#fff7df':'#f77d9a');
    oval(c,x,y,8,8,'#ffc84b')
  }
  for(let i=0;i<9;i++){
    const x=i*120;
    oval(c,x,-32,91,107,'#c85361','#80434d',6);
    oval(c,x,-50,91,111,'#ed6e76','#ffd272',7);
    oval(c,x,35,6,6,'#ffa38d')
  }
  return c
}
const stops=[[766,297],[244,216],[528,359],[729,222],[193,367],[475,194]];
export function theatre(ink,cheer){
  const doll=cutout(ink);free(ink);
  if(!doll)return null;
  const bg=field(),{c:paper,handleX,handleY}=doll;
  let time=0,fly=0,step=null,pop=null,here=290,pending=null;
  function jump(x,y){
    // Keep at most one more jump. A quick second tap cannot teleport the toy to the floor.
    if(step){pending=[x,y];return}
    const [a,b]=stops[fly];x=max(80,min(880,x));
    step={from:here,to:x,start:time,high:max(120,min(360,459-y)),flyX:a,flyY:b}
  }
  function frame(c,dt){
    time+=dt;
    let lift=0,tilt=sin(time*2.2)*.04;
    if(step){
      const f=min(1,(time-step.start)/.78),g=1-(1-f)*(1-f)*(1-f);
      here=step.from+(step.to-step.from)*g;
      lift=step.high*4*f*(1-f);tilt=.19*sin(PI*2*f)*Math.sign(step.to-step.from);
      if(!step.hit&&Math.hypot(here-step.flyX,465-lift-step.flyY)<110){
        pop={x:step.flyX,y:step.flyY,start:time};step.hit=true;fly=(fly+1)%stops.length;cheer()
      }
      if(f>=1){step=null;if(pending){jump(...pending);pending=null}}
    }
    c.drawImage(bg.canvas,0,0);
    const [x,y]=stops[fly];
    butterfly(c,x+sin(time*2)*20,y+cos(time*3)*14,time);
    oval(c,here,606,103-lift*.15,16-lift*.025,'#3a726451');
    c.save();c.translate(here,465-lift+5*sin(3*time));c.rotate(tilt);
    block(c,handleX-12,handleY,24,800,'#a37047');block(c,handleX-7,handleY,14,800,'#ffc782');
    c.shadowColor='#4857407a';c.shadowOffsetY=6;c.shadowBlur=8;
    c.drawImage(paper.canvas,-paper.canvas.width/2,-paper.canvas.height/2);
    c.restore();if(pop)confetti(c,pop.x,pop.y,(time-pop.start)/.9)
  }
  return {frame,jump,catchFly:()=>jump(...stops[fly]),clear(){free(bg);free(paper)}}
}

// Two cached pages keep the light smooth even over a very detailed drawing.
export function lamp(plain,secret,cheer){
  let x=480,y=360,large=false,fly=0,glow=-1;
  function light(c){
    c.drawImage(plain.canvas,0,0);
    block(c,0,0,960,720,'#202747ba');
    const r=large?201:106,g=c.createRadialGradient(x,y,r-12,x,y,r+48);
    g.addColorStop(0,'#ffe99d99');g.addColorStop(1,'#fff0bd00');block(c,0,0,960,720,g);
    c.save();oval(c,x,y,r,r,'#fffdf3','#fff3b0',10);c.clip();
    if(secret)c.drawImage(secret.canvas,0,0);
    else{
      c.drawImage(plain.canvas,0,0);
      const target=stops[fly];butterfly(c,target[0],target[1],.7)
    }
    c.restore();
    if(glow>=0){const t=stops[glow];butterfly(c,t[0],t[1],.7);confetti(c,t[0],t[1],.43)}
  }
  function move(a,b){
    x=max(0,min(960,a));y=max(0,min(720,b));
    if(secret)return;
    if(glow>=0){
      if(Math.hypot(x-stops[glow][0],y-stops[glow][1])<123)return;
      glow=-1
    }
    if(Math.hypot(x-stops[fly][0],y-stops[fly][1])<78){
      glow=fly;fly=(fly+1)%stops.length;cheer()
    }
  }
  return {light,move,nudge(a,b){move(x+a,y+b)},toggle(){large=!large;return large},clear(){free(plain);if(secret)free(secret)}}
}

export function present(c,art,t){
  block(c,0,0,960,720,gradient(c,'#fdada5','#ffe9b8'));
  for(let i=0;i<85;i++)spark(c,(i*89)%960,(i*37)%720,4+i%5*2,'#fff8da');
  if(t<.35){
    c.save();c.translate(480,360);c.rotate(-.09+t*.22);c.lineJoin='round';
    block(c,-345,-210,690,444,'#ca7364');
    block(c,-345,-226,690,444,'#fff0c2');
    for(const side of [-1,1]){
      c.beginPath();c.moveTo(side*345,-226);c.lineTo(0,16);c.lineTo(side*345,218);c.closePath();fill(c,'#ffd483','#dc894c',6)
    }
    c.beginPath();c.moveTo(-345,218);c.lineTo(0,-36);c.lineTo(345,218);c.closePath();fill(c,'#ffe4a6','#dd9657',6);
    c.beginPath();c.moveTo(-345,-226);c.lineTo(0,47-t*480);c.lineTo(345,-226);c.closePath();fill(c,'#fff1bb','#db9455',6);
    oval(c,0,26-t*480,65,65,'#ee6376','#be3f4d',7);heart(c,0,26-t*480,41,'#fff1d3');c.restore()
  }else{
    const f=min(1,(t-.35)/.48),s=.42+.47*(1-(1-f)*(1-f));
    c.save();c.translate(480,360);c.rotate((f-1)*.22);c.scale(s,s);
    c.shadowColor='#95483877';c.shadowOffsetY=12;c.shadowBlur=18;c.drawImage(art.canvas,-480,-360);c.restore();
    confetti(c,80,320,t-.53);confetti(c,880,360,t-.62)
  }
}
