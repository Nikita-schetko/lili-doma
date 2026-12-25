// The faces behind the door phones, drawn once for everything: a balloon and a button want them as SVG,
// the window above the door as a picture on a canvas. A shape is [fill, path | cx, cy, rx, ry, line?].
// Without a fill it is a stroke: ['', path, colour, width]. The box is 64 by 64, chin at the bottom.
const ink='#5f3a30',skin='#ffdcc3',rose='#ff9d8c',white='#fffdf6';
const dot=(x,y,r=2.6)=>['#34232a',x,y,r,r,0],shine=(x,y)=>['#fff',x,y,1,1,0];
const eyes=(x,y,g=9,r=2.8)=>[dot(x-g,y,r),dot(x+g,y,r),shine(x-g+1,y-1.2),shine(x+g+1,y-1.2)];
const big=(x,y,g=8,r=6,look=0)=>[[white,x-g,y,r,r*1.12,2],[white,x+g,y,r,r*1.12,2],dot(x-g+look,y+.6,r*.45),dot(x+g+look,y+.6,r*.45),shine(x-g+look+1,y-.8),shine(x+g+look+1,y-.8)];
const blush=(x,y,g=14)=>[[rose,x-g,y,4,2.6,0],[rose,x+g,y,4,2.6,0]];
// `mouth`: where it opens: [x, y, half its width].
export const faces={
  granny:{mouth:[32,48,5],back:'#ffe3ec',draw:[['#d9d3e4',32,13,11,9],['#d9d3e4','M12 40Q8 16 32 14T52 40L46 52H18Z'],[skin,32,36,17,18],['#e8e3f0','M15 32Q18 18 32 19T49 32Q42 24 32 25T15 32Z'],...blush(32,43,12),['#dff3ff',24,35,6.5,6,2.4],['#dff3ff',40,35,6.5,6,2.4],['','M30.500 35h3',ink,2.4],dot(24,35),dot(40,35),['#ff8fb5','M18 56Q32 50 46 56L49 64H15Z'],['','M55 60V36M51 34v8q4 4 8 0v-8M55 34v7',ink,2.6]]},
  parrot:{mouth:[33,46,4],back:'#dff6d5',draw:[['#ffcf4d','M28 14Q18 2 30 6 32-2 37 7 48 2 40 15Z'],['#48b95a','M10 60Q6 14 32 13T54 60Z'],['#ff6a5a','M14 40Q12 16 32 14T50 40Q42 30 32 31T14 40Z'],['#ffd85e','M23 33Q32 25 41 33 44 42 32 50 20 42 23 33Z'],['','M24 39q8 3 16 0',ink,2.2],...big(32,27,11,5.6,1),['#3a9be0','M10 60Q8 46 16 44 20 54 18 62Z'],['#3a9be0','M54 60Q56 46 48 44 44 54 46 62Z']]},
  drill:{mouth:[32,50,6],back:'#fff0c8',draw:[[skin,32,38,18,19],['#c9a58f','M16 44Q18 60 32 60T48 44Q42 50 32 47T16 44Z'],['#ffc53d','M12 29Q12 8 32 8T52 29Q32 23 12 29Z'],['#ffdf86','M27 9h10v14H27Z'],['#ffc53d','M8 30Q32 21 56 30L55 34Q32 26 9 34Z'],...eyes(32,37,8),[rose,32,43,5,4],['','M19 33l7-1M45 33l-7-1',ink,3],['#3a9be0','M50 50h11v7H50ZM52 57h6v7h-6Z'],['','M50 53H43',ink,2.6]]},
  baby:{mouth:[32,47,4],back:'#e2f3ff',draw:[[skin,32,35,21,21],['','M32 14Q26 4 34 4 41 6 35 11',ink,2.8],[skin,11,36,4,5],[skin,53,36,4,5],...big(32,33,9,5.4),...blush(32,42,15),['#8fd0f0','M17 55Q32 62 47 55L50 64H14Z'],[white,32,59,3.4,2.4,1.6]]},
  robot:{mouth:[32,46,8],back:'#e4e8f4',draw:[['','M32 14V5',ink,2.6],['#ff6a5a',32,5,3.4,3.4,2],['#c9d3e6','M8 40Q8 14 32 14T56 40Q56 60 32 60T8 40Z'],['#33405c','M14 34Q14 22 32 22T50 34Q50 42 32 42T14 34Z'],['#6df0d8',24,32,4,5,0],['#6df0d8',40,32,4,5,0],['','M13 52Q32 62 51 52','#7d8cab',2.6],['','M10 56l-7 5M16 59l-5 5M54 56l7 5M48 59l5 5',ink,2.4]]},
  opera:{mouth:[32,48,6],back:'#ffe0dc',draw:[['#4a3540','M11 38Q5 9 32 9T53 38Z'],[skin,32,36,18,20],['#4a3540','M14 28Q16 12 34 15 49 16 50 29 41 21 32 23T14 28Z'],['','M19 29q5-5 9-1M36 28q4-4 9 1',ink,2.8],['','M21 34q3 3 6 0M37 34q3 3 6 0',ink,2.6],...blush(32,41,14),['#4a3540','M32 40Q26 37 21 41 17 42 16 38 15 46 23 45 29 45 32 42 35 45 41 45 49 46 48 38 47 42 43 41 38 37 32 40Z'],[white,'M16 64Q20 57 32 59 44 57 48 64Z'],['#e8503f','M32 60 24 56v8ZM32 60l8-4v8Z']]},
  puss:{mouth:[32,48,4],back:'#e6e1f7',draw:[['#8d9bb8','M13 30 10 9 25 18ZM51 30 54 9 39 18Z'],['#ffb8c0','M15 24 14 15 21 20ZM49 24 50 15 43 20Z'],['#8d9bb8',32,37,21,19],['#c8d2e6',32,46,11,8.500,0],['','M26 20v6M32 19v7M38 20v6','#66759a',2.6],['#9be08a',23,34,5,5.6,2.4],['#9be08a',41,34,5,5.6,2.4],['#34232a',24,34,1.6,4.4,0],['#34232a',40,34,1.6,4.4,0],['#ff9d8c',32,41.5,2.6,2,1.4],['','M13 41 4 39M13 45 5 47M51 41l9-2M51 45l8 2',ink,1.8],['#e8503f','M32 60 22 55v9H42V55Z'],['#6b4632','M20 19H44V8Q32 2 20 8ZM12 20Q32 14 52 20 54 24 50 24 32 18 14 24 10 24 12 20Z']]},
  sleepy:{mouth:[32,48,4],back:'#d9dcff',draw:[[skin,31,38,18,18],['#6f7fe0','M12 32Q14 8 36 10 58 14 58 34 58 38 54 37 50 24 44 24 50 30 50 33 32 24 12 32Z'],['#ffd85e',56,39,5,5],['#9aa6f2','M11 33Q32 22 51 33L50 38Q32 28 12 38Z'],['','M19 41q4 4 8 0M36 41q4 4 8 0',ink,2.8],...blush(31,46,13),['','M5 6h7L5 15h7',ink,2.4],['','M16 1h5l-5 6h5',ink,2],['#c5cbff','M8 64Q18 53 32 57T58 64Z']]},
  who:{mouth:[32,50,4],back:'#fff2d8',draw:[[skin,12,38,6,7],[skin,52,38,6,7],[skin,32,38,18,20],['#d98a3d','M13 32Q10 12 30 14 26 3 38 5 47 8 42 14 54 18 51 32 44 24 32 25T13 32Z'],...big(32,36,8,6.4,1.6),['','M18 27q6-5 11-1',ink,3],['','M36 30h9',ink,3],['#ffb59f',32,44,3.6,3.2,2]]},
  bath:{mouth:[32,50,6],back:'#d5f2fb',draw:[[skin,32,38,18,19],['#6cc4ea','M17 29H47Q53 29 53 36T46 44Q38 44 32 38 26 44 18 44 11 44 11 36T17 29Z'],['#e8faff','M19 32h26q4 0 4 4t-5 4q-6 0-12-6-6 6-12 6-5 0-5-4t4-4Z',0,1.6],dot(23,36),dot(41,36),['#fff','M12 30Q4 26 9 19 7 10 17 10 22 1 31 6 40 1 46 9 57 9 55 19 60 27 52 30 32 20 12 30Z'],['#fff',14,55,6,5,2],['#fff',50,56,7,5.500,2],['#fff',32,61,9,5,2],['#bfe8f7',24,14,2.4,2.4,1.4],['#bfe8f7',42,17,3,3,1.4]]},
  grump:{mouth:[32,53,4],back:'#f1e2cf',draw:[[skin,11,36,5,6],[skin,53,36,5,6],[skin,32,34,20,22],[white,'M12 26Q4 30 8 40 14 38 13 30ZM52 26Q60 30 56 40 50 38 51 30Z'],...eyes(32,34,8.5,2.6),['#fff','M15 26Q22 19 29 28 22 26 16 31ZM49 26Q42 19 35 28 42 26 48 31Z'],['#ffb59f',32,40,5,4.4],[white,'M32 44Q22 40 13 47 6 49 4 44 4 58 18 56 28 56 32 50 36 56 46 56 60 58 60 44 58 49 51 47 42 40 32 44Z']]},
  alien:{mouth:[32,50,5],back:'#e5ffd6',draw:[['','M22 14 15 4M42 14 49 4',ink,2.8],['#ffcf4d',14,4,3.6,3.6,2],['#ffcf4d',50,4,3.6,3.6,2],['#8ddc62','M6 32Q8 10 32 10T58 32Q54 60 32 62 10 60 6 32Z'],[white,18,30,6,7,2.2],[white,46,30,6,7,2.2],[white,32,25,7,8,2.2],dot(19,31,3),dot(45,31,3),dot(32,26,3.4),shine(20,29.500),shine(46,29.500),shine(33.200,24.400),['#6fc048',14,45,3,2,0],['#6fc048',50,44,3.600,2.400,0]]},
  cook:{mouth:[32,50,5],back:'#ffeed6',draw:[['#fff','M14 27Q2 24 7 14 12 7 19 11 23 1 33 3 43 1 46 11 55 8 58 16 60 25 50 27L49 34H15Z'],[skin,32,39,17,18],['#fff','M14 27H50V35Q32 30 14 35Z'],...eyes(32,40,8),...blush(32,47,13),['#6b4632','M32 45q-5-3-9 1 4 3 9 1 5 2 9-1-4-4-9-1Z'],['#e8503f','M20 60Q32 54 44 60L42 64H22Z']]},
  ghost:{mouth:[32,42,4],back:'#dfe2f6',draw:[['#fbfbff','M10 60Q6 8 32 8T54 60L46 54 39 61 32 54 25 61 18 54Z'],...big(32,29,8,5.4,-1),['#ffb8c8',17,38,4.600,3,0],['#ffb8c8',47,38,4.600,3,0],['#fbfbff','M10 46Q2 44 6 36 12 38 14 42ZM54 46Q62 44 58 36 52 38 50 42Z'],['','M24 20q-3-2-5 0M40 20q3-2 5 0',ink,2.4]]},
  machine:{mouth:[32,48,7],back:'#ece0fb',draw:[['#9a7ae0','M10 20Q10 9 21 9H43Q54 9 54 20V50Q54 61 43 61H21Q10 61 10 50Z'],['#3d3157','M15 19Q15 14 20 14H44Q49 14 49 19V34Q49 38 44 38H20Q15 38 15 34Z'],['#ffe27a',25,25,3.400,5,0],['#ffe27a',39,25,3.400,5,0],['','M27 33q5 3 10 0','#ffe27a',2.4],['#ff8fb5',6,30,5,8],['#ff8fb5',58,30,5,8],['','M6 22Q8 2 32 2T58 22',ink,3],['#c9b6f5',18,43.500,2.600,2,1.4],['#c9b6f5',46,43.500,2.600,2,1.4]]}
};
const round=v=>Math.round(v*100)/100;
function svg(s){
  if(!s[0])return `<path d="${s[1]}" fill="none" stroke="${s[2]}" stroke-width="${s[3]}"/>`;
  if(typeof s[1]==='string')return `<path fill="${s[0]}" d="${s[1]}"${s[3]?` stroke-width="${s[3]}"`:''}/>`;
  return `<ellipse fill="${s[0]}" cx="${round(s[1])}" cy="${round(s[2])}" rx="${round(s[3])}" ry="${round(s[4])}"${s[5]===0?' stroke="none"':s[5]?` stroke-width="${s[5]}"`:''}/>`
}
const open=(m,k)=>`<ellipse class="mouth" fill="#8d2f3c" stroke-width="2" cx="${m[0]}" cy="${m[1]}" rx="${m[2]}" ry="${round(1+k*m[2]*.85)}"/>`;
export const drawn=(id,k=.45)=>`<g stroke="${ink}" stroke-width="2.8" stroke-linejoin="round" stroke-linecap="round">${faces[id].draw.map(svg).join('')}${open(faces[id].mouth,k)}</g>`;
// The same on a canvas, `s` pixels wide, its upper left corner at x, y.
export function paint(c,id,x,y,s,k=.5){
  const {draw,mouth}=faces[id];c.save();c.translate(x,y);c.scale(s/64,s/64);c.lineJoin=c.lineCap='round';
  const oval=(a,b,rx,ry)=>{c.beginPath();c.ellipse(a,b,rx,ry,0,0,Math.PI*2)};
  for(const q of draw){
    c.strokeStyle=ink;c.lineWidth=2.8;
    if(!q[0]){c.strokeStyle=q[2];c.lineWidth=q[3];c.stroke(new Path2D(q[1]));continue}
    c.fillStyle=q[0];
    if(typeof q[1]==='string'){const p=new Path2D(q[1]);c.fill(p);if(q[3])c.lineWidth=q[3];c.stroke(p);continue}
    oval(q[1],q[2],q[3],q[4]);c.fill();if(q[5]!==0){if(q[5])c.lineWidth=q[5];c.stroke()}
  }
  c.fillStyle='#8d2f3c';c.strokeStyle=ink;c.lineWidth=2;oval(mouth[0],mouth[1],mouth[2],1+k*mouth[2]*.85);c.fill();c.stroke();c.restore()
}

// ---- The buttons
const icon=(id,body)=>`<symbol id="bells-${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const bubble='<path fill="#fffdf6" d="M32 5C50 5 60 14 60 27S50 49 33 49L18 60 21 47C10 44 4 37 4 27 4 14 14 5 32 5Z"/>';
export const icons=
  // The panel with its yellow button, a finger on it, and it rings.
  icon('ring','<path fill="#7ccbd8" d="M8 12Q8 5 15 5H35Q42 5 42 12V54Q42 60 35 60H15Q8 60 8 54Z"/><path d="M16 14h18M16 20h18" fill="none" stroke-width="3.400"/><circle cx="25" cy="37" r="10" fill="#ffd04a"/><path fill="#ffdcc3" d="M27 38Q24 33 29 32L53 41Q61 45 59 54L56 62H42L36 50Q33 45 38 45L42 46Z"/><path d="M49 24q5-6 1-13M56 28q8-10 2-21" fill="none" stroke="#e8503f" stroke-width="3.600"/>')+
  icon('hide','<path fill="#7cc35a" d="M5 57C-1 47 4 37 12 38 10 27 20 19 27 23 33 13 47 17 48 27 58 27 63 38 57 45 62 51 58 59 51 58Z"/><ellipse cx="25" cy="42" rx="6" ry="7" fill="#fff" stroke-width="2.200"/><ellipse cx="39" cy="42" rx="6" ry="7" fill="#fff" stroke-width="2.200"/><g fill="#34232a" stroke="none"><circle cx="27" cy="41" r="3"/><circle cx="41" cy="41" r="3"/></g><path d="M27 53q5 4 10 0" fill="none"/><path fill="#ffd04a" d="M32 1V9M20 3l3 7M44 3l-3 7" stroke="#e8503f" stroke-width="3.400"/>')+
  icon('me',bubble+'<circle cx="32" cy="27" r="14" fill="#ffdcc3"/><path fill="#e0913f" d="M17 27Q16 11 32 11T47 27Q40 19 32 20T17 27Z"/><circle cx="27" cy="28" r="2" fill="#34232a" stroke="none"/><circle cx="37" cy="28" r="2" fill="#34232a" stroke="none"/><path d="M27 33q5 5 10 0" fill="none" stroke-width="2.600"/>')+
  icon('woof',bubble+'<path fill="#6a5c69" d="M20 18Q10 18 13 34 20 34 22 27ZM44 18Q54 18 51 34 44 34 42 27Z"/><path fill="#d3c9cd" d="M18 26Q18 13 32 13T46 26Q46 42 32 42T18 26Z"/><circle cx="26" cy="25" r="2.200" fill="#34232a" stroke="none"/><circle cx="38" cy="25" r="2.200" fill="#34232a" stroke="none"/><ellipse cx="32" cy="31" rx="3.600" ry="2.600" fill="#34232a" stroke="none"/><path fill="#ff8a86" d="M28 35h8q0 7-4 7t-4-7Z" stroke-width="2"/>')+
  icon('meow',bubble+'<path fill="#f0dcc0" d="M18 24 16 10 26 15H38L48 10 46 24Q49 42 32 42T18 24Z"/><circle cx="26" cy="26" r="2.400" fill="#34232a" stroke="none"/><circle cx="38" cy="26" r="2.400" fill="#34232a" stroke="none"/><path fill="#ff9d8c" d="M29.500 31h5l-2.500 2.500Z" stroke-width="1.600"/><ellipse cx="32" cy="37" rx="3" ry="2.600" fill="#8d2f3c" stroke-width="1.800"/><path d="M19 31l-7-1M19 34l-6 2M45 31l7-1M45 34l6 2" fill="none" stroke-width="1.800"/>')+
  `<symbol id="bells-granny-icon" viewBox="0 0 64 64">${drawn('granny')}</symbol>`;
