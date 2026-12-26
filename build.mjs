// Builds public/game.js and public/parent.js and lays the pictures of the street beside it.
//   npm run build            as it is published
//   npm run debug            readable, with window.liliTest
//   node build.mjs pictures  only the pictures and their shapes, for the tests of Node
// The code knows made-up numbers, signs and far houses and no name. What a family has of its own stands
// in .env.family, see .env.family.example, and in private/street: its pictures and far.json, the backdrop
// behind the yard, see src/yard/far.js. MADE_UP=1 builds the made-up game although the files are there.
import {copyFileSync,existsSync,readFileSync,realpathSync} from 'node:fs';
import {dirname,join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {parseEnv} from 'node:util';
import {parts} from './src/yard/far.js';
import {check,STYLES} from './src/jukebox.js';

const root=fileURLToPath(new URL('.',import.meta.url));
// The houses with a number in src/yard: ours first, then the neighbours.
const known=['5','3','7','12','10','14'];

// What src/own.js and src/yard/far.js get: {child,houses}, and address, stop, badge, far where the family
// has its own. A slip of the pen must not end up on a wall, so it stops here.
export function family(file=root+'.env.family'){
  if(process.env.MADE_UP||!existsSync(file))return {child:'',houses:{}};
  const own=parseEnv(readFileSync(file,'utf8')),houses={};
  for(const pair of (own.HOUSES||'').split(',').map(s=>s.trim()).filter(Boolean)){
    const [,made,real]=/^(\d+)\s*:\s*(\d{1,3})$/.exec(pair)||[];
    if(!known.includes(made)||houses[made])throw Error('.env.family: HOUSES has to be like 5:1,3:2 with the made-up numbers '+known.join(', ')+', each of them once');
    houses[made]=real
  }
  const all={child:(own.CHILD_NAME||'').trim(),houses},said=k=>(own[k]||'').trim(),stop=why=>{throw Error('.env.family: '+why)};
  if(said('STREET_SIGN')){
    all.address=said('STREET_SIGN').split('|').map(s=>s.trim());
    if(all.address.length!==3||!all.address.every(Boolean))stop('STREET_SIGN has to be three lines like улица|ПЕРВОЕ|ВТОРОЕ')
  }
  if(said('BUS_STOP'))all.stop=said('BUS_STOP');
  if(said('PLATE_STRIPES')||said('PLATE_LETTERS')){
    const stripes=said('PLATE_STRIPES').split(',').map(s=>/^\s*([0-9a-f]{6}):(\d{1,2})\s*$/i.exec(s));
    if(!stripes.every(Boolean)||!/^\p{L}{1,3}$/u.test(said('PLATE_LETTERS')))stop('the edge of the number plate needs both, PLATE_STRIPES like ff0000:14,0000ff:14 (colour and height) and PLATE_LETTERS');
    all.badge={stripes:stripes.map(([,color,h])=>[color,Number(h)]),letters:said('PLATE_LETTERS')}
  }
  const yonder=join(dirname(file),'private/street/far.json');
  if(existsSync(yonder)){
    all.far=JSON.parse(readFileSync(yonder,'utf8'));
    const lost=[...parts,'view'].filter(k=>!all.far[k]);if(lost.length)throw Error(yonder+' has no '+lost.join(', ')+', see src/yard/far.js and scripts/street-photo-plan.js')
  }
  const tunes=join(dirname(file),'private/music/songs.json');
  if(existsSync(tunes))all.songs=score(JSON.parse(readFileSync(tunes,'utf8')),tunes);
  return all
}
// The tunes of the family for the toy speaker: a list of songs as src/jukebox.js reads them, `st` the band that plays one.
// Only the notes go into the game: no title, no remark, whatever else the file may say.
const fields=['bpm','m','g','sw','c','r','b','d','p','f'];
export function score(list,file='songs.json'){
  if(!Array.isArray(list))throw Error(file+' has to be a list of songs');
  return list.map((song,i)=>{
    const out={};for(const k of fields)if(song[k]!==undefined)out[k]=song[k];
    const {wrong}=check(out);if(wrong.length)throw Error(file+', song '+(i+1)+': '+wrong.join('; '));
    if(song.st!==undefined&&!STYLES.includes(song.st))throw Error(file+', song '+(i+1)+': st has to be one of '+STYLES.join(', '));
    if(song.st)out.st=song.st;
    return out
  })
}
// The windows of the flat show the same numbers, signs and houses, so every family has pictures of its own.
export const pictures=['street-summer.jpg','street-winter.jpg','street-shapes.js'];
export const album=(own=family())=>root+(Object.keys(own.houses).length||own.address||own.stop||own.badge||own.far?'private/street/':'art/street/');
export function hang(from=album()){
  for(const name of pictures){
    if(!existsSync(from+name))throw Error(from+name+' is not there. node scripts/street-photo.mjs makes it.');
    const to=root+(name.endsWith('.js')?'src/':'public/')+name;
    if(!existsSync(to)||!readFileSync(to).equals(readFileSync(from+name)))copyFileSync(from+name,to)
  }
}

async function make(debug){
  const own=family(),game={...own};hang();
  // Only the camera of scripts/street-photo.mjs asks for this part.
  if(own.far){const {view,...far}=own.far;game.far=far}
  // Russian as it is, not as \u0420: 135 KB less. The page and the server both say utf-8.
  await (await import('esbuild')).build({
    absWorkingDir:root,entryPoints:['src/main.js'],outfile:'public/game.js',bundle:true,minify:!debug,target:'safari11',
    loader:{'.ulaw':'binary'},legalComments:'linked',charset:'utf8',logLevel:'info',define:{DEBUG:String(debug),FAMILY:JSON.stringify(game)}
  });
  // The page of the grown up is no part of the game: a small script of its own, without names and numbers.
  await (await import('esbuild')).build({absWorkingDir:root,entryPoints:['src/parent.js'],outfile:'public/parent.js',bundle:true,minify:!debug,target:'safari11',legalComments:'none',charset:'utf8',logLevel:'info'});
  const theirs=own.child||album(own).endsWith('/private/street/');
  console.log(theirs?'The game of the family, with .env.family'+(own.far?' and its own far houses':', BUT WITH MADE-UP FAR HOUSES: there is no private/street/far.json'):'The made-up game, without .env.family')
}
if(process.argv[1]&&realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))){
  if(process.argv[2]==='pictures')hang();else await make(process.argv[2]==='debug')
}
