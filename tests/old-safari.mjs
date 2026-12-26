// What Safari 11 and WebGL 1 do not know, see «Старые устройства» in AGENTS.md. esbuild lowers the syntax and nothing else: a method, a
// rule of CSS or a word of GLSL that came later passes the build, works on every new device, and an old iPad stays white.
// Reads all of src/, the styles and the pages, those inside strings too. Seconds. A place that has a way round it is known by it:
// `if(ctx.createStereoPanner)`, the same property once before with an old value, the prefix beside it.
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,statSync} from 'node:fs';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import esbuild from 'esbuild';

const root=fileURLToPath(new URL('..',import.meta.url)),all=dir=>readdirSync(join(root,dir)).reduce((l,f)=>l.concat(statSync(join(root,dir,f)).isDirectory()?all(join(dir,f)):[join(dir,f)]),[]);
const hits=[],hit=(file,what,text='')=>hits.push(file+': '+what+(text?'  «'+text.replace(/\s+/g,' ').trim().slice(0,110)+'»':''));
const around=(s,i,n=50)=>s.slice(Math.max(0,i-n),i+n);

// ---- Methods and things that came after 11. `own`: many modules have a function of this name, then only the call of an array counts.
const methods='flatMap|replaceAll|matchAll|trimStart|trimEnd|findLast|findLastIndex|toSorted|toReversed|toSpliced|allSettled|fromEntries|hasOwn|replaceChildren|toggleAttribute|roundRect|createConicGradient|createConstantSource|cancelAndHoldAtTime|randomUUID|getFloatTimeDomainData|finally|checkVisibility|requestSubmit|isWellFormed'.split('|');
const things='globalThis|structuredClone|queueMicrotask|requestIdleCallback|BigInt|WeakRef|OffscreenCanvas|createImageBitmap|ResizeObserver|IntersectionObserver|AbortController|PointerEvent|visualViewport|ClipboardItem'.split('|');
function script(file,text){
  let code;
  try{code=esbuild.transformSync(text,{target:'safari11',legalComments:'none',charset:'utf8',logLevel:'silent',logOverride:{'unsupported-regexp':'error'}}).code}
  catch(e){for(const q of e.errors||[{text:e.message}])hit(file,q.text,q.location&&q.location.lineText&&around(q.location.lineText,q.location.column));return}
  // A shader or a style is no script: its words are looked at below.
  const find=(re,what,ok=()=>false)=>{for(const m of code.matchAll(re))if(!ok(m))hit(file,typeof what==='function'?what(m):what,around(code,m.index))};
  find(new RegExp('\\.('+methods.join('|')+')\\(','g'),m=>'.'+m[1]+'()');
  find(/\.flat\((?:\d*|Infinity)\)/g,'.flat()');
  // people.js and others have an at() of their own, with several numbers in it.
  find(/(?<!\bset|\.\.)\.at\(\s*-?[\d.]+\s*\)|\]\.at\(|(?<!\.\.)\.at\([^(),]*length[^(),]*\)/g,'.at() of a list');
  // Asked for before it is used, and then there is another way: that is how it should be.
  for(const name of things)find(new RegExp('(?<![.\\w$\'"])'+name+'\\b(?!\\s*:)','g'),name+' without asking for it',()=>new RegExp('(typeof |window\\.|win\\.)'+name+'\\b').test(code));
  find(/\bIntl\.(?!NumberFormat|DateTimeFormat|Collator)\w+/g,m=>m[0]);
  find(/(?<![\w$.])\d+n\b(?=[^'"`]*$)/gm,'a BigInt',m=>/['"`]/.test(code.slice(code.lastIndexOf('\n',m.index)+1,m.index)));
  find(/new (?:\w+\.)*AudioContext\b/g,'AudioContext without webkitAudioContext',()=>/webkitAudioContext/.test(code));
  find(/new (?:\w+\.)?OfflineAudioContext\b/g,'OfflineAudioContext without the prefix',()=>/webkitOfflineAudioContext/.test(code));
  find(/new (?:window\.)?(?:Gain|Oscillator|BiquadFilter|StereoPanner|AudioBufferSource|Delay|Convolver|DynamicsCompressor|WaveShaper|Analyser|ConstantSource)Node\(/g,'a sound node by its constructor');
  find(/\.createStereoPanner\(/g,'createStereoPanner without a way round',()=>/createStereoPanner\s*(\)|\?|&&|;)/.test(code));
  find(/(?:await [\w.]+\.decodeAudioData\(|decodeAudioData\([^,()]*(?:\([^()]*\))?[^,()]*\)\s*\.then)/g,'decodeAudioData gives no promise there');
  find(/matchMedia\([^)]*\)\.addEventListener/g,'matchMedia().addEventListener',()=>/addListener/.test(code));
  find(/navigator\.(?:share|vibrate|clipboard\.\w+|wakeLock\.\w+)\(/g,m=>m[0]+' without asking for it',m=>{const n=/navigator\.(\w+)/.exec(m[0])[1];return /try \{[^{}]*$/.test(code.slice(0,m.index))||new RegExp('navigator\\.'+n+'\\s*(\\)|&&|\\?|\\|\\||[;,])|["\']'+n+'["\'] in navigator|typeof navigator\\.'+n).test(code)});
  find(/\.style\.(?:inset|gap|translate|rotate|scale|aspectRatio)\s*=/g,m=>m[0]+' of a later CSS');
  find(/\.filter\s*=(?!=)\s*["'`](?:blur|drop|bright|sat|hue|contrast|none)/g,'canvas.filter, unknown to every Safari',()=>/["']filter["'] in /.test(code)||/\.style\.filter\s*=/.test(code));
  // Before 13 there are no pointer events at all: a finger would do nothing.
  find(/addEventListener\(\s*["']pointer(?:down|up|move)["']|\.onpointer\w+\s*=/g,'only pointer events',()=>/PointerEvent|touchstart|ontouchstart/.test(code));
  // ---- GLSL 3
  for(const m of code.matchAll(/`[^`]*`|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g)){
    const s=m[0];if(/gl_FragColor|gl_Position|#include <|diffuseColor|\btransformed\b|varying |uniform |precision (?:high|medium|low)p/.test(s))glsl(file,s);
    if(/[{;][^{}]*:[^{}]*[;}]/.test(s))styles(file,s);
    for(const q of s.matchAll(/style=\\?["']([^"']*)/g))rule(file,'style=',q[1]);
  }
  // The name of a picture is often put together out of three strings.
  for(const m of code.matchAll(/<use\b/g)){const tag=code.slice(m.index,m.index+260).split(/\/>|<\/use>|<use\b(?!.*xlink)/)[m.index?0:0]||code.slice(m.index,m.index+260);if(/\bhref/.test(tag)&&!/xlink:href/.test(tag))hit(file,'<use> without xlink:href',tag)}
  find(/cssText\s*=\s*["'`]([^"'`]*)/g,'',m=>{rule(file,'cssText',m[1]);return true});
  find(/glslVersion/g,'GLSL 3');
}
function glsl(file,s){
  for(const [re,what] of [[/#version 300/,'GLSL 3'],[/(?<![\w])texture(?:Lod|Grad|Size)?\(/,'texture() of GLSL 3, it is texture2D()'],[/(?:^|[;{}]|\\n|\n)\s*(?:in|out) (?:highp |mediump |lowp )?(?:vec|float|mat|int)/,'in and out of GLSL 3'],[/\blayout\s*\(/,'layout()'],[/\buint\b|\buvec\d/,'uint'],
    [/gl_(?:VertexID|InstanceID|FragDepth)\b/,'a word of GLSL 3'],[/\btexelFetch\b/,'texelFetch'],[/(?:float|vec\d)\[\d*\]\(/,'a list made at once'],[/\b(?:round|trunc|sinh|cosh|tanh|inverse|transpose|determinant|isnan|isinf|modf)\(/,'a function of GLSL 3']]){
    const m=re.exec(s);if(m&&!(/inverse|transpose|round/.test(m[0])&&new RegExp('(?:float|mat\\d|vec\\d) '+m[0].replace('(','\\(')).test(s)))hit(file,what,around(s,m.index,40))
  }
  const slope=/\b(?:dFdx|dFdy|fwidth)\(/.exec(s);if(slope&&!/#include|USE_/.test(s))hit(file,'fwidth() needs an extension in WebGL 1',around(s,slope.index,40))
}
// Safari before 12.1 follows only xlink:href.
const uses=(file,s)=>{for(const m of s.matchAll(/<use\b[^>]*>?/g))if(/\bhref/.test(m[0])&&!/xlink:href/.test(m[0]))hit(file,'<use> without xlink:href',m[0])};

// ---- CSS. A property nobody knows is left out, a selector nobody knows takes the whole rule along.
const late=/(?<![\w-])(?:clamp|min|max|env|color-mix|oklch|oklab|lab|lch|hwb|conic-gradient|image-set)\(|\d(?:dvh|svh|lvh|dvw|svw|lvw|dvmin|cqw|cqh|lh|rlh)\b|(?<![\w-])rgba?\([\d.%]+ [\d.%]+ |:\s*clip\b/;
function rule(file,select,body){
  const list=body.replace(/\$\{[^{}]*\}/g,'1').split(';').map(d=>{const i=d.indexOf(':');return i<0?null:[d.slice(0,i).trim().toLowerCase(),d.slice(i+1).trim()]}).filter(d=>d&&/^-?[a-z-]+$/.test(d[0])),names=list.map(d=>d[0]),has=n=>names.indexOf(n)>=0;
  const say=(what,d)=>hit(file,what,select.trim().slice(-60)+'{'+d.join(':')+'}');
  list.forEach(([n,v],i)=>{
    const before=list.slice(0,i),d=[n,v];
    if(late.test(':'+v)&&n.slice(0,2)!=='--'&&!before.some(q=>(q[0]===n||n.indexOf(q[0]+'-')===0)&&!late.test(':'+q[1])))say('a value of later browsers with no older one before it',d);
    if(n==='inset'&&!(has('top')&&has('left')))say('inset without top, right, bottom, left',d);
    if(n==='gap'||n==='row-gap'||n==='column-gap'&&!has('columns')&&!has('column-count')){if(!(has('grid-gap')||has('grid-'+n)))say('gap: no flex knows it, a grid knows grid-gap',d)}
    if(n==='aspect-ratio'&&!(has('height')||has('padding-top')||has('padding-bottom')))say('aspect-ratio without a height',d);
    if(/^(?:translate|rotate|scale)$/.test(n))say('a turn of its own, only transform is known',d);
    if(/^(?:backdrop-filter|user-select|appearance|mask|mask-image|mask-size|box-decoration-break|text-size-adjust)$/.test(n)&&!has('-webkit-'+n))say('without -webkit-'+n,d);
    if(n==='position'&&v==='sticky'&&!before.some(q=>q[1]==='-webkit-sticky'))say('sticky without -webkit-sticky',d);
    if(/^(?:margin|padding|inset|border)-(?:inline|block)$/.test(n))say(n+' of later browsers',d)
  })
}
function styles(file,text){
  // What stands in @supports(…) is only for those who know it.
  let css=text.replace(/\/\*[^]*?\*\//g,''),i;
  while((i=css.search(/@supports(?!\s*not)/))>=0){let j=css.indexOf('{',i),n=1;if(j<0)break;while(n&&++j<css.length)n+=css[j]==='{'?1:css[j]==='}'?-1:0;css=css.slice(0,i)+css.slice(j+1)}
  for(const m of css.matchAll(/([^{};]*)\{([^{}]*)\}/g)){
    const [,select,body]=m;if(!/^[^:]*:/.test(body)||/=>|\breturn\b|\bfunction\b/.test(select+body))continue;
    // By itself it may be left out, as an ornament. Beside others it takes them along.
    const later=/:(?:is|where|has|focus-visible)\b|:not\([^)]*[, ]/,list=select.split(/,(?![^()]*\))/);
    if(list.some(q=>later.test(q))&&(/:(?:is|where)\b/.test(select)||!list.every(q=>later.test(q))))hit(file,'a selector that takes the whole rule along',select);
    rule(file,select,body)
  }
  for(const m of css.matchAll(/@(?:container|layer|property|scope)\b|@media[^{]*[<>]=?[^{]*\{/g))hit(file,'a later kind of rule',m[0])
}

// ---- The check itself: it finds what it is there for, and lets pass what has a way round.
const finds=(f,...v)=>{const n=hits.length;f('try',...v);return hits.splice(n).length};
for(const bad of ['const a=[1].flatMap(x=>x)','x.at(-1)','[1,2].at(i)','a.at(a.length-1)','s.replaceAll("a","b")','[[1]].flat()','Object.fromEntries(q)','structuredClone(q)','await go()','s.match(/(?<=a)b/)','s.match(/(?<n>b)/)','Promise.allSettled(q)','globalThis.x=1','p.finally(f)','const n=1n','new AudioContext()',
  'c.createStereoPanner().pan.value=1','addEventListener("pointerdown",f)','m.innerHTML=`<svg><use href="#a"/></svg>`','const s="uniform sampler2D q;void main(){gl_FragColor=texture(q,v);}"','const c="#a{display:flex;gap:1em}"','const c="#a{inset:0}"','e.style.cssText="height:100dvh"','new ResizeObserver(f)'])assert(finds(script,bad)>0,'not found: '+bad);
for(const good of ['m.at(0,1,2)','a.includes(1)','const {b,...c}=a;let d=a?.b??1','const C=window.AudioContext||window.webkitAudioContext;new C()','if(c.createStereoPanner){c.createStereoPanner()}else other()','const s="uniform sampler2D q;void main(){gl_FragColor=texture2D(q,v);}"','const c="#a{height:100vh;height:100dvh}"',
  'if(window.PointerEvent)addEventListener("pointerdown",f)','const c="#a{top:0;left:0;right:0;bottom:0;inset:0}"','m.innerHTML=`<svg><use href="#a" xlink:href="#a"/></svg>`','// a.flatMap() is not allowed'])assert.equal(finds(script,good),0,'no fault: '+good);

const files=all('src').filter(f=>f.endsWith('.js')&&!/street-shapes/.test(f));
for(const f of files)script(f,readFileSync(join(root,f),'utf8'));
const sheets=['public/style.css','public/races.css','public/parent.css'];for(const f of sheets)styles(f,readFileSync(join(root,f),'utf8'));
// Nobody lowers what stands in the page itself, not even the syntax.
const pages=['public/index.html','public/parent.html'];
for(const f of pages){
  const html=readFileSync(join(root,f),'utf8').replace(/<!--[^]*?-->/g,'');uses(f,html);
  for(const m of html.matchAll(/<style[^>]*>([^]*?)<\/style>/g))styles(f,m[1]);
  for(const m of html.matchAll(/ style="([^"]*)"/g))rule(f,'style=',m[1]);
  for(const m of html.matchAll(/<script(?![^>]*src=)[^>]*>([^]*?)<\/script>/g)){
    script(f,m[1]);const make=target=>esbuild.transformSync(m[1],{target,legalComments:'none',logLevel:'silent'}).code;
    if(make('safari11')!==make('esnext'))hit(f,'syntax that nobody lowers here',m[1])
  }
}
if(hits.length)console.log(hits.join('\n'));
assert.equal(hits.length,0,hits.length+' places an old Safari does not know');
console.log('PASS · nothing in '+files.length+' scripts, '+sheets.length+' styles and '+pages.length+' pages that Safari 11 does not know');
