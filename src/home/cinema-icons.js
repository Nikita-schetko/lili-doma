// Pictures for the cinema in the nursery, see cinema.js, drawn like those in yard/icons-sled.js.
const ink='#5f3a30',teal='#19b5c4',sun='#ffc62e',milk='#fff3dc',wood='#e2a862',pink='#ff8fb0',slate='#6f7a92',grey='#e6ebf2',night='#4a3f7c';
const icon=(id,body)=>`<symbol id="${id}-icon" viewBox="0 0 64 64"><g stroke="${ink}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round">${body}</g></symbol>`;
const shape=(d,fill,more='')=>`<path fill="${fill}" d="${d}" ${more}/>`,line=(d,width,color=ink)=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
const dot=(x,y,r,fill=ink)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="none"/>`,at=(x,y,k,body,turn=0)=>`<g transform="translate(${x} ${y}) rotate(${turn}) scale(${k})">${body}</g>`;
const box=shape('M-19-10H15Q19-10 19-6V8Q19 12 15 12H-19Q-23 12-23 8V-6Q-23-10-19-10Z',grey)+`<circle cx="8" cy="1" r="8.500" fill="${slate}"/><circle cx="8" cy="1" r="4.500" fill="#7fe7ff"/>`+dot(6,-1,1.6,'#fff')+line('M-17-3H-9M-17 3H-9',2.4)+line('M-15 12V16M12 12V16',3.4);
const paw=(fill)=>`<g fill="${fill}"><ellipse cx="0" cy="6" rx="10" ry="8"/><ellipse cx="-10.500" cy="-4" rx="4" ry="5"/><ellipse cx="-3.700" cy="-10" rx="4" ry="5"/><ellipse cx="4.200" cy="-10" rx="4" ry="5"/><ellipse cx="11" cy="-4" rx="4" ry="5"/></g>`;
const fish=shape('M-12 0-22-8V8ZM-14 0C-8-12 10-12 16 0 10 12-8 12-14 0Z','#ff9640')+dot(8,-2,2.2);
const slats=n=>{let s='';for(let i=0;i<n;i++)s+=shape(`M10 ${10+i*8}H46V${15+i*8}H10Z`,i%2?pink:milk,'stroke-width="2"');return s};
export const cinemaIcons=
  icon('cinema',shape('M34 30 60 6V46Z',sun,'stroke="none" opacity=".75"')+at(47,24,.62,fish)+at(24,42,.95,box))+
  icon('cinema-go',at(22,36,.86,box)+line('M12 22Q22 8 32 22',3,wood)+shape('M44 24V16L60 30 44 44V36H36V24Z',sun))+
  icon('cinema-shelf',shape('M4 44H60V51H4Z',wood)+line('M12 51V58M52 51V58',4,wood)+at(33,28,.92,box))+
  icon('cinema-down',shape('M4 52H60V59H4Z',wood)+at(26,38,.86,box)+shape('M44 4H54V16H61L49 30 37 16H44Z',sun))+
  icon('cinema-cord',shape('M6 5H50V11H6Z',wood)+slats(3)+line('M55 8V42',3,wood)+`<circle cx="55" cy="46" r="6" fill="${pink}"/>`+shape('M28 40V52H22L32 62 42 52H36V40Z',sun))+
  icon('cinema-sun',shape('M8 8H50V56H8Z','#bfe9ff')+`<circle cx="29" cy="34" r="9" fill="${sun}"/>`+line('M29 18V21M29 47V50M13 34H16M42 34H45M18 23 20 25M40 23 38 25M18 45 20 43M40 45 38 43',3,sun)+shape('M6 5H52V12H6Z',pink)+line('M57 8V34',3,wood)+dot(57,38,4.5,pink))+
  icon('cinema-paw',`<circle cx="32" cy="32" r="28" fill="${sun}"/>`+at(30,36,1.35,paw(night))+at(46,17,.62,fish))+
  icon('cinema-next',shape('M5 12H59V50H5Z',night)+[10,20,30,40,50].map(x=>`<rect x="${x}" y="15" width="5" height="4" fill="${milk}" stroke="none"/><rect x="${x}" y="43" width="5" height="4" fill="${milk}" stroke="none"/>`).join('')+shape('M18 23 32 31 18 39ZM33 23 47 31 33 39Z',sun,'stroke-width="2.4"'));
