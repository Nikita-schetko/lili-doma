// The calendar with doors: which of the later games are open, and on which day the rest opens by itself, without a release.
// A shut game is a grey card with its day (play-ui.js) and lies in a gift on the first screen (gifts.js); no button of it
// comes up, no medal of it is shown. Whatever was there before (the hunt, a snowball) is never shut.
// The place of a game in the lists goes over the network, so a shut one keeps it: see `shut` in yard/games.js, home/games.js.
export const doors={yard:['bike','sleigh','worm','snow','hunt'],flat:['lessons','hall','pancakes','den','spa','paint']};
// What opens on which day, by the names of the lists. A game that is neither here nor in `doors` is shut and has no day.
export const days=[
  {day:'2026-12-27',name:'Площадка',yard:['gym','spin','swing','cats'],flat:['blocks']},
  {day:'2026-12-28',name:'Снег',yard:['battle','climb','slip'],flat:['shelf']},
  {day:'2026-12-29',name:'Музыка',yard:['bells','statue'],flat:['speaker','tunes','strings']},
  {day:'2026-12-30',name:'Прятки',yard:['seek','marks','wash','kids'],flat:['tag','hide']},
  {day:'2026-12-31',name:'Праздник',yard:['hoop','potato','sums'],flat:['bunk','cinema']}
];
// The cards of these games, to be drawn while the game itself is still shut: [title,picture]. calendar.mjs compares them
// with the real ones. `wash` has none, it comes along with `marks`.
const cards={
  yard:{battle:[['Снежный бой','battle-snow']],swing:[['Качели','swing-ride']],spin:[['Карусель','spin-ride']],climb:[['Лесенка','climb-across']],gym:[['Тренажёр','gym-ride']],
    seek:[['Прятки','seek-game']],marks:[['Чей двор?','marks']],kids:[['Салки','kids-tag']],hoop:[['Баскетбол','hoop']],bells:[['Домофоны','bells-ring']],slip:[['С горки на попе','slip']],
    sums:[['Бегом к ответу!','sums']],statue:[['Тише едешь','statue']],potato:[['Горячая картошка','potato']],cats:[['Сосиски!','cats-sausage']]},
  flat:{bunk:[['Верхняя кроватка','bunk']],blocks:[['Башня','blocks-tower'],['Заводной робот','blocks-robot']],tunes:[['Ксилофон','tunes']],speaker:[['Музыка','speaker'],['Танцы','speaker-dance']],
    shelf:[['Плюх с полки!','shelf']],cinema:[['Кино на стене','cinema']],tag:[['Догонялки','tag-game']],hide:[['Прятки дома','hide-game']],strings:[['Гитара','strings']]}
};
const summer={battle:[['Водяной бой','battle-water']],slip:[]};
// Old furniture of the yard that these games draw: it stands there also while they are shut.
const stands=['swing','spin','gym','hoop'];
// `all`: a debug build, so that one can play and check everything. `?calendar` shows it as it is outside, `?calendar=28`
// as it will be on that day.
export const calendar={all:false};

// ---- Which day it is. The clock of the site is the right one, a tablet may believe anything; the hour is that of the
// place where one plays. The day stays the same as long as the page is open, or half of a game would be there: stale()
// says that the next door could be opened by a new page, and the first screen does that by itself.
let shift=0,fixed='';
const two=n=>(n<10?'0':'')+n,date=ms=>{const d=new Date(ms);return d.getFullYear()+'-'+two(d.getMonth()+1)+'-'+two(d.getDate())};
export const setClock=ms=>{if(ms>0)shift=ms-Date.now()};
// A day that was asked for goes on from its noon, or the page would think all the time that it is old.
export function begin(day){if(day){const [y,m,d]=day.split('-');setClock(new Date(+y,m-1,+d,12).getTime())}fixed=day||date(Date.now()+shift)}
export const today=()=>fixed||date(Date.now()+shift);
export const reached=day=>calendar.all||today()>=day;
export const stale=(now=Date.now())=>!calendar.all&&!!fixed&&days.some(d=>d.day>fixed&&date(now+shift)>=d.day);
// Then a new page, but only when the site answers: a tablet that has just woken up has no network yet, and the browser would
// put a page of its own in place of the game. The answer also says which day it really is, whatever the tablet believes:
// /api/home is made anew for everybody (middleware.js), the page itself may come out of a store. A computer at home has only the page.
let asking=false;
export function renew(free=()=>true,fail=()=>{}){
  if(asking||!stale()||!free())return;asking=true;const no=()=>{asking=false;fail()};
  const site=location.protocol==='https:';fetch(site?'/api/home':location.pathname,{credentials:'same-origin',cache:'no-store'}).then(r=>{if(site)setClock(Date.parse(r.headers.get('date')));if(r.ok&&stale()&&free())location.reload();else no()}).catch(no)
}
const number=day=>{const [y,m,d]=day.split('-');return Date.UTC(+y,m-1,+d)/864e5};
export const nights=day=>Math.max(0,number(day)-number(today()));
const months=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
export const when=day=>nights(day)===1?'завтра':+day.slice(8)+' '+months[day.slice(5,7)-1];
// A child counts how often it still goes to bed.
export function sleeps(day){const n=nights(day),k=n%10,t=n%100;return n===1?'Поспи одну ночку!':'Осталось поспать '+n+' '+(k>1&&k<5&&(t<12||t>14)?'раза':'раз')+'!'}

const dayOf=(place,name)=>{const d=days.find(d=>d[place].indexOf(name)>=0);return d?d.day:''};
export function shutters(place,rules){
  const names=rules.map(r=>r[0]),shut=n=>{if(calendar.all||names.indexOf(n)<0||doors[place].indexOf(n)>=0)return false;const d=dayOf(place,n);return !d||!reached(d)};
  return {shut,drawn:n=>!shut(n)||stands.indexOf(n)>=0,
    // A medal begins with the name of its game.
    medal(m){const of=names.filter(n=>m.id.indexOf(n)===0).sort((a,b)=>b.length-a.length)[0];return !of||!shut(of)}}
}
// The cards of one game, of a whole day.
export const cardsOf=(place,name,season='winter')=>((season==='summer'&&summer[name]||cards[place][name])||[]).map(c=>({place,game:name,title:c[0],icon:c[1]}));
export const inside=(d,season)=>['yard','flat'].reduce((l,place)=>d[place].reduce((l,n)=>l.concat(cardsOf(place,n,season)),l),[]);
// What of this place is still shut, the next ones first: grey cards for the window «Во что поиграем?».
export const waiting=(place,season)=>calendar.all?[]:days.filter(d=>!reached(d.day)).reduce((l,d)=>d[place].reduce((l,n)=>l.concat(cardsOf(place,n,season).map(c=>Object.assign(c,{day:d.day,when:when(d.day)}))),l),[]);
// What stands there although its game is shut: 'завтра', '28 декабря', or ''.
export const signOf=(place,name,day)=>{const d=dayOf(place,name);return d&&!reached(d)?day?d:when(d):''};

// ---- What this child has done with it, in this browser: the gifts unwrapped, and the cards of new games already tapped.
const key='lili.3d.gifts';
export function giftBook({read=()=>{try{return JSON.parse(localStorage.getItem(key))}catch(e){return null}},write=v=>{try{localStorage.setItem(key,JSON.stringify(v))}catch(e){}}}={}){
  const words=l=>Array.isArray(l)?l.filter(q=>typeof q==='string'&&q.length<40).slice(0,99):[],got=read()||{},open=words(got.open),seen=words(got.seen),save=()=>write({open,seen,looked});
  let some={},looked=typeof got.looked==='string'?got.looked:'';
  const latest=()=>{const l=days.filter(d=>reached(d.day));return l.length?l[l.length-1]:null};
  const fresh=(place,name)=>{const d=latest();return !calendar.all&&!!d&&d[place].indexOf(name)>=0&&number(today())-number(d.day)<2&&seen.indexOf(place+':'+name)<0};
  return {
    opened:day=>open.indexOf(day)>=0,unwrap(day){if(open.indexOf(day)<0){open.push(day);save()}},
    // Gifts that may be unwrapped and are not yet, the oldest first.
    ready:()=>calendar.all?[]:days.filter(d=>reached(d.day)&&open.indexOf(d.day)<0),
    // On the site the page begins with «Кто играет?», and that lies over the gifts. Not the first time on a day of the
    // calendar, and as long as a gift waits, until three days after the last: then the first screen comes first.
    first(){const day=today(),once=looked!==day&&day<=days[days.length-1].day;if(calendar.all)return false;if(once){looked=day;save()}return once||this.ready().length>0&&number(day)-number(days[days.length-1].day)<3},
    // «Новое!» is what the last door has opened, for two days, until it has been tapped.
    fresh,
    // Is there any such card in this place? Asked in every frame. What has a card in winter only does not count.
    news(place){if(some[place]===undefined){const d=latest();some[place]=!!d&&d[place].some(n=>cardsOf(place,n,'summer').length>0&&fresh(place,n))}return some[place]},
    tried(place,name){if(dayOf(place,name)&&seen.indexOf(place+':'+name)<0){seen.push(place+':'+name);some={};save()}}
  }
}
