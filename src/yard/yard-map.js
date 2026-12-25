import {courtyard as site,house,entrances,homeId,home,substation,water,paving,rubber,court,zones as places,props,trees,thujas,spruce,bushes,sniffs,hoops,zoneAt,sideOf,front} from './layout.js';
import {yardNavigation} from './nav.js';
import {crest} from './terrain.js';
import {number} from '../own.js';

// The map has two sheets, one for each side of the house. Both lie the same
// way, as if one had walked round a big table: the street is on the right, the
// long wing keeps its door numbers at the bottom, and the passage is in the
// same corner of the house. Everything is drawn from the layout.
// The strip on top is the hill behind the end of the house, on both sheets the same.
const strip84=84,frame={x0:38,y0:108,x1:842,y1:640+strip84};
const f=v=>Math.round(v*10)/10;
function paper(px,py){
  const at=(x,z)=>f(px(z))+' '+f(py(x));
  return {px,py,at,
    project:p=>({x:px(p.z),y:py(p.x)}),
    outline:points=>'M'+points.map(([x,z])=>at(x,z)).join('L')+'Z',
    rect:(r,more='',grow=0)=>`<rect x="${f(px(r.z0)-grow)}" y="${f(py(r.x1)-grow)}" width="${f(px(r.z1)-px(r.z0)+2*grow)}" height="${f(py(r.x0)-py(r.x1)+2*grow)}" ${more}/>`,
    put:(id,x,z,scale=1,more='')=>`<use xlink:href="#ym-${id}" transform="translate(${at(x,z)}) scale(${scale})" ${more}/>`
  }
}
const see=(id,x,y,size)=>`<use xlink:href="#${id==='ryzhik'?'cat-ryzhik':id+'-icon'}" x="${f(x-size/2)}" y="${f(y-size/2)}" width="${size}" height="${size}"/>`;
// The yard is twice as long as it is wide. Only the short wing is squeezed,
// since nobody walks behind its wall.
const sx=11.75,sy=13.6,behind=7.2,edge=house.short.z0,wallTop=frame.y0+strip84,beyondEnd=20.4,ridge=34.6;
// Up there one walks along the wall first, then comes the hill, folded up.
const uphill=(x,path)=>x<beyondEnd?wallTop-(wallTop-path)*(x-house.short.x1)/(beyondEnd-house.short.x1):path-(path-frame.y0)*(x-beyondEnd)/(ridge-beyondEnd);
const back=paper(z=>frame.x0+sx*(Math.min(z,edge)-site.z0)+behind*Math.max(0,z-edge),x=>x>house.short.x1?uphill(x,150):wallTop+sy*(house.short.x1-x));
const {px,py,at,rect,put,outline}=back;
// The street side wraps round the corner. The glade is what one comes for, so
// it gets the most paper; the long row of cars and the road are folded up.
const folds=knots=>v=>{
  let i=1;while(i<knots.length-1&&v>knots[i][0])i++;
  const [a,A]=knots[i-1],[b,B]=knots[i];return A+(B-A)*(v-a)/(b-a)
};
const wall=house.long,kerb=-36.4,rim=front.south.x0,lawn=-7.4;
const street=paper(folds([[-21.2,frame.x0],[wall.z0,74],[front.arch.z0,318],[front.arch.z1,392],[front.south.z1,712],[79.4,794]]),
  folds([[kerb,frame.y1],[rim,588+strip84],[lawn,306+strip84],[house.short.x1,wallTop],[beyondEnd,138],[ridge,frame.y0]]));

// ---- Where a finger can go. Neighbours meet in the middle of the paths, so
// each area stays wider than 44 px on a 560 px card (70 units here).
const named=id=>places.find(q=>q.id===id).name;
const area=(x0,x1,z0,z1)=>[[x1,z0],[x1,z1],[x0,z1],[x0,z0]];
const porch=e=>e.side==='x'?{x:e.x+1.7,z:e.z+.35}:{x:e.x+.35,z:e.z-1.7};
const wing=house.long.x0,yardEdge=house.long.x1,lane=-4.4,middle=3.1,side=site.x1;
const spot=id=>sniffs.find(q=>q.id===id);
const door=(id,...r)=>({id:'door'+id,name:'Подъезд '+id,shape:area(...r),to:porch(entrances.find(e=>e.id===id))});
// `labels` lists caption centres as [x,z], the favourite first.
const yardZones=[
  {id:'meadow',name:named('meadow'),label:'Лужайка',to:{x:-12.5,z:-26.5},labels:[[-8.7,-27.3],[-13.8,-27.3],[-16.4,-27.3],[-19.6,-27.3],[-6,-27.3]],
    shape:[[lane,site.z0],[lane,-20.2],[yardEdge,-20.2],[yardEdge,-23.7],[site.x0,-23.7],[site.x0,site.z0]]},
  {id:'court',name:named('court'),label:'Баскетбол',to:{x:5.5,z:-26.5},labels:[[9.4,-27.1],[1.6,-27.1],[5.5,-27.1]],shape:area(lane,side,site.z0,-20.2)},
  {id:'water',name:named('water'),label:'Вода',to:{x:water.standX,z:water.standZ},labels:[[-20,-20.3],[-13.4,-20.3]],shape:area(site.x0,yardEdge,-23.7,-17.5)},
  // Dogs are not allowed inside, so the place leads to the path beside it.
  {id:'play',name:named('play'),label:'Площадка',to:{x:3.4,z:-14.2},labels:[[13.9,-14.7],[3.1,-14.7]],shape:area(middle,side,-20.2,-9.7)},
  {id:'swings',name:named('swings'),label:'Качели',to:{x:8.4,z:-4.2},labels:[[13.9,-5.35],[3.1,-5.35],[3.1,-3],[3.1,-1.2]],shape:area(middle,side,-9.7,-.3)},
  {id:'sport',name:named('sport'),label:'Турники',to:{x:8.4,z:2.6},labels:[[13.9,3.5],[3.1,3.5]],shape:area(middle,side,-.3,6.3)},
  {id:'booth',name:named('booth'),label:'Будка',to:spot('booth'),labels:[[13.9,13],[3.1,13],[3.1,20]],shape:area(middle,side,6.3,25)},
  {id:'gazebo',name:'Беседка',label:'Беседка',to:{x:-.4,z:-11.9},labels:[[-3.1,-13.5],[1.9,-13.5]],shape:area(lane,middle,-20.2,-9.7)},
  {id:'garden',name:named('garden'),label:'Газон',to:{x:-1,z:-.6},labels:[[-1.2,-1.4],[-3.3,-1.4],[1.5,-1.4]],shape:area(lane,middle,-9.7,6.3)},
  {id:'tree',name:named('tree'),label:'Ёлка',to:{x:spruce.x-2.9,z:spruce.z},labels:[[-1.2,20.6],[-1.2,10.2],[-4.2,15.4]],shape:area(lane,middle,6.3,25)},
  {id:'home',name:'Домой',label:'',to:porch(home),
    shape:[[lane,-20.2],[lane,-3],[wing,-3],[wing,-17.5],[yardEdge,-17.5],[yardEdge,-20.2]]},
  door(5,wing,lane,-3,8.3),
  {id:'shed',name:'Сарайчик',label:'Сарайчик',to:spot('shed'),labels:[[-5.9,11.4],[-5.9,9.6],[-11.6,11.4]],shape:area(yardEdge,lane,8.3,15.5)},
  door(4,wing,lane,15.5,25),
  {...door(3),shape:[[lane,25],[lane,29.6],[yardEdge,29.6],[yardEdge,edge],[wing,edge],[wing,25]]},
  {id:'arch',name:named('arch'),label:'Арка',to:{x:-10.6,z:34.4},labels:[[-7.7,37],[-13.8,37]],
    shape:[[lane,29.6],[lane,house.short.z1],[-14.4,house.short.z1],[-14.4,edge],[yardEdge,edge],[yardEdge,29.6]]},
  door(2,lane,3.75,25,house.short.z1),
  door(1,3.75,14.9,25,house.short.z1),
  {id:'end',name:named('end'),label:'За углом',to:{x:18.9,z:33},labels:[[20.7,34.2],[22.2,34.2]],shape:area(14.9,beyondEnd,25,house.short.z1)},
  {id:'hill',name:named('hill'),label:'Горка',to:{x:crest.x,z:crest.z},labels:[[18.9,9],[18.9,3],[18.9,-7],[18.9,16]],
    shape:[[ridge,site.z0],[ridge,house.short.z1],[beyondEnd,house.short.z1],[beyondEnd,25],[side,25],[side,site.z0]]}
];
const turn=55.3,past=62.2,far=front.south.z1,top=house.short.x1;
const streetZones=[
  // Round the end wall one comes to the water machine, and so into the yard.
  {id:'way',name:'Дорожка к воде',label:'К воде',to:{x:-24.8,z:-19.4},labels:[[-34,-14],[-23,-14]],
    shape:[[wall.x1,-21.2],[wall.x1,wall.z0],[wing,wall.z0],[wing,-7],[kerb,-7],[kerb,-21.2]]},
  {id:'parking',name:named('parking'),label:'Парковка',to:{x:-26.5,z:13.6},labels:[[-34,14],[-34,27],[-34,4],[-23,14]],shape:area(kerb,wing,-7,44)},
  {id:'arch',name:named('arch'),label:'Арка',to:{x:-10.6,z:36.6},labels:[[-7.1,35.5],[-14,35.5]],shape:area(-14.2,lawn,edge,41.6)},
  {id:'front',name:named('front'),label:'У дома',to:{x:2.4,z:46.3},labels:[[-1.5,43.6],[6.7,43.6],[11.4,43.6],[-17,43.6]],
    shape:[[15,39.8],[15,52],[top,52],[top,far],[lawn,far],[lawn,47.2],[kerb,47.2],[kerb,44],[wing,44],[wing,39.8],[-14.2,39.8],[-14.2,41.6],[lawn,41.6],[lawn,39.8]]},
  {id:'shelter',name:named('shelter'),label:'Навес',to:{x:-21.8,z:53.4},labels:[[-28.3,51.4],[-21.8,51.4],[-30,51.4]],shape:area(kerb,-21.2,47.2,turn)},
  {id:'lime',name:'Старая липа',label:'Липа',to:{x:-22.5,z:59.6},labels:[[-28,58.8],[-20.4,58.8],[-29.8,58.8]],shape:area(kerb,-20,turn,past)},
  {id:'end',name:named('end'),label:'За углом',to:{x:18.9,z:42.6},labels:[[20.9,45.6],[23,45.6]],shape:area(15,beyondEnd,39.8,52)},
  {id:'hill',name:named('hill'),label:'Горка',to:{x:25,z:40.6},labels:[[18.9,6],[18.9,-3],[18.9,14],[18.9,-12]],
    shape:[[ridge,-21.2],[ridge,52],[beyondEnd,52],[beyondEnd,39.8],[top,39.8],[top,-21.2]]},
  {id:'glade',name:named('glade'),label:'Полянка',to:front.party,labels:[[-14.6,54],[-9,55.4],[-17.6,60.6],[-13,61]],
    shape:[[lawn,47.2],[lawn,far],[kerb,far],[kerb,past],[-20,past],[-20,turn],[-21.2,turn],[-21.2,47.2]]}
];
export const sheets={
  yard:{id:'yard',name:'Двор',there:'Мы во дворе',zones:yardZones,project:back.project},
  front:{id:'front',name:'Перед домом',there:'Мы у дома',zones:streetZones,project:street.project}
};
// The passage is on both sheets: one half each. The yard sheet ends where the
// path turns round the end wall.
export function sheetOf({x,z}){
  const s=sideOf(x,z);
  return s==='front'||s==='arch'&&z>(front.arch.z0+front.arch.z1)/2||x<site.x0?'front':'yard'
}
let nav;
// The nearest place where a girl fits, looking around in growing circles.
export function standAt(p){
  nav=nav||yardNavigation();
  for(let r=0;r<5;r+=.12){
    const n=r?Math.ceil(r*18):1;
    for(let i=0;i<n;i++){
      const a=Math.PI*2*i/n,x=p.x+Math.sin(a)*r,z=p.z+Math.cos(a)*r;
      if(nav.valid(x,z,.3))return {x,z}
    }
  }
  return {x:p.x,z:p.z}
}

// ---- Colours of the two seasons
const looks={
  summer:{lawn:'#b7db84',path:'#f0e6d3',curb:'#cbbd9f',joint:'#e4d9c3',green:'#63aa80',sand:'#f2d59d',court:'#bd5a58',line:'#ffe9dc',roof:'#dbe7ea',roofLine:'#b7cad0',
    leaf:['#7fbf52','#5ea146','#a5d873'],bush:['#5c9f45','#8bc860'],fir:'#3f7d4c',clover:'#a7d275',slab:'#dcdad3',slabLine:'#c8c5bb',road:'#959ba8'},
  winter:{lawn:'#e9f3fb',path:'#d3dce6',curb:'#b3c1d0',joint:'#c4d0dc',green:'#b4d6cd',sand:'#eee2cf',court:'#d9a3a4',line:'#ffffff',roof:'#f3f9fd',roofLine:'#cbdce8',
    leaf:['#fbfdff','#c3d6e6','#ffffff'],bush:['#a9c7bb','#fafdff'],fir:'#4c7f68',clover:'#e2eef8',slab:'#dfe6ee',slabLine:'#c6d1dd',road:'#aab4c3'}
};
const ink='#6b473d';

// Small pictures, seen from the front like in a picture book. The origin of
// each is the middle of its place on the ground.
function defs(c,winter){
  const lobes=(R,r)=>[0,1,2,3,4,5,6].map(i=>`<circle cx="${f(R*Math.sin(i*.8976))}" cy="${f(-R*Math.cos(i*.8976))}" r="${r}"/>`).join('');
  const snow=d=>winter?`<path d="${d}" fill="#fff" stroke="none"/>`:'';
  return `<defs>
 <pattern id="ym-tile" width="16" height="12" patternUnits="userSpaceOnUse"><rect width="16" height="12" fill="${c.path}"/><path d="M0 .5h16M0 6.500h16M4 0v6M12 6v6" stroke="${c.joint}" fill="none"/></pattern>
 <pattern id="ym-clover" width="34" height="30" patternUnits="userSpaceOnUse"><rect width="34" height="30" fill="${c.clover}"/>${winter?
    '<g fill="#fff"><circle cx="7" cy="8" r="2.200"/><circle cx="24" cy="21" r="2.700"/></g><path d="M19 7q5-3 9 0M4 23q4-3 8 0" stroke="#cfe1f0" stroke-width="2" fill="none" stroke-linecap="round"/>':
    '<g fill="#86ba55"><circle cx="5" cy="9" r="2.600"/><circle cx="9" cy="9" r="2.600"/><circle cx="7" cy="6" r="2.600"/><circle cx="22" cy="23" r="2.600"/><circle cx="26" cy="23" r="2.600"/><circle cx="24" cy="20" r="2.600"/></g><g fill="#f7a9c4"><circle cx="23" cy="7" r="2.500"/><circle cx="10" cy="23" r="2.500"/></g><circle cx="31" cy="14" r="1.900" fill="#ffe04f"/>'}</pattern>
 <g id="ym-tree"><circle cx="1.500" cy="3" r="13" fill="#3b5b3a" opacity=".16"/><circle r="12.500" fill="${c.leaf[1]}"/><circle cx="-1" cy="-1.500" r="10.500" fill="${c.leaf[0]}"/><circle cx="-4" cy="-5" r="4.500" fill="${c.leaf[2]}"/>${winter?'<path d="M0 8V-3m0 5-5-5m5 2 5-5" stroke="#a58d84" stroke-width="2" fill="none" stroke-linecap="round"/>':''}</g>
 <g id="ym-rowan"><use xlink:href="#ym-tree"/><g fill="${winter?'#e24b45':'#ff8f3f'}"><circle cx="4" cy="-4" r="2.200"/><circle cx="7" cy="-1" r="2.200"/><circle cx="-5" cy="4" r="2.200"/><circle cx="-1.500" cy="6" r="2.200"/></g></g>
 <g id="ym-birch"><circle cx="1.500" cy="3" r="12" fill="#3b5b3a" opacity=".14"/><circle r="11.500" fill="${winter?'#c9dbe9':'#a3cc58'}"/><circle cx="-1" cy="-1.500" r="9.500" fill="${winter?'#fff':'#c0e07a'}"/><g fill="${winter?'#dbe8f2':'#dcf2a0'}"><circle cx="-4.500" cy="-4" r="2.800"/><circle cx="3" cy="-4.500" r="2"/><circle cx="1" cy="3" r="2.400"/></g></g>
 <g id="ym-bush"><path d="M-10 5Q-14-3-6-5 0-12 6-5 14-3 10 5 0 9-10 5Z" fill="${c.bush[0]}"/><path d="M-8 1Q-9-4-3-4 1-9 5-3 9-2 8 1 0 3-8 1Z" fill="${c.bush[1]}"/></g>
 <g id="ym-thuja"><path d="M0-13 6 5Q0 8-6 5Z" fill="${c.fir}"/>${snow('M0-13 3-4Q0-6-3-4Z')}</g>
 <g id="ym-dry"><path d="M0-12 5.500 5Q0 7-5.500 5Z" fill="#d08a4a"/></g>
 <g id="ym-lamp">${winter?'<circle r="13" fill="#ffd977" opacity=".45"/>':''}<circle r="4.600" fill="${winter?'#fff3b8':'#fffef7'}" stroke="#8b8f98" stroke-width="2"/></g>
 <g id="ym-bench"><rect x="-10" y="-3.500" width="20" height="7" rx="2.500" fill="#b4764a" stroke="#7d4d34" stroke-width="1.500"/><path d="M-8 0H8" stroke="#dba06f" stroke-width="1.500"/></g>
 <g id="ym-bin"><rect x="-4" y="-4.500" width="8" height="9" rx="2" fill="#7f8fa0" stroke="#5b6573" stroke-width="1.500"/></g>
 <g id="ym-fir" stroke="#2f6b40" stroke-width="2.500" stroke-linejoin="round"><path d="M-5 25H5v11H-5Z" fill="#a9754c"/><path d="M0-40 17-16H9L25 6H15L31 28H-31L-15 6H-25L-9-16H-17Z" fill="#4c9a57"/><path d="M-7-21 0-31M-13 1-4-9M-18 22-7 11" stroke="#8ccb79" stroke-width="3.500" fill="none" stroke-linecap="round"/></g>
 <g id="ym-tower" stroke="${ink}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">
  <path d="M10-8C19-6 17 14 28 17" fill="none" stroke-width="10"/><path d="M10-8C19-6 17 14 28 17" fill="none" stroke="#a6dc4c" stroke-width="6.500"/>
  <path d="M-11-8-23 17h13" fill="#c98a55"/><g stroke="none"><circle cx="-15" cy="8" r="2" fill="#ff665c"/><circle cx="-13" cy="0" r="2" fill="#ffd34d"/><circle cx="-11" cy="12" r="2" fill="#5cc0ee"/></g>
  <path d="M-10-12h20v29h-4V6H-6v11h-4Z" fill="#8f5f41"/><path d="M-6-9H6v7H-6Z" fill="#5a3b2e" stroke="none"/>
  <path d="M-14-12Q-6-17 0-30 6-17 14-12Z" fill="#ffd23f"/>${snow('M-7-19Q-2-24 0-29 2-24 7-19 3-21 0-19-3-21-7-19Z')}</g>
 <g id="ym-castle" stroke="${ink}" stroke-width="2" stroke-linejoin="round"><path d="M-13-3h26v18h-7V9a6 6 0 0 0-12 0v6h-7Z" fill="#ffa63d"/><path d="M-13-3h26v5h-26Z" fill="#ffd74f"/><path d="M-9-3 0-23 9-3Z" fill="#3f86d8"/>${snow('M-4-13 0-22 4-13Q0-15-4-13Z')}</g>
 <g id="ym-sand"><rect x="-13" y="-11" width="26" height="22" rx="4" fill="#f7dc9d" stroke="#3f86d8" stroke-width="3.500"/><path d="M-7 5q5-9 11 0Z" fill="${winter?'#fff':'#e5b765'}"/><path d="M3-6h7l-1 7H4Z" fill="#ff665c"/></g>
 <g id="ym-swing" stroke-linecap="round" fill="none"><g stroke="#a9693f" stroke-width="4"><path d="M-20 17-14-14-8 17M8 17 14-14 20 17M-19-14H19"/></g><path d="M-5-13v19M6-13v19" stroke="#8b8f98" stroke-width="1.800"/><path d="M-8 7H9" stroke="#ff665c" stroke-width="4.500"/></g>
 <g id="ym-carousel" stroke="${ink}" stroke-width="1.700"><circle r="11.500" fill="#ffd34d"/><path d="M0 0V-11.500A11.500 11.500 0 0 1 10 5.800ZM0 0-10 5.800A11.500 11.500 0 0 0 10 5.800Z" fill="#5cc0ee"/><path d="M0 0-10 5.800A11.500 11.500 0 0 0 10 5.800Z" fill="#ff7f6a"/><circle r="3" fill="#fff"/></g>
 <g id="ym-seesaw" stroke-linecap="round"><path d="M-5 8 0-1l5 9Z" fill="#8b8f98"/><path d="M-17 5 17-7" stroke="#3f86d8" stroke-width="4.500"/><path d="M-18 1l5-2M12-10l5-2" stroke="#ffd23f" stroke-width="5"/></g>
 <g id="ym-bars" stroke-linecap="round" fill="none"><path d="M-9 14V-14M11 14V-14" stroke="#9aa0aa" stroke-width="4"/><path d="M-9-10-1 7h7M11-10 5 1" stroke="#ffc928" stroke-width="4"/><path d="M-4 8H9" stroke="#e9a80f" stroke-width="4.500"/></g>
 <g id="ym-ladder" fill="none"><path d="M-14 15V-11M14 15V-11M-8 9v-20M20 9v-20" stroke="#9aa0aa" stroke-width="3.500" stroke-linecap="round"/><path d="M-15-12H15l6 0M-14-12l6-5h28l-6 5M-6-12l6-5M2-12l6-5M10-12l6-5" stroke="#ee4b45" stroke-width="3" stroke-linejoin="round"/></g>
 <g id="ym-rocker"><path d="M-8 6Q0 11 8 6" stroke="#8b8f98" stroke-width="3" fill="none"/><path d="M-8 1Q-9-9-2-5L3-5Q9-9 8 1 0 6-8 1Z" fill="#ff7f6a" stroke="${ink}" stroke-width="1.500"/></g>
 <g id="ym-gazebo" stroke="${ink}" stroke-width="2" stroke-linejoin="round"><path d="M-17-4v21M17-4v21" stroke="#9b6844" stroke-width="4"/><path d="M-9 7H9M0 7v10" stroke="#c98a55" stroke-width="4" stroke-linecap="round"/><path d="M-24-3-11-19h22L24-3Z" fill="#5b5662"/>${snow('M-19-9-11-18h22l8 9Q12-12 7-9 0-13-6-9-13-12-19-9Z')}</g>
 <g id="ym-shed" stroke="${ink}" stroke-width="2" stroke-linejoin="round"><path d="M-19-5h38v23h-38Z" fill="#a06a49"/><path d="M-14-4v21M14-4v21" stroke="#7f5139"/><path d="M-9 0H9v13H-9Z" fill="#fffdf4" stroke-width="1.500"/><g fill="none" stroke-width="2.200" stroke-linecap="round"><path d="M0 11-5 4" stroke="#4fae62"/><path d="M0 11V3" stroke="#3f86d8"/><path d="m0 11 5-7" stroke="#ee4b45"/></g><path d="M-24-4-17-17h34L24-4Z" fill="#5b5662"/>${snow('M-20-9-17-16h34l3 7Q12-12 6-9-1-12-7-9-14-12-20-9Z')}</g>
 <g id="ym-water" stroke="${ink}" stroke-width="2" stroke-linejoin="round"><rect x="-12" y="-19" width="24" height="38" rx="4" fill="#59b9e8"/><rect x="-8" y="0" width="16" height="13" rx="2" fill="#eafaff"/><path d="M0-15q7 8 0 10-7-2 0-10Z" fill="#fff" stroke-width="1.300"/><path d="M0 1v7" stroke="#59b9e8" stroke-width="3"/></g>
 <g id="ym-hoop"><rect x="-9" y="-2" width="18" height="4" rx="1.500" fill="#fff" stroke="${ink}" stroke-width="1.500"/></g>
 <pattern id="ym-slab" width="34" height="34" patternUnits="userSpaceOnUse"><rect width="34" height="34" fill="${c.slab}"/><path d="M0 .5h34M.5 0v34" stroke="${c.slabLine}" fill="none"/></pattern>
 <g id="ym-car"><rect x="-10.500" y="-21" width="23" height="46" rx="7" fill="#3b3a4a" opacity=".2"/><rect x="-10.500" y="-23" width="21" height="46" rx="6.500" fill="currentColor" stroke="${ink}" stroke-width="1.800"/>
  <path d="M-8-9Q0-14 8-9L6.500-2.500H-6.500ZM-6.500 13H6.500L7.500 17.500Q0 20-7.500 17.500Z" fill="#d9f1fa" stroke="${ink}" stroke-width="1"/><rect x="-6.500" y="-1" width="13" height="12.500" rx="3" fill="#fff" opacity="${winter?1:.28}"/>
  <path d="M-7.500-20h4M3.500-20h4" stroke="#fff6b8" stroke-width="3" stroke-linecap="round"/>${snow('M-6-18Q0-22 6-18 6-13 0-14-6-13-6-18Z')}</g>
 <g id="ym-kadjar"><rect x="-11.500" y="-22" width="25" height="48" rx="8" fill="#3b3a4a" opacity=".24"/><rect x="-11.500" y="-24" width="23" height="48" rx="8" fill="#4a4b55" stroke="${ink}" stroke-width="1.800"/><rect x="-9" y="-22.500" width="18" height="45" rx="7" fill="#fdfeff"/>
  <path d="M-13.500-8h3M10.500-8h3" stroke="#4a4b55" stroke-width="4" stroke-linecap="round"/><path d="M-7.500-8.500Q0-13 7.500-8.500L6-3H-6Z" fill="#bfe6f5" stroke="${ink}" stroke-width="1"/><rect x="-6" y="0" width="12" height="12" rx="3" fill="${winter?'#fff':'#454c5b'}"/><path d="M-5.500 15.500H5.500L6.500 19Q0 21-6.500 19Z" fill="#bfe6f5" stroke="${ink}" stroke-width="1"/>
  <path d="M-7-20h4.500M2.500-20h4.500" stroke="#ffe27a" stroke-width="3" stroke-linecap="round"/></g>
 <g id="ym-van"><rect x="-10.500" y="-21" width="23" height="46" rx="5" fill="#3b3a4a" opacity=".2"/><rect x="-10.500" y="-23" width="21" height="46" rx="5" fill="currentColor" stroke="${ink}" stroke-width="1.800"/>
  <path d="M-8-15Q0-19 8-15L7-9H-7Z" fill="#d9f1fa" stroke="${ink}" stroke-width="1"/><rect x="-7" y="-6" width="14" height="25" rx="3" fill="#fff" opacity="${winter?1:.28}"/><path d="M-4-1H4M-4 6H4M-4 13H4" stroke="${ink}" stroke-width="1.300" opacity=".35"/>
  <path d="M-7.500-20.500h4M3.500-20.500h4" stroke="#fff6b8" stroke-width="3" stroke-linecap="round"/></g>
 <g id="ym-bus"><rect x="-10" y="-39" width="23" height="82" rx="5" fill="#3b3a4a" opacity=".22"/><rect x="-11" y="-41" width="22" height="82" rx="5" fill="#46a35c" stroke="${ink}" stroke-width="2"/><path d="M-8.500-37Q0-40 8.500-37V-31H-8.500Z" fill="#d9f1fa"/>
  <rect x="-7" y="-27" width="14" height="62" rx="3" fill="#fdfaf0"/><rect x="-4" y="-21" width="8" height="13" rx="2" fill="${winter?'#e8f1f8':'#cfd8dd'}"/><rect x="-4" y="14" width="8" height="13" rx="2" fill="${winter?'#e8f1f8':'#cfd8dd'}"/><path d="M-8-38.500h3M5-38.500h3" stroke="#fff6b8" stroke-width="3" stroke-linecap="round"/></g>
 <g id="ym-shelter" stroke="${ink}" stroke-width="2" stroke-linejoin="round"><path d="M-23-6h46v25h-46Z" fill="#adb6c1"/><path d="M-19-3h38v8h-38Z" fill="#5f6d7b" stroke-width="1.300"/><path d="M-13-3v8M-6-3v8M0-3v8M6-3v8M13-3v8M-19 1h38" stroke="#aab7c4" stroke-width="1"/><path d="M-18 9v9M-12 9v9M-6 9v9M0 9v9M6 9v9M12 9v9M18 9v9" stroke="#8b96a4" stroke-width="1.600"/>
  <path d="M-28-6-21-20h42L28-6Z" fill="#8fb1cf"/>${winter?'<path d="M-24-11-20-19h40l4 8Q16-14 9-11 0-15-8-11-17-14-24-11Z" fill="#fff" stroke="none"/>':'<path d="M-17-19-21-7M-8-19-10-7M0-19V-7M8-19 10-7M17-19 21-7" stroke="#7397b8" stroke-width="1.500"/>'}</g>
 <g id="ym-lime"><circle cx="3" cy="6" r="34" fill="#3b5b3a" opacity=".16"/><g fill="${winter?'#c3d6e6':'#5ea146'}"><circle r="26"/>${lobes(20,14)}</g><g fill="${winter?'#fbfdff':'#83c455'}"><circle cx="-1" cy="-2" r="23"/>${lobes(18,11.5)}</g>
  ${winter?'<path d="M0 24V-6M0 14-14 0M0 8 15-7M-7 7-9-9M8 0 9-14" stroke="#a58d84" stroke-width="3" fill="none" stroke-linecap="round"/>':'<g fill="#abdc79"><circle cx="-9" cy="-11" r="8"/><circle cx="8" cy="-8" r="6"/><circle cx="-12" cy="7" r="5"/><circle cx="7" cy="10" r="6"/></g><g fill="#fdf0a2"><circle cx="-20" cy="-6" r="2.300"/><circle cx="-3" cy="-21" r="2.300"/><circle cx="20" cy="-1" r="2.300"/><circle cx="-3" cy="1" r="2.300"/><circle cx="13" cy="18" r="2.300"/><circle cx="-9" cy="18" r="2.300"/><circle cx="15" cy="-17" r="2.300"/></g>'}</g>
 <g id="ym-stump"><circle cx="1" cy="2" r="9.500" fill="#3b5b3a" opacity=".2"/><circle r="8.800" fill="#efca96" stroke="#8a5a3c" stroke-width="3"/><circle r="4.300" fill="none" stroke="#c99560" stroke-width="1.500"/><circle r="1" fill="#a9754c"/>${snow('M-7-3Q-4-9 2-8 7-6 7-2 2-5-1-3-4-1-7-3Z')}</g>
 <g id="ym-log" stroke="#7d4d34" stroke-width="1.800"><rect x="-18" y="-6.500" width="34" height="13" rx="6" fill="#a9754c"/><path d="M-12-2H4M-8 2.500H8" stroke="#8a5a3c" stroke-linecap="round"/><ellipse cx="15" cy="0" rx="4.500" ry="6.500" fill="#efca96"/><ellipse cx="15" cy="0" rx="1.700" ry="2.800" fill="none" stroke="#c99560" stroke-width="1.300"/>${snow('M-17-3Q-14-8-6-6.500 4-8 11-5 5-2-1-3.500-9-1-17-3Z')}</g>
 <g id="ym-dogsign"><path d="M0-6V13" stroke="#8b8f98" stroke-width="3.500" stroke-linecap="round"/><rect x="-12" y="-20" width="24" height="20" rx="5" fill="#46a35c" stroke="${ink}" stroke-width="1.800"/><g fill="#fff"><ellipse cy="-7" rx="4.300" ry="3.600"/><circle cx="-6" cy="-11.500" r="2"/><circle cx="-2.200" cy="-14.500" r="2"/><circle cx="2.200" cy="-14.500" r="2"/><circle cx="6" cy="-11.500" r="2"/></g></g>
 <g id="ym-bed"><ellipse rx="11" ry="15" fill="${winter?'#dfeaf3':'#9b6844'}" stroke="${winter?'#c3d6e6':'#cbbd9f'}" stroke-width="2.500"/>${winter?'<ellipse cx="-1" cy="-2" rx="7" ry="10" fill="#fff"/>':'<g><circle cx="-4" cy="-8" r="3.500" fill="#ff7c8f"/><circle cx="4" cy="-5" r="3.500" fill="#ffd34d"/><circle cx="-5" cy="1" r="3.500" fill="#fffdf4"/><circle cx="4" cy="4" r="3.500" fill="#ff7c8f"/><circle cx="-2" cy="9" r="3.500" fill="#ffd34d"/></g>'}</g>
 <g id="ym-door" stroke="${ink}" stroke-width="1.800" stroke-linejoin="round"><rect x="-9" y="-13" width="18" height="13" rx="2" fill="#8a5a3c"/><path d="M-16 0H16Q14 14 0 14T-16 0Z" fill="${winter?'#fff':'#9ed4e2'}"/>${winter?'':'<path d="M-6 0-5 12M6 0 5 12" stroke-width="1.200" opacity=".5"/>'}</g>
 <g id="ym-gate"><path d="M-20 22V-4A20 20 0 0 1 20-4V22H11V-3A11 11 0 0 0-11-3V22Z" fill="#e9b98c" stroke="${ink}" stroke-width="2.500" stroke-linejoin="round"/><path d="M-19-9-10-6M-12-19-6-12M0-23.500V-14M12-19 6-12M19-9 10-6M-20 7h9M11 7h9" stroke="${ink}" stroke-width="1.700"/></g>
 <g id="ym-sled" stroke-linejoin="round" stroke-linecap="round"><path d="M-13 5H9q6 0 6-7" stroke="#3f86d8" stroke-width="3" fill="none"/><path d="M-9 4V-2M5 4V-2" stroke="#8a5a3c" stroke-width="2.500"/><path d="M-13-3H9" stroke="#ee4b45" stroke-width="5"/></g>
 <g id="ym-card" stroke="${ink}" stroke-width="1.500" stroke-linejoin="round"><path d="M-13 3-9-4H10L14-1 9 4Z" fill="#d9a56a"/><path d="M10-4q5-5 6 0l-2 3Z" fill="#efc48f"/></g>
 <g id="ym-arrow"><path d="M-14-4H1V-12L15 0 1 12V4H-14Z" fill="#ff7a3d" stroke="#fffdf1" stroke-width="5" stroke-linejoin="round"/><path d="M-14-4H1V-12L15 0 1 12V4H-14Z" fill="#ff7a3d" stroke="#9c4320" stroke-width="2" stroke-linejoin="round"/></g>
 <clipPath id="ym-frame"><rect x="${frame.x0}" y="${frame.y0}" width="${frame.x1-frame.x0}" height="${frame.y1-frame.y0}"/></clipPath>
 <style>
 .yard-map text{font:900 22px Nunito,"Arial Rounded MT Bold",sans-serif;fill:#60392f}
 .yard-map .ym-title{font-size:37px;letter-spacing:-.8px}
 .yard-map .ym-hint{font-size:25px;fill:#956043}
 .yard-map .ym-name{stroke:#fff8df;stroke-width:7;stroke-linejoin:round;paint-order:stroke}
 .yard-map .ym-target{outline:none;cursor:pointer;touch-action:manipulation;touch-action:pan-y}
 .yard-map .ym-area{fill:transparent;stroke:none;stroke-linejoin:round}
 .yard-map .ym-target:focus .ym-area,.yard-map .ym-target:active .ym-area{stroke:#118576;stroke-width:6;fill:#00ab93;fill-opacity:.14}
 .yard-map .ym-tab:focus rect,.yard-map .ym-tab:active rect{stroke:#118576;stroke-width:5}
 .yard-map .ym-small{stroke:#fff8df;stroke-width:5;stroke-linejoin:round;paint-order:stroke}
 @media(hover:hover){.yard-map .ym-target:hover .ym-area{fill:#fff3a1;fill-opacity:.34;stroke:#118576;stroke-width:4}}
 @keyframes ymTurn{from{opacity:0;transform:translateX(var(--from))}to{opacity:1;transform:none}}
 .yard-map .ym-turn{animation:ymTurn .32s ease-out}
 @media(prefers-reduced-motion:reduce){.yard-map .ym-turn{animation:none}}
 </style></defs>`
}

const pictures={
  sandbox:'sand',playhouse:'castle',tower:'tower',swing:'swing',carousel:'carousel',seesaw:'seesaw',bars:'bars',ladder:'ladder',rocker:'rocker',gazebo:'gazebo',shed:'shed',lamp:'lamp',bin:'bin',dogsign:'dogsign',stump:'stump'
};
function ground(c){
  const strips=paving.map(r=>rect(r)).join('');
  const C=court,mid=(C.z0+C.z1)/2,cx=(C.x0+C.x1)/2;
  const key=(x,out)=>`M${at(x,mid-1.900)}L${at(x+out*3.900,mid-1.900)}L${at(x+out*3.900,mid+1.900)}L${at(x,mid+1.900)}`;
  return `${rect(site,`fill="${c.lawn}"`)}
  ${rect({x0:site.x0,x1:-4.4,z0:site.z0,z1:-21.2},'fill="url(#ym-clover)"')}
  <g fill="${c.curb}" stroke="${c.curb}" stroke-width="3">${strips}</g><g fill="url(#ym-tile)">${strips}</g>
  ${rubber.map(r=>rect(r,`rx="5" fill="${c[r.color]}" stroke="${c.curb}" stroke-width="2.500"`)).join('')}
  ${rect(C,`fill="${c.court}"`)}
  <g fill="none" stroke="${c.line}" stroke-width="2.200">${rect(C,'',-7)}<path d="M${at(cx,C.z0+.6)}L${at(cx,C.z1-.6)}${key(C.x0+.5,1)}${key(C.x1-.5,-1)}"/><circle cx="${f(px(mid))}" cy="${f(py(cx))}" r="17"/></g>
  <path d="M${at(C.gate.x1,C.z1)}L${at(C.x1,C.z1)}L${at(C.x1,C.z0)}L${at(C.x0,C.z0)}L${at(C.x0,C.z1)}L${at(C.gate.x0,C.z1)}" fill="none" stroke="#2f8f5b" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"/>
  ${hoops.map(h=>put('hoop',h.x,h.z)).join('')}`
}
// Coloured stretches of wall between white stair towers.
const teal='#4f93a9',grey='#9497a2',strip=17;
const ends=(a,b,list)=>[a,...list.sort((p,q)=>p-q),b];
const cut=(line,draw)=>line.slice(1).map((b,i)=>draw(line[i],b,i%2?grey:teal)).join('');
const along=house.long,across=house.short,sections={
  long:ends(along.z0,across.z0,entrances.filter(e=>e.side==='x').map(e=>e.z)),
  short:ends(along.x1,across.x1,entrances.filter(e=>e.side==='z').map(e=>e.x))
};
const footprint=[[along.x1,along.z0],[along.x1,across.z0],[across.x1,across.z0],[across.x1,across.z1],[along.x0,across.z1],[along.x0,along.z0]];
function roof(P,c){
  const K=house.corner;
  return `<path d="${P.outline(footprint)}" fill="${c.roof}"/>
  <path d="${P.outline([[along.x1,K.z0],[along.x1,edge],[K.x1,edge],[K.x1,K.z1],[K.x0,K.z1],[K.x0,K.z0]])}" fill="#fff" opacity=".65"/>`
}
// The way through the corner. Its floor covers the outline of the house.
function passage(P,arrow){
  const A=front.arch,y0=P.py(A.x1),y1=P.py(A.x0),x0=P.px(A.z0),x1=P.px(A.z1),h=y1-y0;
  return `<rect x="${f(x0-4)}" y="${f(y0)}" width="${f(x1-x0+8)}" height="${f(h)}" fill="url(#ym-tile)"/><path d="M${f(x0-3)} ${f(y0)}h${f(x1-x0+6)}v7h${f(x0-x1-6)}Z" fill="${ink}" opacity=".22"/>
  <path d="M${f(x0-3)} ${f(y0)}H${f(x1+3)}M${f(x0-3)} ${f(y1)}H${f(x1+3)}" stroke="${ink}" stroke-width="5" stroke-linecap="round"/>
  <use xlink:href="#ym-arrow" transform="translate(${f((x0+x1)/2)} ${f((y0+y1)/2)})${arrow<0?' rotate(180)':''}"/>`
}
function building(c){
  const L=along,S=across,Y=py(L.x1),X=px(S.z0),body=outline(footprint);
  return `${roof(back,c)}
  <path d="M${at(L.x0+2,L.z0+1)}L${at(L.x0+2,S.z1-3)}L${at(S.x1-1,S.z1-3)}" stroke="${c.roofLine}" stroke-width="3" fill="none" stroke-linejoin="round"/>
  ${cut(sections.long,(a,b,k)=>`<rect x="${f(px(a))}" y="${f(Y)}" width="${f(px(b)-px(a)+(b===S.z0?strip:0))}" height="${strip}" fill="${k}"/>`)}
  ${cut(sections.short,(a,b,k)=>`<rect x="${f(X)}" y="${f(py(b))}" width="${strip}" height="${f(py(a)-py(b))}" fill="${k}"/>`)}
  <path d="M${at(L.x1,L.z0)}m0 ${strip}H${f(X+strip)}V${f(py(S.x1))}" fill="none" stroke="${ink}" stroke-width="2" opacity=".5"/>
  <path d="${body}" fill="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/>
  ${passage(back,1)}
  ${entrances.map(e=>{
    const x=px(e.z),y=py(e.x),mine=e.id===homeId,turned=e.side==='z';
    return `<g transform="translate(${f(x)} ${f(y)})"><rect ${turned?'x="-3" y="-20" width="43" height="40"':'x="-20" y="-3" width="40" height="43"'} rx="5" fill="${mine?'#ffd9d2':'#fffdf6'}" stroke="${mine?'#d2505b':ink}" stroke-width="3"/>
    <rect ${turned?'x="-13" y="-14" width="12" height="28"':'x="-14" y="-13" width="28" height="12"'} rx="3" fill="#fff" stroke="${ink}" stroke-width="2"/>
    <text x="${turned?20:0}" y="${turned?9:29}" text-anchor="middle" style="font-size:26px">${e.id}</text></g>`
  }).join('')}
  <text x="${f(px(13.200))}" y="${f(py(-16.300)+21)}" text-anchor="middle" style="font-size:60px">${number('5')}</text>
  <g transform="translate(${f(px(home.z))} ${f(py(L.x0)-31)})">${see('heart',-27,-1,27)}<text x="-9" y="8" style="font-size:25px">Дом</text></g>`
}
function booth(c){
  const b=substation,x0=px(b.z0)-4,x1=px(b.z1)+4,y0=py(b.x1)-4,y1=py(b.x0)+4,m=(y0+y1)/2,k=30;
  return `<g stroke="${ink}" stroke-width="3" stroke-linejoin="round"><rect x="${f(x0)}" y="${f(y0)}" width="${f(x1-x0)}" height="${f(y1-y0)}" rx="3" fill="#69748a"/>
  <path d="M${f(x0)} ${f(y0)}L${f(x0+k)} ${f(m)}L${f(x0)} ${f(y1)}ZM${f(x1)} ${f(y0)}L${f(x1-k)} ${f(m)}L${f(x1)} ${f(y1)}Z" fill="#7f8ba1"/><path d="M${f(x0+k)} ${f(m)}H${f(x1-k)}"/></g>
  <text x="${f((x0+x1)/2)}" y="${f(m+9)}" text-anchor="middle" style="font-size:27px;fill:#fffdf4;stroke:#4c5468;stroke-width:6;stroke-linejoin:round;paint-order:stroke">${number('5А')}</text>`
}
const species={maple:'tree',rowan:'rowan',birch:'birch'};
const greens=(P,bushes,trees)=>bushes.map(b=>P.put('bush',b.x,b.z)).join('')+trees.map(t=>P.put(species[t.kind],t.x,t.z)).join('');
const plants=()=>thujas.map(t=>put(t.dry?'dry':'thuja',t.x,t.z)).join('')+greens(back,bushes,trees);
function furniture(P,props){
  // Farther things first, so that the roofs overlap in the right order.
  return props.slice().sort((a,b)=>b.x-a.x).map(p=>{
    if(p.kind==='bench')return `<use xlink:href="#ym-bench" transform="translate(${P.at(p.x,p.z)})${p.w>p.d?' rotate(90)':''}"/>`;
    if(p.kind==='picket')return fence(p);
    return pictures[p.kind]?P.put(pictures[p.kind],p.x,p.z):''
  }).join('')
}
// Rounded boards in four colours, one after another.
function fence(p){
  const colours=['#ee4b45','#ffd23f','#4fae62','#3f86d8'],along=p.d>p.w,n=Math.round((along?p.d*sx:p.w*sy)/8);
  let out='';
  for(let i=0;i<n;i++){
    const k=(i+.5)/n-.5,x=along?p.x:p.x+k*p.w,z=along?p.z+k*p.d:p.z;
    out+=`<circle cx="${f(px(z))}" cy="${f(py(x))}" r="3.400" fill="${colours[i%4]}"/>`
  }
  return out
}

// ---- The hill, seen from the side like all pictures here, and the way round the end of the house.
function hill(P,c,winter,from){
  const {px,py,put}=P,walks=front.paving.filter(r=>/^end-/.test(r.id)).map(r=>({...r,z1:P===back?Math.min(r.z1,across.z1):r.z1}));
  // It fills the strip from the path to the frame. `low`: where its long side meets the walk.
  const X=v=>f(px(v)),foot=wallTop-3,peak=frame.y0+13,low=py(beyondEnd)+2,a=px(Math.max(from+1,-6)),b=px(39),m=px(crest.z),u=(b-a)/10,sand=winter?'#fff':'#f3cda6',edge=winter?'#b4cbe2':'#d39d6c';
  const side=[[m,peak],[m+1.700*u,peak],[b-3.400*u,low-4],[b,low]],on=t=>[0,1].map(k=>side.reduce((n,q,i)=>n+q[k]*[1,3,3,1][i]*Math.pow(t,i)*Math.pow(1-t,3-i),0)),[sx0,sy0]=on(.5);
  const strips=walks.map(r=>P.rect(r)).join(''),gully=`M${X(12.2)} ${f(peak+5)}C${f(m+u*.9)} ${f(peak+16)} ${X(18.500)} ${f(low-22)} ${X(24.4)} ${f(low-5)}`;
  // Trees on the far side, then the hill itself.
  return `<g>${[-30,-25.500,-21,-16,-11,-6.500].filter(z=>z>from+1).map((z,i)=>put(i%3===1?'birch':'tree',24+i%2*7,z,1)).join('')}
  <path d="M${f(a)} ${f(foot)}C${f(a+1.300*u)} ${f(foot-12)} ${f(m-2*u)} ${f(peak)} ${f(m)} ${f(peak)}C${side.slice(1).map(q=>f(q[0])+' '+f(q[1])).join(' ')}v7H${X(25.500)}V${f(foot)}Z" fill="${winter?'#fbfeff':'#9fd46c'}" stroke="${winter?'#a9c4dd':'#5f9f45'}" stroke-width="3" stroke-linejoin="round"/>
  <path d="M${f(a+1.200*u)} ${f(foot-5)}C${f(a+2.200*u)} ${f(foot-20)} ${f(m-1.400*u)} ${f(peak+16)} ${f(m-.3*u)} ${f(peak+13)}" stroke="${winter?'#d5e4f1':'#bfe58c'}" stroke-width="7" fill="none" stroke-linecap="round"/>
  <path d="${gully}" stroke="${edge}" stroke-width="13" fill="none" stroke-linecap="round"/><ellipse cx="${X(25.6)}" cy="${f(low-3)}" rx="22" ry="8" fill="${sand}" stroke="${edge}" stroke-width="2"/><path d="${gully}" stroke="${sand}" stroke-width="9" fill="none" stroke-linecap="round"/>
  ${winter?`<path d="${gully}" stroke="#a9c4dd" stroke-width="2" stroke-dasharray="1 7" fill="none" stroke-linecap="round"/>`:''}
  <g transform="translate(${f(sx0)} ${f(sy0-6)}) rotate(${f(Math.atan2(on(.55)[1]-on(.45)[1],on(.55)[0]-on(.45)[0])*57.3)}) scale(1.35)"><use xlink:href="#ym-${winter?'sled':'card'}"/></g>
  <path d="M${X(11)} ${f(peak+6)}v-14" stroke="#8a5a3c" stroke-width="4" stroke-linecap="round"/><path d="M${X(11)} ${f(peak-9)}l-25 8 25 8Z" fill="#ee4b45" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/>
  <g fill="${c.curb}" stroke="${c.curb}" stroke-width="3">${strips}</g><g fill="url(#ym-tile)">${strips}</g></g>`
}
// One can go round here: the same arrow as in the passage.
const roundOurs=(P,z,way)=>`<use xlink:href="#ym-arrow" transform="translate(${P.at(18.75,z)})${way<0?' rotate(180)':''} scale(.86)"/>`;

// ---- The other side of the house
const cover=(x0,y0,x1,y1,more)=>`<rect x="${f(x0)}" y="${f(y0)}" width="${f(x1-x0)}" height="${f(y1-y0)}" ${more}/>`;
// Cars are drawn wider than the paper allows and then share the row again.
function parked(){
  const row=(list,along,gap)=>{
    const spots=list.map(q=>({q,v:along(q)})).sort((a,b)=>a.v-b.v);
    for(let k=0;k<20;k++)for(let i=1;i<spots.length;i++){
      const lack=gap-(spots[i].v-spots[i-1].v);
      if(lack>0){spots[i].v+=lack/2;spots[i-1].v-=lack/2}
    }
    return spots
  };
  const paint=(q,x,y,turn)=>`<use xlink:href="#ym-${q.type==='van'||q.type==='kadjar'?q.type:'car'}" transform="translate(${f(x)} ${f(y)})${turn} scale(.88)" style="color:#${('00000'+q.color.toString(16)).slice(-6)}"/>`;
  const west=front.cars.filter(q=>q.w>q.d).concat({...front.kadjar,type:'kadjar',color:0},{...front.megane,type:'car',color:0x5f86a8}),south=front.cars.filter(q=>q.d>q.w);
  return row(west,q=>street.px(q.z),21).map(({q,v})=>paint(q,v,street.py(q.x),q.ry<0?' rotate(180)':'')).join('')+
    row(south,q=>street.py(q.x),22).map(({q,v})=>paint(q,street.px(q.z)+2,v,' rotate(-90)')).join('')
}
// White lines between the bays.
function bays(){
  const {at}=street;let d='';
  for(let z=-18.8;z<40;z+=6.5)d+=`M${at(-27.6,z)}L${at(-31.4,z)}`;
  for(let x=-3.3;x<16;x+=5.2)d+=`M${at(x,47.6)}L${at(x,51.4)}`;
  return `<path d="${d}" stroke="#fff" stroke-width="2.200" opacity=".85"/>`
}
// A promise of the yard behind the wall: the same places, small and pale.
function beyond(c){
  const P=street,b=substation;
  return `<g opacity=".42">${paving.filter(r=>r.z0>-21.3).map(r=>P.rect(r,'fill="url(#ym-tile)"')).join('')}
  ${rubber.map(r=>P.rect(r,`rx="4" fill="${c[r.color]}"`)).join('')}${P.rect(b,`fill="#7f8ba1" stroke="${ink}" stroke-width="2"`)}
  ${greens(P,[],trees.filter(t=>t.z>-20&&t.x<11))}${P.put('tower',9.6,-13.6,.86)}${P.put('swing',8.2,-4.6,.74)}</g>`
}
function road(c){
  const P=street,{px,py}=P,R={};
  front.roads.forEach(r=>{R[r.id]=r});
  const line=(px(69)+px(77))/2,[near,distant]=front.sidewalks;
  const pavement=q=>cover(px(q.z0),frame.y0,px(q.z1),frame.y1,'fill="url(#ym-tile)"');
  const slab=`fill="url(#ym-slab)" stroke="${c.curb}" stroke-width="2.500"`;
  return `${['lane','bend','lot','drive'].map(id=>P.rect(R[id],slab)).join('')}${['lane','bend','lot','drive'].map(id=>P.rect(R[id],'fill="url(#ym-slab)"')).join('')}
  ${pavement(near)}${pavement(distant)}
  ${cover(px(R.bend.z1)-9,py(R.bend.x1),px(69)+4,frame.y1,'fill="url(#ym-slab)"')}${P.rect({...R.drive,z0:65,z1:69.4},'fill="url(#ym-slab)"')}
  ${cover(px(69),frame.y0,px(77),frame.y1,`fill="${c.road}" stroke="${c.curb}" stroke-width="2.500"`)}
  <path d="M${f(line)} ${frame.y0+6}V${frame.y1}" stroke="#fff" stroke-width="2.500" stroke-dasharray="13 11" opacity=".9"/>
  <path d="M${f(px(69)+4)} ${548+strip84}h${f(px(77)-px(69)-8)}M${f(px(69)+4)} ${559+strip84}h${f(px(77)-px(69)-8)}M${f(px(69)+4)} ${570+strip84}h${f(px(77)-px(69)-8)}" stroke="#fff" stroke-width="6"/>
  ${bays()}`
}
// Cream walls with a wine-red corner, as it looks from our windows.
function school(winter){
  const x0=802,x1=frame.x1+8,y0=132,mid=374+strip84,y1=616+strip84,glass=winter?'#ffe08a':'#a9dcf0';let windows='';
  for(let y=y0+18;y<y1-20;y+=24)if(Math.abs(y-mid)>62)windows+=`<rect x="${x0+7}" y="${y}" width="9" height="13" rx="1.500"/><rect x="${x0+23}" y="${y}" width="9" height="13" rx="1.500"/>`;
  return `<g stroke="${ink}" stroke-width="3" stroke-linejoin="round">${cover(x0,y0,x1,y1,'fill="#f3dfb4"')}${cover(x0,mid-70,x1,mid+70,'fill="#b8505c"')}</g>
  <g fill="${glass}" stroke="${ink}" stroke-width="1">${windows}</g>
  <text transform="translate(${x0+29} ${mid}) rotate(-90)" text-anchor="middle" style="font-size:25px;fill:#fffdf4">Школа</text>`
}
function streetSide(c,winter){
  const P=street,{px,py,at,rect,put,outline}=P,L=along,S=across,Y=py(L.x0),X=px(S.z1);
  // The path round the end wall belongs to the yard, but one gets there from here.
  const strips=[...front.paving,{x0:site.x0-.2,x1:L.x1,z0:-21.2,z1:L.z0}].map(r=>rect(r)).join(''),rail=front.rail.find(r=>r.id==='street');
  const posts=[];for(let i=0;i<=8;i++)posts.push(rail.x0+(rail.x1-rail.x0)*i/8);
  return `<g clip-path="url(#ym-frame)">${cover(frame.x0,frame.y0,frame.x1,frame.y1,`fill="${c.lawn}"`)}
  ${rect({x0:rim,x1:lawn,z0:47.2,z1:66},'fill="url(#ym-clover)"')}
  ${beyond(c)}${road(c)}${hill(P,c,winter,-21.2)}
  <g fill="${c.curb}" stroke="${c.curb}" stroke-width="3">${strips}</g><g fill="url(#ym-tile)">${strips}</g>
  ${front.flowerbeds.map(b=>put('bed',b.x,b.z)).join('')}${greens(P,front.bushes,front.trees)}
  <g fill="none" stroke-linecap="round"><path d="M${at(rim,47.6)}L${at(rim,65.6)}M${at(lawn,52)}L${at(lawn,65.6)}" stroke="#e8b83c" stroke-width="3.500"/>
  <path d="M${at(rail.x0,66)}L${at(rail.x1,66)}" stroke="#2f8f5b" stroke-width="3.500"/>${posts.map(x=>`<circle cx="${f(px(66))}" cy="${f(py(x))}" r="3.200" fill="#2f8f5b"/>`).join('')}</g>
  ${parked()}
  <use xlink:href="#ym-bus" transform="translate(${f(px(75))} ${236+strip84})"/><use xlink:href="#ym-car" transform="translate(${f(px(71))} ${455+strip84}) rotate(180)" style="color:#f0c23c"/><use xlink:href="#ym-car" transform="translate(${f(px(75))} ${610+strip84})" style="color:#4aa3d8"/>
  ${school(winter)}
  ${put('water',water.x,water.z-1.9,.9)}
  ${roof(P,c)}
  ${cut(sections.long,(a,b,k)=>`<rect x="${f(px(a))}" y="${f(Y-strip)}" width="${f(px(b)-px(a))}" height="${strip}" fill="${k}"/>`)}
  ${cut(sections.short,(a,b,k)=>`<rect x="${f(X-strip)}" y="${f(py(b))}" width="${strip}" height="${f(py(a)-py(b))}" fill="${k}"/>`)}
  <path d="M${f(px(S.z0))} ${f(Y-strip)}H${f(X)}V${f(Y)}H${f(px(S.z0))}ZM${f(X-strip)} ${f(py(L.x1))}H${f(X)}V${f(Y)}h${-strip}Z" fill="#fff"/>
  <path d="M${at(L.x0,L.z0)}m0 ${-strip}H${f(X-strip)}V${f(py(S.x1))}" fill="none" stroke="${ink}" stroke-width="2" opacity=".5"/>
  <path d="${outline(footprint)}" fill="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/>
  ${front.backDoors.map(d=>`<use xlink:href="#ym-door" transform="translate(${at(d.x,d.z)})${d.side==='z'?' rotate(-90)':''}"/>`).join('')}
  <text x="${f(px(9))}" y="${f(py(-16)+16)}" text-anchor="middle" style="font-size:60px">${number('5')}</text>
  ${passage(P,-1)}${roundOurs(P,41.8,-1)}
  ${put('lime',front.lime.x-.7,front.lime.z+.2)}${put('shelter',front.shelter.x,front.shelter.z)}
  ${furniture(P,front.props.map(p=>p.kind==='stump'?{...p,x:p.x+1.6,z:p.z-.6}:p))}
  <use xlink:href="#ym-log" transform="translate(${at(-10.4,58.6)}) rotate(-66)"/></g>
  ${cover(frame.x0,frame.y0,frame.x1,frame.y1,`fill="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round"`)}`
}

// ---- Moving things: friends and errands
const icons={sniff:'nose',toilet:'bush',water:'drop',ball:'ball',tree:'spruce',pigeons:'bird'};
const iconOf=(t,season)=>t.id==='ball'&&season==='winter'?'snow':(t.icon||t.id)==='plop'&&season!=='winter'?'cones':icons[t.id]||icons[t.icon]||t.icon;
const tick=(x,y,k=1)=>`<g transform="translate(${f(x)} ${f(y)}) scale(${k})"><circle r="10.500" fill="#35ad62" stroke="#fffdf1" stroke-width="3"/><path d="m-5 0 4 4 6-8" fill="none" stroke="#fff" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round"/></g>`;
const round=(icon,x,y,r,fill,rim)=>`<g transform="translate(${f(x)} ${f(y)})"><circle r="${r+2.500}" fill="#fff8e6"/><circle r="${r}" fill="${fill}" stroke="${rim}" stroke-width="3"/>${see(icon,0,0,2*r-(icon==='lili'||icon==='girl'||icon==='winter'?3:8))}</g>`;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
function pets(girl,dog,{project}){
  const list=[{icon:'girl',at:project(girl),fill:'#ffe3b0',rim:'#b8703c'},{icon:'lili',at:project(dog),fill:'#93e5d8',rim:'#1e8679'}];
  const [a,b]=list.map(q=>q.at),dx=b.x-a.x,dy=b.y-a.y,d=Math.hypot(dx,dy),r=24;
  // Side by side on the leash they would hide each other's faces.
  const push=Math.max(0,(2*r+3-d)/2),ux=d>1?dx/d:1,uy=d>1?dy/d:0;
  return list.map((q,i)=>({...q,r,x:clamp(q.at.x+(i?1:-1)*ux*push,frame.x0+r,frame.x1-r),y:clamp(q.at.y+(i?1:-1)*uy*push,frame.y0+r,frame.y1-r)}))
}
// Winter goes where he likes, on the back of Lili too: he gets the free place
// nearest to his own, looking around in growing circles, first above it.
const winters={icon:'winter',r:24,fill:'#bfe3ff',rim:'#6761bd'};
export function placeCat(cat,us,{project}){
  const {r}={...winters,...cat.look},at=project(cat),x0=frame.x0+r,x1=frame.x1-r,y0=frame.y0+r,y1=frame.y1-r,p={...winters,...cat.look,at,x:clamp(at.x,x0,x1),y:clamp(at.y,y0,y1)};
  for(let d=0;d<200;d+=2)for(let i=0;i<24;i++){
    const x=p.x+d*Math.sin(i*Math.PI/12),y=p.y-d*Math.cos(i*Math.PI/12);
    if(x>=x0&&x<=x1&&y>=y0&&y<=y1&&us.every(q=>Math.hypot(q.x-x,q.y-y)>=q.r+r+3))return {...p,x,y}
  }
  return p
}
// Pins stand above their place and lean aside when it gets crowded.
function spread(pins,others,lift){
  pins.forEach((a,i)=>{a.x=a.foot.x+(i-2)*.7;a.y=a.foot.y-a.r-lift});
  for(let k=0;k<90;k++)for(const a of pins){
    a.x+=(a.foot.x-a.x)*.03;a.y+=(a.foot.y-a.r-lift-a.y)*.03;
    for(const b of [...pins,...others]){
      if(a===b)continue;
      const dx=a.x-b.x,dy=a.y-b.y,d=Math.hypot(dx,dy)||.01,gap=a.r+b.r+7-d;
      if(gap>0){a.x+=dx/d*gap*.55;a.y+=dy/d*gap*.55}
    }
    a.x=clamp(a.x,frame.x0+a.r+4,frame.x1-a.r);a.y=clamp(a.y,frame.y0+a.r+6,frame.y1-a.r)
  }
  return pins
}
export const placeFlags=(tasks,others,sheet=sheets.yard)=>spread(tasks.map(t=>({t,r:t.done?18:24,foot:sheet.project(t)})),others,15);
export const placeFriends=(friends,others,sheet=sheets.front)=>spread(friends.map(q=>({q,r:q.kind==='car'||q.kind==='hosts'?23:q.known?21:17,foot:sheet.project(q)})),others,9);
const pin=({r,foot,x,y},rim)=>{
  const dx=foot.x-x,dy=foot.y-y,d=Math.hypot(dx,dy)||1,nx=-dy/d*r*.55,ny=dx/d*r*.55;
  return `<path d="M${f(x+nx)} ${f(y+ny)}L${f(foot.x)} ${f(foot.y)}L${f(x-nx)} ${f(y-ny)}Z" fill="${rim}" stroke="#fff8e6" stroke-width="2.500" stroke-linejoin="round"/>`
};
const target=(what,i,label,x,y,r)=>`<g class="ym-target" data-${what}="${i}" role="button" tabindex="0" focusable="true" aria-label="${label}"><circle class="ym-area" cx="${f(x)}" cy="${f(y)}" r="${r}"/>`;
function flag(a,i,season){
  const {t,r,x,y}=a,rim=t.done?'#79a07f':'#c8571f';
  return target('task',i,t.name+(t.done?', сделано':''),x,y,36)+`
    <g pointer-events="none"${t.done?' opacity=".92"':''}>${pin(a,rim)}
    ${round(iconOf(t,season),x,y,r,t.done?'#e4f3dc':'#fff3a8',rim)}${t.done?tick(x+r*.75,y-r*.7,.85):''}</g></g>`
}
// A face for those we have met, a question for the others.
const symbol=icon=>/-icon$/.test(icon)||typeof document!=='undefined'&&document.getElementById(icon)?icon:icon+'-icon';
const strange='Кто это там?';
function neighbour(a,i){
  const {q,r,x,y}=a,rim=!q.known?'#8b8e9b':q.kind==='cat'?'#a565b8':'#3f86d8',size=2*r-6;
  return target('friend',i,q.known?q.name:strange,x,y,35)+`<g pointer-events="none">${pin(a,rim)}
    <g transform="translate(${f(x)} ${f(y)})"><circle r="${r+2.500}" fill="#fff8e6"/><circle r="${r}" fill="${q.known?q.kind==='cat'?'#f6e3fb':'#dcefff':'#dfe1e8'}" stroke="${rim}" stroke-width="3"/>${q.known?
      `<use href="#${symbol(q.icon)}" xlink:href="#${symbol(q.icon)}" x="${-size/2}" y="${-size/2}" width="${size}" height="${size}"/>`:'<text y="8.500" text-anchor="middle" style="font-size:25px;fill:#686b78">?</text>'}</g></g></g>`
}
const badge={car:['kadjar','#bfe6f5','#2f8fb0'],hosts:['grand-gran','#ffe0ea','#c2486f']};
// The family car: a badge like those of the friends, and its foot on the real place.
// And Grandma's face where the two wait for us: a finger on it leads right to them.
function ours(a){
  const {q,r,x,y}=a,rim=badge[q.kind][2],size=2*r-4;
  return target(q.kind,0,q.name,x,y,35)+`<g pointer-events="none">${pin(a,rim)}
    <g transform="translate(${f(x)} ${f(y)})"><circle r="${r+2.500}" fill="#fff8e6"/><circle r="${r}" fill="${badge[q.kind][1]}" stroke="${rim}" stroke-width="3"/><use href="#${badge[q.kind][0]}-icon" xlink:href="#${badge[q.kind][0]}-icon" x="${-size/2}" y="${-size/2}" width="${size}" height="${size}"/></g></g></g>`
}
// Captions step aside for faces, flags and for each other.
function captions({zones,project},busy){
  const taken=[],out=[];
  // The pickiest go first.
  zones.map((z,i)=>({z,i})).filter(q=>q.z.label).sort((a,b)=>a.z.labels.length-b.z.labels.length||a.i-b.i).forEach(({z,i:n})=>{
    const half=z.label.length*6.900+5;
    let best,least=Infinity;
    z.labels.forEach(([x,zz],i)=>{
      const q=project({x,z:zz}),p={x:clamp(q.x,frame.x0+half,frame.x1-4-half),y:q.y,half};let cost=i*2;
      for(const b of busy)cost+=Math.max(0,half+b.r-Math.abs(p.x-b.x))*Math.max(0,13+b.r-Math.abs(p.y-b.y));
      for(const b of taken)cost+=20*Math.max(0,half+b.half+3-Math.abs(p.x-b.x))*Math.max(0,28-Math.abs(p.y-b.y));
      if(cost<least){least=cost;best=p}
    });
    taken.push(best);
    out[n]=`<text class="ym-name" x="${f(best.x)}" y="${f(best.y+7.500)}" text-anchor="middle" pointer-events="none">${z.label}</text>`
  });
  return out
}
// Rows of the list lead to the same places as the flags: easier for a small
// finger, but silent for a screen reader, which already has the flags.
function legend(tasks,season,phone,id,home,car,cat,crew,hosts){
  const cells=[...tasks.map(t=>({t})),{},...car?[{own:{...car,kind:'car'}}]:[],...hosts?[{own:{...hosts,kind:'hosts'}}]:[]];
  return cells.map(({t,own},i)=>{
    // A phone gets two wide columns: the list is easier to hit than the flags.
    const x=phone?[66,474][i%2]:[62,330,600][i%3],y=strip84+(phone?704+Math.floor(i/2)*84:694+Math.floor(i/3)*68),r=phone?31:22,dy=phone?11:8,size=phone?31:21;
    const button=what=>`<g data-${what} style="cursor:pointer"><rect x="${x-(phone?46:32)}" y="${y-(phone?42:33)}" width="${phone?404:266}" height="${phone?84:66}" fill="transparent"/>`;
    if(own)return button(own.kind+'="0"')+round(badge[own.kind][0],x,y,r,badge[own.kind][1],badge[own.kind][2])+`<text x="${x+r*1.5}" y="${y+dy}" style="font-size:${size}px;letter-spacing:-.3px">${own.name}</text></g>`;
    // Three of us stand a little closer.
    const step=cat?1.6:1.9;
    if(!t&&crew){const n=crew.length,s=n>3?1.35:1.6;return button(`sheet="${home}"`)+crew.map((q,k)=>{const l=Object.assign({},winters,faces4[q.hero]);return round(l.icon,x+r*s*k,y,r,l.fill,l.rim)}).join('')+`<text x="${f(x+r*(s*(n-1)+1.4))}" y="${y+dy}" style="font-size:${phone?29:21}px">Мы здесь</text></g>`}
    if(!t)return button(`sheet="${home}"`)+round('girl',x+1,y,r,'#ffe3b0','#b8703c')+round('lili',x+r*step,y,r,'#93e5d8','#1e8679')+(cat?round(winters.icon,x+r*2*step,y,r,winters.fill,winters.rim):'')+`<text x="${f(x+r*(cat?4.6:3.4))}" y="${y+dy}" style="font-size:${phone?31:23}px">${home===id?'Мы здесь':sheets[home].there}</text></g>`;
    // A little gate marks the errands behind the house.
    const away=sheetOf(t)!==id&&!t.done;
    return button(`task="${i}"`)+round(iconOf(t,season),x,y,r,t.done?'#e4f3dc':'#fff3a8',t.done?'#79a07f':'#c8571f')+(t.done?tick(x+r*.77,y-r*.68,phone?1.1:.8):'')+
      (away?`<use xlink:href="#ym-gate" transform="translate(${f(x+r*.8)} ${f(y+r*.55)}) scale(${phone?.62:.46})"/>`:'')+
      `<text x="${x+r*1.5}" y="${y+dy}" style="font-size:${size}px;letter-spacing:-.3px${t.done?';fill:#3f6b47':''}">${t.name}</text></g>`
  }).join('')
}
// Two big tabs with the passage between them. The passage belongs to the tab
// one can press, so a finger has twice the room.
function switcher(id,home,tasks,phone){
  const {x,y,h,w,gate,k}=phone?{x:38,y:104,h:98,w:[202,350],gate:98,k:1.34}:{x:350,y:20,h:74,w:[132,226],gate:68,k:1};
  const parts=['yard','front'].map((name,i)=>{
    const on=name===id,x0=i?x+w[0]+gate:x,mid=y+h/2,wait=tasks.filter(t=>!t.done&&sheetOf(t)===name).length,r=22*k;
    const face=name===home?round('girl',x0+34*k,mid,19*k,'#ffe3b0','#b8703c'):
      `<use xlink:href="#ym-${i?'car':'fir'}" transform="translate(${f(x0+34*k)} ${f(mid)}) scale(${f(k*(i?.95:.62)*10)/10})${i?' rotate(90)':''}" style="color:#4aa3d8"/>`;
    return `<g class="ym-target ym-tab" data-sheet="${name}" role="tab" aria-selected="${on}" tabindex="0" focusable="true" aria-label="${sheets[name].name}${name===home?', мы здесь':''}${wait?', дел: '+wait:''}">
      ${on?'':`<path d="M${x+w[0]-6} ${y}h${gate+12}v${h}h${-gate-12}Z" fill="transparent"/><path d="M${x0+r} ${y+h+5}h${w[i]-2*r}a${r} ${r} 0 0 0 ${r} ${-r}v-14h${-w[i]}v14a${r} ${r} 0 0 0 ${r} ${r}Z" fill="#b9782f"/>`}
      <rect x="${x0}" y="${y}" width="${w[i]}" height="${h}" rx="${r}" fill="${on?'#c5f1e2':'#ffd55e'}" stroke="${on?'#1a9c8e':'#a4603d'}" stroke-width="3"/>
      <g pointer-events="none">${face}<text x="${f(x0+61*k)}" y="${f(mid+8*k)}" style="font-size:${f(22.5*k)}px${on?';fill:#11645d':''}">${sheets[name].name}</text>
      ${wait&&!on?`<circle cx="${f(x0+w[i]-15*k)}" cy="${f(y+9*k)}" r="${f(13*k)}" fill="#ff7a3d" stroke="#fff8e6" stroke-width="3"/><text x="${f(x0+w[i]-15*k)}" y="${f(y+15.500*k)}" text-anchor="middle" style="font-size:${f(18*k)}px;fill:#fff">${wait}</text>`:''}</g></g>`
  });
  if(id==='front')parts.reverse();
  const cx=x+w[0]+gate/2,cy=y+h/2;
  return `<g role="tablist" aria-label="Сторона дома">${parts.join('')}</g>
    <g pointer-events="none" aria-hidden="true"><use xlink:href="#ym-gate" transform="translate(${f(cx)} ${f(cy+2*k)}) scale(${f(k*12)/10})"/><use xlink:href="#ym-arrow" transform="translate(${f(cx)} ${f(cy+9*k)})${id==='front'?' rotate(180)':''} scale(${f(k*8.5)/10})"/></g>`
}

// `cat` is Winter when he is out, {x,z}, or null while he sits in his window.
// With several players `crew` lists everybody, the player of this screen first.
const faces4={girl:{icon:'girl',fill:'#ffe3b0',rim:'#b8703c'},dog:{icon:'lili',fill:'#93e5d8',rim:'#1e8679'},cat:{},red:{icon:'ryzhik',fill:'#ffe0b8',rim:'#c8571f'}};
export function showYardMap(holder,{girl,dog,crew=null,cat=null,season='summer',tasks=[],friends=[],car=null,hosts=null,onSelect}){
  const winter=season==='winter',c=looks[winter?'winter':'summer'],me=crew?crew[0]:girl,home=sheetOf(me);
  const all=tasks.length>0&&tasks.every(t=>t.done);
  // Cats keep to themselves until we have met.
  const known=(friends||[]).filter(q=>q.known||q.kind!=='cat');
  const phone=typeof innerWidth!=='undefined'&&Math.min(innerWidth,innerHeight)<580,down=phone?112:0;
  const rows=Math.ceil((tasks.length+1+(car?1:0)+(hosts?1:0))/(phone?2:3)),tall=strip84+(phone?down+674+84*rows:689+68*rows);
  function open(id,turned){
    const sheet=sheets[id],{zones}=sheet,on=list=>list.filter(q=>sheetOf(q)===id);
    const us=id===home&&!crew?pets(girl,dog,sheet):[];
    if(crew)for(const q of crew){if(sheetOf(q)===id)us.push(placeCat({x:q.x,z:q.z,look:faces4[q.hero]},us,sheet))}
    else if(cat&&sheetOf(cat)===id)us.push(placeCat(cat,us,sheet));
    const faces=placeFriends(on([...known,...car?[{...car,kind:'car',known:true}]:[],...hosts?[{...hosts,kind:'hosts',known:true}]:[]]),us,sheet),flags=placeFlags(on(tasks),[...us,...faces],sheet);
    const names=captions(sheet,[...us,...flags,...faces,...[...flags,...faces].map(q=>({...q.foot,r:4}))]);
    const here=id===home&&zones.filter(z=>inside(z,me))[0];
    holder.innerHTML=`<svg class="yard-map" xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 880 ${tall}"
    style="width:100%;height:auto;display:block" role="group" aria-label="Куда гуляем? Выбери место">
    ${defs(c,winter)}
    <g aria-hidden="true" pointer-events="none">
      <rect width="880" height="${tall}" rx="32" fill="#fff3d5"/>
      <text x="55" y="57" class="ym-title">Куда гуляем?</text>
      <text x="56" y="90" class="ym-hint"${all&&!phone?' style="font-size:21px"':''}>${all?'Всё успели, можно домой!':'Нажми на место'}</text>
    </g>
    ${switcher(id,home,tasks,phone)}
    <g${down?` transform="translate(0 ${down})"`:''}><g${turned?` class="ym-turn" style="--from:${id==='front'?40:-40}px"`:''}>
    <g aria-hidden="true" pointer-events="none">${id==='front'?streetSide(c,winter):yardSide(c,winter)}</g>
    ${id==='front'?`<g class="ym-target" data-sheet="yard" aria-hidden="true"><path class="ym-area" d="${street.outline(area(wall.x1,top,-21.2,edge))}"/>
      <g pointer-events="none" transform="translate(178 ${226+strip84})"><rect x="-86" y="-27" width="172" height="60" rx="24" fill="#b9782f"/><rect x="-86" y="-31" width="172" height="58" rx="24" fill="#ffd55e" stroke="#a4603d" stroke-width="3"/><use xlink:href="#ym-arrow" transform="translate(-54 -2) rotate(180)"/><text x="-28" y="7" style="font-size:25px">Во двор</text></g></g>`:''}
    ${zones.map((z,i)=>`<g class="ym-target" data-zone="${i}" role="button" tabindex="0" focusable="true" aria-label="${z.name}${z===here?', мы здесь':''}">
      <path class="ym-area" d="${(id==='front'?street:back).outline(z.shape)}"/>${names[i]||''}</g>`).join('')}
    ${faces.map(q=>badge[q.q.kind]?ours(q):neighbour(q,friends.indexOf(q.q))).join('')}
    ${flags.map(q=>flag(q,tasks.indexOf(q.t),season)).join('')}
    <g pointer-events="none" aria-hidden="true">${us.map(q=>round(q.icon,q.x,q.y,q.r,q.fill,q.rim)).join('')}</g></g>
    <g aria-hidden="true">${legend(tasks,season,phone,id,home,car,!!cat&&sheetOf(cat)===home,crew&&crew.filter(q=>sheetOf(q)===home),hosts)}</g></g>
  </svg>`;
    const each=(what,choose)=>holder.querySelectorAll('[data-'+what+']').forEach(el=>listen(el,byKey=>choose(el.getAttribute('data-'+what),byKey)));
    each('zone',i=>onSelect(standAt(zones[i].to),zones[i].name));
    each('task',i=>{const t=tasks[i];onSelect(standAt(t),(zoneAt(t.x,t.z)||t).name)});
    each('friend',i=>onSelect(standAt(friends[i]),friends[i].known?friends[i].name:strange,friends[i].id));
    each('car',()=>onSelect(standAt(car),car.name,'kadjar'));
    each('hosts',()=>onSelect(standAt(hosts),hosts.name,'hosts'));
    each('sheet',(to,byKey)=>{
      if(to===id)return;
      open(to,true);
      // The pressed tab is gone with the old picture; the keyboard goes on from its twin.
      const twin=byKey&&holder.querySelector&&holder.querySelector('[role="tab"][data-sheet="'+to+'"]');
      if(twin)twin.focus()
    })
  }
  open(home)
}
function listen(target,choose){
  target.addEventListener('click',e=>{e.stopPropagation();choose(false)});
  target.addEventListener('keydown',e=>{
    if(e.key!=='Enter'&&e.key!==' '&&e.key!=='Spacebar')return;
    e.preventDefault();e.stopPropagation();
    if(!e.repeat)choose(true)
  })
}
const yardSide=(c,winter)=>`${ground(c)}
      <path d="${outline([[ridge,site.z0],[ridge,across.z1],[across.x1-1,across.z1],[across.x1-1,edge],[side,edge],[side,site.z0]])}" fill="${c.lawn}"/>${hill(back,c,winter,site.z0)}
      ${greens(back,bushes.filter(b=>b.x>side-1.500),[])}
      <path d="${outline([[ridge,site.z0],[ridge,across.z1],[across.x1-1,across.z1],[across.x1-1,edge],[site.x0,edge],[site.x0,site.z0]])}" fill="none" stroke="${ink}" stroke-width="6" stroke-linejoin="round"/>
      ${building(c)}${roundOurs(back,38.2,1)}${plants()}${furniture(back,props)}${booth(c)}
      ${winter?see('spruce',px(spruce.z),py(spruce.x)-10,86):put('fir',spruce.x,spruce.z)}
      ${put('water',water.x,water.z-1.35)}`;
// Even-odd rule, good enough for shapes with straight sides.
function inside(z,p){
  let odd=false;
  z.shape.forEach(([ax,az],i)=>{
    const [bx,bz]=z.shape[(i+1)%z.shape.length];
    if(az>p.z!==bz>p.z&&p.x<ax+(bx-ax)*(p.z-az)/(bz-az))odd=!odd
  });
  return odd
}
