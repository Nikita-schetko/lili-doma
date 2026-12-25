// Pictures for the snowball games, drawn like those in game-icons.js: one big shape, then a story.
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="#5f3a30" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const snowball=(x,y,r)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="#f4fbff"/><path d="M${x-r*.58} ${y+r*.18}q${r*.12} ${r*.46} ${r*.56} ${r*.5}M${x-r*.36} ${y-r*.4}q${r*.18}-${r*.26} ${r*.5}-${r*.26}" fill="none" stroke="#a9cfe6" stroke-width="${Math.max(2,r*.17).toFixed(1)}"/>`;
const bomb=(x,y,k,c,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})" stroke-width="${(3/k).toFixed(1)}"><path fill="${c}" d="M0-22C-15-20-21-6-19 6-17 18-8 23 0 23 8 23 17 18 19 6 21-6 15-20 0-22Z"/><path fill="${c}" d="M0-22-5-29H5Z"/><path d="M-11-6q2-7 7-9" fill="none" stroke="#fff" stroke-width="${(4/k).toFixed(1)}"/></g>`;
const wall='<path fill="#e6f2fc" d="M5 60V42q0-7 7-7h40q7 0 7 7v18Z"/><path d="M5 48h54M22 35v13M42 35v13M14 48v12M32 48v12M50 48v12" fill="none" stroke="#a9cfe6" stroke-width="2.500"/>';
const blocks='<path fill="#ff8f7d" d="M4 60V44q0-9 7-9t7 9v16Z"/><path fill="#fff3da" d="M18 60V44q0-9 7-9t7 9v16Z"/><path fill="#7fb4ff" d="M32 60V44q0-9 7-9t7 9v16Z"/><path fill="#fff3da" d="M46 60V44q0-9 7-9t7 9v16Z"/>';
const flag=(x,y,c,s=1)=>`<path d="M${x} ${y}v20" fill="none"/><path fill="${c}" d="M${x} ${y+1} ${x+15*s} ${y+6} ${x} ${y+11}Z"/>`;
const star=(x,y,k)=>`<path fill="#ffd23f" stroke-width="2.400" transform="translate(${x} ${y}) scale(${k})" d="M0-10 3-3.500 10-2.700 4.800 2 6.200 9 0 5.500-6.200 9-4.800 2-10-2.700-3-3.500Z"/>`;
export const snowPictures=
  icon('snow-bomb',bomb(32,33,1.04,'#5cb8ee')+'<path d="M6 40q3-3 4-7M57 47q-2-3-1-7M53 14q4 1 6 5" fill="none" stroke="#6fd0f2"/>')+
  // A target of snow with the ball right in the middle.
  icon('snow-sniper','<circle cx="32" cy="33" r="26" fill="#ff6f61"/><circle cx="32" cy="33" r="18" fill="#fffdf6"/><circle cx="32" cy="33" r="10.500" fill="#ff6f61"/>'+snowball(32,33,8)+star(51,13,1.05))+
  // He leans aside, tongue out, and it flies past.
  icon('snow-dodger','<path d="M4 15h15M3 25h12M7 35h8" fill="none" stroke="#6fb8e0" stroke-width="3.400"/>'+snowball(27,24,10)+'<g transform="rotate(16 46 40)"><circle cx="45" cy="40" r="16.500" fill="#ffe0a3"/><path d="M36 35q3-4 6 0M48 35q3-4 6 0" fill="none"/><path d="M36 43q9 8 18 0Z" fill="#7a2e35"/><path d="M42 46h7v7q-3.500 5-7 0Z" fill="#ff7f93"/></g>')+
  icon('battle-snow',wall+flag(10,13,'#f04a3e')+flag(54,13,'#2f7ff0',-1)+snowball(32,20,11))+
  icon('battle-water',blocks+flag(10,13,'#f04a3e')+flag(54,13,'#2f7ff0',-1)+bomb(32,19,.52,'#5cb8ee'))+
  icon('battle-heap',snowball(16,49,11)+snowball(48,49,11)+snowball(32,51,11.500)+snowball(24,33,11)+snowball(41,33,11)+snowball(32,18,11))+
  icon('battle-heap2',bomb(16,47,.5,'#ffcf4d',-12)+bomb(48,47,.5,'#8fd66a',12)+bomb(32,50,.52,'#5cb8ee')+bomb(24,29,.5,'#ff8fa8',-6)+bomb(41,29,.5,'#b98cf0',8))+
  // A snowball with a crown.
  icon('battle-ace',snowball(32,39,20)+'<path fill="#ffd23f" d="M15 22 12 5 23 12 32 3 41 12 52 5 49 22Q32 15 15 22Z"/><circle cx="25" cy="38" r="2.600" fill="#5f3a30" stroke="none"/><circle cx="39" cy="38" r="2.600" fill="#5f3a30" stroke="none"/><path d="M25 46q7 6 14 0" fill="none"/>');
