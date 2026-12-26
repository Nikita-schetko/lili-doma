# Игры в квартире: общее гнездо

Дома появились круглая кнопка «Во что поиграем?» (клавиша G) и жёлтая кнопка (X или Enter), как во дворе. В окне карточки игр и медальки, «Шалости» и «Гулять во дворе». Работает и вчетвером дома, и когда Лили дома одна.

**Файлы.** `src/home/games.js` — правила гнезда, без страницы. `src/home/play.js` — страница: кнопки, окно, камера, свет. `rules.js` и `shows.js` — списки: место в списке идёт по сети, новое в конец. Игра — это `ИМЯ.js` (правила) и `ИМЯ-parts.js` (модели, картинки, звуки). `main.js` и `stage.js` трогать не нужно.

**Договор тот же, что во дворе** (шапка `src/yard/games.js`): `offers prompt has busy tick jump voice tap things view release hear greet round menu gauge fit keepsOff lumps hold`, `emit`, `tell`, медальки. **Чем дом отличается:**

| Что | Дома |
| --- | --- |
| `make({w,…})` | `w` вместо `walk`. Нет `walk.girl/dog/cat`: бери `w.body('girl')`. **Кого нет дома, у того `null`**: сначала `w.here(h)`. Лили одна (`s.mode` `free`/`play`) — нет никого, раунд ответит «Нужны друзья!» |
| Тело | `{x,y,z,heading,speed,pace,floor,air,v,fun,quiet,tilt,bank,tumble,sink}`, писать можно всё, и своему герою тоже. Координаты квартиры, пол .018, высоты земли нет |
| Чьё тело | `w.away(b)` — ведёт другой игрок, не трогай. `w.alone(b)` — свободный друг, веду я. `w.other(b)` — он в тайнике, в шалости, в дверях, в ванной. Перед тем как взять друга: `w.alone(b)&&!taken(b)`. Шаги из `kit` сами молчат, если тело не твоё |
| `offers` | Считается только в той комнате, где я (или ближе .9 м). Сквозь стену: `far:true`. Сцена: `scene:function*(k){…}`, `soft:true` — толчок стика её обрывает |
| Чья кнопка | Игр в квартире много, кнопка одна. Правило в `action()`: ближе `at` плюс `bias`; из двух рядом та, на которую герой смотрит (`look:{x,z}` — где сама вещь, если встают сбоку); стоит восемь секунд и не жмёт — следующая, по кругу; шаг в сторону или нажатие — всё сначала. По дороге к выбранной в окне игре кнопка молчит. То, что в руках, и раунды имеют `bias` −9 и ниже: их это не касается |
| `prompt()` | Спрашивают и во время сцены, и пока `busy()`. Другого на кнопке тогда нет |
| Сцены | `w.play(scene,{with:['dog'],soft,name})` мой герой, `w.aide.start(scene,'dog')` свободный друг, у каждого друга своя. Уборка — в `finally` |
| Дойти | `w.send(точка,then)` — мой бежит сам, стик отменяет. `kit.go(b,точка,скорость,dt)`, `yield* k.bring(b,точка,скорость,близко,предел)` — любое моё тело |
| `extras(b)` | Что ещё можно сделать с вещью: до двух маленьких кнопок над жёлтой, `{id,label,icon,tap}`. Пример: «Другая песня», «Поставь тут!» |
| `has(b)` моего героя | Стик, тап, тайники, игрушки и шалости его не трогают, к полу не тянет. `y` ставишь сам каждый `tick`. В `release()` верни туда, где можно стоять (`nav.valid(x,z,.252)`), `y=floor=.018`. Тап по полу — это тоже `release()` |
| `speed()`, `steer(a,f,dt)` | Множитель шага моего героя; `true` — стик забирает игра, герой стоит. В `tick(dt,push,input)` есть `input.x,z` (куда в квартире) и `input.a,f` (сам стик) |
| `view()` | `{x,y,z,tx,ty,tz,fov}` — своя камера, въезд `time` .6 с, `follow` 5, `cut:true` сразу. Или двое лицом к лицу, как в `antics.js`: `{x,z,id,tall}`, `x,z` — друг. Стен не проверяет никто: проверь сам |
| `tick` | 1–5 раз за кадр. Пока у меня пауза, а дома есть игроки, он идёт с пустым стиком |
| `make` | Зовут заново на каждый приход домой и на смену героя: что переживает, кладут в `keep`. `parts` делаются один раз, `clear()` — при каждом уходе, потом `update` молчит |
| `wish()` | Облачка дома нет |
| `gone(h)` | Только дома: героя больше никто не ведёт (вышел, сменил героя, пропала связь), прощального `tell` может не быть. Сними его с пуфика |
| `up(t)` у `hold` | Придёт и тогда, когда игра за это время кончилась: проверь |

**`parts({season,lightDevice,reduced,models,scene,world,rooms,decor,loose,find,tools})`** → `{root,update(dt,t,игра,w,camera),event(что,d,tools),clear(),dispose()}`. `models.cat` может быть `null`: их делают, когда кто-то пришёл. `tools`: `play(звук,место,громкость) burst hearts say flash own loud woof meow medal dim shadows`.
**Темнота.** `tools.dim(k,{seconds:.8,windows,lamps})`, k 0…1. `windows:true`, `lamps:true` — они остаются яркими. Своё светится, если материал `transparent:true` и `renderOrder=62`.
**Мебель вклеена в комнату одним мешем.** Подвинуть кусок: `const m=loose('playroom',[x0,y0,z0],[x1,y1,z1])` — матрица для всего, что лежит в этой коробке (координаты комнаты: `decor(id)`), меняй её в `update`, верни `m.identity()`. Коробок восемь на комнату вместе с тайниками, в гостиной свободны две или меньше: зови `loose` в `make`, а не на ходу. Больше кусков — сделай свою копию, а старый кусок сожми в ноль. Коллайдеры не двигаются, круглое на полу — `lumps()`. Тень на полу стоит: `tools.shadows()` один раз после перестановки. Группа с именем: `find(комната,имя)`.
**Главный за друзей** — `crew.owner`: Лили без игрока ведёт кот, если он дома, а не первый по списку. Спрашивай `w.alone`/`r.mine`, а не свой номер.

**Пример целиком**: пуфик в гостиной, на нём прыгают, кнопку держат.

```js
// puff.js
import {plain} from '../yard/antics.js';
export const puffMedals=[{id:'puff',name:'Попрыгун',hint:'Прыгни выше всех на пуфике!',icon:'puff'}];
const at={x:-1.2,z:-2.2},order=['girl','dog','cat','red'];
export function makePuff({w,emit,tell,heroOf}){
  const on={},me=()=>w.me(),mine=()=>on[me()];                     // on[герой]={t,h}: одинаково на всех экранах
  function off(h){if(!on[h])return;delete on[h];const b=w.body(h);if(b&&!w.away(b)){b.x=at.x+.75;b.z=at.z;b.y=b.floor=.018;b.fun=null}}
  return {on,has:b=>!!on[heroOf(b)],busy:()=>!!mine(),
    offers:()=>on.girl||on.dog||on.cat||on.red?[]:[{id:'puff-on',label:'Прыгать!',icon:'puff',at,range:1.2,bias:0,soft:true,
      scene:function*(k){yield* k.bring(w.lead(),{x:at.x+.75,z:at.z},2.2);yield* k.look(w.lead(),at);on[me()]={t:0,h:.1};tell(1,order.indexOf(me()))}}],
    prompt:()=>mine()?{id:'puff-up',label:'Держи!',icon:'puff',at,hold:{up(t){const q=mine();if(!q)return;q.h=Math.min(.6,.1+.5*t);q.t=0;emit('boing',{x:at.x,z:at.z});
      tell(2,order.indexOf(me()),q.h);if(t>.8&&t<1.2)emit('medal',{id:'puff'})}}}:null,
    gauge:()=>mine()&&w.hold.on?{value:w.hold.t/2,from:.4,to:.6,icon:'puff'}:null,
    tick(dt){for(const h in on){const b=w.body(h),q=on[h];if(!b){delete on[h];continue}q.t+=dt;
      b.fun=Object.assign({},plain,{k:1,wide:1});                  // позу ставит каждый экран сам, и чужому тоже
      if(!w.away(b)){b.x=at.x;b.z=at.z;b.y=.34+q.h*Math.abs(Math.sin(q.t*4));b.air=false}}},   // тело двигает только хозяин
    jump(){if(!mine())return false;tell(3,order.indexOf(me()));off(me());return true},
    release(){if(mine()){tell(3,order.indexOf(me()));off(me())}},
    gone:off,                                                      // его игрок ушёл, может быть, молча
    greet(){if(mine())tell(1,order.indexOf(me()))},                 // пришёл новый: пусть знает
    hear(from,n,i,h){const q=order[i];if(n===1)on[q]=on[q]||{t:0,h:.1};else if(n===2&&on[q])on[q]={t:0,h};else if(n===3){const b=w.body(q);if(b)b.fun=null;delete on[q]}},
    view:()=>mine()?{x:.7,y:1.3,z:-1,tx:at.x,ty:.85,tz:at.z,fov:60}:null,
    lumps:()=>[{x:at.x,z:at.z,r:.34}],menu:()=>[{id:'puff',title:'Пуфик',icon:'puff',at:{x:at.x+.75,z:at.z}}]}
}
// puff-parts.js
import {group,cyl,bake} from '../kit.js';
export const puffIcons='<symbol id="puff-icon" viewBox="0 0 64 64"><ellipse cx="32" cy="40" rx="24" ry="14" fill="#ff9dc2" stroke="#5f3a30" stroke-width="3"/></symbol>';
export const puffGaps={},puffRecipes=()=>({});
export function puffParts({scene}){
  const root=group(scene,-1.2,0,-2.2);cyl(root,0xff9dc2,0,.16,0,.34,.36,.32,20);bake(root).castShadow=false;
  return {root,update(dt,t,g){root.scale.y=g&&Object.keys(g.on).length?1-.12*Math.abs(Math.cos(t*4)):1},event(what,d,q){if(what==='boing')q.play('boing',d,1)}}
}
```

**Проверка.** `node tests/home-games.mjs` (четыре квартиры, медленная почта, `SEED=5`), `BASE=http://127.0.0.1:4175/ node tests/home-games.cjs` (сборка debug; `PART=alone|two`, `SHOTS=/папка`). Свою игру до списка можно вставить на лету: `liliTest.games.plug('имя',make,parts)`, у всех игроков одинаково. Внутри: `liliTest.games.rules.find('имя')`, `.w`, `.rounds`.
