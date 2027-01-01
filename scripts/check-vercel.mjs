// macOS only. Usage: node scripts/check-vercel.mjs /path/to/node_modules/.bin/vercel [--public-only]
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {
  cpSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, readlinkSync,
  realpathSync, rmSync, writeFileSync
} from 'node:fs';
import {homedir, tmpdir} from 'node:os';
import {basename, dirname, isAbsolute, join, relative, resolve, sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {album} from '../build.mjs';

const root = fileURLToPath(new URL('../',import.meta.url));
const [cli,flag,...extra] = process.argv.slice(2);
assert(cli && (!flag || flag === '--public-only') && !extra.length,
  'Provide a cached Vercel CLI path, optionally followed by --public-only.');
const sandbox = '/usr/bin/sandbox-exec';
assert(process.platform === 'darwin' && existsSync(sandbox),
  'A macOS network sandbox is required. Refusing an unrestricted build.');
const json = file => JSON.parse(readFileSync(file,'utf8'));

// Vercel's native launcher downloads builders. The matching JS CLI bundled
// in this same installation resolves the already installed builders locally.
const cliDir = dirname(dirname(realpathSync(cli)));
const modules = dirname(cliDir);
const support = join(modules,'@vercel/cli-support');
const version = json(join(cliDir,'package.json')).version;
assert.equal(basename(cliDir),'vercel');
assert.equal(basename(modules),'node_modules');
assert.equal(json(join(support,'package.json')).version,version);
const entry = join(support,'dist/vc.js');
assert(existsSync(entry) && existsSync(join(root,'node_modules')),
  'The local CLI and project dependencies must already be installed.');

// Which files go up is asked of the function that a deployment asks, with .vercelignore as it is.
const chunks=join(support,'dist/chunks');
let tree;
for (const file of readdirSync(chunks)) {
  if (tree || !readFileSync(join(chunks,file),'utf8').includes('buildFileTree:()=>')) continue;
  for (const [name,load] of Object.entries(await import(join(chunks,file)))) if (/^require_dist/.test(name)) tree=tree || load().buildFileTree;
}
assert(tree,'This version of the Vercel tool keeps its list of files somewhere else');
const up=new Set((await tree(root,{isDirectory:true,prebuilt:false},()=>{})).fileList.map(file=>relative(root,file)));
const family=existsSync(join(root,'.env.family'));
// The site of a family without its far.json would show made-up houses round the yard, and nobody would notice.
assert(!family||existsSync(join(root,'private/street/far.json'))||process.env.MADE_UP_FAR,'private/street/far.json is missing: made-up houses would stand round the yard. MADE_UP_FAR=1 if that is meant.');
const street=['street-summer.jpg','street-winter.jpg','street-shapes.js'];
for (const path of ['build.mjs',...street.map(f=>'art/street/'+f),...(family?['.env.family',...[...street,'far.json'].map(f=>'private/street/'+f).concat('private/music/songs.json').filter(f=>existsSync(join(root,f)))]:[])]) {
  assert(up.has(path),path+' would not be uploaded');
}
for (const path of up) assert(!/(^|\/)\.env(?!\.family$)|^private\/(?!street(\/|$)|music(\/songs\.json)?$)|^(handoff|scripts|tests|previous|preview|\.vercel)\/|\.md$/.test(path),path+' would be uploaded');
const files=(dir,from=dir)=>readdirSync(dir,{withFileTypes:true}).flatMap(f=>
  f.isDirectory()?files(join(dir,f.name),from):[relative(from,join(dir,f.name))]);

function build(temp) {
  const project = join(temp,'project'), home = join(temp,'home'), scratch = join(temp,'tmp');
  const config = join(project,'.vercel');
  for (const dir of [home,scratch,config]) mkdirSync(dir,{recursive:true});
  // Never copy account files, .env, a linked project, previous builds or git history.
  // .env.family is the exception: the build needs it, and it is no secret of the server.
  const inputs = ['build.mjs','art','private/street','private/music/songs.json','.env.family','api','lib','middleware.js','node_modules','package.json','package-lock.json',
    'public','server.mjs','vercel.json','.vercelignore'];
  // The parent and art handlers use the same validation modules as the game.
  if (!flag) inputs.push('src'); else inputs.push(...['study-rules.js','study-topics.js','tickets.js','parent-record.js','ipad.js','home/art-format.js'].map(f=>'src/'+f));
  for (const input of inputs) {
    const source = join(root,input);
    if (!existsSync(source)) continue;
    mkdirSync(dirname(join(project,input)),{recursive:true});
    cpSync(source,join(project,input), {
      recursive:true, verbatimSymlinks:true,
      filter(file) {
        const name = basename(file);
        if (name.startsWith('.env') && input !== '.env.family' || ['.git','.npmrc','.vercel','.DS_Store'].includes(name)) return false;
        if (lstatSync(file).isSymbolicLink()) {
          const link = readlinkSync(file);
          assert(input === 'node_modules' && !isAbsolute(link) &&
            resolve(dirname(file),link).startsWith(source+sep),'Unexpected external symlink');
        }
        // What stays here must not help the build.
        return input === 'node_modules' || lstatSync(file).isDirectory() || up.has(relative(root,file));
      }
    });
  }
  const buildCommand = flag ? 'test -s public/game.js' : 'npm run build';
  if (flag) {
    const path = join(project,'vercel.json');
    writeFileSync(path,JSON.stringify({...json(path),buildCommand}));
  } else {
    // What a build has left here must not help the new one.
    for (const file of ['public/game.js','public/parent.js','src/street-shapes.js','public/street-summer.jpg','public/street-winter.jpg']) rmSync(join(project,file),{force:true});
  }
  // These dummy values exist only in the temporary, unlinked copy.
  writeFileSync(join(config,'project.json'),JSON.stringify({
    projectId:'prj_offline_check', orgId:'team_offline_check', projectName:'offline-check',
    settings:{framework:null,installCommand:'',buildCommand,outputDirectory:'public',
      rootDirectory:null,nodeVersion:'22.x',directoryListing:false}
  }));
  writeFileSync(join(config,'.env.production.local'),'');
  writeFileSync(join(home,'.npmrc'),'');

  const nodeBin = dirname(process.execPath);
  for (const path of [dirname(nodeBin),modules,temp]) {
    assert(!(homedir()+sep).startsWith(path+sep) && path!==sep,
      'A sandbox exception would expose the home directory.');
  }
  const literal = JSON.stringify;
  const profile = [
    '(version 1)', '(allow default)', '(deny network*)',
    '(deny file-read-data (subpath ' + literal(homedir()) + '))',
    '(allow file-read-data (subpath ' + literal(modules) + ') (subpath ' +
      literal(dirname(nodeBin)) + ') (subpath ' + literal(temp) + '))',
    '(deny file-write* (require-not (subpath ' + literal(temp) + ')))',
    '(allow file-write* (literal "/dev/null"))'
  ].join('\n');
  const env = {
    HOME:home, USER:'local', TMPDIR:scratch, PATH:nodeBin+':/usr/bin:/bin:/usr/sbin:/sbin',
    XDG_DATA_HOME:join(home,'data'), XDG_CONFIG_HOME:join(home,'config'), XDG_CACHE_HOME:join(home,'cache'),
    npm_config_userconfig:join(home,'.npmrc'), npm_config_cache:join(home,'npm'),
    npm_config_offline:'true', npm_config_audit:'false', npm_config_fund:'false',
    npm_config_update_notifier:'false', GIT_CONFIG_GLOBAL:'/dev/null', GIT_CONFIG_NOSYSTEM:'1',
    GIT_CEILING_DIRECTORIES:temp, VERCEL_TELEMETRY_DISABLED:'1', DO_NOT_TRACK:'1',
    NO_UPDATE_NOTIFIER:'1', __VERCEL_NATIVE_DOWNLOAD:'0', CI:'1', LANG:'en_US.UTF-8'
  };
  const result = spawnSync(sandbox,['-p',profile,process.execPath,entry,'build','--prod'],{
    cwd:project,env,stdio:['ignore','inherit','inherit'],timeout:120000
  });
  if (result.error) throw result.error;
  assert.equal(result.status,0,'Offline Vercel build failed');

  const out=join(config,'output');
  const routes=json(join(out,'config.json')).routes;
  const builds=json(join(out,'builds.json'));
  assert.equal(builds.target,'production');
  assert.equal(builds.cliVersion,version);
  for (const file of ['index.html','game.js','parent.html','parent.js','parent.css','style.css','street-summer.jpg','street-winter.jpg']) assert(existsSync(join(out,'static',file)),file);
  const functions=['api/duo','api/yard','api/art'];
  for (const name of ['api/family.js','api/parent.js','middleware.js']) {
    if (!existsSync(join(project,name))) console.warn('Not checked (file absent): '+name);
  }
  if (existsSync(join(project,'api/family.js'))) functions.push('api/family');
  if (existsSync(join(project,'api/parent.js'))) functions.push('api/parent');
  if (existsSync(join(project,'middleware.js'))) {
    functions.push('middleware');
    const middleware = routes.findIndex(route=>route.middlewarePath==='middleware');
    assert(middleware>=0 && middleware<routes.findIndex(route=>route.handle==='filesystem'),
      'Expected middleware before the filesystem route');
  }
  for (const name of functions) {
    const dir=join(out,'functions',name+'.func');
    const details=json(join(dir,'.vc-config.json'));
    assert(existsSync(join(dir,details.handler || details.entrypoint)));
    if (name==='api/duo' || name==='api/yard' || name==='api/art') {
      assert(details.runtime.startsWith('nodejs'));
      if (name==='api/art') assert(existsSync(join(dir,'src/home/art-format.js')),'album validation');
      for (const pkg of name==='api/art'?['ioredis']:['ws','ioredis']) assert(existsSync(join(dir,'node_modules',pkg,'package.json')),pkg);
    }
    console.log(name,details.runtime);
  }
  // The site shows what is in public/ and nothing else; the servers do not carry the family's files either.
  const shown=files(join(out,'static')).sort(), meant=files(join(project,'public')).sort();
  assert.deepEqual(shown,meant);
  for (const file of files(out)) {
    assert(!/(^|\/)\.env|(^|\/)(private|art|handoff)\//.test(file.replace(/^functions\/[^]*?node_modules\/.*/,'')),file+' must not be there');
    if (!/node_modules/.test(file)) assert(!/CHILD_NAME\s*=|HOUSES\s*=|STREET_SIGN\s*=/.test(readFileSync(join(out,file),'latin1')),file+' holds .env.family');
  }
  if (!flag) {
    const set=album();
    for (const file of street.slice(0,2)) assert(readFileSync(join(out,'static',file)).equals(readFileSync(join(set,file))),file+' is of the other set');
  }
  console.log('PASS · offline Vercel production build · '+(flag?'existing public':'rebuilt from source, '+(family?'the game of the family':'the made-up game')));
}

const temp=realpathSync(mkdtempSync(join(tmpdir(),'lili-vercel-check-')));
try {
  build(temp);
} finally {
  rmSync(temp,{recursive:true,force:true});
}
