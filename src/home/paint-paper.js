// Same paths and colours on the paper and in the projector. Guides, the folded portions and
// the other pencil tips never end up in the finished picture.
import {BEAST,W,H,BAND} from './paint-book.js';
export const colours=['#393354','#e94962','#fb863b','#ffbf24','#5dae49','#00a7a6','#4081ed','#9660da'];
export const widths=[3.5,7.5,16];
const {min,floor}=Math;
export const height=n=>n.mode===BEAST?n.fold===3?BAND*3:BAND:H;
const dot=(c,x,y,r,col)=>{c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=col;c.fill()};
function trace(c,points){
  const v=points[0];if(points.length===1){dot(c,v%W,floor(v/W),c.lineWidth/2,c.strokeStyle);return}
  c.beginPath();c.moveTo(v%W,floor(v/W));
  for(let i=1;i<points.length;i++){
    const p=points[i],q=points[i+1],x=p%W,y=floor(p/W);
    if(q===undefined)c.lineTo(x,y);else c.quadraticCurveTo(x,y,(x+q%W)/2,(y+floor(q/W))/2)
  }
  c.stroke()
}
function guides(c,fold,empty){
  c.save();c.translate(300,0);c.scale(1.5,1.5);c.translate(-300,0);
  if(empty){
    // A shape to start from if one wants to. It vanishes under the first stroke.
    c.save();c.strokeStyle='#eaded1';c.lineWidth=4;c.setLineDash([3,9]);c.beginPath();
    if(fold===0){
      c.moveTo(237,180);c.bezierCurveTo(155,125,198,32,220,21);c.lineTo(254,49);
      c.quadraticCurveTo(300,37,346,49);c.lineTo(380,21);c.bezierCurveTo(402,32,445,125,363,180);
      c.moveTo(244,98);c.quadraticCurveTo(255,86,266,98);
      c.moveTo(334,98);c.quadraticCurveTo(345,86,356,98);
      c.moveTo(274,122);c.quadraticCurveTo(300,145,326,122)
    }
    if(fold===1){
      c.moveTo(237,0);c.bezierCurveTo(123,84,178,142,237,180);
      c.moveTo(363,0);c.bezierCurveTo(477,84,422,142,363,180);
      c.moveTo(217,25);c.quadraticCurveTo(300,86,383,25);
      for(const y of [76,112,148]){c.moveTo(306,y);c.arc(300,y,6,0,Math.PI*2)}
    }
    if(fold===2){
      c.moveTo(237,0);c.lineTo(216,80);c.bezierCurveTo(127,73,115,147,207,147);c.lineTo(270,147);c.lineTo(282,12);
      c.moveTo(363,0);c.lineTo(384,80);c.bezierCurveTo(473,73,485,147,393,147);c.lineTo(330,147);c.lineTo(318,12)
    }
    c.stroke();c.restore()
  }
  for(const y of fold===0?[180]:fold===1?[0,180]:[0]){
    for(const x of [237,363]){dot(c,x,y,12,'#ffd059');dot(c,x,y,6,'#e58e37')}
  }
  c.restore()
}
export function drawPaper(c,n){
  const h=height(n),folded=n.mode===BEAST&&n.fold<3;
  c.save();c.fillStyle='#fffdf6';c.fillRect(0,0,W,h);
  c.lineJoin=c.lineCap='round';
  const lines=[];
  for(const r of n.rolls)for(const line of r.lines)if(line.points.length&&(!folded||line.part===n.fold+1))lines.push(line);
  if(folded)guides(c,n.fold,!lines.length);
  lines.sort((a,b)=>a.order-b.order);
  for(const line of lines){
    c.save();
    if(n.mode===BEAST&&line.part){
      if(!folded)c.translate(0,BAND*(line.part-1));
      c.beginPath();c.rect(0,0,W,BAND);c.clip()
    }
    c.lineWidth=widths[line.style%3];c.strokeStyle=colours[floor(line.style/3)];if(n.mode===BEAST&&!line.part)trace(c,line.points.map(p=>p%W+W*Math.round(floor(p/W)*(BAND*3-1)/(H-1))));
    else trace(c,line.points);
    c.restore()
  }
  c.restore()
}
export function drawWall(c,n){
  const w=c.canvas.width,h=c.canvas.height,ph=height(n),k=min(w/W,h/ph);
  c.save();
  if(n.mode===BEAST){
    const g=c.createLinearGradient(0,0,0,h);g.addColorStop(0,'#27215b');g.addColorStop(1,'#a669c5');c.fillStyle=g;c.fillRect(0,0,w,h);
    for(let i=0;i<30;i++){
      const x=(i*157+29*i*i+33)%w,y=(i*97+17*i*i+43)%h;
      dot(c,x,y,1+i%3*.6,'#fff1a5');
      if(i%3===1){c.fillStyle='#fffbd6';c.fillRect(x-5,y-1,10,2);c.fillRect(x-1,y-5,2,10)}
    }
  }
  c.translate((w-W*k)/2,0);c.scale(k,k);drawPaper(c,n);c.restore()
}
