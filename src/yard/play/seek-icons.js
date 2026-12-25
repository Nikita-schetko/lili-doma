// Pictures of «Прятки»: two eyes look out of everything one can hide in, and the nose that gets
// warmer and warmer. See seek-parts.js.
const ink='#5f3a30',icon=(id,body)=>`<symbol id="seek-${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
// A pair of eyes, `k` times as big, that look a little to the side.
const eyes=(x,y,k=1,dx=1.6,dy=.6)=>`<g transform="translate(${x} ${y}) scale(${k})"><ellipse cx="-6.500" cy="0" rx="5.600" ry="6.800" fill="#fff" stroke-width="2.200"/><ellipse cx="6.500" cy="0" rx="5.600" ry="6.800" fill="#fff" stroke-width="2.200"/><g fill="#34232a" stroke="none"><circle cx="${-6.5+dx}" cy="${dy}" r="3.100"/><circle cx="${6.5+dx}" cy="${dy}" r="3.100"/></g><g fill="#fff" stroke="none"><circle cx="${-7.6+dx}" cy="${dy-1.3}" r="1.100"/><circle cx="${5.4+dx}" cy="${dy-1.3}" r="1.100"/></g></g>`;
const leaves='<path fill="#7cc35a" d="M5 57C-1 47 4 37 12 38 10 27 20 19 27 23 33 13 47 17 48 27 58 27 63 38 57 45 62 51 58 59 51 58Z"/><path d="M14 50q4-5 9-1M41 50q4-5 9-1M28 30q4-4 8 0" fill="none" stroke="#c4e89a" stroke-width="2.600"/>';
const snow='#fffdf8',shade='<path d="M12 53Q32 60 53 52" fill="none" stroke="#a9c8e8" stroke-width="3"/>';
const smile=(x,y,k=1)=>`<path d="M${x-4*k} ${y}q${4*k} ${4.5*k} ${8*k} 0" fill="none" stroke-width="2.400"/>`;
const feet='<path fill="#d3c9cd" d="M17 62q-3-7 4-7t6 7ZM38 62q-3-7 4-7t6 7Z"/>';
const nose='<path fill="#4b3f49" d="M32 47C24 47 11 38 12 28 13 20 23 18 32 18s19 2 20 10C53 38 40 47 32 47Z"/><path fill="#1d151b" stroke="none" d="M18 31q5-5 8 1-2 5-7 3ZM46 31q-5-5-8 1 2 5 7 3Z"/><path d="M22 23q5-2 10-2" fill="none" stroke="#a99aa6" stroke-width="3"/><path d="M32 47v7M32 54q-6 5-11 1M32 54q6 5 11 1" fill="none"/>';
const waves=(c,n)=>['M8 14q5-5 0-10','M20 11q5-5 0-10','M44 11q5-5 0-10','M56 14q5-5 0-10'].slice(0,n).map(d=>`<path d="${d}" fill="none" stroke="${c}" stroke-width="4"/>`).join('');
const trunk='<path fill="#a9754c" d="M24 63Q27 44 24 24L18 12 26 17 30 4 36 16 46 8 40 25Q38 45 42 63Z"/><path d="M31 34v7M34 47v8" fill="none" stroke="#7d5136" stroke-width="2.600"/>';
const bucket='<path fill="#ef6a5b" d="M12 45 19 14Q32 8 45 14L52 45Q32 53 12 45Z"/><path d="M13 41Q32 49 51 41" fill="none" stroke="#ffd0c4" stroke-width="3"/>';
const needles='<path fill="#4f9a55" d="M32 3 44 20H39L50 36H44L56 54H8L20 36H14L25 20H20Z"/>';
export const seekIcons=
  // A dog with her paws over her eyes at the tree, and somebody peeps out of a bush behind her.
  icon('game',leaves.replace('<path fill','<path transform="translate(1 -13)" fill').replace('<path d="M14','<path transform="translate(1 -13)" d="M14')+eyes(39,21,.9,-2,2)+
    '<path fill="#6a5c69" d="M8 36C-1 36 0 56 9 54ZM33 36C43 36 42 56 33 54Z"/><path fill="#d3c9cd" d="M7 42Q3 32 12 32 21 24 30 32 39 32 35 42 37 61 21 61T7 42Z"/><ellipse cx="21" cy="54" rx="4" ry="2.800" fill="#342630" stroke="none"/><path fill="#ece4e4" d="M7 45q0-7 6-6t6 7q-1 6-6 5t-6-6ZM35 45q0-7-6-6t-6 7q1 6 6 5t6-6Z"/>')+
  icon('ghost','<path fill="#fff6d8" stroke-dasharray="5 5" d="M12 58C10 24 18 8 32 8S54 24 52 58L45 51 39 58 32 51 25 58 19 51Z"/>'+eyes(32,29,1,0,0)+smile(32,42)+'<path fill="#ffcf4d" stroke-width="2" d="M54 5l2.600 5.400 6 .8-4.400 4.200 1.100 6-5.300-2.900-5.300 2.900 1.100-6L45.400 11.200l6-.8Z"/>')+
  icon('nose',nose+waves('#ff8fb5',4))+
  icon('cold','<g transform="translate(0 6)">'+nose+'</g><path d="M50 3v18M42 7.500l16 9M58 7.500l-16 9" fill="none" stroke="#5fa8ea" stroke-width="3.600"/>')+
  icon('warm','<g transform="translate(0 6)">'+nose+'</g>'+'<circle cx="50" cy="12" r="6.500" fill="#ffd04a"/><path d="M50 1V.500M39 12h-1M42 4l-1-1M58 4l1-1M61 12h1" fill="none" stroke="#f0a020" stroke-width="4"/>')+
  icon('hot','<g transform="translate(0 6)">'+nose+'</g><path fill="#ff7a3c" d="M50 1q12 9 9 18-2 7-9 7t-9-7q-1-6 4-9 0 4 3 4 4-6 2-13Z"/><path fill="#ffd95a" stroke="none" d="M50 14q6 5 3 9-3 2-6 0-3-4 3-9Z"/>')+
  icon('count','<circle cx="32" cy="32" r="28" fill="#fff5dc"/><path d="M15 25l5-4v22M28 24q8-7 10 1 0 6-10 17h11M47 22h8l-6 8q8 0 7 7-2 7-10 5" fill="none" stroke="#b8363e" stroke-width="4.600"/>')+
  icon('look',leaves+'<ellipse cx="32" cy="42" rx="15" ry="12" fill="#3b5a35"/>'+eyes(32,42,.95,0,-1)+'<path d="M26 11Q26 3 33 3t7 7q0 5-7 7v3" fill="none" stroke="#fff5dc" stroke-width="8.500"/><path d="M26 11Q26 3 33 3t7 7q0 5-7 7v3M33 27v.500" fill="none" stroke="#b8363e" stroke-width="5"/>')+
  icon('lens','<path d="M41 41 58 58" fill="none" stroke-width="11"/><path d="M41 41 58 58" fill="none" stroke="#e08b45" stroke-width="5.500"/><circle cx="26" cy="26" r="20" fill="#dff3ff"/><path fill="#ff8fb5" stroke-width="2" d="M20 34q-3-9 1-17 4-5 7 1 3 9-1 16-4 4-7 0ZM30 39q-1-4 1-5 4-1 4 3-1 5-5 2Z"/>')+
  icon('walker','<g transform="translate(0 -5)">'+leaves+eyes(32,38,1,2.200,0)+'</g>'+feet)+
  icon('bush',leaves+eyes(32,42))+
  icon('box','<path fill="#d9a565" d="M8 26 32 32 56 26V54L32 61 8 54Z"/><path fill="#c08a4c" d="M8 26 1 16 26 10 32 19ZM56 26 63 16 38 10 32 19Z"/><path fill="#5f3a30" stroke="none" d="M14 37 50 37 50 51 14 51Z" transform="rotate(0)"/>'+eyes(32,44,.98))+
  icon('gnome','<path fill="#e4574f" d="M32 1Q46 18 48 33H16Q18 16 32 1Z"/><path fill="#ffdcc3" d="M17 33H47Q48 46 32 46T17 33Z"/><path fill="#fffdf2" d="M15 42Q24 46 32 43 40 46 49 42 50 62 32 63 14 62 15 42Z"/><circle cx="32" cy="43" r="4" fill="#ff9d8c"/>'+eyes(32,35,.74))+
  icon('snowman',`<circle cx="32" cy="46" r="16.500" fill="${snow}"/><circle cx="32" cy="24" r="13.500" fill="${snow}"/><path fill="#8a5bd0" d="M20 13 23 1H41L44 13Z"/>`+eyes(32,22,.82)+'<path fill="#ff9a3d" d="M31 27 45 30 31 32Z" stroke-width="2.400"/><path d="M4 34l12 7M60 34 48 41" fill="none"/>')+
  icon('drift',`<path fill="${snow}" d="M3 57Q3 42 13 38 18 20 32 20T51 37Q61 42 61 57Z"/>${shade}`+eyes(32,37,1.050))+
  icon('fir',needles+eyes(32,39,.95)+'<path fill="#a9754c" d="M27 54h10v9H27Z"/><path fill="#ffcf4d" stroke-width="2" d="M32 0l2 4 4.500.500-3.300 3 .9 4.500-4.100-2.200-4.100 2.200.9-4.500-3.300-3L30 4Z"/>')+
  icon('in-bush','<g transform="translate(0 4)">'+leaves+eyes(32,42)+'</g><path d="M32 1v13M25 9l7 7 7-7" fill="none" stroke="#e08b45" stroke-width="5"/>')+
  icon('in-trunk',eyes(20,28,.9,2,0)+eyes(44,28,.9,-2,0)+trunk+'<path d="M13 44q10-7 24-3M51 47q-9-6-22-2" fill="none" stroke="#ffdcc3" stroke-width="6"/>')+
  icon('in-bench','<path fill="#4a3430" stroke="none" d="M9 27H55V54H9Z"/>'+eyes(32,43,1)+'<path fill="#e0914a" d="M3 17H61V28H3Z"/><path d="M10 28V60M54 28V60" fill="none" stroke-width="5"/>')+
  icon('in-castle','<path fill="#5fb0ee" d="M32 2 57 26H7Z"/><path fill="#ffd25e" d="M11 26H53V61H11Z"/><circle cx="32" cy="43" r="13.500" fill="#4a3430"/>'+eyes(32,43,.92))+
  icon('in-sand','<path fill="#ecd08c" d="M2 60Q4 47 32 46T62 60Z"/>'+bucket+eyes(32,32,.96))+
  icon('in-wall','<path fill="#d98a5f" d="M3 5H34V61H3Z"/><path d="M3 19H34M3 33H34M3 47H34M18 5V19M11 19V33M25 19V33M18 33V47M11 47V61M25 47V61" fill="none" stroke="#a45c3a" stroke-width="2.400"/>'+'<path fill="#fff0c8" d="M35 61V24Q36 12 47 12T59 24V61Z"/>'+eyes(47,27,.88,-1.800,0)+'<path d="M43 40h8" fill="none" stroke-width="3"/>')+
  icon('in-heap','<path fill="#ecc35c" d="M3 58Q5 42 14 38 17 21 32 20T51 38Q60 43 61 58Z"/><path d="M12 48l9-5M45 46l8 5M27 26l4 5M40 27l-3 5M22 55l7-3M37 52l8 4" fill="none" stroke="#b98a2c" stroke-width="2.600"/>'+eyes(32,39,1.050))+
  icon('in-drift',`<path fill="${snow}" d="M3 58Q3 43 13 39 18 24 32 24T51 38Q61 43 61 58Z"/>${shade}`+eyes(32,40,1.050)+'<path d="M32 1v13M25 9l7 7 7-7" fill="none" stroke="#e08b45" stroke-width="5"/>')+
  icon('in-table','<path fill="#4a3430" stroke="none" d="M13 25H51V56H13Z"/>'+eyes(32,42,1)+'<path fill="#c98a55" d="M4 14H60V26H4Z"/><path d="M13 26V60M51 26V60" fill="none" stroke-width="5"/>')+
  icon('in-boughs',needles+'<path fill="#2f5a38" stroke="none" d="M18 40H46L50 52H14Z"/>'+eyes(32,45,.86)+'<path fill="#a9754c" d="M27 55h10v8H27Z"/>');
