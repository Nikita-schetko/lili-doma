const symbol=(name,d)=>'<symbol viewBox="0 0 64 64" id="den'+(name?'-'+name:'')+'-icon"><g stroke="#603b45" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">'+d+'</g></symbol>';
const star='<path fill="#ffdf62" d="m32 6 8 16 18 3-13 13 3 18-16-8-16 8 3-18L6 25l18-3z"/>';
const face='<g fill="#492e3a" stroke="none"><circle cx="24" cy="35" r="2.8"/><circle cx="40" cy="35" r="2.8"/></g><path d="M30 40h4l-2 2z" fill="#ff709a"/><path d="M25 45q4 4 7-2 3 6 7 2" fill="none" stroke-width="2"/>';
const arrow='<path d="M8 46 34 20l-7-7 27-3-3 28-8-8-26 26z" fill="#fff7dc"/><circle cx="15" cy="47" r="5" fill="#ff8a61" stroke-width="2"/>';
export const denIcons=[
  symbol('fort','<path d="M4 52 12 25 32 8 52 25 60 52z" fill="#ed6c78"/><path d="M10 52 32 16 54 52z" fill="#574687"/><path d="M5 30 32 8l27 22" fill="none" stroke="#623945" stroke-width="10"/><path d="M5 30 32 8l27 22" fill="none" stroke="#ffbe77" stroke-width="5"/><path d="M7 55h50M25 5l7 6 7-6" stroke-width="5"/><g transform="translate(18 22)scale(.44)">'+star+'</g><circle cx="12" cy="29" r="4" fill="#83efde"/><circle cx="52" cy="29" r="4" fill="#fff195"/>'),
  symbol('star',star+'<path d="M24 32v2m16-2v2m-12 5q4 4 8 0" fill="none"/>'),
  symbol('left','<g transform="translate(64 0)scale(-1 1)">'+arrow+'</g>'),
  symbol('right',arrow),
  symbol('out','<path d="M26 10H10v44h16" fill="none" stroke-width="6"/><path d="M18 26h20V14l20 18-20 18V38H18z" fill="#fff"/>'),
  symbol('dog','<path d="M32 12c-21 0-23 15-21 29 2 21 40 21 42 0 2-14 0-29-21-29Z" fill="#f8cb8a"/><path fill="#a16a42" d="M24 13C5 4-1 40 8 40c7 0 8-15 16-27Zm16 0c19-9 25 27 16 27-7 0-8-15-16-27Z"/><ellipse cx="32" cy="42" rx="13" ry="10" fill="#fff1cc" stroke="none"/>'+face),
  symbol('cat','<path d="M11 29 9 9 25 18q7-2 14 0L55 9l-2 20c14 37-56 37-42 0Z" fill="#fffcf5"/><path d="m14 17 6 4-5 5m35-9-6 4 5 5" stroke="none" fill="#e687a8"/>'+face+'<path d="m20 40-15-3m15 7L5 47m39-7 15-3m-15 7 15 3" stroke-width="2"/>'),
  symbol('tap','<path d="M13 57V9q0-4 6-4h26q6 0 6 4v48Z" fill="#db9058"/><path fill="none" d="M20 12h24v37H20z"/><circle cx="38" cy="31" r="5" fill="#ffde60"/><path d="M54 24l5-6m-5 21 5 7M55 32h6M9 24l-6-6m6 21-5 7M8 32H2" stroke-width="4"/>'),
  symbol('bunny','<path d="M19 26C-2 3 25-11 29 23h6C39-11 66 3 45 26c27 39-53 39-26 0Z" fill="#fff9e9"/><path d="m19 11 5 11m21-11-5 11" stroke="#ffaaa1" stroke-width="5"/>'+face),
  symbol('night','<path d="M26 6c-7 24 8 35 31 31C46 73-11 55 11 18 15 12 21 8 26 6Z" fill="#ffe987"/><path fill="none" d="M16 34q3 4 6 0m1 8q5 5 8 1"/><g transform="translate(32 0)scale(.48)">'+star+'</g>'),
  symbol('sun','<g stroke-width="4"><circle cx="32" cy="32" r="16" fill="#ffe26e"/><path d="M32 4v5m0 46v5M4 32h5m46 0h5M11 11l4 4m34 34 4 4M11 53l4-4m34-34 4-4" stroke="#ad582c"/></g><path d="M25 27v3m14-3v3m-11 6q4 5 8 0" fill="none"/>'),
  symbol('torch','<path d="m14 41 19-19 11 11-19 19c-8 9-20-2-11-11Z" fill="#67c8c0"/><path d="M24 24 35 9l20 20-15 11-11-6Z" fill="#ef7678"/><ellipse cx="45" cy="19" rx="6" ry="15" transform="rotate(-45 45 19)" fill="#fff6a1"/><path d="m51 9 3-4m2 9 5-1M27 36l2 2" fill="none"/>'),
  symbol('again','<path fill="#80d8c9" d="M46 16A24 24 0 1 0 55 42l-9-4A15 15 0 1 1 39 22l-8 6 24 3-2-22Z"/>'),
  symbol('fold','<rect x="5" y="15" width="54" height="34" rx="8" fill="#ff9285"/><path d="M11 26h42M11 36h42" stroke="#fff2d1"/><g transform="translate(18 17)scale(.45)">'+star+'</g>')
].join('');
