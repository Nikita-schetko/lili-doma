"""Pack only the game and its build inputs. Never walk the workspace or home."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import os
import re
import tempfile

ROOT = Path(__file__).resolve().parent.parent
ASSETS = {
    'public/index.html', 'public/game.js', 'public/game.js.LEGAL.txt',
    'public/parent.html', 'public/parent.js', 'public/parent.css',
    'public/style.css', 'public/races.css', 'public/icon.png', 'public/og.jpg', 'public/robots.txt',
    'public/street-summer.jpg', 'public/street-winter.jpg',
    'public/CREDITS.txt', 'public/LICENSE-three.txt', 'public/fonts/OFL.txt',
    'public/fonts/nunito-cyrillic-900-normal.woff2', 'public/fonts/nunito-latin-900-normal.woff2'
}
FILES = ASSETS | {
    'server.mjs', 'middleware.js', 'lib/access.js', 'lib/base.js', 'lib/yard-post.js', 'lib/line-diary.js', 'api/duo.js', 'api/yard.js', 'api/family.js', 'api/parent.js',
    'package.json', 'package-lock.json', 'vercel.json', '.vercelignore', '.gitignore', 'build.mjs', '.env.family.example',
    '.env.work.example', '.githooks/pre-push',
    'art/street/street-summer.jpg', 'art/street/street-winter.jpg', 'art/street/street-shapes.js',
    'README.md', 'DUO.md', 'scripts/pack.py', 'scripts/check-vercel.mjs', 'scripts/check.mjs',
    'scripts/private-check.mjs', 'scripts/street-photo.mjs', 'scripts/street-photo-page.js', 'scripts/street-photo-plan.js',
    'src/paws.ulaw', 'src/meow.ulaw', 'src/woof.ulaw', 'src/yip.ulaw'
}
# The archive of the family builds the game of the family. It is not for strangers.
FAMILY = {'.env.family', 'private/street/street-summer.jpg', 'private/street/street-winter.jpg', 'private/street/street-shapes.js', 'private/street/far.json', 'private/music/songs.json'}
FILES |= {f for f in FAMILY if (ROOT/'.env.family').is_file() and (ROOT/f).is_file()}
for pattern in ['src/*.js', 'src/yard/*.js', 'src/yard/play/*.js', 'src/home/*.js', 'tests/*.cjs', 'tests/*.mjs']:
    FILES.update(str(f.relative_to(ROOT)) for f in ROOT.glob(pattern))

actual = {str(f.relative_to(ROOT)) for f in (ROOT/'public').rglob('*')
          if f.is_file() and f.name != '.DS_Store'}
if actual != ASSETS:
    raise RuntimeError('Unexpected/missing public assets: '+str(actual ^ ASSETS))
if b'liliTest' in (ROOT/'public/game.js').read_bytes():
    raise RuntimeError('Run npm run build to replace the debug bundle')
archive = ROOT/'Lili-3D.zip'
fd, scratch = tempfile.mkstemp(prefix='game-',suffix='.zip',dir=ROOT)
os.close(fd)
try:
    with ZipFile(scratch, 'w', compression=ZIP_DEFLATED, compresslevel=9) as out:
        for rel in sorted(FILES):
            file = ROOT/rel
            if file.resolve() != file or file.is_symlink() or not file.is_file():
                raise RuntimeError('Expected a regular project file: '+rel)
            if rel == 'README.md':
                # Screenshots stay local. Keep the description without dangling links.
                data = re.sub(r'\[([^\]]+)\]\(preview/[^)]+\)', r'\1', file.read_text())
                out.writestr(rel, data.encode('utf-8'))
            else:
                out.write(file, rel)
    with ZipFile(scratch) as check:
        if check.testzip() is not None or set(check.namelist()) != FILES:
            raise RuntimeError('ZIP check failed')
    os.replace(scratch, archive)
finally:
    Path(scratch).unlink(missing_ok=True)
print(f'{archive.name} · {len(FILES)} files · {archive.stat().st_size:,} bytes')
if '.env.family' in FILES:
    print('It holds the name and the numbers of .env.family: do not give it to strangers.')
