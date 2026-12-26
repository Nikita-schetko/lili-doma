// What is drawn in the exercise book: boxes of cookies, clocks, sticks of ten centimetres, small
// figures. Strings of SVG only, no page: see study.js.
const {sin,cos,ceil,floor,min,max,PI,abs}=Math,tau=PI*2;
const use=(id,x,y,w,cls='',style='')=>`<use href="#${id}" xlink:href="#${id}" x="${x}" y="${y}" width="${w}" height="${w}"${cls?` class="${cls}"`:''}${style?` style="${style}"`:''}/>`;
const symbol=(id,b)=>`<symbol id="${id}" viewBox="0 0 64 64"><g stroke="#5f3a30" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${b}</g></symbol>`;
const chip=(x,y)=>`<circle cx="${x}" cy="${y}" r="4.500" fill="#6b3a22" stroke="none"/>`;
export const studyIcons=
  symbol('study-cookie','<circle cx="32" cy="32" r="27" fill="#e0a15a"/>'+chip(22,22)+chip(42,24)+chip(30,38)+chip(45,42)+chip(20,46))+
  symbol('study-pink','<circle cx="32" cy="32" r="27" fill="#e0a15a"/><path d="M10 28C12 8 52 8 54 28 56 40 46 36 42 42 38 48 30 38 24 44 16 48 8 40 10 28Z" fill="#ff9cc6" stroke-width="2"/><path d="M22 22l5 3M38 18l-2 6M44 30l-6-1M28 34l4-3" stroke="#fff" stroke-width="3.500"/>')+
  symbol('study-fish','<path d="M6 32C16 12 38 12 46 32 38 52 16 52 6 32Z" fill="#5cc0ee"/><path d="M44 32 60 18V46Z" fill="#2f9ad4"/><circle cx="18" cy="29" r="3" fill="#2b2430" stroke="none"/><path d="M28 24q6 8 0 16" fill="none"/>')+
  symbol('study-ball','<circle cx="32" cy="32" r="26" fill="#ff7a6b"/><path d="M8 24Q32 40 56 24M18 54Q26 34 22 8" fill="none" stroke="#fff5dc" stroke-width="5"/><circle cx="32" cy="32" r="26" fill="none"/>')+
  symbol('study-cone','<path d="M32 6C50 14 52 42 32 60 12 42 14 14 32 6Z" fill="#a9713f"/><path d="M20 20l12 8 12-8M16 32l16 10 16-10M20 45l12 7 12-7" fill="none"/>')+
  symbol('study-candy','<path d="M17 26 4 16 6 34 4 50 17 40ZM47 26 60 16 58 34 60 50 47 40Z" fill="#ffd05c"/><circle cx="32" cy="33" r="17" fill="#ff7fb2"/><path d="M22 22Q32 30 26 48M34 17Q44 28 38 48" fill="none" stroke="#fff" stroke-width="4.500"/>')+
  // The exercise book itself, with a plus and a paw on it.
  symbol('study-icon','<path d="M12 7H50Q54 7 54 11V53Q54 57 50 57H12Z" fill="#7fc9ff"/><path d="M12 7V57" stroke-width="7" stroke="#3f86c4"/><rect x="21" y="14" width="27" height="17" rx="3" fill="#fffdf2"/><path d="M27 22.500H35M31 18.500V26.500M39 20H45M39 25H45" fill="none" stroke="#e6535a" stroke-width="3.200"/><g fill="#fff5dc" stroke-width="2"><ellipse cx="34" cy="48" rx="6" ry="4.500"/><circle cx="26.500" cy="42" r="2.600"/><circle cx="31.500" cy="39" r="2.800"/><circle cx="37.500" cy="39" r="2.800"/><circle cx="42" cy="42.500" r="2.600"/></g>')+
  // Lili brings it: the question when the tickets are used up.
  symbol('study-lili-icon','<use href="#lili-icon" xlink:href="#lili-icon" x="8" y="0" width="48" height="48"/><g transform="translate(13 33) rotate(-5 19 14)"><path d="M0 3H37V28H0Z" fill="#7fc9ff"/><path d="M0 3V28" stroke="#3f86c4" stroke-width="6"/><path d="M12 15H20M16 11V19M25 12H32M25 18H32" fill="none" stroke="#fff"/></g><g fill="#c4b9bd" stroke="#58444d"><rect x="9" y="31" width="13" height="9" rx="4.500"/><rect x="42" y="29" width="13" height="9" rx="4.500"/></g>');
export const itemOf={bone:'bone',fish:'study-fish',ball:'study-ball',cone:'study-cone',candy:'study-candy',cookie:'study-cookie'};

// Boxes of ten, two rows of five in each. `from` cookies lie there, `add` come, `take` are eaten up.
const W=66,H=30;
function boxes(total,cell,{cols=5,y=0}={}){
  const n=max(1,ceil(total/10));let out='';
  for(let b=0;b<n;b++){const x=b%cols*W+2,top=y+Math.floor(b/cols)*H+2;out+=`<rect x="${x}" y="${top}" width="61" height="25" rx="5" fill="#fff" stroke="#c98a55" stroke-width="1.500"/>`;
    for(let i=0;i<10&&b*10+i<total;i++)out+=cell(b*10+i,x+1+i%5*12,top+1+(i>4?12:0))}
  return {out,w:min(n,cols)*W,h:ceil(n/cols)*H}
}
const svg=(w,h,body,cls='')=>`<svg class="${cls}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${body}</svg>`;
// `slim`: a narrow page.
// What is taken away Lili eats up, one after the other: her head goes from cookie to cookie.
function eater(path,step,x,y){
  const n=path.length,T=.35+step*(n-1)+.9,at=[[x,y]].concat(path,[[x,y]]),key=[0].concat(path.map((p,i)=>(.35+step*i)/T),[1]).map(k=>k.toFixed(3)),bites=max(2,min(12,n+1));
  return `<g transform="translate(${x} ${y})"><animateTransform attributeName="transform" type="translate" dur="${T.toFixed(2)}s" begin="0s" fill="freeze" keyTimes="${key.join(';')}" values="${at.map(p=>p[0]+' '+p[1]).join(';')}"/><g><animateTransform attributeName="transform" type="scale" dur="${(T/bites).toFixed(2)}s" repeatCount="${bites+3}" values="1 1;1.22 .8;.92 1.1;1 1"/>${use('lili-icon',-13,-13,26)}</g></g>`
}
export function cookies({from=0,add=0,take=0},slim=false){
  const total=from+add,step=min(.12,1.1/max(1,add||take)),n=ceil(total/10),cols=slim?n<3?n:n<5?2:3:n>5?5:n===4?2:n;
  const b=boxes(total,(i,x,y)=>i>=from?use('study-pink',x,y,11,'come',`animation-delay:${((i-from)*step).toFixed(2)}s`):i>=from-take?use('study-cookie',x,y,11,'gone',`animation-delay:${(.35+(from-1-i)*step).toFixed(2)}s`):use('study-cookie',x,y,11),{cols:max(1,cols)});
  if(take){const c=max(1,cols),path=[];for(let i=from-1;i>=from-take;i--){const k=floor(i/10);path.push([k%c*W+8.5+i%5*12,floor(k/c)*H+8.5+(i%10>4?12:0)])}
    return svg(b.w+30,b.h,b.out+eater(path,step,b.w+13,b.h-15),'cookies')}
  return svg(b.w,b.h,b.out,'cookies')
}
// Two numbers one below the other. Whole boxes side by side: one sees at once who has more.
export function two([a,b]){
  const cols=max(ceil(a/10),ceil(b/10),1),A=boxes(a,(i,x,y)=>use('study-cookie',x,y,11),{cols}),B=boxes(b,(i,x,y)=>use('study-pink',x,y,11),{cols,y:H+4});
  const name=(n,y)=>`<text x="-4" y="${y}" text-anchor="end" font-size="20" font-weight="bold" fill="#5f3a30">${n}</text>`;
  return `<svg class="cookies" viewBox="-34 0 ${cols*W+36} ${H*2+4}" preserveAspectRatio="xMidYMid meet" aria-hidden="true">${A.out+B.out+name(a,22)+name(b,22+H+4)}</svg>`
}
export function clock([h,m],hand=''){
  let marks='';for(let i=1;i<=12;i++){const a=i/12*tau;marks+=`<text x="${(60+42*sin(a)).toFixed(1)}" y="${(64.5-42*cos(a)).toFixed(1)}" text-anchor="middle" font-size="12" font-weight="bold" fill="#5f3a30">${i}</text>`}
  for(let i=0;i<60;i++){const a=i/60*tau,r=i%5?53.500:51.500;marks+=`<path d="M${(60+r*sin(a)).toFixed(1)} ${(60-r*cos(a)).toFixed(1)}L${(60+55*sin(a)).toFixed(1)} ${(60-55*cos(a)).toFixed(1)}" stroke="#a4603d" stroke-width="${i%5?.7:1.800}"/>`}
  const arm=(turn,l,w,c,on)=>`<g transform="rotate(${turn.toFixed(1)} 60 60)"><path class="${on?'blink':''}" d="M60 66V${60-l}" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/></g>`;
  return svg(120,120,`<circle cx="60" cy="60" r="57" fill="#fffdf2" stroke="#a4603d" stroke-width="4"/>${marks}${arm((h%12+m/60)*30,24,6.500,'#d3434a',hand==='h')}${arm(m*6,36,4,'#2f7fb8',hand==='m')}<circle cx="60" cy="60" r="4.500" fill="#5f3a30"/>`,'clock')
}
// Sticks: each is one decimetre, ten steps long.
export function ruler(cm){
  const n=ceil(cm/10),cols=n>5?2:1,rows=ceil(n/cols);let out='';
  for(let i=0;i<n;i++){const x=i%cols*128+3,y=Math.floor(i/cols)*17+2,w=min(10,cm-i*10);
    out+=`<rect x="${x}" y="${y}" width="${w*12}" height="13" rx="2" fill="${w===10?'#ffcf4d':'#9fe0c8'}" stroke="#a4603d" stroke-width="1.400"/>`;for(let k=1;k<w;k++)out+=`<path d="M${x+k*12} ${y+(k===5?4:7)}V${y+13}" stroke="#a4603d" stroke-width="1"/>`;
    out+=`<text x="${x+w*6}" y="${y+7}" text-anchor="middle" font-size="7" font-weight="bold" fill="#7a3a28">${w===10?'1 дм':w+' см'}</text>`}
  return svg(cols*128,rows*17+2,out,'ruler')
}
export function figure(s){
  const text=(x,y,n)=>`<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" text-anchor="middle" font-size="13" font-weight="bold" fill="#b8363e">${n} см</text>`;
  if(s.length===4){const k=72/max(s[0],s[1]),w=s[0]*k*1.300,h=s[1]*k*.9,x=(190-w)/2,y=(110-h)/2;return svg(190,110,`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#bfe8ff" stroke="#3f86c4" stroke-width="4" stroke-linejoin="round"/>`+text(95,y-5,s[0])+text(95,y+h+14,s[2])+text(x-22,60,s[3])+text(x+w+22,60,s[1]),'figure')}
  // A triangle with these very sides, the longest one below.
  const [c,a,b]=s.slice().sort((p,q)=>q-p),x=(b*b+c*c-a*a)/(2*c),y=Math.sqrt(max(.2,b*b-x*x)),k=min(110/c,66/y),X=95-c*k/2,Y=92;
  return svg(190,112,`<path d="M${X} ${Y}H${X+c*k}L${X+x*k} ${Y-y*k}Z" fill="#c9f29b" stroke="#3b7a35" stroke-width="4" stroke-linejoin="round"/>`+text(95,Y+15,c)+text(X+x*k/2-20,Y-y*k/2,b)+text(X+(c+x)*k/2+20,Y-y*k/2,a),'figure')
}
export const ink=use;
// ---- Stickers: one for every lesson, always in this order, so that the next one is something to wait for.
// Heads that are in the page already, and a joke drawn over each. Whoever has them all gets them again with a gold rim.
const pen='stroke="#5f3a30" stroke-width="2.600" stroke-linejoin="round" stroke-linecap="round"',head=(id,x=8,y=10,w=48)=>use(id,x,y,w);
const jokes=[
  // Lili in glasses, a cat with a crown, a cookie with a moustache, a cat with a fish on his head …
  head('lili-icon')+`<g ${pen} fill="#bfe8ff" fill-opacity=".75"><circle cx="24" cy="33" r="7.500"/><circle cx="41" cy="33" r="7.500"/><path d="M31 32h3" fill="none"/></g>`,
  head('winter-icon',8,13)+`<path ${pen} d="M18 19 15 5 25 12 32 3 39 12 49 5 46 19Z" fill="#ffd04f"/>`,
  use('study-cookie',7,8,50)+`<g ${pen}><circle cx="24" cy="27" r="4" fill="#fff"/><circle cx="41" cy="27" r="4" fill="#fff"/><path d="M32 39C26 33 17 36 14 42 22 46 30 45 32 41 34 45 42 46 50 42 47 36 38 33 32 39Z" fill="#6b3a22"/></g>`,
  head('cat-ryzhik',8,13)+use('study-fish',17,-2,30),
  head('girl-icon')+`<path ${pen} d="M12 15Q32-4 52 15L56 20H8Z" fill="#7fc9ff"/><path ${pen} d="M32 6V2" fill="none"/>`,
  use('study-ball',7,9,50)+`<g ${pen}><circle cx="24" cy="28" r="6" fill="#fff"/><circle cx="41" cy="28" r="6" fill="#fff"/><circle cx="26" cy="29" r="1.500" fill="#2b2430"/><circle cx="39" cy="29" r="1.500" fill="#2b2430"/><path d="M23 42Q32 52 42 42Z" fill="#a8394d"/></g>`,
  head('lili-icon',8,13)+`<g ${pen}><path d="M32 0 45 21H19Z" fill="#ff7fb2"/><path d="M25 12l13 5" stroke="#fff" fill="none"/><circle cx="32" cy="3" r="3.500" fill="#ffd04f"/></g>`,
  head('winter-icon',5,8,54)+`<g ${pen} fill="#2b2430"><path d="M11 28H53V37Q43 42 36 34H28Q21 42 11 37Z"/></g><path d="M17 32l5 0M41 32l5 0" stroke="#fff" stroke-width="2.500" stroke-linecap="round"/>`,
  use('study-cone',10,4,44)+`<g ${pen}><circle cx="25" cy="29" r="4" fill="#fff"/><circle cx="39" cy="29" r="4" fill="#fff"/><path d="M26 40q6 5 12 0" fill="none"/><path d="M12 36 3 28M52 36l9-8M24 55l-4 7M40 55l4 7" fill="none"/></g>`,
  head('cat-ryzhik',6,10,52)+`<path ${pen} d="M32 41C27 35 18 37 13 43 21 48 29 46 32 43 35 46 43 48 51 43 46 37 37 35 32 41Z" fill="#8a4a1d"/>`,
  use('study-candy',4,6,56)+`<g ${pen}><circle cx="27" cy="31" r="3.500" fill="#fff"/><circle cx="38" cy="31" r="3.500" fill="#fff"/><path d="M27 40q5 5 11 0" fill="none"/></g>`,
  head('lili-icon',8,12)+`<g ${pen}><path d="M4 24 32 9 60 24 32 34Z" fill="#5b6fd0"/><path d="M56 25V38" fill="none"/><circle cx="56" cy="41" r="3.500" fill="#ffcf4d"/></g>`
];
export const stickers=jokes.length;
// `n`: the how manyth lesson, from 1.
export const sticker=(n,cls='',style='')=>{const gold=floor((n-1)/jokes.length)%2===1;return `<svg viewBox="-3 -5 70 72"${cls?` class="${cls}"`:''}${style?` style="${style}"`:''} aria-hidden="true"><circle cx="32" cy="32" r="33" fill="${gold?'#ffc62e':'#fff3cf'}" stroke="#c98a55" stroke-width="1.600"/>${jokes[(n-1)%jokes.length]}</svg>`};
