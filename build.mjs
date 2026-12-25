// Builds public/game.js and lays the pictures of the street beside it.
//   npm run build            as it is published
//   npm run debug            readable, with window.liliTest
//   node build.mjs pictures  only the pictures and their shapes, for the tests of Node
// The code knows made-up numbers of houses and no name. What a family has of its own stands in
// .env.family, see .env.family.example. MADE_UP=1 builds the made-up game although the file is there.
import {copyFileSync,existsSync,readFileSync,realpathSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {parseEnv} from 'node:util';

const root=fileURLToPath(new URL('.',import.meta.url));
// The houses with a number in src/yard: ours first, then the neighbours.
const known=['5','3','7','12','10','14'];

// {child,houses}: what src/own.js gets. A slip of the pen must not end up on a wall, so it stops here.
export function family(file=root+'.env.family'){
  if(process.env.MADE_UP||!existsSync(file))return {child:'',houses:{}};
  const own=parseEnv(readFileSync(file,'utf8')),houses={};
  for(const pair of (own.HOUSES||'').split(',').map(s=>s.trim()).filter(Boolean)){
    const [,made,real]=/^(\d+)\s*:\s*(\d{1,3})$/.exec(pair)||[];
    if(!known.includes(made)||houses[made])throw Error('.env.family: HOUSES has to be like 5:1,3:2 with the made-up numbers '+known.join(', ')+', each of them once');
    houses[made]=real
  }
  return {child:(own.CHILD_NAME||'').trim(),houses}
}
// The windows of the flat show the same numbers, so every set of numbers has pictures of its own.
export const pictures=['street-summer.jpg','street-winter.jpg','street-shapes.js'];
export const album=(own=family())=>root+(Object.keys(own.houses).length?'private/street/':'art/street/');
export function hang(from=album()){
  for(const name of pictures){
    if(!existsSync(from+name))throw Error(from+name+' is not there. node scripts/street-photo.mjs makes it.');
    const to=root+(name.endsWith('.js')?'src/':'public/')+name;
    if(!existsSync(to)||!readFileSync(to).equals(readFileSync(from+name)))copyFileSync(from+name,to)
  }
}

async function make(debug){
  const own=family();hang();
  await (await import('esbuild')).build({
    absWorkingDir:root,entryPoints:['src/main.js'],outfile:'public/game.js',bundle:true,minify:!debug,target:'safari11',
    loader:{'.ulaw':'binary'},legalComments:'linked',logLevel:'info',define:{DEBUG:String(debug),FAMILY:JSON.stringify(own)}
  });
  console.log(own.child||Object.keys(own.houses).length?'The game of the family, with .env.family':'The made-up game, without .env.family')
}
if(process.argv[1]&&realpathSync(process.argv[1])===realpathSync(fileURLToPath(import.meta.url))){
  if(process.argv[2]==='pictures')hang();else await make(process.argv[2]==='debug')
}
