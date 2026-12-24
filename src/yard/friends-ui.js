// The neighbours on the page: portraits, the counter, bubbles over their heads,
// the album and the picture to remember. Like yard-ui.js it brings its own
// styles and drawings and only reports which button was pressed.
const ink='#5a3d38',xlink='http://www.w3.org/1999/xlink';
const path=(d,fill,more='')=>`<path d="${d}" fill="${fill}" ${more}/>`;
const flat=(d,fill)=>path(d,fill,'stroke="none"');
const line=(d,width=2.2,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const oval=(x,y,rx,ry,fill,more='stroke="none"')=>`<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" ${more}/>`;
// Draw the left half, get both. Only for things without a light on them.
const pair=body=>body+`<g transform="translate(64) scale(-1 1)">${body}</g>`;
const symbol=(id,body)=>`<symbol id="${id}" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const icon=(name,body)=>symbol(name+'-icon',body);

// ---- Six dogs. Colours, ears and collars are those of the models in dogs.js.
const eye=(x,y,r=3.5,iris)=>(iris?oval(x,y,r+.9,r+.9,iris,`stroke-width="2"`)+oval(x,y,r*.58,r*.58,'#2b2226'):oval(x,y,r,r*1.1,'#33262a'))+oval(x+r*.36,y-r*.42,r*.36,r*.36,'#fff');
const eyes=(y,dx,r,a,b=a)=>eye(32-dx,y,r,a)+eye(32+dx,y,r,b);
const snout=(y,rx=4.4,ry=3.3)=>oval(32,y,rx,ry,'#33262a')+oval(30.8,y-ry*.4,rx*.36,ry*.26,'#8d7f86');
// An open mouth with a tongue: `w` is half its width.
const laugh=(y,w,h)=>path(`M${32-w} ${y}Q${32-w*.45} ${y+3.6} 32 ${y+1.2}Q${32+w*.45} ${y+3.6} ${32+w} ${y}Q${32+w*.9} ${y+h} 32 ${y+h}Q${32-w*.9} ${y+h} ${32-w} ${y}Z`,'#84323f','stroke-width="2.2"')+
  flat(`M${32-w*.55} ${y+h*.62}Q32 ${y+h*.3} ${32+w*.55} ${y+h*.62}Q${32+w*.5} ${y+h-1} 32 ${y+h-1}Q${32-w*.5} ${y+h-1} ${32-w*.55} ${y+h*.62}Z`,'#ff8f98');
const collar=(color,y=54,w=15)=>line(`M${32-w} ${y}Q32 ${y+9} ${32+w} ${y}`,8.4)+line(`M${32-w} ${y}Q32 ${y+9} ${32+w} ${y}`,4.4,color)+oval(32,y+6.4,2.9,2.9,'#ffc93c','stroke-width="1.8"');
// Fur that stands on end: a round head made of locks.
function tufts(x,y,rx,ry,n,k){
  const at=(a,s)=>[x+Math.sin(a)*rx*s,y-Math.cos(a)*ry*s].map(v=>Math.round(v*10)/10).join(' ');
  let d='M'+at(0,1);
  for(let i=0;i<n;i++){const a=i*Math.PI*2/n,b=Math.PI*2/n;d+='Q'+at(a+b*.2,1+k*.9)+' '+at(a+b*.62,1+k)+'Q'+at(a+b*.78,1+k*.3)+' '+at(a+b,1)}
  return d+'Z'
}
const dogs={
  puf:pair(path('M12 24C10 12 11 5 14 4 21 6 26 11 29 17Z','#e2903d')+flat('M15 17C14 11 14.500 8.500 15.500 8 19 9.500 22 12 24 15.500Z','#f6c3a4'))+
    path(tufts(32,35,24.500,23.500,17,.13),'#ee9f4c')+flat(tufts(32,40,16.500,14,13,.13),'#ffdfae')+
    flat('M32 18C24 18 18 24 18 31 22 35 29 32 32 34 35 32 42 35 46 31 46 24 40 18 32 18Z','#f3aa58')+
    eyes(31.500,8.200,3.500)+snout(37.500,3.700,2.800)+laugh(41.500,6.800,10)+
    line('M20 57Q32 64 44 57',7.600)+line('M20 57Q32 64 44 57',4,'#8b5fd0')+oval(32,60.500,2.600,2.600,'#ffc93c','stroke-width="1.8"'),
  bonya:collar('#f064a6',53,11)+
    path('M32 6C20 6 15 15 16 27 17 37 20 44 23 50Q32 59 41 50C44 44 47 37 48 27 49 15 44 6 32 6Z','#4b3f3e')+
    flat('M32 33C25 33 21 39 22.500 46Q26 54 32 54T41.500 46C43 39 39 33 32 33Z','#d9995a')+
    pair(oval(25.300,18.200,3,2.200,'#d9995a')+path('M19 11C8 9 3 22 4 37 4.500 47 9 51 13 49 19 45 17 30 22 17Z','#352b2d')+oval(20.500,37.500,3,2,'#e98d86'))+
    eyes(27,7,3.700,'#c98f55')+snout(39.500,4.300,3.200)+line('M26.500 46.200Q29.500 49.200 32 46.200 34.500 49.200 37.500 46.200'),
  baton:collar('#35a862',52,14)+
    pair(path('M11 29C5 16 5 4 8 3 16 4 25 12 28 20Z','#dc8a43')+flat('M12 21.500C9.500 14 9 9.500 10 8.500 15 10.500 20 15 22.500 19.500Z','#f7c4ab'))+
    path('M32 15C18 15 10 24 10 35 10 47 21 56 32 56S54 47 54 35C54 24 46 15 32 15Z','#e8964c')+
    pair(flat('M32.300 16.500C30.500 23 29 28 25.500 32 18 36 14 43 16.500 48.500Q23 54.700 32.300 54.700Z','#fffaf1'))+
    eyes(31.500,9.700,3.600)+snout(38.300,4.500,3.400)+laugh(42.500,9.500,11.500),
  graf:collar('#e04a45',52,14)+
    path('M32 6C20 6 13 15 13 28 13 36 12 40 14 45Q19 55 32 55T50 45C52 40 51 36 51 28 51 15 44 6 32 6Z','#ecc386')+
    flat('M32 30C23 30 17 36 17.500 43Q22 53.600 32 53.600T46.500 43C47 36 41 30 32 30Z','#fbe9c8')+
    pair(path('M20 9C10 7 4 17 4 28 4 37 8 41 13 37 18 32 17 23 22.500 15Z','#cf9550'))+
    eyes(26,8,3.600)+snout(33.700,5.400,3.900)+
    path('M23 46Q32 59 41 46Z','#ff8f98','stroke-width="2.2"')+
    path('M5 41.500 56 38.500Q60 38.500 60 42T57 46L6 49Q2 49 2 45.200T5 41.500Z','#a9713f')+line('M12 45.200 24 44.300M38 43.200 45 43',1.600,'#7b4c2a')+oval(57.300,42.200,1.700,2.500,'#f0cf9a','stroke-width="1.600"')+
    path('M32 38C29 44 23 44 20.500 40.500 22 48.500 30 48.500 32 44.500 34 48.500 42 48.500 43.500 40.500 41 44 35 44 32 38Z','#fbe9c8','stroke-width="2.200"'),
  vjuga:collar('#3d7ee0',52,14)+
    pair(path('M13 25C9 13 9 4 11 3 19 5 26 10 29 16Z','#6f7a88')+flat('M14.500 18.500C12.500 12.500 12.500 9 13.500 8.200 18 10 21.500 13 23.500 16Z','#f0c8bd'))+
    path('M32 12C20 12 12 19 12 31 11 36 8 39 6 41Q10 43 11.500 43.500 11 46.500 11 48.500 16 48.500 18.500 50.500 25 56 32 56T45.500 50.500C48 48.500 53 48.500 53 48.500 53 46.500 52.500 43.500 52.500 43.500Q54 43 58 41C56 39 53 36 52 31 52 19 44 12 32 12Z','#77828f')+
    pair(flat('M32.300 29C30.500 21.500 26 18.500 21.500 20.500 16.500 23 15.500 29 17 33.500 14.500 37 12.500 39.500 11 41Q14 42 15 43.500 14.500 45.500 14.800 46.800 18.500 47 21 49.300 26 54.700 32.300 54.700Z','#fdfbf7'))+
    eyes(30.500,8.600,3.700,'#74cdf7')+snout(37.500,4.500,3.400)+laugh(42,7,9.500),
  borya:collar('#474752',53,16)+
    path('M32 9C19 9 9 16 8 28 3 34 3 45 9 50 15 55 24 57 32 57S49 55 55 50C61 45 61 34 56 28 55 16 45 9 32 9Z','#fbf3e8')+
    pair(flat('M27.500 11C17 12 10 18 9.300 28.500 12 36.500 23 37.500 26.500 31 29 25 28.500 17 27.500 11Z','#d9a06a')+
      path('M17 13C8 9 3 13 4 21 6 26 12 26 17 20Z','#bf7c48'))+
    line('M27.500 17.500Q32 20.500 36.500 17.500M28.500 22.500Q32 24.800 35.500 22.500',1.900,'#c08a63')+
    eyes(28,11,3.700)+pair(line('M15.500 25.500Q19 21.500 25 21.800',2.400))+
    path('M18 46Q20 55 32 55T46 46Z','#f3b7ae','stroke-width="2.200"')+
    path('M32 36.500C26 35 15 36 12.500 43.500 12.500 49.500 21 50.500 26.500 47.500Q30.500 45.500 32 43 33.500 45.500 37.500 47.500C43 50.500 51.500 49.500 51.500 43.500 49 36 38 35 32 36.500Z','#fffaf2','stroke-width="2.200"')+
    pair(path('M24.300 49.500 26.300 44.800 28.800 49.300Z','#fff','stroke-width="1.600"'))+snout(33.500,6,4.300)
};

// ---- Five cats: one face, five coats.
const round='M32 14C18 14 8 23 8 36 8 49 19 57 32 57S56 49 56 36C56 23 46 14 32 14Z';
const fluffy='M32 13C28 11 27 9 28 7 24 9 22 12 21 15 13 19 9 27 9 34 7 37 4 39 2 40Q6 42 7.500 42.500 6 46 4.500 48 9 48.500 11 48.500 11 52 10.500 54 15 53.500 17.500 53.500 22 57.500 32 57.500S42 57.500 46.500 53.500C49 53.500 53.500 54 53.500 54 53 52 53 48.500 53 48.500 55 48.500 59.500 48 59.500 48 58 46 56.500 42.500 56.500 42.500Q58 42 62 40C60 39 57 37 55 34 55 27 51 19 43 15 41 12 37 10 34 10 35 11 34 12 32 13Z';
const plump='M32 14C18 14 8 21 7 33 2 39 3 50 12 54 18 57.500 26 58 32 58S46 57.500 52 54C61 50 62 39 57 33 56 21 46 14 32 14Z';
function cat({coat,ears=coat,ears2=ears,inner='#f5b3a6',head=round,paint='',iris,iris2=iris,muzzle='',nose='#ee8d88',whisker=ink,tall=1}){
  const ear=color=>path(`M10 32C5 19 6 ${8-tall*3} 8.500 ${7-tall*3} 17 8 26 12 30 18Z`,color)+flat('M12 23C9.500 16 9.500 11.500 11 10.500 16 12.500 20.500 15.500 23.500 19Z',inner);
  const look=(x,color)=>oval(x,34,5,5.700,color,'stroke-width="2.2"')+oval(x,34.200,2.300,4.100,'#2b2226')+oval(x+1.500,31.700,1.500,1.500,'#fff');
  return ear(ears)+`<g transform="translate(64) scale(-1 1)">${ear(ears2)}</g>`+path(head,coat,'stroke="none"')+paint+path(head,'none')+
    (muzzle&&pair(oval(27.700,46,6.300,5.300,muzzle)))+look(21.500,iris)+look(42.500,iris2)+
    path('M29 41Q32 39.600 35 41L32 44.300Z',nose,'stroke-width="1.8"')+line('M32 44.500Q32 48.700 27.500 48.200M32 44.500Q32 48.700 36.500 48.200',2)+
    pair(line('M14 42.500 2.500 40.500M14.500 46.500 4 49.500',1.500,whisker))
}
const cats={
  ryzhik:cat({coat:'#f2a450',ears:'#e58d3a',head:plump,iris:'#b9d04a',muzzle:'#fff6e8',
    paint:line('M32 16V24.500M25 16.500 27 23M39 16.500 37 23M8 37 15.500 38M7.500 44 14 43.500M56 37 48.500 38M56.500 44 50 43.500',3.600,'#c4622a')}),
  dymka:cat({coat:'#97a2b4',ears:'#7f8a9d',head:fluffy,iris:'#ffa531',muzzle:'#c9d1dc',nose:'#5b6273',paint:flat('M32 14 29 24 24 19 27 28H37L40 19 35 24Z','#7f8a9d')}),
  ugol:cat({coat:'#3f3b4b',ears:'#35313f',inner:'#6d6377',iris:'#ffe04a',nose:'#8d8298',whisker:'#9a93a8',tall:1.500,
    paint:flat('M26.500 55.500Q29 50.500 32 52.500 35 50.500 37.500 55.500 32 57 26.500 55.500Z','#fff8ee')}).replace(/stroke="#5a3d38" stroke-width="2"/g,'stroke="#9a93a8" stroke-width="2"'),
  musya:cat({coat:'#fffaf2',ears:'#443c47',ears2:'#ee9145',iris:'#93d158',
    paint:flat('M33 14C18 14 8 23 8 36 8 39 9 41 9.500 42 16 45 24 44 28 38 32 31 29 21 33 14Z','#443c47')+flat('M37 14.300C47 16 56 24 56 36 53 38 49 34 48 29 46 23 39 22 37 14.300Z','#ee9145')}),
  snezhok:cat({coat:'#fffdf9',ears:'#f7f1ea',head:fluffy,iris:'#ffbf33',iris2:'#5bbcfa',nose:'#ff97a0',paint:flat('M14 53Q32 60 50 53 42 49 32 52 22 49 14 53Z','#e6e6f0')})
};

// ---- Signs. Each has to be clear to someone who cannot read yet.
const paw=(color,more)=>`<g transform="${more}">`+path('M0 -2C-8 -2 -13 6 -11 11 -9 15 -4 13 0 13S9 15 11 11C13 6 8 -2 0 -2Z',color)+oval(-12,-4.500,3.900,5.200,color,'transform="rotate(-24 -12 -4.500)"')+oval(-4.500,-11,3.900,5.400,color,'')+oval(4.500,-11,3.900,5.400,color,'')+oval(12,-4.500,3.900,5.200,color,'transform="rotate(24 12 -4.500)"')+'</g>';
const signs=
  icon('friends',paw('#ffa64d','translate(22 23) rotate(-14)')+paw('#57cdbd','translate(43 45) rotate(12)'))+
  icon('howl',path('M22 47V14L54 7V40','none','stroke-width="9"')+line('M22 47V14L54 7V40',4.600,'#7a83ea')+flat('M22 12 54 5V15L22 22Z','#7a83ea')+line('M22 12.500 54 5.500M22 22 54 15',2.400)+
    oval(15,48,9,7.200,'#7a83ea','transform="rotate(-18 15 48)"')+oval(47,41,9,7.200,'#7a83ea','transform="rotate(-18 47 41)"')+line('M10 46Q11 43.500 14 43.200M42 39Q43 36.500 46 36.200',2.200,'#dfe2ff'))+
  icon('stick',path('M6 50 34 30 33 18 39 16 41 26 55 12Q60 10 61 15L60 18 14 58Q8 60 5 55Z','#b87a45')+line('M17 49 34 36M42 30 50 23',2,'#7f4f2c')+oval(9.500,54,2.600,4.200,'#f3d5a3','transform="rotate(-40 9.500 54)" stroke-width="2"')+path('M33 18C20 18 18 8 20 4 30 3 36 9 36 17Z','#8ed06a')+line('M24 8 32 15',1.800,'#4c8a40'))+
  // A finger before the lips.
  icon('shh',path('M8 60C2 38 6 6 32 5S62 38 56 60Z','#94724d')+path('M11 34C11 18 20 12 32 12S53 18 53 34C53 48 43 56 32 56S11 48 11 34Z','#ffdcc3')+path('M10 34C10 18 20 9 33 11 26 19 17 20 10 34ZM54 34C54 20 45 10 32 11 38 19 48 21 54 34Z','#94724d')+
    eyes(31,9.500,3.400)+line('M18 24.500Q22 21.500 26 24M38 24Q42 21.500 46 24.500',2)+oval(17,39.500,3.400,2.400,'#ffb0a3')+oval(47,39.500,3.400,2.400,'#ffb0a3')+oval(32,44,4.200,3.400,'#e8717a','stroke-width="2"')+
    path('M28.500 60V38Q28.500 34 32 34T35.500 38V50C40 48 46 50 46 55V63H24V54Q25 50 28.500 50.500Z','#ffcaa8')+line('M36 56.500H45M36 61H45',1.800))+
  // The other one runs away, ears back.
  icon('chase',line('M3 25H13M1 35H10M4 45H12',3.400,'#57bdb2')+path('M46 41 57 50M44 43 50 53','none','stroke-width="8"')+line('M46 41 57 50M44 43 50 53',3.600,'#fff6e8')+path('M24 41 12 51M26 43 20 55','none','stroke-width="8"')+line('M24 41 12 51M26 43 20 55',3.600,'#fff6e8')+
    path('M20 33C16 32 14 28 15 25 18 27 21 27 25 27 32 25 38 25 42 24 43 17 49 13 55 16L62 21Q63 25 59 27L53 28C53 38 50 45 44 45 36 44 32 44 27 46 20 46 18 39 20 33Z','#f09c4e')+flat('M52 28C52 37 49.500 43.500 44.500 43.700 41 43 38 42.700 36 42.800 42 38 44 30 52 28Z','#fff6e8')+
    path('M46 17C42 13 35 12 32 14 34 20 40 23 45 23Z','#d17c34')+oval(52,20.500,1.900,2.100,'#33262a')+oval(61,21.500,2.300,2,'#33262a')+line('M52 26Q56 27 59 25',1.800))+
  // Barking under the passage: the sound comes back in rings.
  icon('echo',path('M5 59V28C5 12 17 4 32 4S59 12 59 28V59H47V31C47 21 41 16 32 16S17 21 17 31V59Z','#f0c98d')+line('M5 40H17M47 40H59M10 20 19 26M54 20 45 26M32 4V16',2)+line('M23 55A9.500 9.500 0 0 1 41 55M26 34A12 12 0 0 1 38 34M23.500 44.500A15 15 0 0 1 40.500 44.500',4,'#3fb8ad')+oval(32,57,4,4,'#ff8a5c','stroke-width="2"'))+
  icon('camera',path('M5 21Q5 16 10 16H19L23 9H41L45 16H54Q59 16 59 21V50Q59 55 54 55H10Q5 55 5 50Z','#65d2c6')+flat('M6.300 40H57.700V50Q57.700 53.700 54 53.700H10Q6.300 53.700 6.300 50Z','#3fb3a8')+oval(32,35,14.500,14.500,'#fff6de','stroke-width="2.600"')+oval(32,35,9.500,9.500,'#4b5674','stroke-width="2.200"')+
    flat('M32 41.500C24 36.500 26 30 29.500 30.500Q31.500 31 32 33 32.500 31 34.500 30.500C38 30 40 36.500 32 41.500Z','#ff7f8b')+oval(51.500,23,2.800,2.800,'#ffd34d','stroke-width="2"')+line('M11.500 23H17',3,'#e6fff9'))+
  icon('zzz',['M8 36H24L8 56H24','M26 20H40L26 37H40','M43 6H56L43 21H56'].map((d,i)=>line(d,9.600-i)+line(d,5.400-i*.7,['#6f8bea','#8f9ff2','#b3b9fa'][i])).join(''))+
  icon('hello',path('M20 57C10 48 7 38 5 30 4 25 10 23 12 28L16 37 13 14C12 9 19 8 20 13L24 31V8C24 3 31 3 31 8L32 31 37 11C38 6 45 8 44 13L41 34 47 26C50 22 56 25 54 30 50 40 47 48 40 57 34 62 26 62 20 57Z','#ffcf6b')+line('M20 42Q28 38 34 45',2.200,'#c98c3a')+line('M50 6Q57 9 58 17M52 15 53 18',3.200,'#57bdb2')+line('M4 12Q4 6 8 3',3.200,'#57bdb2'))+
  // The same picture as on the big round button: this is what one has to press.
  icon('woof',oval(32,32,28,28,'#2fb9b2','')+'<g transform="translate(9 11) scale(.92)" fill="none" stroke="#fff" stroke-width="4.600"><path d="M6 26c5-2 4-13 14-10 5 1 7-1 9 3 3 5-4 13-13 12l-4 6"/><path d="M32 11l4-6M38 20l7-2M36 29l6 5"/></g>')+
  icon('cat',cat({coat:'#ffe0b0',ears:'#f7c987',iris:'#9bd96b',muzzle:'#fffaf0',paint:line('M32 16V23M26.500 17 28 22M37.500 17 36 22',3,'#eab368')}));
const drawings='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+
  Object.keys(dogs).map(id=>symbol('dog-'+id,dogs[id])).join('')+Object.keys(cats).map(id=>symbol('cat-'+id,cats[id])).join('')+signs+'</defs></svg>';

const css=`
#friends{flex-direction:column;width:calc(var(--b)*1.32);padding:0;line-height:1;font-size:calc(var(--b)*.315)}
#friends svg{width:1.95em;height:1.7em;margin:-.05em 0 -.1em}
#friends b{font-weight:900;letter-spacing:.01em}
#friends.all{background:#ffe07a}
#friends.pop{animation:friendPop .5s ease-out}
@keyframes friendPop{0%{transform:scale(1)}35%{transform:scale(1.25) rotate(-5deg)}70%{transform:scale(.95)}100%{transform:none}}
/* Its own depth: the faces are sorted by distance inside it, the bubble is above them all. */
#friend-layer{position:absolute;z-index:0;top:0;left:0;width:100%;height:100%;overflow:hidden;pointer-events:none}
.friend-mark{position:absolute;left:0;top:0;width:0;height:0;will-change:transform}
.friend-mark>div{position:absolute;width:calc(var(--b)*.92);height:calc(var(--b)*.92);left:calc(var(--b)*-.46);bottom:calc(var(--b)*.2);border-radius:50%;background:#dcefff;border:3px solid #fffdf2;
 box-shadow:0 0 0 2px #a4603d,0 4px 8px #4a1e1a4d;display:flex;align-items:center;justify-content:center;animation:friendBob 1.1s ease-in-out infinite alternate}
.friend-mark>div:before{content:"";position:absolute;left:50%;bottom:calc(var(--b)*-.24);margin-left:calc(var(--b)*-.13);border:solid transparent;border-width:calc(var(--b)*.2) calc(var(--b)*.13) 0;border-top-color:#a4603d}
.friend-mark.cat>div{background:#f6e3fb}
.friend-mark svg{width:80%;height:80%}
.friend-mark b,.friend-face b{position:absolute;right:-13%;top:-11%;width:42%;height:42%;border-radius:50%;background:#ffd34d;border:2px solid #a4603d;display:flex;align-items:center;justify-content:center;font-size:calc(var(--b)*.27);line-height:1;color:#7a3f2a}
@keyframes friendBob{from{transform:translateY(0)}to{transform:translateY(-12%)}}
#friend-bubble{position:absolute;z-index:30;left:0;top:0;width:0;height:0;will-change:transform;--paper:#fffdf2;--edge:#a4603d;color:#ff8d3f}
#friend-bubble.love{--paper:#ffe9ea;--edge:#cf5468;color:#ff6f7d}
#friend-bubble.shy{--paper:#eff0ff;--edge:#7a7cc0;color:#8e92dc}
#friend-bubble.sad{--paper:#e6f2fa;--edge:#5a8bab;color:#6aa6c8}
#friend-bubble>div{position:absolute;bottom:calc(var(--b)*.26 - 3px);left:0;transform:translateX(-50%)}
#friend-bubble i{position:absolute;left:0;bottom:0;width:0;height:0}
#friend-bubble i:before,#friend-bubble i:after{content:"";position:absolute;border:solid transparent}
#friend-bubble i:before{left:calc(var(--b)*-.23);bottom:0;border-width:calc(var(--b)*.26) calc(var(--b)*.23) 0;border-top-color:var(--edge)}
#friend-bubble i:after{left:calc(var(--b)*-.16);bottom:calc(var(--b)*.08 + 1px);border-width:calc(var(--b)*.18) calc(var(--b)*.16) 0;border-top-color:var(--paper)}
#friend-bubble .balloon{min-width:calc(var(--b)*1.3);padding:calc(var(--b)*.12) calc(var(--b)*.16);border-radius:calc(var(--b)*.5);background:var(--paper);border:3px solid var(--edge);box-shadow:0 4px 9px #4a1e1a40;display:flex;flex-direction:column;align-items:center;transform-origin:50% 100%;animation:friendTalk .32s ease-out}
#friend-bubble .balloon>svg{width:calc(var(--b)*1.02);height:calc(var(--b)*1.02)}
#friend-bubble.sad .balloon>svg{transform:rotate(-8deg)}
#friend-bubble p{margin:calc(var(--b)*.04) 0 0;display:flex}
#friend-bubble p svg{width:calc(var(--b)*.46);height:calc(var(--b)*.46);margin:0 calc(var(--b)*.02);stroke:var(--edge);stroke-width:4;overflow:visible}
#friend-bubble p svg.off{opacity:.28;transform:scale(.8)}
@keyframes friendTalk{0%{transform:scale(.6)}60%{transform:scale(1.08)}100%{transform:scale(1)}}
/* While a neighbour is talking, Lili's own thought would cover the paws to count. */
#hud.chatting #wish{display:none}
#friend-word{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
#friend-news{position:absolute;left:0;right:0;top:calc(var(--y) + var(--b)*1.3);display:flex;justify-content:center;pointer-events:none}
#friend-news>div{display:flex;align-items:center;max-width:92vw;padding:.45em 1.35em .45em .5em;border-radius:3em;background:#fff5dc;border:3px solid #944b30;box-shadow:inset 0 0 0 4px #fffbe9,0 5px #b66639,0 10px 24px #42211e59;font-size:calc(var(--b)*.35);line-height:1.12;animation:friendMeet .55s ease-out}
#friend-news>div.bye{opacity:0;transform:translateY(-22px) scale(.9);transition:opacity .3s,transform .3s}
#friend-news small{display:block;font-size:.95em;color:#b8363e}
#friend-news strong{display:block;font-size:1.75em;line-height:1.05}
#friend-news em{display:block;font-style:normal;font-size:.86em;color:#8a5442;margin-top:.15em;max-width:19em}
#friend-news .friend-face{width:calc(var(--b)*1.62);height:calc(var(--b)*1.62);margin-right:.75em}
@keyframes friendMeet{0%{transform:translateY(-40px) scale(.6);opacity:0}55%{transform:scale(1.07);opacity:1}100%{transform:none}}
.friend-face{position:relative;flex-shrink:0;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#dcefff;border:3px solid #3f86d8}
.friend-face.cat{background:#f6e3fb;border-color:#a565b8}
.friend-face>svg{width:80%;height:80%}
.friend-face .love{position:absolute;right:-12%;bottom:-8%;width:44%;height:44%}
#yard-album,#yard-photo{position:absolute;top:0;left:0;width:100%;height:100%;z-index:3;display:flex;align-items:center;justify-content:center}
#yard-album{background:#36223473;padding:12px}
#friends-card{position:relative;display:flex;flex-direction:column;width:930px;max-width:100%;max-height:96%;border-radius:30px;background:#fff5dc;border:3px solid #944b30;box-shadow:inset 0 0 0 5px #fffbe9,0 7px #b66639,0 12px 37px #42211e66;text-align:center;font-size:22px;outline:none;animation:friendCard .26s ease-out;--f:112px}
@keyframes friendCard{from{transform:translateY(24px) scale(.95);opacity:0}to{transform:none;opacity:1}}
#friends-card header{display:flex;align-items:center;justify-content:center;flex-shrink:0;padding:.7em 3em .35em}
#friends-card header svg{width:1.8em;height:1.8em;margin-right:.4em}
#friends-card h2{margin:0;font-size:1.45em;line-height:1.1;color:#b8363e}
#friends-card header span{margin-left:.6em;padding:.08em .6em .12em;border-radius:2em;background:#ffe39a;color:#7a3f2a;white-space:nowrap}
#album-close{position:absolute;right:11px;top:11px;width:50px;height:50px;z-index:1}
#album-close svg{width:46%;height:46%}
#friends-list{overflow:auto;-webkit-overflow-scrolling:touch;padding:.4em .7em .9em}
#yard-album,#yard-album *{touch-action:pan-y}
#friends-list>div{display:flex;flex-wrap:wrap;justify-content:center}
#friends-list button{flex-direction:column;justify-content:flex-start;background:none;width:calc(16.66% - 8px);margin:4px;padding:10px 4px 8px;border-radius:22px;border:2px solid transparent;line-height:1.12}
#friends-list button.new{background:#fff0c0;border-color:#e0ad62;box-shadow:inset 0 2px #fffbe8,0 3px #d2954c}
#friends-list button:active{transform:translateY(2px) scale(.98)}
#friends-list .friend-face{width:var(--f);height:var(--f);margin:0 auto 8px}
#friends-list .new .friend-face{background:#f7dfae;border:3px dashed #cf9a55}
#friends-list .new .friend-face>svg{-webkit-filter:brightness(0);filter:brightness(0);opacity:.34}
#friends-list .new .friend-face b{font-size:calc(var(--f)*.27);width:36%;height:36%;right:-6%;top:-6%}
#friends-list strong{display:block;font-size:1.08em}
#friends-list small{display:block;font-size:.72em;line-height:1.14;color:#7d4c37}
#friends-list .joy .friend-face{animation:friendJoy .6s ease-in-out}
@keyframes friendJoy{0%,100%{transform:none}20%{transform:rotate(-10deg) scale(1.08)}45%{transform:rotate(9deg) scale(1.12)}70%{transform:rotate(-6deg) scale(1.05)}}
#friends-card footer{display:flex;align-items:center;justify-content:center;flex-shrink:0;padding:0 1em .7em;font-size:.95em;line-height:1.15;color:#1c6f63}
#friends-card footer svg{width:1.9em;height:1.9em;margin-right:.45em;flex-shrink:0}
#yard-photo .snap{width:118vh;max-width:90vw;border-radius:9px;box-shadow:0 10px 30px #2a111480,0 0 0 200vmax #3622345c;transform:rotate(-1deg);animation:friendSnap .55s ease-out}
@keyframes friendSnap{from{transform:rotate(3deg) scale(1.12)}to{transform:rotate(-1deg)}}
#yard-photo .window{height:70vh;border:2.1vmin solid #fffdf6;border-bottom:0;border-radius:9px 9px 0 0;box-shadow:inset 0 0 0 2px #4a2a2438}
#yard-photo .strip{display:flex;align-items:center;justify-content:space-between;margin-top:-1px;padding:1.5vh 2.6vmin 1.9vh;background:#fffdf6;border-radius:0 0 9px 9px;font-size:2.9vh;line-height:1.16}
#yard-photo .says{min-width:0;margin-right:1em}
#yard-photo h2{margin:0;font-size:1.3em;line-height:1.1;color:#b8363e}
#yard-photo p{margin:.12em 0 0}
#yard-photo p.names{font-size:.68em;color:#94604c}
#yard-photo .row{display:flex;flex-shrink:0;align-items:center}
#yard-photo .cta{font-size:1.05em;min-height:50px;padding:.3em 1.1em .34em .7em;margin:0 6px 6px 8px}
#yard-photo .cta svg{width:1.6em;height:1.6em;margin-right:.35em}
#yard-photo .plain{color:#096c6b;padding:0 .7em;min-height:46px}
#yard-photo .flash{position:absolute;top:0;left:0;width:100%;height:100%;background:#fff;opacity:0;pointer-events:none;animation:friendFlash .85s ease-out}
@keyframes friendFlash{0%,14%{opacity:1}100%{opacity:0}}
/* On a tablet the counter has just enough room beside the errands. A tall screen
   moves the name of the place down a line, a small one moves the counter. */
@media(max-aspect-ratio:1/1){
 #yard-photo{align-items:flex-end;padding-bottom:3vh}
 #yard-photo .snap{width:94vw;max-width:none}
 #yard-photo .window{height:54vh}
 #yard-photo .strip{display:block;text-align:center;font-size:2.6vh;padding:1.2vh 3vw 1.8vh}
 #yard-photo .says{margin:0 0 1.2vh}
 #yard-photo .row{justify-content:center;flex-wrap:wrap}
}
@media(max-aspect-ratio:1/1) and (min-width:541px){#hud.yard #room{top:calc(var(--y) + 1.2*var(--b))}#friend-news{top:calc(var(--y) + 2.4*var(--b))}}
@media(max-width:900px) and (min-aspect-ratio:1/1){
 #hud.yard #room{left:calc(50% + .6*var(--b))}
 #friends{position:absolute;left:0;top:calc(1.2*var(--b));margin:0!important}
}
@media(max-width:900px){#friends-card{font-size:20px;--f:96px}}
@media(max-aspect-ratio:1/1) and (min-width:621px){
 #friends-card{width:680px;font-size:24px;--f:12vh}
 #friends-list button{width:calc(33.33% - 10px);margin:5px}
}
@media(max-width:620px){
 #friends-card{font-size:18px;border-radius:26px;--f:10vh}
 #friends-card header{padding:.75em 2.6em .3em .6em}
 #friends-card header span{margin-left:.45em}
 #album-close{width:44px;height:44px;right:9px;top:9px}
 #friends-list{padding:.2em .35em .7em}
 #friends-list button{width:calc(33.33% - 6px);margin:3px;padding:7px 2px 6px;border-radius:17px}
 #friends-list .friend-face{margin-bottom:5px}
}
@media(max-width:374px){
 #friends-card h2{font-size:1.25em;white-space:nowrap}
 #friends-card footer{font-size:.84em}
}
@media(max-width:540px) and (orientation:portrait){
 #friends{position:absolute;left:0;top:calc(1.4*var(--b) - var(--y));margin:0!important}
 /* Not in the middle: there are the faces. Beside the row of heads on the right. */
 #friend-news{top:calc(var(--y) + 2.2*var(--b));right:calc(var(--b) + var(--x))}
 #friend-news>div{font-size:16px}
}
@media(max-height:580px) and (min-aspect-ratio:1/1){
 #friends-card{font-size:17px;border-radius:22px;--f:17.5vh}
 #friends-card header{padding:.45em 3em .1em}
 #album-close{width:40px;height:40px;right:8px;top:8px}
 #friends-list{padding:.1em .5em .5em}
 #friends-list button{padding:5px 3px 4px;margin:3px;width:calc(16.66% - 6px);border-radius:16px}
 #friends-list .friend-face{margin-bottom:3px}
 #friends-card footer{padding-bottom:.4em}
 #friend-news{top:calc(var(--y) + var(--b)*1.12)}#friend-news .friend-face{width:58px;height:58px}#friend-news>div{font-size:15px}
 #yard-photo .strip{font-size:15px;padding:5px 12px 7px}#yard-photo h2{font-size:1.12em}#yard-photo .cta{min-height:42px}
}
@media(prefers-reduced-motion:reduce){#friend-news>div.bye{transition:none}}`;

const use=id=>`<svg viewBox="0 0 64 64" aria-hidden="true"><use xlink:href="#${id}"/></svg>`;
// Neighbours come with the name of a portrait, everything else with a plain word.
const drawn=name=>/^(dog|cat)-/.test(name)?name:name+'-icon';
const text=s=>String(s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const times=n=>n+(n>1&&n<5?' раза':' раз');
// What a bubble says to somebody who listens instead of looking.
const spoken={woof:n=>'Гавкни '+times(n),howl:()=>'Подпевай!',chase:n=>'Поймай ещё '+times(n),stick:()=>'Тяни палку!',shh:()=>'Постой тихонько',ball:()=>'Потерялся мячик'};

export function makeFriendsUI(click){
  const $=id=>document.getElementById(id),hud=$('hud');
  const make=(tag,id,more)=>Object.assign(document.createElement(tag),{id},more);
  document.head.appendChild(make('style','friends-style',{textContent:css}));
  document.body.insertAdjacentHTML('afterbegin',drawings);
  const pill=make('button','friends',{className:'pill',hidden:true,innerHTML:use('friends-icon')+'<b>0/11</b>'});
  const next=$('chores')?$('chores').nextSibling:$('counter');
  $('score').insertBefore(pill,next);
  pill.onclick=()=>click('friends');
  // Under all the buttons, so that nobody's face covers them.
  const layer=make('div','friend-layer',{hidden:true}),bubble=make('div','friend-bubble',{hidden:true});
  layer.setAttribute('aria-hidden','true');
  bubble.innerHTML='<div><div class="balloon">'+use('heart-icon')+'<p>'+use('paw').repeat(4)+'</p></div></div><i></i>';
  layer.appendChild(bubble);hud.insertBefore(layer,hud.firstChild);
  const news=make('div','friend-news'),word=make('div','friend-word');
  news.setAttribute('role','status');word.setAttribute('role','status');hud.append(news,word);
  const book=make('div','yard-album',{hidden:true}),shot=make('div','yard-photo',{hidden:true});
  document.body.append(book,shot);

  let have=-1,leaving=0,gone=0;
  // ---- Bubble. Sizes are read once for every new picture, never per frame.
  const balloon=bubble.querySelector('.balloon'),holder=balloon.parentNode,tail=bubble.lastChild,sign=balloon.querySelector('use');
  const paws=[...balloon.querySelectorAll('p svg')];
  let said='',about='',most=0,half=0,tall=0;
  function draw(b){
    const n=Math.min(4,b.count||0),key=[b.id,b.icon,b.tone,n].join();
    if(key===said)return;
    const same=about===b.id+b.icon,shape=said.split(',').slice(0,3).join()!==[b.id,b.icon,b.tone].join();
    said=key;about=b.id+b.icon;most=n&&Math.max(same?most:0,n);
    sign.setAttributeNS(xlink,'xlink:href','#'+drawn(b.icon));
    bubble.className=b.tone||'ask';
    balloon.lastChild.style.display=n?'':'none';
    // Those already done stay as pale prints.
    paws.forEach((p,i)=>{p.style.display=i<most?'':'none';p.setAttribute('class',i<n?'':'off')});
    if(shape){
      balloon.style.animation='none';void balloon.offsetWidth;balloon.style.animation='';
      const say=b.tone==='love'?'':spoken[b.icon];if(say)word.textContent=say(n)
    }else if(b.icon==='woof')word.textContent=spoken.woof(n);
    half=holder.offsetWidth/2;tall=holder.offsetHeight
  }
  // ---- Marks: one per neighbour for the whole walk, moved and never rebuilt.
  const pool={};let turn=0;
  function mark(q){
    const el=make('div','',{className:'friend-mark'+(/^cat-/.test(q.icon)?' cat':'')});
    el.removeAttribute('id');el.innerHTML='<div>'+use(drawn(q.icon))+(q.icon==='home'?'':'<b>?</b>')+'</div>';
    layer.insertBefore(el,bubble);return pool[q.id]={el,turn:0,on:true,depth:0}
  }
  function clear(){for(const id in pool)if(pool[id].on){pool[id].on=false;pool[id].el.hidden=true}}

  // ---- Dialogs
  let close=null,back=null,since=0;
  const focusable=root=>[...root.querySelectorAll('button')];
  function show(root,on){
    if(on===!root.hidden)return;
    root.hidden=!on;
    if(on){back=document.activeElement;since=Date.now()}
    else{close=null;if(back&&back!==document.body&&back.focus)back.focus({preventScroll:true});back=null}
  }
  // The page listens on the window. Whatever a dialog needs is taken before it.
  document.addEventListener('keydown',e=>{
    const root=!book.hidden?book:!shot.hidden?shot:null;
    if(!root||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key==='Escape'){if(close){e.preventDefault();e.stopPropagation();close()}return}
    const list=focusable(root),i=list.indexOf(document.activeElement);
    if(e.key==='Tab'){
      e.preventDefault();list[i<0?e.shiftKey?list.length-1:0:(i+(e.shiftKey?-1:1)+list.length)%list.length].focus();return
    }
    const step={ArrowRight:[1,0],ArrowLeft:[-1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}[e.key];
    if(!step)return;
    e.preventDefault();
    if(i<0){list[0].focus();return}
    // The nearest one in that direction, wherever the rows were broken.
    const mid=el=>{const r=el.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]},[x,y]=mid(list[i]);
    let best=null,least=Infinity;
    for(const el of list){
      const [X,Y]=mid(el),dx=X-x,dy=Y-y,ahead=dx*step[0]+dy*step[1],aside=Math.abs(dx*step[1])+Math.abs(dy*step[0]);
      if(ahead>12&&aside<=(step[0]?30:1e4)&&ahead+aside*2<least){least=ahead+aside*2;best=el}
    }
    if(best)best.focus()
  },true);

  function album(state,on={}){
    show(book,!!state);
    if(!state){book.innerHTML='';return}
    const known=state.filter(q=>q.known).length,all=known===state.length;
    const face=q=>`<span class="friend-face ${q.kind}">${use(drawn(q.icon))}${q.known?use('heart-icon').replace('<svg','<svg class="love"'):'<b>?</b>'}</span>`;
    const cell=q=>q.known?
      `<button data-id="${q.id}" aria-label="${text(q.name)}, ${q.kind==='cat'?'знакомый кот':'знакомая собака'}">${face(q)}<strong>${text(q.name)}</strong></button>`:
      `<button data-id="${q.id}" class="new" aria-label="${q.kind==='cat'?'Незнакомый кот':'Незнакомая собака'}. ${text(q.hint)}. Пойти знакомиться">${face(q)}<small>${text(q.hint)}</small></button>`;
    const group=(kind,label)=>`<div role="group" aria-label="${label}">${state.filter(q=>q.kind===kind).map(cell).join('')}</div>`;
    book.innerHTML=`<section id="friends-card" role="dialog" aria-modal="true" aria-labelledby="album-title" tabindex="-1">
      <button id="album-close" class="round" aria-label="Закрыть"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 4 20 20M20 4 4 20" stroke="currentColor" stroke-width="5" stroke-linecap="round" fill="none"/></svg></button>
      <header>${use('friends-icon')}<h2 id="album-title">Мои друзья</h2><span aria-label="${known} из ${state.length}">${known}/${state.length}</span></header>
      <div id="friends-list">${group('dog','Собаки')}${group('cat','Коты')}</div>
      ${on.note||all?`<footer>${use('camera-icon')}<span>${text(on.note||'Все дружат! Фото на полянке!')}</span></footer>`:''}</section>`;
    close=()=>on.onClose&&on.onClose();
    book.querySelector('#album-close').onclick=close;
    // A second quick tap on the counter must not shut the album again.
    book.onclick=e=>{if(e.target===book&&Date.now()-since>450&&close)close()};
    book.querySelectorAll('[data-id]').forEach(b=>b.onclick=()=>{
      const id=b.getAttribute('data-id'),q=state.find(a=>a.id===id);
      if(!q.known){if(on.onShow)on.onShow(id);return}
      if(on.onVisit){on.onVisit(id);return}
      b.classList.remove('joy');void b.offsetWidth;b.classList.add('joy')
    });
    book.firstChild.focus({preventScroll:true})
  }
  function meet(q){
    clearTimeout(leaving);clearTimeout(gone);
    const kind=/^cat-/.test(q.icon)?'cat':'dog';
    news.innerHTML=`<div><span class="friend-face ${kind}">${use(drawn(q.icon))}${use('heart-icon').replace('<svg','<svg class="love"')}</span><span><small>Новый друг!</small><strong>${text(q.name)}</strong>${q.text?`<em>${text(q.text)}</em>`:''}</span></div>`;
    leaving=setTimeout(()=>{if(news.firstChild)news.firstChild.className='bye'},2600);
    gone=setTimeout(()=>{news.innerHTML=''},2950)
  }
  function photo({title,text:line,names},buttons=[]){
    shot.innerHTML=`<div class="snap" role="dialog" aria-modal="true" aria-labelledby="photo-title"><div class="window"></div><div class="strip"><div class="says"><h2 id="photo-title">${text(title||'')}</h2><p>${text(line||'')}</p>${names&&names.length?`<p class="names">${names.map(text).join(', ')}</p>`:''}</div><div class="row"></div></div></div><div class="flash"></div>`;
    const row=shot.querySelector('.row');
    buttons.forEach(([label,fn,plain],i)=>{
      const b=make('button','',{className:plain?'plain':'cta',innerHTML:(plain?'':use('leash-icon'))+text(label)});
      b.removeAttribute('id');b.onclick=fn;row.appendChild(b)
    });
    show(shot,true);close=buttons.length?buttons[0][1]:null;
    if(row.firstChild)row.firstChild.focus({preventScroll:true})
  }
  function hidePhoto(){show(shot,false);shot.innerHTML=''}

  return {
    open(on){
      pill.hidden=layer.hidden=!on;
      if(on)return;
      bubble.hidden=true;hud.classList.remove('chatting');said=about='';word.textContent='';clear();
      clearTimeout(leaving);clearTimeout(gone);news.innerHTML='';
      album(null);hidePhoto()
    },
    count(n,total){
      if(n===have)return;
      pill.querySelector('b').textContent=n+'/'+total;pill.classList.toggle('all',n===total);
      const label='Мои друзья: '+n+' из '+total;
      pill.setAttribute('aria-label',label);pill.title=label;
      if(have>=0&&n>have){pill.classList.remove('pop');void pill.offsetWidth;pill.classList.add('pop')}
      have=n
    },
    bubble(b,at){
      const seen=!!b&&!!at&&at.front;
      if(bubble.hidden===seen){bubble.hidden=!seen;hud.classList.toggle('chatting',seen)}
      if(!b)said=about='';
      if(!seen)return;
      draw(b);
      // Stays on the screen, and the tail still points at the one who talks.
      const w=innerWidth,x=Math.max(half+8,Math.min(w-half-8,at.x)),y=Math.max(tall+8,Math.min(innerHeight-12,at.y)),lean=Math.max(24-half,Math.min(half-24,at.x-x));
      bubble.style.transform='translate('+Math.round(x)+'px,'+Math.round(y)+'px)';
      tail.style.transform='translateX('+Math.round(lean)+'px)'
    },
    marks(list){
      turn++;
      for(let i=0;i<list.length;i++){
        const q=list[i];
        if(!q.front||q.x<-30||q.x>innerWidth+30||q.y<-10||q.y>innerHeight+60)continue;
        const m=pool[q.id]||mark(q),depth=Math.round(q.scale*20);
        m.turn=turn;
        if(!m.on){m.on=true;m.el.hidden=false}
        if(m.depth!==depth){m.depth=depth;m.el.style.zIndex=depth}
        m.el.style.transform='translate('+Math.round(q.x*2)/2+'px,'+Math.round(q.y*2)/2+'px) scale('+Math.round(q.scale*100)/100+')'
      }
      for(const id in pool){const m=pool[id];if(m.on&&m.turn!==turn){m.on=false;m.el.hidden=true}}
    },
    // What a finger at x, y points at: the bubble, or the nearest of the faces.
    under(x,y){
      const on=(el,r)=>{const q=el.getBoundingClientRect();return q.width&&x>q.left-r&&x<q.right+r&&y>q.top-r&&y<q.bottom+r};
      if(!bubble.hidden&&on(balloon,10))return 'bubble';
      let best='',depth=0;
      for(const id in pool){const m=pool[id];if(m.on&&m.depth>depth&&on(m.el.firstChild,6)){depth=m.depth;best=id}}
      return best
    },
    album,meet,photo,hidePhoto,
    showing:()=>!book.hidden||!shot.hidden
  }
}
