// The Kadjar on the page: five round buttons beside the car, four for the ride,
// and the cards for its secrets. Like friends-ui.js it brings its own drawings
// and styles and only reports which button was pressed.
const ink='#5a3d38',xlink='http://www.w3.org/1999/xlink';
const path=(d,fill,more='')=>`<path d="${d}" fill="${fill}" ${more}/>`;
const flat=(d,fill)=>path(d,fill,'stroke="none"');
const line=(d,width=2.4,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const dot=(x,y,r,fill,more='stroke="none"')=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
// A line with an outline, for whatever has to be seen on any background.
const cord=(d,width,color)=>line(d,width+4.6)+line(d,width,color);
const turned=(how,body)=>`<g transform="${how}">${body}</g>`;
const pair=body=>body+turned('translate(64) scale(-1 1)',body);
const icon=(name,body)=>`<symbol id="${name}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const star=(x,y,r)=>{
  let d='';
  for(let i=0;i<10;i++){const a=Math.PI*i/5,k=i%2?r*.52:r;d+=(i?'L':'M')+(x+Math.sin(a)*k).toFixed(1)+' '+(y-Math.cos(a)*k).toFixed(1)}
  return d+'Z'
};
const white='#fbfcfd',glass='#4f6776',dark='#44464f';

// Lili's own paws at ten and two.
const steering=dot(32,34,22.5,'none','stroke-width="12.5"')+dot(32,34,22.5,'none','stroke="#626878" stroke-width="7.5"')+
    path('M12 31Q32 25 52 31L51 38Q43 37 40 43L37.5 55H26.5L24 43Q21 37 13 38Z','#787f90')+
    dot(32,37,8,'#565c6b','stroke-width="2.2"')+path('M32 31.5 35.5 37 32 42.5 28.5 37Z','#f4f7f9','stroke-width="1.6"')+
    pair(turned('rotate(-38 14 17)',path('M14 26.5C5.5 26.5 3.5 19 5 13.5 6.5 8.5 10 6.5 14 6.5S21.5 8.5 23 13.5C24.5 19 22.5 26.5 14 26.5Z','#c9bec3')+line('M10.5 8.5v5.5M17.5 8.5v5.5',2.2)));
// Half of the mirror ball: top, middle and bottom row, the inner tile and the outer one.
const tiles=['M32 16V32Q25 32 19 31 20.5 21 24.5 17.5 28 16 32 16Z','M24.5 17.5Q20.5 21 19 31L12.5 29Q15 21 24.5 17.5Z','M19 31Q25 32 32 32V46Q25 46 19 45 18 37 19 31Z','M12.5 29 19 31Q18 37 19 45L13 43Q11 36 12.5 29Z','M19 45Q25 46 32 46V56.5Q27 56.5 24.5 55 20.5 52 19 45Z','M13 43 19 45Q20.5 52 24.5 55 16 52 13 43Z'];
const half=colours=>tiles.map((d,i)=>flat(d,colours[i])).join('');

const drawings='<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>'+
  // The car as one meets it: lamps for eyes, the grille with the rhombus for a smile.
  icon('kadjar',pair(path('M8 48h10.5v8q0 2.5-2.5 2.5h-5.5Q8 58.5 8 56Z','#34323a'))+
    path('M11 28 17.5 11.5Q19 7.5 23.5 7 32 6 40.5 7 45 7.5 46.5 11.5L53 28Z',white)+
    path('M15 26.5 20.8 13Q32 10.5 43.2 13L49 26.5Q32 22.5 15 26.5Z',glass,'stroke-width="2"')+
    flat('M24.5 13.6 30.5 13 24.5 23.4 18.5 24.3Z','#86a5b5')+flat('M34 13 36 13.1 30 23 28 23.1Z','#86a5b5')+
    pair(path('M12.5 25.5Q5.5 25.5 3.6 21.6 4 18.2 8.2 18.7 12 19.6 13.2 22.8Z','#3a3a44','stroke-width="2"'))+
    path('M32 24C44 24 51 26 54.7 30 58.7 34 60.5 39 60.5 45V50.5Q60.5 55 56 55H8Q3.5 55 3.5 50.5V45C3.5 39 5.3 34 9.3 30 13 26 20 24 32 24Z',white)+
    line('M25 28.5Q32 27.5 39 28.5',1.7,'#d3dde4')+
    path('M4 47.5Q14 46 19 50H45Q50 46 60 47.5V50.5Q60 55 56 55H8Q4 55 4 50.5Z',dark,'stroke-width="2"')+
    pair(path('M5.8 36Q6.3 33.3 9 33.5 17.5 34.5 23 39.8 22.3 43.6 17.5 43.6 9.3 43.6 6.3 40Z','#39404a','stroke-width="2"')+
      dot(12.6,38.6,3.9,'#fff3b8')+dot(11.6,37.4,1.4,'#fff')+line('M17.5 38.2 20 40.6',1.9,'#eaf4fa')+dot(10.8,50.8,1.7,'#d9e2e8'))+
    path('M21.5 39.5Q32 42.5 42.5 39.5 44 43.5 40 46.3 36 48.8 32 48.8T24 46.3Q20 43.5 21.5 39.5Z','#2f3139','stroke-width="2"')+
    line('M23.5 44Q32 47.5 40.5 44',1.3,'#7d8590')+line('M21 39.2Q32 42.4 43 39.2',1.9,'#eef3f6')+
    path('M32 33.8 37 41.8 32 49.8 27 41.8Z','#f4f7f9','stroke-width="1.9"')+path('M32 38.3 34.2 41.8 32 45.3 29.8 41.8Z','#2f3139','stroke-width="1"')+
    path('M24 52.3H40V58.7H24Z','#fffef8','stroke-width="1.7"')+dot(32,56.5,1.8,ink)+dot(29.5,54.6,.9,ink)+dot(32,54,.9,ink)+dot(34.5,54.6,.9,ink))+
  // The remote on a ring, calling the car.
  icon('car-beep',turned('rotate(-24 26 38)',dot(26,14,6,'none','stroke-width="6"')+dot(26,14,6,'none','stroke="#cfd8df" stroke-width="2"')+
      '<rect x="12" y="19" width="28" height="41" rx="11" fill="#565c6b"/><rect x="17.5" y="24.5" width="17" height="30" rx="7.5" fill="#737b8c" stroke="none"/>'+
      dot(26,33,5.6,'#ffcf4a','stroke-width="2.2"')+dot(26,47,5.6,'#6ecbf0','stroke-width="2.2"'))+
    cord('M41 23Q46.5 25.5 47.5 32',3.4,'#ff9a3d')+cord('M43.5 11.5Q56.5 16.5 58.5 32.5',3.4,'#ff9a3d'))+
  // The fifth door is up and a present looks out.
  icon('car-trunk',pair(path('M12 50h9v7q0 2-2 2h-5q-2 0-2-2Z','#34323a'))+
    path('M13 25 18.5 7Q19.3 4.5 22 4.5H42Q44.7 4.5 45.5 7L51 25Z',white)+path('M19 18.5 22 9H42L45 18.5Z',glass,'stroke-width="2"')+
    path('M6 33Q6 25 14 25H50Q58 25 58 33V50Q58 54.5 53.5 54.5H10.5Q6 54.5 6 50Z',white)+
    path('M13.5 29H50.5V46.5H13.5Z','#5f4a55','stroke-width="2.2"')+
    path('M6 46.5H58V50Q58 54.5 53.5 54.5H10.5Q6 54.5 6 50Z',dark,'stroke-width="2.2"')+
    pair(path('M6 31.5h7.5v8.5H6Z','#ff5a50','stroke-width="2.2"'))+
    path('M21 32H43V47H21Z','#ffc94f')+path('M18.5 26.5H45.5V33H18.5Z','#ffdf80')+path('M29 26.5H35V47H29Z','#ff6f7d','stroke-width="2"')+
    path('M32 26.5C22 27 19.5 16.5 25.5 16.5 30 16.5 32 21.5 32 26.5 32 21.5 34 16.5 38.5 16.5 44.5 16.5 42 27 32 26.5Z','#ff6f7d'))+
  icon('car-wash',turned('rotate(-7 32 40)','<rect x="7" y="29" width="50" height="28" rx="9" fill="#ffd34d"/>'+
      [[17,47,3.2],[27,51,2.3],[36,45,3],[47,50,3],[50,41.5,1.9]].map(([x,y,r])=>dot(x,y,r,'#e5a42b')).join(''))+
    path('M7 35Q3 26 13 24 14 13 25 17 32 6 41 16 53 13 53 24 62 27 57 35 50 40 45 35.5 39 43 32 36.5 24 43 18.5 36.5 11 40 7 35Z','#f2fbff')+
    line('M19 26Q20 21.5 24.5 22.5M37 22Q41 19.5 44 23',2.6,'#a5d6ec')+
    dot(53,8.5,5,'#a9e4fa','stroke-width="2.2"')+dot(11,9.5,4,'#ffc3d9','stroke-width="2.2"')+dot(51.5,7,1.3,'#fff'))+
  icon('car-snow',path('M3 58Q2 47 13 48 18 40 27 45 36 40 41 48 52 45 56 53 61 53 61 58Z','#f6fcff')+line('M12 53Q14 51 17 52M33 49.5Q36 48.5 38 50.5',2.2,'#a9cfe6')+
    turned('rotate(38 30 34)','<rect x="26" y="-7" width="8" height="38" rx="4" fill="#ff6f5e"/>'+path('M16 37H44L46.5 50Q38 53.5 30 51.5 21 53.5 13.5 50Z','#ffe08a')+
      line('M22.5 40 21 49M30 40V49M37.5 40 39 49',2,'#d79a34')+'<rect x="13" y="28.5" width="34" height="10" rx="4.5" fill="#55c2c9"/>')+
    [[11,14],[27,7],[56,31]].map(([x,y])=>line(`M${x-5} ${y}h10M${x-2.5} ${y-4.3}l5 8.6M${x+2.5} ${y-4.3}l-5 8.6`,2.3,'#5aa9d6')).join(''))+
  icon('car-ride',steering)+
  icon('car-disco',line('M32 2V16')+half(['#ffe07a','#ff9cc0','#fff','#8bd0ff','#8be0d2','#c3a7ff'])+turned('translate(64) scale(-1 1)',half(['#c3a7ff','#8be0d2','#ffb46b','#ffe07a','#ff9cc0','#8bd0ff']))+
    line('M12.5 29Q32 35 51.5 29M13 43Q32 49 51 43M32 15.5V56.5M24.5 17.5Q13.5 36 24.5 55M39.5 17.5Q50.5 36 39.5 55',1.8,'#7a63bf')+dot(32,36,20.5,'none','')+
    path(star(9.5,13,7.5),'#ffd23f','stroke-width="2"')+path(star(55.5,55,6.5),'#ff8fb5','stroke-width="2"')+
    path('M50 17V5L60 3V14','none')+dot(47.5,17.5,3.1,'#ff8a5c','stroke-width="2"')+dot(57.5,14.5,3.1,'#ff8a5c','stroke-width="2"'))+
  // An old horn with a rubber bulb: everybody knows what it says.
  icon('car-horn',turned('rotate(-16 30 34)',path('M17 29.5H28L44 19Q49 16.5 49 22V46Q49 51.5 44 49L28 38.5H17Z','#ffcb45')+line('M29 33.5 42 26.5',2.6,'#fff0b8')+
      '<ellipse cx="48" cy="34" rx="5" ry="15.5" fill="#e79a2b"/>'+path('M20 34C20 25.5 14 23.5 9.5 24.5 2 26 0 34 2.5 39 6 45.5 20 45 20 34Z','#ff6a5e')+line('M6 31.5Q7.5 28.5 11 28.5',2.6,'#ffc4bd'))+
    cord('M55.5 10 58 7.5M57.5 22.5h2M43.5 7.5 44 5',2.6,'#ff9a3d'))+
  icon('car-lights',path('M27 12Q5 12 5 32T27 52Q33 52 33 46V18Q33 12 27 12Z','#dfeaf1')+path('M25.5 18Q12 18.5 12 32T25.5 46Z','#ffe884','stroke-width="2.2"')+line('M17 32Q17.5 25 22 23.5',2.6,'#fffbe0')+
    cord('M42 19 57 13.5M43 32H60M42 45 57 50.5',4.2,'#ffc531'))+
  icon('car-wipers',path('M4 51 11.5 19Q13 13.5 18 12.5 32 9.5 46 12.5 51 13.5 52.5 19L60 51Q32 43 4 51Z','#7fc2e6')+
    flat('M31 46.5 9.5 34.5 13 20.5Q23 13.5 34.5 18.5 41.5 24 39 47Z','#e3f7ff')+
    [[47,21,1.05],[53,33.5,1.15],[45.5,38,1]].map(([x,y,k])=>turned(`translate(${x} ${y}) scale(${k})`,path('M0-5.5Q4.5 0 4.5 2.5A4.5 4.5 0 0 1-4.5 2.5Q-4.5 0 0-5.5Z','#4596d6','stroke-width="1.7"'))).join('')+
    line('M31 51 21 34',4.4)+line('M29 40.5 12.5 23',7.4)+line('M29 40.5 12.5 23',2.6,'#c9d2dc')+path('M23 57Q23 49.5 31 49.5T39 57Z','#565c6b','stroke-width="2.2"'))+
  icon('car-stop',path('M21 4.5H43L59.5 21V43L43 59.5H21L4.5 43V21Z','#ef5350')+path('M22.7 9.5H41.3L54.5 22.7V41.3L41.3 54.5H22.7L9.5 41.3V22.7Z','none','stroke="#ffe9e4" stroke-width="2.2"')+
    line('M24 34V22.5M30 32V17.5M36 32V17.5M42 34V22',4.9,'#fff')+line('M23 43 16.5 35.5',4.9,'#fff')+flat('M21.5 31.5H44.5V39Q44.5 49.5 33.5 49.5 26.5 49.5 22.5 44.5L19 40.5Z','#fff'))+
  icon('car-star',path(star(32,34,29),'#ffc927','stroke-width="4"')+line('M22.5 25.5 27.5 24.5 30 19.5',4,'#fff3b5'))+
  '</defs></svg>';

const css=`
#hud{--c:calc(1.4*var(--b))}
/* Between the stick and the paws of Lili, which are not equally wide. */
#car-panel,#car-ride{position:absolute;left:50%;bottom:26px;bottom:max(6%,env(safe-area-inset-bottom));bottom:max(6%,20px,env(safe-area-inset-bottom));display:flex;align-items:center;transform:translateX(-50%);pointer-events:none}
#car-panel{margin-left:calc(-.35*var(--b))}
#car-panel button,#car-ride button{width:var(--c);height:var(--c);margin:0 calc(.09*var(--b));border-radius:50%;animation:carPop .34s ease-out both}
#car-panel svg,#car-ride svg{width:72%;height:72%}
#car-panel button:nth-child(2){animation-delay:.04s}#car-panel button:nth-child(3){animation-delay:.08s}#car-panel button:nth-child(4){animation-delay:.12s}#car-panel button:nth-child(5){animation-delay:.16s}
#car-panel.bye{opacity:0;transition:opacity .16s}#car-panel.bye button{pointer-events:none}
#car-panel b{position:absolute;right:-7%;top:-9%;width:43%;height:43%;filter:drop-shadow(0 2px 1px #5a241d4d)}
#car-panel b svg{width:100%;height:100%}
#car-panel .found{background:#ffe894;box-shadow:inset 0 -3px #f2c04b,0 3px 0 #a95835,0 6px 12px #5a241d33}
#car-panel .new b{animation:carStar .7s ease-out}
@keyframes carPop{0%{transform:scale(.3);opacity:0}65%{transform:scale(1.1);opacity:1}100%{transform:none}}
@keyframes carStar{0%{transform:scale(0) rotate(-160deg)}60%{transform:scale(1.7) rotate(20deg)}100%{transform:none}}
#car-ride button.on{background:#ffe27a;border-color:#a7551c;box-shadow:inset 0 2px #ffcf4a,0 0 0 4px #fff3c6,0 0 18px 6px #ffd75a}
#car-ride #car-stop{margin-left:calc(.42*var(--b));background:#ffe4dc}
@media(min-aspect-ratio:1/1){#hud.car-near #tip,#hud.car-ride #tip{bottom:calc(6% + var(--c) + 14px)}}
#hud.car-ride #stick,#hud.car-ride #actions,#hud.car-ride #atlas,#hud.car-ride #friends,#hud.car-ride #chores,#hud.car-ride #yard-swap,#hud.car-ride #center,#hud.car-ride #room,#hud.car-ride #wish,#hud.car-ride #friend-layer{display:none}
#car-news{position:absolute;left:0;right:0;top:calc(var(--y) + var(--b)*1.3);display:flex;justify-content:center;pointer-events:none}
#car-news>div{display:flex;align-items:center;max-width:92vw;padding:.45em 1.4em .5em .5em;border-radius:3em;background:#fff5dc;border:3px solid #944b30;box-shadow:inset 0 0 0 4px #fffbe9,0 5px #b66639,0 10px 24px #42211e59;font-size:calc(var(--b)*.35);line-height:1.12;animation:carNews .55s ease-out}
#car-news>div.bye{opacity:0;transform:translateY(-22px) scale(.9);transition:opacity .3s,transform .3s}
@keyframes carNews{0%{transform:translateY(-40px) scale(.6);opacity:0}55%{transform:scale(1.07);opacity:1}100%{transform:none}}
.car-face{position:relative;flex-shrink:0;display:flex;align-items:center;justify-content:center;border-radius:50%;background:#bfe6f5;border:3px solid #2f8fb0}
.car-face svg{width:84%;height:84%}
#car-news .car-face{width:calc(var(--b)*1.75);height:calc(var(--b)*1.75);margin-right:.75em}
#car-news .car-face b{position:absolute;right:-16%;bottom:-9%;width:52%;height:52%;border-radius:50%;background:#fff6de;border:3px solid #975139;display:flex;align-items:center;justify-content:center}
#car-news small{display:block;font-size:1.02em;color:#b8363e;white-space:nowrap}
#car-news strong{display:block;font-size:1.6em;line-height:1.1}
.car-stars{display:flex;align-items:center}
.car-stars svg{width:1.45em;height:1.45em;margin-right:.12em}
.car-stars svg.off{opacity:.22;-webkit-filter:grayscale(1);filter:grayscale(1)}
.car-stars svg.last{animation:carStar .8s .25s ease-out both}
.car-stars span{margin-left:.35em;color:#8a5442}
#car-all{position:absolute;top:0;left:0;width:100%;height:100%;z-index:3;display:flex;align-items:center;justify-content:center;background:#36223452;padding:14px;overflow:hidden}
#car-all section{position:relative;width:560px;max-width:100%;max-height:96%;overflow:auto;border-radius:30px;text-align:center;background:#fff5dc;padding:1em 1.2em 1.1em;box-shadow:inset 0 0 0 5px #fffbe9,0 7px #b66639,0 12px 37px #42211e66;border:3px solid #944b30;font-size:23px;animation:carNews .55s ease-out}
#car-all .car-face{width:6.6em;height:6.6em;margin:0 auto .35em;animation:carHop .9s .5s ease-in-out 3}
@keyframes carHop{0%,60%,100%{transform:none}20%{transform:translateY(-9%) rotate(-5deg)}40%{transform:translateY(-4%) rotate(5deg)}}
#car-all h2{margin:0 0 .5em;font-size:1.42em;line-height:1.12;color:#b8363e}
#car-all .row{display:flex;justify-content:center}
#car-all .row span{position:relative;width:3.5em;height:3.5em;margin:0 .2em;border-radius:50%;background:#ffe894;border:2.5px solid #975139;display:flex;align-items:center;justify-content:center}
#car-all .row span>svg{width:72%;height:72%}
#car-all .row b{position:absolute;right:-9%;top:-11%;width:43%;height:43%}#car-all .row b svg{width:100%;height:100%}
#car-all .cta{margin:.85em auto .3em;font-size:1.12em;padding:.42em 1.6em}
#car-all i{position:absolute;top:-24px;width:11px;height:17px;border-radius:3px;animation:carParty 2.7s linear infinite both}
@keyframes carParty{0%{transform:translateY(0) rotate(0)}100%{transform:translateY(106vh) rotate(700deg)}}
@media(max-aspect-ratio:1/1){
 #hud{--c:calc(1.1*var(--b))}
 #car-panel button{margin:0 calc(.055*var(--b))}
 #hud.car-ride{--c:calc(1.6*var(--b))}
}
@media(max-aspect-ratio:1/1) and (min-width:541px){#car-news{top:calc(var(--y) + 2.4*var(--b))}}
/* No room between the stick and the paws: the row stands on them, and the
   yellow button on the row. */
@media(max-aspect-ratio:1/1) and (max-width:720px){
 #hud{--c:calc(1.3*var(--b))}
 #hud.car-ride{--c:calc(1.5*var(--b))}
 #car-panel{margin-left:0;bottom:calc(6% + 2.6*var(--b))}
 #car-panel button{margin:0 calc(.07*var(--b))}
 #hud.car-near #yard-act{bottom:calc(6% + 2.6*var(--b) + var(--c) + 11px)}
}
@media(max-width:540px) and (orientation:portrait){
 #car-news{top:24%}
 #car-news>div{font-size:17px}
 #car-all section{font-size:18px;border-radius:26px}
 #car-all .row span{margin:0 .1em}
}
/* On a phone the width decides, whatever the other buttons measure. */
@media(max-width:480px) and (max-aspect-ratio:1/1){
 #hud{--c:16vw}#hud.car-ride{--c:18.4vw}
 #car-panel button{margin:0 .85vw}
}
@media(max-height:580px) and (min-aspect-ratio:1/1){
 #car-panel,#car-ride{bottom:18px}
 #hud.yard.car-near #tip,#hud.yard.car-ride #tip{bottom:calc(30px + var(--c))}
 #car-news{top:calc(var(--y) + var(--b)*1.12)}
 #car-news .car-face{width:62px;height:62px}#car-news>div{font-size:15px;padding-top:.3em;padding-bottom:.35em}
 #car-all section{font-size:17px;padding:.6em 1.2em .7em;border-radius:24px}
 #car-all .car-face{width:5.4em;height:5.4em}
 #car-all .cta{margin-top:.55em;min-height:44px}
}
@media(max-width:760px) and (max-height:580px) and (min-aspect-ratio:1/1){
 #hud{--c:calc(1.18*var(--b))}#hud.car-ride{--c:calc(1.4*var(--b))}
 #car-panel button{margin:0 calc(.065*var(--b))}
}
@media(max-width:620px) and (max-height:580px) and (min-aspect-ratio:1/1){#hud{--c:calc(.92*var(--b))}#car-panel button{margin:0 1.5px}}
/* Safari before 13.1 has bigger sticks on its phones, see style.css. */
@supports not (width:clamp(2px,10vw,50px)){
 @media(max-width:760px) and (min-aspect-ratio:1/1){#hud{--c:48px}#hud.car-ride{--c:62px}#car-panel button{margin:0 2.5px}#car-panel{bottom:26px}}
}
@media(prefers-reduced-motion:reduce){#car-all i{display:none}#car-panel.bye,#car-news>div.bye{transition:none}}`;

// Safari knows the plain href only since 12.1, so both are written.
const link=id=>`<use href="#${id}" xlink:href="#${id}"/>`;
const use=(name,cls)=>`<svg viewBox="0 0 64 64" aria-hidden="true"${cls?` class="${cls}"`:''}>${link(name+'-icon')}</svg>`;
const point=(el,name)=>{el.setAttribute('href','#'+name+'-icon');el.setAttributeNS(xlink,'xlink:href','#'+name+'-icon')};
const text=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>'&#'+c.charCodeAt(0)+';');
const drawn=name=>/^car-/.test(name)?name:'car-'+name;
const total=5,titles={'car-honk':'Гудок','car-lights':'Фары','car-wipers':'Дворники','car-stop':'Стоп, вернуться'};

export function makeCarUI(click){
  const $=id=>document.getElementById(id),hud=$('hud');
  const make=(tag,id,more)=>Object.assign(document.createElement(tag),{id},more);
  document.head.appendChild(make('style','car-style',{textContent:css}));
  document.body.insertAdjacentHTML('afterbegin',drawings);
  const row=make('div','car-panel',{hidden:true}),wheel=make('div','car-ride',{hidden:true}),news=make('div','car-news'),over=make('div','car-all',{hidden:true});
  row.setAttribute('role','group');row.setAttribute('aria-label','Каджар');
  wheel.setAttribute('role','group');wheel.setAttribute('aria-label','Поездка');
  news.setAttribute('role','status');
  hud.append(row,wheel,news);document.body.appendChild(over);

  // ---- Beside the car. The list comes every frame, the buttons are made once.
  const pool=[];
  let going=0;
  function slot(){
    const el=document.createElement('button'),q={el,id:'',label:'',icon:'',found:null};
    el.className='round';el.innerHTML=use('car-beep')+'<b hidden>'+use('car-star')+'</b>';
    q.sign=el.firstChild.firstChild;q.star=el.lastChild;
    el.onclick=()=>click('car-'+q.id);
    row.appendChild(el);pool.push(q);return q
  }
  function hideRow(now){
    if(row.hidden)return;
    if(!now){
      // At the edge of its circle a child steps in and out: fade, do not blink.
      if(!going){row.className='bye';going=setTimeout(()=>hideRow(true),180)}
      return
    }
    clearTimeout(going);going=0;row.className='';row.hidden=true;hud.classList.remove('car-near')
  }
  function panel(list){
    if(!list||!list.length||!wheel.hidden){hideRow(!wheel.hidden);return}
    if(going){clearTimeout(going);going=0;row.className=''}
    if(row.hidden){row.hidden=false;hud.classList.add('car-near')}
    for(let i=0;i<Math.max(list.length,pool.length);i++){
      const a=list[i],q=pool[i]||slot();
      if(q.el.hidden===!!a)q.el.hidden=!a;
      if(!a)continue;
      if(q.icon!==a.icon){q.icon=a.icon;point(q.sign,drawn(a.icon))}
      if(q.id===a.id&&q.label===a.label&&q.found===!!a.found)continue;
      // The star flies in only when the secret was found just now.
      const fresh=q.id===a.id&&q.found===false&&!!a.found;
      q.id=a.id;q.label=a.label;q.el.setAttribute('data-id',a.id);q.found=!!a.found;
      q.star.hidden=!q.found;q.el.className='round'+(q.found?' found':'')+(fresh?' new':'');
      q.el.title=a.label;q.el.setAttribute('aria-label',a.label+(q.found?', секрет найден':''))
    }
  }

  // ---- On the way
  const keys={};
  [['car-honk','car-horn'],['car-lights'],['car-wipers'],['car-stop']].forEach(([id,sign])=>{
    const b=make('button',id,{className:'round',title:titles[id],innerHTML:use(sign||id)});
    b.setAttribute('aria-label',titles[id]);b.onclick=()=>click(id);wheel.appendChild(b);keys[id]=b
  });
  const lit={};
  function press(id,on){
    if(lit[id]===on)return;
    lit[id]=on;keys[id].classList.toggle('on',on);keys[id].setAttribute('aria-pressed',on)
  }
  function ride(state){
    if(wheel.hidden===!!state){
      if(state)hideRow(true);
      wheel.hidden=!state;hud.classList.toggle('car-ride',!!state)
    }
    if(state){press('car-lights',state.lights>.5||state.lights===true);press('car-wipers',state.wipers>.5||state.wipers===true)}
  }

  // ---- A secret is found
  let leaving=0,gone=0,after=null,shut=0,back=null;
  const picture=()=>use('kadjar');
  function wipe(){clearTimeout(leaving);clearTimeout(gone);leaving=gone=0;news.innerHTML=''}
  function secret(q){
    wipe();
    const of=q.total||total,n=Math.max(0,Math.min(of,q.n||0));let stars='';
    for(let i=0;i<of;i++)stars+=use('car-star',i>=n?'off':i===n-1?'last':'');
    news.innerHTML=`<div><span class="car-face">${picture()}<b>${use(drawn(q.icon||q.id))}</b></span><span><small>Секрет Каджара</small><strong>${text(q.label)}</strong><span class="car-stars" aria-hidden="true">${stars}<span>${n}/${of}</span></span></span></div>`;
    leaving=setTimeout(()=>{if(news.firstChild)news.firstChild.className='bye'},2400);
    // The big card waits until the map, the album or the pause is closed.
    const end=()=>{
      if(after&&document.querySelector('#overlay:not([hidden]),#yard-album:not([hidden]),#yard-over:not([hidden])')){news.innerHTML='';gone=setTimeout(end,400);return}
      wipe();const next=after;after=null;if(next)next()
    };
    gone=setTimeout(end,2720)
  }
  const colours=['#ff6f7d','#ffd23f','#5bcabc','#6ecbf0','#b18cf0','#ff9a3d'];
  function close(){
    clearTimeout(shut);shut=0;after=null;
    if(over.hidden)return;
    over.hidden=true;over.innerHTML='';
    if(back&&back!==document.body&&back.focus)back.focus({preventScroll:true});
    back=null
  }
  function party(){
    const list=pool.filter(q=>q.id),signs=list.length===total?list.map(q=>drawn(q.icon)):['car-beep','car-trunk','car-wash','car-ride','car-disco'];
    let paper='';
    for(let i=0;i<18;i++)paper+=`<i style="left:${(i*37+4)%98}%;background:${colours[i%6]};animation-delay:${-(i*.61%2.7).toFixed(2)}s"></i>`;
    over.innerHTML=paper+`<section role="dialog" aria-modal="true" aria-labelledby="car-title"><span class="car-face">${picture()}</span><h2 id="car-title">Каджар раскрыл все\u00a0секреты!</h2><div class="row">${signs.map(s=>`<span>${use(s)}<b>${use('car-star')}</b></span>`).join('')}</div><button class="cta">Ура!</button></section>`;
    back=document.activeElement;over.hidden=false;
    const b=over.querySelector('.cta'),since=Date.now();
    b.onclick=close;
    // A finger that was still tapping the car must not shut the card unseen.
    over.onclick=e=>{if(e.target===over&&Date.now()-since>700)close()};
    b.focus({preventScroll:true});
    // Nobody has to press anything: the card leaves by itself.
    shut=setTimeout(close,9000)
  }
  function all(shown){const go=()=>{party();if(shown)shown()};if(gone)after=go;else if(over.hidden)go()}
  // The page listens on the window: while the card is open the keys belong to it.
  document.addEventListener('keydown',e=>{
    if(over.hidden||e.metaKey||e.ctrlKey||e.altKey)return;
    if(e.key==='Escape'||e.key==='Enter'||e.key===' '||e.key==='Tab'){
      e.preventDefault();e.stopPropagation();if(e.key!=='Tab'&&!e.repeat)close()
    }
  },true);

  return {
    // Called on the way out and in: nothing of the last walk stays on the page.
    open(on){if(!on){hideRow(true);ride(null);wipe();close()}},
    panel,ride,secret,all,
    // Only the big card stops the game, the small one passes by.
    showing:()=>!over.hidden
  }
}
