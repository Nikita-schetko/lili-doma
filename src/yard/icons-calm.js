// Pictures of calmer things, see game-icons.js: «Помириться» (a cat with his back to us and a big
// tongue on his crown), the sun and the snowflake of the season switch, see season.js.
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="#5f3a30" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const rays=[0,1,2,3,4,5,6,7].map(i=>`<path transform="rotate(${i*45} 32 32)" fill="#ffc531" d="M27.500 13 32 3.500 36.500 13Z"/>`).join('');
const arm='<path d="M32 32V6M25.500 11 32 17.500 38.500 11M27 21.500 32 26.500 37 21.500"/>';
const arms=[0,1,2,3,4,5].map(i=>`<g transform="rotate(${i*60} 32 32)">${arm}</g>`).join('');
const petals=[0,1,2,3,4,5,6,7].map(i=>`<ellipse transform="rotate(${i*45} 32 32)" cx="32" cy="15.500" rx="6.500" ry="11.500" fill="#fffdf6"/>`).join('');
export const calmIcons=
  icon('daisy',`<g stroke="#b98a6a" stroke-width="2.400">${petals}</g><circle cx="32" cy="32" r="9" fill="#ffc531" stroke="#b5611f"/>`)+
  icon('sun',`<g stroke="#b5611f">${rays}<circle cx="32" cy="32" r="14.500" fill="#ffdc4e"/></g><g stroke="#a3521c" stroke-width="2.600" fill="none"><path d="M25.500 30.500q2-2.600 4 0M34.500 30.500q2-2.600 4 0M27 36q5 4.600 10 0"/></g>`)+
  icon('snowflake',`<g fill="none" stroke="#2f7fb5" stroke-width="7.500">${arms}</g><g fill="none" stroke="#f4fcff" stroke-width="3.400">${arms}</g>`)+
  // His back, two ears laid flat, the tail round his paws; from above comes Lili.
  icon('cat-mend','<path d="M46 56Q58 55 57 45 56 39 51 41" fill="none" stroke-width="8"/><path d="M46 56Q58 55 57 45 56 39 51 41" fill="none" stroke="#f0a04c" stroke-width="3.400"/>'+
    '<path fill="#f0a04c" d="M17 60Q14 44 23 38H41Q50 44 47 60Z"/><path fill="none" d="M26 46q6 3 12 0M25 52q7 3 14 0" stroke="#b5581f" stroke-width="2.600"/>'+
    '<path fill="#f0a04c" d="M18 32Q12 27 10 21 19 20 24 23 32 20 40 23 45 20 54 21 52 27 46 32 45 43 32 43T18 32Z"/><path fill="none" d="M28 26v4M32 25v5M36 26v4" stroke="#b5581f" stroke-width="2.600"/>'+
    '<path fill="#d3c9cd" d="M24-3H64V12Q58 17 50 14 41 17 34 12 26 11 24-3Z"/><path fill="#342630" d="M29 6q5-4 8 0-3 5-8 0Z"/><path d="M44 5q3-3 6 0" fill="none"/>'+
    '<path fill="#ff8fa3" d="M35 11Q35 21 28 26 21 27 21 21 27 19 28 11Z"/><path d="M31 13q0 7-5 10" fill="none" stroke="#d9596f" stroke-width="1.800"/>'+
    '<path fill="#ff6f7d" stroke-width="2.400" d="M11 17C2 11 4 4 8.500 4q2 0 2.500 2.500Q11.500 4 13.500 4C18 4 20 11 11 17Z"/>');
