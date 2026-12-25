// The guard of the open repository, scripts/private-check.mjs, in small repositories of its own: it
// finds private things in files, names, pictures, commits and their authors, and lets the rest through.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {randomBytes} from 'node:crypto';
import {chmodSync,copyFileSync,mkdirSync,mkdtempSync,realpathSync,rmSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('..',import.meta.url)),temp=realpathSync(mkdtempSync(join(tmpdir(),'lili-guard-'))),dir=join(temp,'game'),bare=join(temp,'open.git');
const env={PATH:process.env.PATH,HOME:temp,TZ:'UTC',GIT_CONFIG_GLOBAL:'/dev/null',GIT_CONFIG_NOSYSTEM:'1',GIT_CONFIG_COUNT:'0'};
const run=(cmd,args,more={})=>{const r=spawnSync(cmd,args,{cwd:dir,env:{...env,...more},encoding:'utf8'});return {ok:r.status===0,text:r.stdout+r.stderr}};
const git=(...a)=>{const r=run('git',a);assert(r.ok,a.join(' ')+'\n'+r.text);return r.text};
const put=(path,body)=>{mkdirSync(dirname(join(dir,path)),{recursive:true});writeFileSync(join(dir,path),body)};
const check=(...a)=>run(process.execPath,['scripts/private-check.mjs',...a]);
const who=['-c','user.name=somebody','-c','user.email=somebody@users.noreply.github.com'];
const commit=(words,as=who)=>{git('add','-A');git(...as,'commit','-q','--allow-empty','-m',words)};
try{
  mkdirSync(join(dir,'scripts'),{recursive:true});mkdirSync(join(dir,'.githooks'));
  copyFileSync(root+'scripts/private-check.mjs',join(dir,'scripts/private-check.mjs'));copyFileSync(root+'.githooks/pre-push',join(dir,'.githooks/pre-push'));chmodSync(join(dir,'.githooks/pre-push'),0o755);
  put('.gitignore','.env*\nprivate/\n');
  git('init','-q','-b','main');git('init','-q','--bare',bare);git('remote','add','origin',bare);git('config','core.hooksPath','.githooks');

  // ---- Without the private files: the general patterns, and it says so
  put('src/a.js','// house 5, дом 3, houses 7 and 12, 5А\n');git('add','-A');
  let r=check('--files');assert(r.ok,r.text);assert(/no \.env\.family and no \.env\.work/.test(r.text));
  const code=randomBytes(16).toString('hex'),general={
    'the code of a room':['#yard='+code+'.'+code,'?x=1#lili='+code],'a link past':['og.jpg?_vercel_'+'share='+'Ab3'.repeat(8)],'an address of Vercel':['https://my-game-1a2b.vercel'+'.app/'],
    'a folder of somebody':['cd /Use'+'rs/anna/game'],'an e-mail address':['anna.b@mail'+'.org'],'a password in an address':['rediss'+'://default:abc123'+'@host.example.com:6379'],'a private key':['-----BEGIN '+'PRIVATE KEY-----'],
    'a map with its turn or scale':['from Open'+'StreetMap, turned 12.5'+'°','OS'+'M, drawn at 70 '+'%','мас'+'штаб 1:3, взято из Open'+'StreetMap'],
    'a place on a map':['point 41.89'+'021, 12.49'+'223','lat'+': 41.9','https://www.open'+'streetmap.org/way/1'],
    'drawn from private pictures':['drawn from the family'+' photos','modelled after old'+' panoramas','a photo of'+' the house','нарисовано по семейным'+' фото'],
    'a thing as it is in life':['they really'+' stand here','the real'+' ones that stand below',"the family's"+' own car','как настоящий'+' двор'],
    'the age of a child':['девочка'+' 9 лет','ребёнку'+' 4 года','a nine-year'+'-old girl','шести'+'летняя'],
    'the letters of a country':["c.fillText('X"+"Z',1,2)"],'a letter that Russian does not have':['Ки'+String.fromCharCode(0x457)+'в']
  };
  // Every sample on a line of its own, and the guard has to name each line and why.
  const finds=samples=>{
    const all=samples.flatMap(([what,texts])=>texts.map(t=>[what,t]));put('notes.md',all.map(q=>q[1]).join('\n'));git('add','-A');const r=check('--files');assert(!r.ok);
    all.forEach(([what,t],i)=>assert(r.text.split('\n').some(l=>l.startsWith('notes.md:'+(i+1)+'  '+what)),what+' in «'+t+'»:\n'+r.text));git('rm','-q','-f','notes.md')
  };
  const passes=texts=>{put('notes.md',texts.join('\n'));git('add','-A');const r=check('--files');assert(r.ok,r.text);git('rm','-q','-f','notes.md')};
  finds(Object.entries(general));
  passes(['© Open'+'StreetMap contributors, ODbL','без настоящих'+' адресов','she really stands still','a photo of Lili','[41.89021,12.49223]','девочка бежит','fillText(\'P\',1,2)']);
  passes(['yard='+'a'.repeat(32),'npm i playwright@1.58.2','noreply@anthropic.com','redis://127.0.0.1:6379','git@github.com:me/x.git','https://example.vercel.app']);

  // ---- With them
  put('.env.family','CHILD_NAME=Ксюша\nHOUSES=5:91,3:92\nSTREET_SIGN=улица|ТИХИХ|СОСЕН\nBUS_STOP=Улица Тихих Сосен\nPLATE_STRIPES=ff0000:9\nPLATE_LETTERS=QX\n');put('.env.work','SITE=https://our-place.example\nVERCEL_TEAM=the-team-77\nMAIN_FOLDER=~/Work/secret-folder\nPRIVATE_WORDS=Кузнецов*,Заречная,School 8\n');
  put('private/street/street-summer.jpg',Buffer.from([255,216,0,1,2,3]));put('private/HOME.md','at home');
  put('private/street/far.json',JSON.stringify({neighbours:[{id:'3',wings:[[-61.5,-0.7,12,13.25]]}],school:{x0:-5,x1:0.5,z0:7.25,z1:9}}));
  put('private/music/songs.json',JSON.stringify([{title:'Соня поёт',bpm:100,p:{A:{t:'C2E2G2E2|F2A2c2A2'}}}]));git('add','-A');
  assert(!/^private|\.env/m.test(git('ls-files')));r=check('--files');assert(r.ok,r.text);assert(!/Only the general/.test(r.text));
  finds([
    ['the number of a house',['дом 91','к дому № 92','house 91','houses 5 and 92',"'house-91-low'","add('plate91')","{id:'92',levels:9}",'будка 91А','<text x="3">91</text>',"c.fillText('92',w/2)",'дома 5, 3 и 91','corner91','Number 91','play92()']],
    ['a word of the street sign',['сосен','на ТИХИХ']],['the letters of the number plate',["q='QX'"]],['a far house of far.json',['[-61.5,-.7,12,13.25]','-61.5, -0.7, 12, 13.25']],['a place of far.json',['{x0:-5,x1:.5,z0:7.25,z1:8}']],
    ['the name of the child',['Ксюша','ксюши','Ксюшей','«Ура, \\u041a\\u0441\\u044e\\u0448\\u0430!»']],['a tune of the family',["{t:'C2E2G2E2|F2A2c2A2'}"]],['a private word',['кузнецова','улица Заречная','school  8']],
    ['SITE of .env.work',['our-place.example']],['VERCEL_TEAM',['the-team-77']],['MAIN_FOLDER',['cd secret-folder']]
  ]);
  put('src/d.js','// from the house\n// 91 on\n');git('add','-A');r=check('--files');assert(!r.ok&&r.text.includes('src/d.js:1  the number of a house'),r.text);git('rm','-q','-f','src/d.js');
  put('src/Кузнецов.js','x');git('add','-A');r=check('--files');assert(!r.ok&&r.text.includes('src/Кузнецов.js  a private word in the name of the file'),r.text);git('rm','-q','-f','src/Кузнецов.js');
  // Numbers that mean something else are nobody's business.
  passes(['91 cm, #91А, 0x91, 915А, plate 910, дом 5, 91 %, house 91.5 m','corner 91px, number 915, home 91 cm','`qx`','-61.5,-.7,12,13.5','улица']);
  passes(['house 5','заречная2, переКузнецов',"{t:'C2E2G2E2|F2A2c2G2'}",'Соня поёт']);
  // A picture tells nothing in words: the copy of a private one is known by its bytes.
  put('public/x.jpg',Buffer.from([255,216,0,1,2,3]));git('add','-A');r=check('--files');assert(!r.ok&&r.text.includes('the same as private/street/street-summer.jpg'),r.text);git('rm','-q','-f','public/x.jpg');
  git('add','-f','private/HOME.md');r=check('--files');assert(!r.ok&&r.text.includes('private/HOME.md  a file that stays at home'));git('rm','-q','--cached','private/HOME.md');

  // ---- Commits on their way
  commit('A clean beginning');r=check();assert(r.ok,r.text);assert(/1 commits/.test(r.text));
  let p=run('git',['push','origin','main']);assert(p.ok,p.text);
  put('src/b.js','// дом 91\n');commit('One more');git('rm','-q','src/b.js');commit('It is out again');
  r=check('--files');assert(r.ok,'the files are clean');r=check();assert(!r.ok&&/src\/b\.js in [0-9a-f]+:1 {2}the number of a house/.test(r.text),'an old commit brings it along:\n'+r.text);
  p=run('git',['push','origin','main']);assert(!p.ok&&/STOP/.test(p.text),'the hook lets it out:\n'+p.text);
  git('reset','-q','--hard','origin/main');
  for(const [words,as] of [['For Ксюша',who],['Fine',['-c','user.name=Кузнецов','-c','user.email=a@users.noreply.github.com']],['Fine',['-c','user.name=me','-c','user.email=me@mail'+'.org']]]){
    commit(words,as);p=run('git',['push','origin','main']);assert(!p.ok&&/commit [0-9a-f]{8}:\d+ {2}/.test(p.text),words+'\n'+p.text);git('reset','-q','--hard','origin/main')
  }
  git(...who,'tag','-a','v1','-m','for Ксюша');p=run('git',['push','origin','v1']);assert(!p.ok,'a tag tells it: '+p.text);
  put('src/c.js','// all is well, house 5\n');commit('Fine');assert(!/time zone/.test(check().text));
  git('reset','-q','--soft','HEAD~1');p=run('git',[...who,'commit','-q','-m','Fine'],{TZ:'Asia/Tokyo'});assert(p.ok,p.text);r=check();assert(r.ok&&/time zone/.test(r.text),r.text);p=run('git',['push','origin','main','main:other']);assert(p.ok,p.text);
  p=run('git',['push','origin',':other']);assert(p.ok,'a branch may go: '+p.text)
}finally{rmSync(temp,{recursive:true,force:true})}
console.log('PASS · the guard: patterns, private values, names of files, pictures, old commits, authors, tags, the hook');
