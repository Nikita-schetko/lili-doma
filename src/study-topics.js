import {clockExtra,clockCount} from './study-clocks.js';
import {storyExtra} from './study-stories.js';
// The sums of the lessons: a list of topics and for each a maker of tasks. No page, no three, no
// storage: Node tries every maker with hundreds of tasks, see tests/study.mjs.
//
// A topic: {id,title,grade,on,after,run}. `grade` 1…4: with which class it comes. `on`: open from the
// beginning. `after`: opens by itself when that other topic is learned. `run`: short enough for
// the round «Бегом к ответу!» in the yard. The place in the list goes over the network (codeOf):
// new topics go to the end.
//
// A task: {topic,level,kind,ask,text,answer,options,steps}, and what its kind needs:
//   text      the line itself, □ stands for what is asked
//   expr      the same for a machine: '38+5', only so that a test can count for itself
//   options   strings, three or four, `answer` is one of them. The wrong ones are the slips one
//             really makes: the ten forgotten, one too few, the other operation
//   steps     how Lili shows it: [{text, from, add?, take?} cookies | {two:[a,b],text} | {clock:[h,m],text} | {ruler:cm,text} | {text}]
//   pic       {clock:[h,m]} | {rows:[{who,n,item,sign?,note?}]} | {sides:[…]}
const {floor,abs,min,max}=Math;
export const topics=[
  {id:'tiny',title:'Плюс и минус до 10',grade:1},
  {id:'teens',title:'До 20 без перехода',grade:1},
  {id:'ten',title:'До 20 через десяток: 8 + 5',grade:1},
  {id:'plus',title:'Плюс до 100 без перехода: 32 + 5',grade:2,on:true},
  {id:'minus',title:'Минус до 100 без перехода: 47 − 5',grade:2,on:true},
  {id:'over',title:'Плюс через десяток: 38 + 5',grade:2,on:true},
  {id:'under',title:'Минус через десяток: 43 − 5',grade:2,on:true},
  {id:'over2',title:'Плюс через десяток: 38 + 25',grade:2,on:true},
  {id:'under2',title:'Минус через десяток: 62 − 27',grade:2,on:true},
  {id:'compare',title:'Что больше?',grade:2,on:true},
  {id:'missing',title:'Какого числа не хватает: □ + 7 = 15',grade:2,on:true},
  {id:'story',title:'Задачи с картинкой',grade:2,on:true},
  {id:'clock',title:'Часы: целый час и половина',grade:2,on:true},
  {id:'length',title:'Сантиметры и дециметры',grade:2,on:true},
  {id:'story2',title:'Задачи в два действия',grade:2,after:'story'},
  {id:'brackets',title:'Скобки: 20 − (8 + 5)',grade:2,after:'under'},
  {id:'perimeter',title:'Периметр',grade:2,after:'length'},
  {id:'minutes',title:'Часы: минуты',grade:2,after:'clock'},
  // Multiplication stays shut until somebody grown up opens it, whatever the class.
  {id:'times2',title:'Умножить и разделить на 2',grade:2,times:true},
  {id:'times3',title:'Умножить и разделить на 3',grade:2,times:true},
  {id:'times4',title:'Умножить и разделить на 4',grade:2,times:true},
  {id:'times5',title:'Умножить и разделить на 5',grade:2,times:true},
  {id:'times9',title:'Таблица на 6, 7, 8 и 9',grade:3,times:true},
  {id:'hundreds',title:'Плюс и минус до 1000',grade:3},
  {id:'thousands',title:'Плюс и минус до 10 000',grade:4}
];
const quick=['tiny','teens','ten','plus','minus','over','under','over2','under2','compare','missing','clock','length','times2','times3','times4','times5','times9'];
for(const t of topics){t.on=!!t.on;t.after=t.after||'';t.times=!!t.times;t.run=quick.indexOf(t.id)>=0}
export const topicOf=id=>topics.filter(t=>t.id===id)[0]||null;

// ---- Dice and words
const int=(r,a,b)=>a+floor(r()*(b-a+1)),pick=(r,l)=>l[floor(r()*l.length)],minusSign='−';
export const many=(n,one,few,lots)=>{const a=n%10,b=n%100;return a===1&&b!==11?one:a>1&&a<5&&(b<12||b>14)?few:lots};
const things=[
  {item:'bone',w:['косточка','косточки','косточек'],a:'косточку',she:true},{item:'fish',w:['рыбка','рыбки','рыбок'],a:'рыбку',she:true},{item:'ball',w:['мячик','мячика','мячиков'],a:'мячик'},
  {item:'cone',w:['шишка','шишки','шишек'],a:'шишку',she:true},{item:'candy',w:['конфета','конфеты','конфет'],a:'конфету',she:true},{item:'cookie',w:['печенька','печеньки','печенек'],a:'печеньку',she:true}
];
const crew=[{who:'dog',at:'У Лили',at2:'у Лили',m:0},{who:'cat',at:'У Винтера',at2:'у Винтера',m:1},{who:'red',at:'У Рыжика',at2:'у Рыжика',m:1}];
const put=(n,t)=>n+' '+many(n,t.w[0],t.w[1],t.w[2]),took=(n,t)=>n+' '+many(n,t.a,t.w[1],t.w[2]);

// Four numbers in a row, small to big, the right one now first, now last. `slips` come before
// the neighbours, and at least one wrong one ends with the same digit as the right one.
export function choose(r,answer,slips,{low=0,high=100,count=4,unit=''}={}){
  const good=n=>Number.isInteger(n)&&n>=low&&n<=high&&n!==answer,seen=[],add=n=>{if(good(n)&&seen.indexOf(n)<0)seen.push(n)};
  for(const n of slips)add(n);
  for(const d of [10,-10,1,-1,2,-2,3,-3,4,-4,5,-5,20,-20])add(answer+d);
  let below=seen.filter(n=>n<answer),above=seen.filter(n=>n>answer),k=int(r,0,count-1);
  k=max(count-1-above.length,min(k,below.length));
  const twin=n=>abs(n-answer)%10===0;let list=below.slice(0,k).concat(above.slice(0,count-1-k));
  if(high>=20&&!list.some(twin)){const q=(k?below:above).filter(twin)[0]||(k<count-1?above:below).filter(twin)[0];if(q!==undefined){const side=list.filter(n=>n<answer===q<answer);if(side.length){list=list.filter(n=>n!==side[side.length-1]).concat(q)}}}
  return list.concat(answer).sort((a,b)=>a-b).map(n=>n+unit)
}

// ---- How Lili lays it out in cookies: always up to a full ten first
export function plusSteps(a,b){
  const out=[],go=n=>{if(n){out.push({from:a,add:n,text:a+' + '+n+' = '+(a+n)});a+=n}};
  const tens=b-b%10,ones=b%10;go(tens);
  const room=(10-a%10)%10;if(ones>room&&room){go(room);go(ones-room)}else go(ones);return out
}
export function minusSteps(a,b){
  const out=[],go=n=>{if(n){out.push({from:a,take:n,text:a+' '+minusSign+' '+n+' = '+(a-n)});a-=n}};
  const tens=b-b%10,ones=b%10;go(tens);
  const have=a%10;if(ones>have&&have){go(have);go(ones-have)}else go(ones);return out
}
// Big numbers do not fit into boxes of cookies: thousands, hundreds, tens and ones in words of numbers.
function bySteps(a,b,sign){
  const out=[];for(const p of [1000,100,10,1]){const n=floor(b/p)%10*p;if(n){const c=sign>0?a+n:a-n;out.push({text:a+(sign>0?' + ':' '+minusSign+' ')+n+' = '+c});a=c}}return out
}
const steps=(a,b,sign)=>(sign>0?plusSteps:minusSteps)(a,b);

// ---- The kinds of tasks
function sum(r,a,b,sign,{high=100,slips=[],how}={}){
  const c=sign>0?a+b:a-b,ones=sign>0?a%10+b%10:a%10-b%10,typical=sign>0
    // The ten forgotten, or written beside it; the other sign.
    ?[ones>9?c-10:c+10,c-1,c+1].concat(slips,[a-b])
    // The smaller digit from the bigger one whichever stands above: 62 − 27 = 45.
    :[ones<0?c+10:c-10,ones<0?(floor(a/10)-floor(b/10))*10-ones:c+1,c-1].concat(slips,[a+b]);
  return {kind:'sum',ask:'Сколько будет?',text:a+(sign>0?' + ':' '+minusSign+' ')+b+' = □',expr:a+(sign>0?'+':'-')+b,answer:String(c),options:choose(r,c,typical,{high}),steps:how||steps(a,b,sign)}
}
const signs=['<','=','>'],signOf=(a,b)=>a<b?'<':a>b?'>':'=';
function compare(r,a,b,left,right,before=[],unit=''){
  const s=signOf(a,b),two=a<=100&&b<=100&&!unit?{two:[a,b]}:{},tens=n=>floor(n/10),end=a+unit+' '+s+' '+b+unit;
  const list=before.slice();
  if(a!==b&&tens(a)!==tens(b))list.push(Object.assign({text:'Смотри на десятки: '+tens(a)+' и '+tens(b)},two));
  else if(a!==b)list.push(Object.assign({text:'Десятков поровну. Смотри дальше: '+a%10+' и '+b%10},two));
  list.push(Object.assign({text:end},two));
  return {kind:'compare',ask:'Какой знак поставить?',text:left+' □ '+right,values:[a,b],answer:s,options:signs.slice(),steps:list}
}
const clockText=(h,m)=>h+':'+(m<10?'0':'')+m;

// ---- The makers. `r()` gives 0…1, `level` 1 easy, 2 usual, 3 hard.
const makers={
  tiny(r,l){const top=l<2?6:10;if(r()<.5){const a=int(r,1,top-1),b=int(r,1,top-a);return sum(r,a,b,1,{high:12})}const a=int(r,2,top),b=int(r,1,a-1);return sum(r,a,b,-1,{high:12})},
  teens(r,l){const a=10+int(r,1,l<2?5:8),n=a-10;if(r()<.5)return sum(r,a,int(r,1,9-n),1,{high:20});return sum(r,a,int(r,1,l>2?n:max(1,n-1)),-1,{high:20})},
  ten(r,l){
    if(l<2||r()<.5){const a=int(r,l<2?7:6,9),b=int(r,11-a,l<2?7:9);return sum(r,a,b,1,{high:20})}
    const a=int(r,11,l<3?14:18),b=int(r,a-9,9);return sum(r,a,b,-1,{high:20})
  },
  plus(r,l){
    if(l<2&&r()<.5){const a=int(r,1,7),b=int(r,1,9-a);return sum(r,a*10,b*10,1)}
    const t=int(r,2,8),a=int(r,1,7),b=int(r,1,9-a);if(l<3)return sum(r,t*10+a,b,1);
    const u=int(r,1,9-t);return sum(r,t*10+a,u*10+b,1)
  },
  minus(r,l){
    if(l<2&&r()<.5){const a=int(r,3,9),b=int(r,1,a-1);return sum(r,a*10,b*10,-1)}
    const t=int(r,2,9),a=int(r,2,9),b=int(r,1,a);if(l<3)return sum(r,t*10+a,b,-1);
    const u=int(r,1,t-1);return sum(r,t*10+a,u*10+b,-1)
  },
  over(r,l){const t=int(r,1,l<2?3:8),a=int(r,l<2?7:3,9),b=int(r,10-a,l<2?max(10-a,5):9);return sum(r,t*10+a,b,1)},
  under(r,l){const t=int(r,2,l<2?4:9),a=int(r,l<2?0:1,l<2?4:8),b=int(r,a+1,l<2?a+3:9);return sum(r,t*10+a,b,-1)},
  over2(r,l){const a=int(r,l<2?7:2,9),b=int(r,10-a,9),t=int(r,1,l<2?3:6),u=int(r,1,min(l<2?2:7,8-t));return sum(r,t*10+a,u*10+b,1)},
  under2(r,l){const a=int(r,l<2?0:1,l<2?3:8),b=int(r,a+1,l<2?a+3:9),t=int(r,3,9),u=int(r,1,l<2?1:t-2);return sum(r,t*10+a,u*10+b,-1)},
  compare(r,l){
    const a=int(r,11,99),near=pick(r,[a,a+int(r,1,3),a-int(r,1,3),a%10*10+floor(a/10),a+10]),b=near<10||near>99?a-1:near;
    if(l<2)return compare(r,a,b,String(a),String(b));
    const x=int(r,12,88),y=int(r,2,9),plus=r()<.5,c=plus?x+y:x-y,d=pick(r,[c,c+1,c-1,c+10,x])%100||c;
    if(l<3||r()<.5)return compare(r,c,d,x+(plus?' + ':' '+minusSign+' ')+y,String(d),[{text:'Сначала посчитай: '+x+(plus?' + ':' '+minusSign+' ')+y+' = '+c}]);
    const e=int(r,2,9),f=x+e;return compare(r,c,f,x+(plus?' + ':' '+minusSign+' ')+y,x+' + '+e,[{text:x+(plus?' + ':' '+minusSign+' ')+y+' = '+c},{text:x+' + '+e+' = '+f}])
  },
  missing(r,l){
    const big=l>2,c=big?int(r,21,60):l<2?int(r,6,12):int(r,11,20),n=int(r,2,min(9,c-1)),x=c-n,way=int(r,0,l<2?1:3);
    const make=(text,answer,how,slips,expr)=>({kind:'missing',ask:'Какое число спряталось?',text,expr,answer:String(answer),options:choose(r,answer,slips,{high:big?100:40}),steps:how});
    if(way===0)return make('□ + '+n+' = '+c,x,[{text:'Возьми всё, что получилось, и убери '+n,from:c}].concat(minusSteps(c,n)),[c+n,x-1,x+1],'x+'+n+'='+c);
    if(way===1)return make(n+' + □ = '+c,x,[{text:'Возьми всё, что получилось, и убери '+n,from:c}].concat(minusSteps(c,n)),[c+n,x-1,x+1],n+'+x='+c);
    if(way===2)return make('□ '+minusSign+' '+n+' = '+x,c,[{text:'Верни то, что забрали',from:x}].concat(plusSteps(x,n)),[x-n,c+1,c-1],'x-'+n+'='+x);
    return make(c+' '+minusSign+' □ = '+x,n,[{text:'Сколько пропало? Было '+c+', осталось '+x,two:[c,x]}].concat(minusSteps(c,x)),[c+x,n+1,n-1],c+'-x='+x)
  },
  story(r,l){
    const t=pick(r,things),i=int(r,0,2),p=crew[i],q=crew[(i+1+int(r,0,1))%3],kind=int(r,0,l<2?1:4);
    let a=l<2?int(r,4,9):l<3?int(r,8,30):int(r,24,60),b=l<2?int(r,2,min(a-1,6)):l<3?int(r,3,min(9,a-2)):int(r,8,min(28,a-2));
    const make=(words,sign,rows,slips=[])=>{const c=sign>0?a+b:a-b;return {kind:'story',ask:'',words,text:'',expr:a+(sign>0?'+':'-')+b,answer:String(c),options:choose(r,c,[sign>0?a-b:a+b,b].concat(slips),{high:100}),pic:{rows},
      steps:[{text:sign>0?'Стало больше: прибавляем':'Стало меньше: вычитаем',from:a<=100?a:undefined}].concat(steps(a,b,sign))}};
    if(kind===0)return make(p.at+' '+put(a,t)+'. '+(p.m?'Он нашёл':'Она нашла')+' ещё '+took(b,t)+'. Сколько стало?',1,[{who:p.who,n:a,item:t.item},{sign:'+',n:b,item:t.item}]);
    if(kind===1)return make((p.m?p.at+' было ':'У Лили было ')+put(a,t)+'. '+took(b,t)+' '+(p.m?'он отдал':'она отдала')+' друзьям. Сколько осталось?',-1,[{who:p.who,n:a,item:t.item},{sign:minusSign,n:b,item:t.item}]);
    const other={who:q.who,item:t.item};
    if(kind===2)return make(p.at+' '+put(a,t)+', а '+q.at2+' на '+b+' больше. Сколько '+q.at2+'?',1,[{who:p.who,n:a,item:t.item},Object.assign({n:'?',note:'+'+b},other)]);
    if(kind===3){const m=make(p.at+' '+put(a,t)+', а '+q.at2+' на '+b+' меньше. Сколько '+q.at2+'?',-1,[{who:p.who,n:a,item:t.item},Object.assign({n:'?',note:minusSign+b},other)]);return m}
    const m=make(p.at+' '+put(a,t)+', а '+q.at2+' '+b+'. На сколько больше '+p.at2+'?',-1,[{who:p.who,n:a,item:t.item},Object.assign({n:b},other)]);m.steps[0]={text:'Сравниваем: из большего убираем меньшее',two:[a,b]};return m
  },
  clock(r,l){
    const h=int(r,1,12),m=l<2?0:l<3?pick(r,[0,30,30]):30,next=h%12+1,prev=(h+10)%12+1,answer=clockText(h,m);
    // A slip one makes: the hour that comes next, the two hands taken for each other.
    const wrong=(m?[clockText(next,30),clockText(6,h===12?0:h*5),clockText(h,0),clockText(prev,30)]:[clockText(12,h===12?30:h*5),clockText(next,0),clockText(prev,0),clockText(h,30)]).filter((x,i,l)=>x!==answer&&l.indexOf(x)===i).slice(0,3);
    const list=[];const all=wrong.concat(answer);while(all.length)list.push(all.splice(int(r,0,all.length-1),1)[0]);
    return {kind:'clock',ask:'Который час?',text:'',answer,options:list,pic:{clock:[h,m]},
      steps:[{clock:[h,m],hand:'h',text:m?'Маленькая прошла '+h+' и идёт дальше':'Маленькая показывает час: '+h},{clock:[h,m],hand:'m',text:m?'Большая внизу: половина часа, 30 минут':'Большая наверху: ровно '+answer}]}
  },
  length(r,l){
    const d=int(r,2,9),c=int(r,1,9),way=int(r,0,l<2?1:4),n=d*10+c,part=(a,b)=>a+' дм '+b+' см',base={kind:'length'};
    const one={text:'1 дм = 10 см',ruler:10};
    if(way===0)return Object.assign(base,{ask:'Сколько сантиметров?',text:d+' дм = □ см',value:d*10,answer:String(d*10),options:choose(r,d*10,[d,d+10,(d+1)*10,(d-1)*10]),steps:[one,{text:d+' дм = '+d*10+' см',ruler:d*10}]});
    if(way===1)return Object.assign(base,{ask:'Сколько дециметров?',text:d*10+' см = □ дм',value:d,answer:String(d),options:choose(r,d,[d*10,d+1,d-1],{low:1}),steps:[one,{text:d*10+' см = '+d+' дм',ruler:d*10}]});
    if(way===2)return Object.assign(base,{ask:'Сколько сантиметров?',text:part(d,c)+' = □ см',value:n,answer:String(n),options:choose(r,n,[d+c,c*10+d,d*10]),steps:[one,{text:d+' дм = '+d*10+' см',ruler:d*10},{text:d*10+' + '+c+' = '+n+' см',ruler:n}]});
    if(way===3){const a=c===d?c%9+1:c,all=[part(d,a),part(a,d),part(d+1,a),part(d,a%9+1)].filter((x,i,l)=>l.indexOf(x)===i),list=[];const m=d*10+a;while(all.length)list.push(all.splice(int(r,0,all.length-1),1)[0]);
      return Object.assign(base,{ask:'Сколько это?',text:m+' см = □',value:m,answer:part(d,a),options:list,steps:[one,{text:m+' см: полных десятков '+d,ruler:d*10},{text:m+' см = '+part(d,a),ruler:m}]})}
    const x=pick(r,[d*10,n,d*10+10,d*10-3]),q=compare(r,d*10,x,d+' дм',x+' см',[{text:d+' дм = '+d*10+' см',ruler:d*10}],' см');q.kind='compare';return q
  },
  story2(r,l){
    const t=pick(r,things),i=int(r,0,2),p=crew[i],q=crew[(i+1)%3],s=l<3?1:2;
    const a=int(r,6,18*s),b=int(r,2,9),c=int(r,2,min(9*s,a+b-2)),way=int(r,0,2);
    const make=(words,x,expr,rows,how,slips)=>({kind:'story',ask:'',words,text:'',expr,answer:String(x),options:choose(r,x,slips),pic:{rows},steps:how});
    if(way===0)return make(p.at+' '+put(a,t)+'. '+(p.m?'Он нашёл':'Она нашла')+' ещё '+b+', а потом '+(p.m?'отдал':'отдала')+' '+c+'. Сколько осталось?',a+b-c,a+'+'+b+'-'+c,[{who:p.who,n:a,item:t.item},{sign:'+',n:b,item:t.item},{sign:minusSign,n:c,item:t.item}],plusSteps(a,b).concat(minusSteps(a+b,c)),[a+b,a+b+c,a-b+c]);
    if(way===1)return make(p.at+' '+put(a,t)+', а '+q.at2+' на '+b+' больше. Сколько у них вместе?',a+a+b,a+'+('+a+'+'+b+')',[{who:p.who,n:a,item:t.item},{who:q.who,n:'?',note:'+'+b,item:t.item}],[{text:'Сначала узнай, сколько '+q.at2}].concat(plusSteps(a,b),[{text:'Теперь вместе'}],plusSteps(a+b,a)),[a+b,a+a,a+a+b+10]);
    return make(p.at+' '+put(a+b+c,t)+'. '+took(b,t)+' '+(p.m?'он отдал':'она отдала')+' утром, '+c+' вечером. Сколько осталось?',a,(a+b+c)+'-'+b+'-'+c,[{who:p.who,n:a+b+c,item:t.item},{sign:minusSign,n:b,item:t.item},{sign:minusSign,n:c,item:t.item}],minusSteps(a+b+c,b).concat(minusSteps(a+c,c)),[a+c,a+b,b+c])
  },
  brackets(r,l){
    const way=l<2?0:int(r,0,2),s=l<3?1:2,m=minusSign;let a,b,c,x,text,expr,how,slips;
    if(way===0){b=int(r,2,9);c=int(r,2,9);a=b+c+int(r,1,20*s);x=a-(b+c);text=a+' '+m+' ('+b+' + '+c+')';expr=a+'-('+b+'+'+c+')';how=[{text:'Сначала в скобках: '+b+' + '+c+' = '+(b+c)}].concat(minusSteps(a,b+c));slips=[a-b+c,a-b,a+b+c]}
    else if(way===1){a=int(r,5,30*s);b=int(r,2,9);c=int(r,2,min(9,a));x=a+b-c;text='('+a+' + '+b+') '+m+' '+c;expr='('+a+'+'+b+')-'+c;how=[{text:'Сначала в скобках: '+a+' + '+b+' = '+(a+b)}].concat(minusSteps(a+b,c));slips=[a+b,a+b+c,a-b]}
    else{b=int(r,6,15);c=int(r,2,b-1);a=b+int(r,1,20*s);x=a-(b-c);text=a+' '+m+' ('+b+' '+m+' '+c+')';expr=a+'-('+b+'-'+c+')';how=[{text:'Сначала в скобках: '+b+' '+m+' '+c+' = '+(b-c)}].concat(minusSteps(a,b-c));slips=[a-b-c,a-b,a+b-c]}
    return {kind:'sum',ask:'Сначала скобки!',text:text+' = □',expr,answer:String(x),options:choose(r,x,slips),steps:how}
  },
  perimeter(r,l){
    const top=l<2?6:l<3?9:16,box=r()<.5,a=int(r,3,top);let b=int(r,2,top);if(b===a)b=a-1;
    let sides=[a,b,a,b];if(!box){const lo=abs(a-b)+1,hi=min(a+b-1,top+2);sides=[a,b,int(r,lo,hi)]}
    const how=[{text:'Обойди фигурку вокруг и сложи все стороны'}];let all=sides[0];for(let i=1;i<sides.length;i++){how.push({text:all+' + '+sides[i]+' = '+(all+sides[i])+' см',from:all,add:sides[i]});all+=sides[i]}
    return {kind:'perimeter',ask:'Сколько сантиметров вокруг?',text:sides.join(' + ')+' = □ см',expr:sides.join('+'),answer:String(all),options:choose(r,all,[a+b,all-sides[1],all+sides[1]]),pic:{sides},steps:how}
  },
  minutes(r,l){
    const h=int(r,1,12),k=l<2?pick(r,[3,9,6]):int(r,1,11),m=k*5,answer=clockText(h,m),next=h%12+1;
    const all=[answer].concat([clockText(k,h%12*5),clockText(next,m),clockText(h,k),clockText(h,(m+10)%60),clockText(h,(m+45)%60)].filter((x,i,l)=>x!==answer&&l.indexOf(x)===i).slice(0,3)),list=[];while(all.length)list.push(all.splice(int(r,0,all.length-1),1)[0]);
    return {kind:'clock',ask:'Который час?',text:'',answer,options:list,pic:{clock:[h,m]},steps:[{clock:[h,m],hand:'h',text:'Маленькая прошла '+h+': '+h+' '+many(h,'час','часа','часов')},{clock:[h,m],hand:'m',text:'Большая на '+k+'. Считай по пять: '+m+' '+many(m,'минута','минуты','минут')}]}
  },
  hundreds(r,l){
    if(l<2){const a=int(r,1,8),b=int(r,1,9-a);return r()<.5?sum(r,a*100,b*100,1,{high:1000,how:bySteps(a*100,b*100,1),slips:[(a+b)*10,(a+b+1)*100]}):sum(r,(a+b)*100,b*100,-1,{high:1000,how:bySteps((a+b)*100,b*100,-1),slips:[(a+1)*100,a*10]})}
    const a=int(r,l<3?120:145,l<3?600:780),b=l<3?int(r,2,9)*10:int(r,24,199);return r()<.5?sum(r,a,b,1,{high:1000,how:bySteps(a,b,1),slips:[a+b-100,a+b+100]}):sum(r,a+b,b,-1,{high:1000,how:bySteps(a+b,b,-1),slips:[a+100,a-100]})
  },
  thousands(r,l){
    const s=l<2?100:l<3?10:1,a=int(r,1100/s,6000/s)*s,b=int(r,1200/s,3900/s)*s;return r()<.5?sum(r,a,b,1,{high:10000,how:bySteps(a,b,1),slips:[a+b-1000,a+b+100]}):sum(r,a+b,b,-1,{high:10000,how:bySteps(a+b,b,-1),slips:[a+1000,a-100]})
  }
};
function times(r,n,l){
  const k=int(r,2,l<2?5:9),c=n*k;
  if(l<2||r()<.5){const flip=r()<.5,a=flip?k:n,b=flip?n:k,how=[];let all=n;for(let i=1;i<k&&c<=100;i++){how.push({text:all+' + '+n+' = '+(all+n),from:all,add:n});all+=n}
    return {kind:'sum',ask:'Сколько будет?',text:a+' · '+b+' = □',expr:a+'*'+b,answer:String(c),options:choose(r,c,[c+n,c-n,n+k,c+1]),steps:how.slice(-3)}}
  return {kind:'sum',ask:'Сколько будет?',text:c+' : '+n+' = □',expr:c+'/'+n,answer:String(k),options:choose(r,k,[k+1,k-1,c-n,k+2],{low:1}),steps:[{text:'Разложи '+c+' поровну на '+n,from:c},{text:n+' · '+k+' = '+c}]}
}
for(const n of [2,3,4,5])makers['times'+n]=(r,l)=>times(r,n,l);
makers.times9=(r,l)=>times(r,int(r,6,9),l);

export function make(id,level=2,random=Math.random){
  const l=max(1,min(3,level|0||2));return Object.assign({topic:id,level:l},makers[id](random,l))
}
// ---- One whole number for a task, so that every screen of a round makes the same one from it:
// the topic, the level and the seed of the dice. Below a million, see share() in rounds.js.
export function dice(seed){let s=(seed+1)*2654435761>>>0;return ()=>{s=Math.imul(s^s>>>15,2246822519)+0x9e3779b9>>>0;let x=s^s>>>13;x=Math.imul(x,3266489917);return ((x^x>>>16)>>>0)/4294967296}}
export const codeOf=(id,level,seed)=>(topics.map(t=>t.id).indexOf(id)*3+level-1)*10000+seed%10000;
// Keep every original code unchanged, including those in the yard. 900000 and up
// are reserved for the scores. The additional pages only appear in the notebook.
const special=['clock','minutes','story','story2'];
const arithmetic=['plus','minus','over','under','over2','under2','missing','times2','times3','times4','times5','times9','ten','length'];
const width=700;
const helpers={choose,plusSteps,minusSteps,many,dice};
export function extras(id,l){
  const i=special.indexOf(id),j=arithmetic.indexOf(id);
  if(i>=0)return {start:750000+(3*i+l-1)*10000,count:i<2?clockCount(id,l):10000};
  return j<0?null:{start:870000+(3*j+l-1)*width,count:width}
}
export function decode(code){
  if(!Number.isInteger(code)||code<0)return null;
  if(code<750000){
    const k=floor(code/10000),t=topics[floor(k/3)];return t?make(t.id,k%3+1,dice(code%10000)):null
  }
  if(code<870000){
    const k=floor((code-750000)/10000),id=special[floor(k/3)],l=k%3+1,seed=code%10000;
    if(id==='clock'||id==='minutes')return seed<clockCount(id,l)?clockExtra(id,l,seed):null;
    return storyExtra(id,l,seed,helpers)
  }
  if(code>=900000)return null;
  const k=floor((code-870000)/width),id=arithmetic[floor(k/3)],l=k%3+1;
  if(!id)return null;
  const r=dice((code-870000)%width);
  return id.startsWith('times')?groups(id,l,r):Object.assign({topic:id,level:l},moreSums(id,l,r))
}

// Filling the gaps in the original ranges. Keep the operation and the carry
// promised by the selected topic, including at the boundary of 100.
function moreSums(id,l,r){
  const draw=(a,b)=>int(r,a,b);
  if(id==='ten'){
    const total=draw(11,l===1?13:18),b=draw(total-9,9);
    return r()<.5?sum(r,total-b,b,1,{high:20}):sum(r,total,b,-1,{high:20})
  }
  if(id==='length'){
    const d=draw(1,l===1?3:9),c=draw(1,9),n=d*10+c,ones=l===1||r()<.5,answer=ones?c:d;
    const text=n+' см = '+(ones?d+' дм □ см':'□ дм '+c+' см');
    return {kind:'length',ask:'Какого числа не хватает?',text,value:n,answer:String(answer),
      options:choose(r,answer,[ones?d:c,answer-1,answer+1],{high:9}),
      steps:[{text:'В одном дециметре 10 сантиметров',ruler:10},
        {text:n+' = '+d*10+' + '+c,ruler:n},{text:n+' см = '+d+' дм '+c+' см',ruler:n}]}
  }
  if(id==='plus'||id==='minus'){
    const t=draw(1,8),u=draw(1,9-t),ones=draw(1,9);
    // Add or take away whole tens, or start on a multiple of ten.
    const a=l===1||r()<.5?t*10+ones:t*10,b=a%10?u*10:u*10+ones;
    return id==='plus'?sum(r,a,b,1):sum(r,a+b,b,-1)
  }
  if(id==='missing'){
    const total=draw(l===1?10:21,l===1?20:l===2?49:100);
    const a=draw(1,total-1),b=total-a;
    const sub=l>1&&r()<.5;
    return {kind:'missing',ask:'Какое число спряталось?',text:sub?total+' − □ = '+a:a+' + □ = '+total,
      expr:sub?total+'-x='+a:a+'+x='+total,answer:String(b),options:choose(r,b,[a,b+1,b-1,total]),
      steps:[{text:'Из целого убери известную часть',from:total}].concat(minusSteps(total,a))}
  }
  const two=id==='over2'||id==='under2',plus=id==='over'||id==='over2';
  // Select two addends first. Reversing the calculation always borrows:
  // the units of a sum with a carry are smaller than either units digit.
  const u=draw(l===1?6:1,9),v=draw(10-u,l===1?Math.max(10-u,5):9);
  const tens=draw(two?2:1,l===1?5:u+v===10?9:8);
  const right=two?draw(1,tens-1):0,a=(tens-right)*10+u,b=right*10+v;
  return plus?sum(r,a,b,1):sum(r,a+b,b,-1)
}

// The same allowed table in everyday groups. No table is opened by a story.
function groups(id,level,r){
  const n=id==='times9'?int(r,6,9):Number(id.slice(-1)),k=int(r,2,level===1?5:9),all=n*k;
  const item=pick(r,things),packs=many(k,'пакет','пакета','пакетов'),name=pick(r,['Лили','Винтера','Рыжика']);
  const divide=level>1&&r()<.5,answer=divide?k:all;
  const words=divide?'Разложи '+took(all,item)+' по '+took(n,item)+' в пакет. Сколько пакетов получится?':
    'У '+name+' '+k+' '+packs+'. В каждом по '+took(n,item)+'. Сколько всего '+item.w[2]+'?';
  const steps=divide?[{text:'Сколько раз по '+n+' помещается в '+all+'?',from:all},{text:all+' : '+n+' = '+k}]:
    [{text:'В каждом пакете одинаково. Возьми по '+n+' '+k+' '+many(k,'раз','раза','раз'),from:n},
     {text:n+' · '+k+' = '+all,from:all}];
  return {topic:id,level,kind:'story',ask:'',text:'',words,expr:divide?all+'/'+n:n+'*'+k,answer:String(answer),
    options:choose(r,answer,[divide?n:n+k,answer-1,answer+1]),steps}
}
