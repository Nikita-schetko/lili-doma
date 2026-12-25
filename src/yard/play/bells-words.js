// Who lives behind the door phones and what they answer. All of them are invented. Words only: Node reads
// them as well, the faces are in bells-faces.js, the voices in bells-voice.js.
// The place in `answers` and in `people` goes over the network and into the memory of this browser: new
// ones go to the end.
// `pitch`, `rate`: for the voice of the device. `base`: Hertz of the mumbling voice, `sing`: how far it goes up and down.
export const people=[
  {id:'granny',name:'Бабушка ждёт пиццу',pitch:1.35,rate:.98,base:250,sing:4},
  {id:'parrot',name:'Попугай',pitch:1.9,rate:1.25,base:420,sing:7},
  {id:'drill',name:'Дядя с дрелью',pitch:.55,rate:1.05,base:125,sing:3},
  {id:'baby',name:'Малыш Угу',pitch:1.95,rate:.85,base:390,sing:5},
  {id:'robot',name:'Робот-пылесос',pitch:.75,rate:.92,base:200,sing:0},
  {id:'opera',name:'Оперный певец',pitch:.8,rate:.75,base:175,sing:12},
  {id:'puss',name:'Кот вместо хозяина',pitch:1.55,rate:.95,base:300,sing:6},
  {id:'sleepy',name:'Соня из пятой',pitch:.7,rate:.7,base:135,sing:2},
  {id:'who',name:'Дядя Ктотам',pitch:1.05,rate:1.2,base:180,sing:6},
  {id:'bath',name:'Капитан ванны',pitch:1.15,rate:1.1,base:215,sing:4},
  {id:'grump',name:'Дедушка Усы',pitch:.5,rate:.98,base:110,sing:4},
  {id:'alien',name:'Марсианин',pitch:1.75,rate:1.1,base:340,sing:9},
  {id:'cook',name:'Повар',pitch:1.05,rate:1.18,base:190,sing:6},
  {id:'ghost',name:'Стеснительное привидение',pitch:1.25,rate:.82,base:270,sing:8},
  {id:'machine',name:'Автоответчик',pitch:1.15,rate:1,base:235,sing:1}
];
const who=id=>people.findIndex(p=>p.id===id);
// [who, what, what comes of it, a number of rings]. What comes of it: `sock cookie duck bolt confetti`: the
// window opens and it flies down; `crack`: the door opens a crack; `ask`: one may answer, see `replies`;
// `hide`: somebody looks out of the window, quick, hide!
export const answers=[
  ['granny','Пицца приехала? Нет? А чего звоните голодной бабушке?'],
  ['granny','Алло, пицца? Мне с вареньем и без корочки!'],
  ['granny','Я уже вилку держу! Где пицца?','crack'],
  ['granny','Вы не пицца? Жалко. Тогда вот вам печенье!','cookie'],
  ['parrot','Хозяина нет! Хозяин — я! Где мои семечки?'],
  ['parrot','Кто там? Кто там? Ой, это же я спрашиваю!'],
  ['parrot','Дзынь-дзынь! Это я звоню! А вы кто?'],
  ['parrot','Скажи словечко, а я повторю!','ask'],
  ['drill','Др-р-р! Что? Не слышу! Др-р-р!'],
  ['drill','Вешаю полочку. Третий день. Она не хочет!'],
  ['drill','Ой! Это была стенка соседа. Здравствуй, сосед!'],
  ['drill','Полочка висит! А винтик лишний. Ловите!','bolt'],
  ['baby','Угу.'],
  ['baby','Угу? Угу! Угу-у-у!'],
  ['baby','Угу. Ням-ням. Угу!','cookie'],
  ['baby','Агу! Ой… Угу.','crack'],
  ['robot','Вж-ж-ж. Я съел носок. Он невкусный. Забирайте!','sock'],
  ['robot','Крошек нет. Пыли нет. Кота пропылесосил. Он мурчал.'],
  ['robot','Застрял под диваном. Передайте маме. Вж-ж.'],
  ['robot','Пип! Назовите пароль!','ask'],
  ['opera','Кто-о-о та-а-ам? Это я-а-а вас спра-а-шиваю!','',2],
  ['opera','До, ре, ми, фа, со-о-оль! Нет, соль на кухне!'],
  ['opera','Я пою-у-у в душе-е-е! И мыло уплыло-о-о!'],
  ['opera','Ла-ла-ла-а-а! Спасибо! Спасибо! Цветов не надо!','confetti'],
  ['puss','Мяу. То есть… алло! Я человек. Честно!'],
  ['puss','Хозяин спит. На нём сплю я. Приходите в обед.'],
  ['puss','Рыбу принесли? Нет? Тогда никого нет дома.','crack'],
  ['puss','Это я нажал. Лапкой. Теперь откройте холодильник!'],
  ['sleepy','Хр-р-р… пять минуточек… хр-р-р…','',3],
  ['sleepy','Тс-с! Я сплю. И мне снится, что вы звоните.','',2],
  ['sleepy','Уже встал! Уже бегу! Хр-р-р…','sock',2],
  ['who','Кто там?','ask'],
  ['who','Нет, это вы — кто там! А я — кто тут!'],
  ['who','Я спрошу „кто там“, а вы не говорите. Ладно?'],
  ['bath','Буль-буль! Я не в ванне! Я подводная лодка!'],
  ['bath','Ой, уточка уплыла! Прямо в окно! Ловите!','duck'],
  ['bath','Открыть не могу: я весь в пене. Как зефир!'],
  ['grump','Кто там балуется? Сейчас в окошко посмотрю!','hide'],
  ['grump','Опять звонят! Раз, два… Уже иду смотреть!','hide'],
  ['grump','Ага! Шалуны! Сейчас я вас найду!','hide'],
  ['alien','Бип-буп! Земля, приём! Вы ошиблись планетой!'],
  ['alien','Мы прилетели за борщом. Бип! Со сметаной!'],
  ['alien','Не стойте под тарелкой! Она летающая!','confetti'],
  ['cook','Ой, каша убежала! Она мимо вас не пробегала?'],
  ['cook','Печенье готово! Горячее! Ловите!','cookie'],
  ['cook','Борщ готов! Ой. Это компот.'],
  ['ghost','У-у-у! Страшно? Нет? Ну ладно… Чаю хотите?'],
  ['ghost','Ой, кто-то звонит! Я боюсь! Я под одеялом!','crack'],
  ['ghost','Я привидение. Я стесняюсь. Вот мой носок!','sock'],
  ['machine','Если вы кошка, скажите мяу. Если собака, скажите гав!','ask'],
  ['machine','Ваш звонок очень важен для нас. Ля-ля-ля…'],
  ['machine','Вы сто первый гость! Вам приз! Ура!','confetti'],
  // The answers behind our own door.
  ['machine','Дома никого. Только тапочки. Тапочки, скажите привет!'],
  ['robot','Дома чисто. Лапы вытерли? Проверю!'],
  ['puss','Это ваш дом! Ключи не забыли? Мур.']
].map(([p,text,fx='',rings=1])=>({p:who(p),text,fx,rings}));
// What he says to the girl, to a dog, to a cat, and to nobody at all; and what comes of it.
export const replies=[
  ['parrot',['Это я! Это я! Нет, это я!',''],['Гав! Гав! Ой, я теперь собака!','confetti'],['Мяу! Мяу! Ой, сам себя боюсь!',''],['Молчат. Молчат! Тоже повторю: …','']],
  ['robot',['Пароль неверный. Но голос приятный!','confetti'],['Гав. Пароль принят! Вот носок!','sock'],['Мяу. Пароль принят! Вот печенье!','cookie'],['Нет пароля. Нет носка. Вж-ж.','']],
  ['who',['И я — это я! Вот так встреча!','confetti'],['Гав? Собачка! Ловите печенье!','cookie'],['Мяу? Кот, ты же дома на диване!',''],['Никого? Ну и я тогда никто.','']],
  ['machine',['Это не гав и не мяу. Соединяю с холодильником!',''],['Вы сказали гав! Вам печенье!','cookie'],['Вы сказали мяу! Рыба уже едет!','duck'],['Вы рыбка? Рыбки молчат. Буль!','']]
].map(([p,...say])=>({p:who(p),say:say.map(([text,fx])=>({text,fx}))}));
// After he has looked out of the window: somebody seen, nobody there.
export const found=['Ага! Вижу ушки! Держите печенье!','Попались! Ну ладно, вот печенье!','Вижу-вижу! Угощайтесь, шалуны!'];
export const nobody=['Никого! Наверное, ветер звонил.','Пусто! Показалось. Пойду чай пить.','Хм. Кусты хихикают. Странно!'];
// Who answers where. The grandfather with the moustache looks out where there is a bush close by.
const lives={1:['granny','drill','ghost','grump'],2:['parrot','opera','who','puss'],3:['robot','baby','cook','grump'],4:['puss','sleepy','machine','grump'],5:['alien','bath','who','parrot','grump']};
const own=['Дома никого','Дома чисто','Это ваш дом'].map(w=>answers.findIndex(a=>a.text.indexOf(w)===0));
export const homes={6:own};
for(const e in lives){const list=lives[e].map(who);homes[e]=answers.map((a,i)=>i).filter(i=>own.indexOf(i)<0&&list.indexOf(answers[i].p)>=0)}
// So long one needs to say it, and to understand it.
export const lasts=text=>Math.min(5.2,.9+.072*text.length);
// What the voice of the device should read: «Кто-о-о» is one word.
export const aloud=text=>text.replace(/-([а-яё])(?=[-\s,.!?…]|$)/gi,'$1').replace(/([аеиоуыэюя])-(?=\1)/gi,'$1').replace(/[„“«»]/g,'').replace(/…/g,', ');
