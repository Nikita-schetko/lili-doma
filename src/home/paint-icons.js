// The three covers, drawn in the same coloured pencil as the pictures inside.
const ink='#543341',sun='#ffc84b',pink='#ee4b70',blue='#4081ed';
const svg=(body,view='0 0 64 64')=>'<svg viewBox="'+view+'" aria-hidden="true"><g stroke="'+ink+'" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round" fill="none">'+body+'</g></svg>';
const path=(d,c='none',more='')=>'<path d="'+d+'" fill="'+c+'" '+more+'/>';
const line=(d,c=ink,w=4)=>path(d,'none','stroke="'+c+'" stroke-width="'+w+'"');
const dot=(x,y,r,c=ink)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'" stroke="none"/>';
const at=(x,y,k,p,t=0)=>'<g transform="translate('+x+' '+y+') rotate('+t+') scale('+k+')">'+p+'</g>';
const pencil=c=>path('M-9 0V-48H9V0Z',c)+path('M-9 0 0 18 9 0Z','#ffdfaa')+path('M-3 12 0 18 3 12Z',c)+
  line('M-3-43V-6','#ffffff7f',3)+path('M-9-48V-54Q-9-59-4-59H4Q9-59 9-54V-48Z','#ffafba')+path('M-9-49H9V-43H-9Z','#ffe5a9');
const crest=path('M6 9Q24 6 39 11L52 50Q29 48 11 55Z','#ffc84b')+path('M9 5H48Q53 5 53 11V49H9Z','#fffdf2')+
  line('M16 20Q23 11 30 17C38 23 27 31 22 26S16 33 25 37',blue,4)+at(32,44,.85,pencil(pink),42);
const animal=[
  path('M13 19 11 3 23 8Q34 4 41 8L53 3 51 20Q33 30 13 19Z','#ffb05d')+dot(24,14,2.1)+dot(40,14,2.1)+line('M29 17Q32 20 35 17',ink,2.6),
  path('M17 24Q5 24 4 39L19 34 18 42H46L45 34 60 39Q57 24 47 24Z','#40c6b3')+line('M27 24L32 31 37 24','#fff9ca',3)+dot(32,37,2.4),
  path('M19 45H29V57Q9 62 7 56Q6 51 19 51ZM45 45H35V57Q55 62 57 56Q58 51 45 51Z','#ac7ae0')
];
const rainbow=line('M15 39C15 4 52 8 52 39',pink,6)+line('M22 39C22 15 45 17 45 39',sun,6)+line('M29 39C29 24 38 27 38 39',blue,6)+
  path('M7 49C0 44 4 34 11 36 14 27 27 30 28 39 34 36 39 47 31 50Z','#fff')+path('M42 45Q35 37 44 37C46 29 55 29 56 37Q67 38 59 46Z','#fff');
const fish=line('M11 31C28 8 58 19 57 30 55 42 33 48 11 31',pink,5)+line('M12 31 5 21 4 42 12 31M26 20Q26 8 42 12L45 19M26 41Q25 51 36 50L43 44',blue,4)+dot(45,28,2.5)+line('M49 34q1 3 5 1',ink,2.4);
const heart=path('M32 54C20 45 1 32 9 17 15 7 27 10 32 19 39 8 52 8 56 20 61 34 41 48 32 54Z','#fc6492')+line('M15 24Q15 16 22 17','#ffdee7',3);
const arrow=line('M13 32H49M34 16 51 32 34 48',ink,7);
const stars=(x,y,c)=>at(x,y,.85,path('M0-10 3-3 10 0 3 3 0 10-3 3-10 0-3-3Z',c));
const symbol=(id,p)=>svg(p).replace(/^<svg /,'<symbol id="paint'+id+'-icon" ').replace('</svg>','</symbol>');
export const paintIcons=symbol('',crest)+symbol('-beast',animal.join(''));
export const use=id=>'<svg aria-hidden="true" viewBox="0 0 64 64"><use href="#'+id+'" xlink:href="#'+id+'"/></svg>';
export const face=i=>use(['girl-icon','lili-icon','winter-icon','cat-ryzhik'][i]);
export const pics={
  close:svg(line('M16 16L48 48M48 16 16 48',ink,7)),undo:svg(line('M20 23H38C62 23 60 49 37 49H28M26 10 11 23 26 36',ink,6)),
  sheet:svg(path('M13 7H39L51 19V56H13Z','#fff')+path('M39 7V19H51','#7cdada')+line('M32 26V44M23 35H41','#21a686',5)),
  heart:svg(heart),back:svg(at(64,0,1,'<g transform="scale(-1 1)">'+arrow+'</g>')),
  pencil:svg(at(18,42,.85,pencil(sun),40)),pass:svg(arrow),lamp:use('cinema-icon'),
  reveal:svg(path('M7 16 20 10 44 16 57 10V50L44 56 20 50 7 56Z','#fff')+line('M20 10V50M44 16V54','#be9a69',2)+stars(32,30,sun)),
  hop:svg(line('M10 49Q16 56 24 51M40 51Q49 57 55 49',ink,4)+line('M32 45V10M16 26 32 10 48 26',ink,7)),
  dice:svg(path('M9 16 46 8 55 46 18 55Z','#fff')+dot(20,23,3)+dot(39,19,3)+dot(32,32,3)+dot(24,44,3)+dot(44,40,3)),
  hide:svg(path('M9 22 32 6 55 22V52H9Z','#f1b658')+path('M13 33V12H51V36Z','#fff')+at(22,12,.32,heart)+
    path('M9 22 32 38 55 22V52H9Z','#ffce72')+path('M9 52 32 33 55 52Z','#ffe69d')),
  mode:[null,svg(rainbow),svg(fish),svg(animal.join(''))],
  stage:i=>svg(animal.map((p,j)=>j===i?p:'<g opacity=".23">'+p+'</g>').join('')),
  tip:c=>svg(at(19,43,.8,pencil(c),40)),
  cover:[
    '',
    svg(stars(37,32,sun)+stars(157,58,pink)+at(32,19,2.1,rainbow)+at(51,115,1.12,pencil(blue),-31)+at(152,122,1.12,pencil(pink),29),'0 0 204 162'),
    svg(line('M37 48C61 14 110 24 109 44 108 64 68 75 37 48',pink,7)+at(127,44,.9,pencil(pink),42)+at(111,43,.65,arrow,65)+at(61,74,1.55,fish)+at(38,114,.93,pencil(blue),-19),'0 0 204 172'),
    svg(stars(36,52,pink)+stars(165,33,sun)+stars(48,129,sun)+at(30,7,2.2,animal.join(''))+
      path('M21 55H183M21 103H183','none','stroke="#9b735f" stroke-width="2.3" stroke-dasharray="5 9"'),'0 0 204 162')
  ]
};
export function wax(c){
  return svg(path('M3 90V30L8 15Q14 0 20 15L25 30V90Z',c)+path('M3 38H25V74H3Z','#fff4','stroke-width="1.8"')+
    line('M9 34V84','#fff6',3)+dot(14,54,5,c),'0 0 28 94')
}
