// Everything flat in paws-parts.js on one canvas: wisps of scent, prints, and the little
// pictures a smell tells Lili. Drawn here, like all pictures of the yard.
export const S=1024,N=5,cell=S/N;
export const names=['wisp','curl','puff','shoe','dog','girl','lamp','tree','bench','booth','shed','court','maple','swings','wheel','corner17','dustbins','stump','log','hers','spark','crest','endwall'];
export const spot=name=>{const i=names.indexOf(name);return [i%N,i/N|0]};
const ink='#5f3a30';
const path=(c,d,fill,width=2.6,stroke=ink)=>{const p=new Path2D(d);if(fill){c.fillStyle=fill;c.fill(p)}if(width){c.lineWidth=width;c.strokeStyle=stroke;c.stroke(p)}};
const dot=(c,x,y,rx,ry,fill,width=0,turn=0)=>{c.beginPath();c.ellipse(x,y,rx,ry,turn,0,Math.PI*2);c.fillStyle=fill;c.fill();if(width){c.lineWidth=width;c.strokeStyle=ink;c.stroke()}};
const eyes=(c,x,y,d,r=2.2)=>{for(const s of [-1,1]){dot(c,x+s*d,y,r,r*1.15,'#35262d');dot(c,x+s*d+.7,y-.8,r*.36,r*.36,'#fff')}};
const smile=(c,x,y,w)=>path(c,`M${x-w} ${y}Q${x-w/2} ${y+w*.8} ${x} ${y}Q${x+w/2} ${y+w*.8} ${x+w} ${y}`,'',1.8);

// Every picture lives in a box of 64 by 64. One big shape and a face, no small print.
const art={
  lamp(c){ // the red cat
    path(c,'M14 26 12 9 25 17Q32 15 39 17L52 9 50 26Q56 50 32 51 8 50 14 26Z','#ef9040');path(c,'M32 16V25M25 17 27 24M39 17 37 24','',2.4,'#b8571f');
    dot(c,32,39,9.5,7.5,'#fff3de');eyes(c,32,31,9,3);path(c,'M29 36H35L32 39Z','#ef8d93',1.4);smile(c,32,40,4);path(c,'M15 36 5 34M15 41 6 43M49 36 59 34M49 41 58 43','',1.7)
  },
  tree(c){ // a squirrel with its tail over the back
    path(c,'M40 54C62 52 62 14 44 11 32 9 30 21 39 24 47 27 43 38 38 41Z','#d9773f');path(c,'M20 54Q17 35 27 32 43 34 41 54Z','#e58a4a');dot(c,29,47,6,7,'#fff0d8');
    path(c,'M13 26Q10 14 15 11L20 17Q31 17 33 27 31 37 21 36 12 36 13 26Z','#e58a4a');dot(c,20,26,2.4,2.8,'#35262d');dot(c,20.7,25,.9,.9,'#fff');dot(c,12.5,29,2,1.6,'#35262d');dot(c,18,43,5,5.5,'#a8713d',2.2);path(c,'M13.500 41H22.500','',2.2)
  },
  bench(c){ // a cookie with a bite out of it
    path(c,'M50 18Q43 22 44 28 52 27 56 32C57 47 46 57 32 57 18 57 7 46 7 32 7 18 18 7 32 7 40 7 46 11 50 18Z','#eab76a');
    for(const [x,y,r] of [[22,20,4],[34,31,4.4],[20,38,4.2],[36,46,4],[34,15,3]])dot(c,x,y,r,r*.9,'#7a4a33');path(c,'M14 24Q18 15 25 12','',2.6,'#fae0ac');dot(c,55,14,2.4,2.2,'#eab76a',1.6);dot(c,59,21,1.8,1.7,'#eab76a',1.4)
  },
  booth(c){ // a hedgehog
    path(c,'M8 44 5 37 11 35 8 27 16 27 15 18 23 21 26 12 32 18 39 11 42 20 50 17 50 27Q58 34 57 45L52 52H14Z','#8d6a58');path(c,'M20 28 25 34M30 23 33 31M40 25 41 33M17 38 23 41M29 37 33 41','',2,'#c7a68f');
    path(c,'M38 52Q35 37 47 36 53 36 60 45 61 50 54 52Z','#f3d3ae');dot(c,49,42,2.3,2.7,'#35262d');dot(c,49.7,41,.8,.8,'#fff');dot(c,60,45,2.8,2.5,'#35262d');dot(c,20,54,5,3,'#f3d3ae',2);dot(c,44,54,5,3,'#f3d3ae',2)
  },
  shed(c){ // a bicycle
    for(const x of [16,48]){c.beginPath();c.arc(x,42,12,0,Math.PI*2);c.lineWidth=4.4;c.strokeStyle=ink;c.stroke();c.lineWidth=1.8;c.strokeStyle='#e8eef0';c.stroke();dot(c,x,42,2.4,2.4,ink)}
    path(c,'M16 42 25 23H43L48 42M25 23 32 42 43 23M16 42H32','',6);path(c,'M16 42 25 23H43L48 42M25 23 32 42 43 23M16 42H32','',2.8,'#ff6f61');path(c,'M20 19H30','',5);path(c,'M43 23 41 14H50','',3.4);dot(c,53,14,2.6,2.6,'#ffd04f',1.8)
  },
  court(c){ // trainers
    const one=(x,y,k,a)=>{c.save();c.translate(x,y);c.scale(k,k);path(c,'M-20-10Q-14-8-10-12L0-14Q4-2 18 1 23 4 22 10H-21Z',a);path(c,'M-22 9H23V15H-22Z','#fffdf6');path(c,'M-3-9 3-11M0-4 6-7M5 0 10-3','',2.4,'#fffdf6');c.restore()};
    one(35,20,.95,'#5cc3d6');one(27,43,1.02,'#ff7f86')
  },
  maple(c){ // a dachshund, all of it
    path(c,'M50 34Q60 30 60 20','',7);path(c,'M50 34Q60 30 60 20','',3.4,'#b06a3e');path(c,'M22 30H48Q56 32 55 41V52H48V44H27V52H20V42Z','#b06a3e');
    path(c,'M9 25Q13 14 24 16 33 19 30 31 27 38 18 36L5 36Q1 31 9 25Z','#c27c4a');path(c,'M22 17Q35 16 32 36 25 38 22 28Z','#84482b');dot(c,16,25,2.3,2.7,'#35262d');dot(c,16.700,24,.8,.8,'#fff');dot(c,4,32,3,2.7,'#35262d');path(c,'M9 36Q13 38 17 35','',1.8)
  },
  swings(c){ // a sparrow
    path(c,'M44 38 61 33 58 44 46 46Z','#8d6a58');path(c,'M9 27Q10 11 25 12 37 13 40 25 52 32 49 43 44 54 28 53 12 50 12 36Z','#caa07c');path(c,'M10 23Q13 10 26 12 34 13 36 21 24 25 10 23Z','#93603f');path(c,'M29 32Q44 30 48 43 36 48 29 40Z','#93603f');
    dot(c,19,43,7,7.500,'#fff0dc');path(c,'M10 25 2 29 11 33Z','#ffb23f');dot(c,18,27,2.500,2.900,'#35262d');dot(c,18.700,26,.9,.9,'#fff');path(c,'M24 53V60M33 53V60','',2.4)
  },
  wheel(c){ // the lake
    dot(c,46,15,8,8,'#ffd04f',2.4);path(c,'M5 36Q12 30 19 36T33 36 47 36 59 36V50Q58 57 50 57H14Q6 57 5 50Z','#6ecbf0');path(c,'M13 45Q18 41 23 45T33 45M35 51Q40 47 45 51T53 50','',2.4,'#e8fbff');
    path(c,'M13 32H37L32 40H18Z','#ff7f6a');path(c,'M24 31V9L38 27H24','#fffdf6')
  },
  corner17(c){ // a husky
    path(c,'M12 28 13 7 26 17H38L51 7 52 28Q55 52 32 55 9 52 12 28Z','#7f8da0');path(c,'M32 22Q36 28 45 25 51 30 48 40 44 51 32 51 20 51 16 40 13 30 19 25 28 28 32 22Z','#fffdf8',0);
    for(const s of [-1,1]){dot(c,32+s*9,33,3.4,3.700,'#5cc3ee',1.600);dot(c,32+s*9,33,1.500,1.900,'#2b2430')}dot(c,32,41,4,3,'#35262d');smile(c,32,45,4.500);path(c,'M29.500 47.500Q32 55 34.500 47.500Z','#ff8f9b',1.500)
  },
  dustbins(c){ // the head of a fish and its bones, and the smell of them
    path(c,'M6 40Q10 25 27 26 33 38 27 52 11 53 6 40Z','#8fc3cf');dot(c,16,37,3.8,3.8,'#fff',2);dot(c,16.500,37.500,1.700,1.700,'#35262d');path(c,'M8 45Q13 44 15 47','',2);
    path(c,'M28 39H52M35 31V47M42 32V46M48 34V44','',6.4);path(c,'M28 39H52M35 31V47M42 32V46M48 34V44','',2.900,'#fffdf6');path(c,'M51 39 60 30V48Z','#fffdf6');path(c,'M15 20Q10 15 15 11T14 3M29 20Q24 15 29 11T28 3M44 23Q39 18 44 14T43 6','',3,'#93b84b')
  },
  stump(c){ // mushrooms
    path(c,'M38 36Q36 52 35 56H53Q52 48 50 36Z','#fff3de');path(c,'M29 38Q31 22 44 22 58 23 60 38 45 43 29 38Z','#c98148');path(c,'M15 32Q13 50 10 57H33Q30 48 29 32Z','#fffaf0');path(c,'M3 34Q5 9 22 9 40 9 42 34 22 41 3 34Z','#ef5e54');
    for(const [x,y,r] of [[14,24,3.4],[25,16,3.2],[32,27,3.600],[21,31,2.4]])dot(c,x,y,r,r*.85,'#fff')
  },
  log(c){ // a gnawed stick
    path(c,'M7 50Q3 45 9 41L45 14 47 6 53 10 60 13 54 19 16 54Q11 58 7 50Z','#c08a56');path(c,'M20 40 29 43M34 30 40 34','',2.2,'#8a5a36');path(c,'M43 34Q51 31 55 39 47 44 43 34Z','#8fd063');for(const [x,y] of [[18,30],[12,34],[28,24]])dot(c,x,y,2,1.700,'#e3bd8a',1.400)
  },
  crest(c){ // a box for sliding, with the wind behind it
    path(c,'M3 24H15M1 34H12M5 44H16','',3,'#8fb7d6');path(c,'M20 25 33 17 60 22 47 31Z','#b98350');path(c,'M20 25 47 31 45 52 21 45Z','#dba970');path(c,'M47 31 60 22 58 42 45 52Z','#c4915a');
    path(c,'M20 25 14 32 40 39 47 31Z','#edc48f');path(c,'M60 22 63 31 50 41 47 31Z','#dba970');eyes(c,31,41,5.5,2.6);smile(c,31,46,3.6);path(c,'M12 57Q34 60 60 50','',3,'#7fb457')
  },
  endwall(c){ // three chalks and what they have drawn
    path(c,'M8 30A24 24 0 0 1 56 30','',10);path(c,'M8 30A24 24 0 0 1 56 30','',7,'#ff7f86');path(c,'M14 30A18 18 0 0 1 50 30','',5,'#ffd04f');path(c,'M19 30A13 13 0 0 1 45 30','',5,'#5cc3d6');
    const one=(x,a,k)=>{c.save();c.translate(x,45);c.rotate(a);path(c,'M-6-15Q0-19 6-15V13Q0 17-6 13Z',k);dot(c,0,-15,6,2.4,'#fffdf6',1.800);eyes(c,0,-2,2.700,1.700);smile(c,0,2.500,2.200);c.restore()};one(16,-.24,'#ff8fa0');one(32,.05,'#fff2b8');one(48,.28,'#8fd4e6')
  },
  hers(c){ // the girl herself
    path(c,'M9 58C5 40 6 5 32 5s27 35 23 53q-7 4-12-1H21q-5 5-12 1Z','#94724d');path(c,'M15 32C15 18 23 14 32 14s17 4 17 18c0 13-9 22-17 22S15 45 15 32Z','#ffdcc3');path(c,'M13 36C12 20 20 11 34 11 28 17 20 21 13 36ZM51 37C52 22 46 12 33 11 39 18 47 22 51 37Z','#94724d');
    eyes(c,32,34,7,3.600);dot(c,20,41,3,3,'#ffb0a3');dot(c,44,41,3,3,'#ffb0a3');path(c,'M26 43q6 6 12 0Z','#e8717a',1.800)
  }
};
export const colours={lamp:0xff9345,tree:0xf2783a,bench:0xffc24d,booth:0xb58cff,shed:0x55c8ff,court:0xff7fae,maple:0xff8a5c,swings:0xffd84a,wheel:0x4fd0f0,corner17:0x86b4ff,dustbins:0xa7d84a,stump:0xff6a64,log:0x9fdc5a,hers:0xff6fa8,crest:0xe6a35c,endwall:0xff8fa0};

export function paint(){
  const canvas=document.createElement('canvas');canvas.width=canvas.height=S;
  const c=canvas.getContext('2d');c.lineCap=c.lineJoin='round';
  const at=(name,k,draw)=>{const [i,j]=spot(name);c.save();c.beginPath();c.rect(i*cell+1,j*cell+1,cell-2,cell-2);c.clip();c.translate(i*cell,j*cell);c.scale(cell/k,cell/k);draw(c);c.restore()};
  const soft=(x,y,r,a,b=0)=>{const g=c.createRadialGradient(x,y,r*b,x,y,r);g.addColorStop(0,`rgba(255,255,255,${a})`);g.addColorStop(.5,`rgba(255,255,255,${a*.55})`);g.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2)};
  // A band of scent: soft at both edges, with brighter threads that sway inside it.
  at('wisp',100,()=>{
    for(let y=0;y<100;y++){const v=(y-50)/50,a=Math.max(0,1-v*v);c.fillStyle=`rgba(255,255,255,${.46*a*a})`;c.fillRect(0,y,100,1.05)}
    for(const [y,h,w,a,p] of [[50,13,22,.22,0],[50,13,13,.42,0],[45,15,7,.55,2.4]]){
      c.beginPath();for(let x=-4;x<=104;x+=4){const q=y+h*Math.sin(x/100*Math.PI+p)*Math.sin(x/100*Math.PI);x<0?c.moveTo(x,q):c.lineTo(x,q)}c.lineWidth=w;c.strokeStyle=`rgba(255,255,255,${a})`;c.stroke()}
  });
  // A curl like the head of a fern, thin at the foot.
  at('curl',100,()=>{
    for(const [grow,a] of [[7,.16],[3.5,.28],[0,.95]])for(let i=0;i<64;i++){const p=q=>{const u=q/64;if(u<.42){const v=u/.42;return [46+13*Math.sin(v*3.3)*(1-v*.2)-2*v,96-52*v]}const v=(u-.42)/.58,b=2.9+v*7.4,r=24*(1-v*.80);return [66.500+r*Math.cos(b)-3,31+r*Math.sin(b)*.92+7*(1-v)]};
      const [x,y]=p(i),[X,Y]=p(i+1);c.beginPath();c.moveTo(x,y);c.lineTo(X,Y);c.lineWidth=1.500+7*Math.sin(Math.min(1,i/40)*Math.PI*.5)*(1-Math.max(0,i-46)/40)+grow;c.strokeStyle=`rgba(255,255,255,${a})`;c.stroke()}
  });
  at('puff',100,()=>soft(50,50,49,1));
  // The sole of a small shoe, seen from above, toes up, with a heart in the heel.
  at('shoe',100,()=>{
    c.shadowColor='rgba(255,255,255,.9)';c.shadowBlur=14;path(c,'M50 6C66 6 73 22 70 38 68 48 65 53 65 60 66 72 68 94 50 94 33 94 34 72 36 60 36 52 30 46 29 36 27 20 35 6 50 6Z','#fff',0);c.shadowBlur=0;
    c.globalCompositeOperation='destination-out';path(c,'M34 57Q50 63 66 57','',5,'#000');for(const y of [22,33,44])path(c,`M39 ${y}Q50 ${y+5} 61 ${y}`,'',3.4,'#000');path(c,'M50 86C36 76 42 67 50 73 58 67 64 76 50 86Z','#000',0)
  });
  // Where Lili has lain on her back: her body, four legs, the head with both ears, a fan of a tail.
  const lain=(body,turns)=>{for(const [blur,a] of [[16,.25],[6,.5],[0,.85]]){c.save();c.shadowColor='#fff';c.shadowBlur=blur*2;c.globalAlpha=a;body();c.restore()}
    c.globalCompositeOperation='destination-out';c.globalAlpha=.32;turns();c.globalAlpha=1};
  at('dog',100,()=>lain(()=>{
    dot(c,50,52,15,17,'#fff');dot(c,50,66,14,13,'#fff');dot(c,50,23,11,11.5,'#fff');dot(c,50,10.5,5,7,'#fff');dot(c,35,26,6,11,'#fff',0,.62);dot(c,65,26,6,11,'#fff',0,-.62);
    for(const [x,y,X,Y,a] of [[41,44,24,41,-.3],[59,44,76,41,.3],[42,68,27,80,.7],[58,68,73,80,-.7]]){path(c,`M${x} ${y}L${X} ${Y}`,'',9,'#fff');dot(c,X,Y,7,5.500,'#fff',0,a)}
    path(c,'M50 74Q45 82 51 90','',7,'#fff');for(const [x,y] of [[47,89],[54,89],[51,94]])dot(c,x,y,4.500,4.500,'#fff')},
    // Curls of her coat, pressed into the ground.
    ()=>{for(const [x,y,r] of [[44,46,4],[55,49,4.5],[47,57,4.5],[57,62,4],[46,68,4],[50,23,5],[35,27,3],[65,27,3]])path(c,`M${x-r} ${y}A${r} ${r} 0 1 1 ${x} ${y+r}A${r*.5} ${r*.5} 0 1 1 ${x} ${y}`,'',1.700,'#000')}));
  // And the girl: a real snow angel, or the same in the grass.
  at('girl',100,()=>lain(()=>{
    dot(c,50,15,9.500,10.500,'#fff');path(c,'M42 28Q50 24 58 28L62 60Q50 66 38 60Z','#fff',5,'#fff');path(c,'M39 14Q33 26 40 34M61 14Q67 26 60 34','',6,'#fff');
    for(const s of [-1,1]){path(c,`M${50+s*8} 32L${50+s*31} 22A34 34 0 0 1 ${50+s*33} 46L${50+s*10} 48Z`,'#fff',5,'#fff');path(c,`M${50+s*5} 60L${50+s*9} 92`,'',9.500,'#fff')}},
    ()=>{for(const s of [-1,1])for(const r of [18,25,32])path(c,`M${50+s*r} ${27-r*.12}A${r} ${r} 0 0 ${s>0?1:0} ${50+s*r*1.02} 46`,'',1.900,'#000')}));
  at('spark',100,()=>{soft(50,50,40,.8);path(c,'M50 6Q54 46 94 50 54 54 50 94 46 54 6 50 46 46 50 6Z','#fff',0)});
  // The pictures sit in a small cloud, as if the smell itself had drawn them.
  for(const name in art)at(name,84,()=>{
    const cloud=()=>{c.beginPath();for(const [x,y,r] of [[42,42,30],[20,34,15],[62,28,16],[66,50,15],[24,56,15],[44,64,15],[42,18,15]]){c.moveTo(x+r,y);c.arc(x,y,r,0,Math.PI*2)}};
    c.save();c.shadowColor='rgba(255,255,255,.95)';c.shadowBlur=16;c.fillStyle='rgba(255,252,240,.96)';cloud();c.fill();c.restore();
    c.save();const g=c.createRadialGradient(42,40,14,42,42,40);g.addColorStop(0,'rgba(255,255,255,0)');g.addColorStop(1,'#'+(0x1000000+colours[name]).toString(16).slice(1));c.globalAlpha=.42;c.fillStyle=g;cloud();c.fill();c.restore();
    c.translate(42,42);c.scale(.80,.80);c.translate(-32,-32);art[name](c)
  });
  return canvas
}
