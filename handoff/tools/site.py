#!/usr/bin/env python3
"""Who plays on the site, and does the server complain. Only reads.
  python3 handoff/tools/site.py                 the visits of the last 30 minutes, main site and trials
  python3 handoff/tools/site.py 3h              the same for three hours
  python3 handoff/tools/site.py watch 18:00     looks every minute until 18:00, ends at once at the first complaint of the server
Needs the Vercel tool, signed in on this computer, and the main folder, which is linked to the project:
MAIN_FOLDER in .env.work, see .env.work.example."""
import collections,datetime,json,os,re,subprocess,sys,time
from concurrent.futures import ThreadPoolExecutor
def work(name):
    file=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','..','.env.work')
    for l in open(file,encoding='utf8') if os.path.exists(file) else []:
        k,_,v=l.partition('=')
        if k.strip()==name and v.strip():return os.path.expanduser(v.strip().strip('"\''))
P=os.environ.get('LILI_MAIN') or work('MAIN_FOLDER') or sys.exit('Which folder is linked to the site? Write MAIN_FOLDER into .env.work, see .env.work.example.')
# The `vercel` installed on this computer is too old for these logs.
V=['npx','--yes','vercel@65.17.0']
def rows(kind,env,since):
    r=subprocess.run(V+['logs']+kind+['--environment',env,'--since',since,'--limit','2000','--json'],cwd=P,capture_output=True,text=True,timeout=90);o=[];ok=False
    for l in r.stdout.splitlines():
        try:d=json.loads(l)
        except ValueError:continue
        ok=ok or d.get('type')=='summary'
        if 'data' in d:o.append(d['data'])
    if not ok:raise RuntimeError(re.sub(r'[0-9a-f]{32}','…',r.stderr)[-200:])
    return o
def when(r):
    t=r['timestamp'];return datetime.datetime.fromtimestamp(t/1000) if isinstance(t,(int,float)) else datetime.datetime.fromisoformat(str(t).replace('Z','+00:00')).astimezone().replace(tzinfo=None)
def device(a):
    a=a or '';m=re.search(r'Version/([\d.]+)',a);return 'Android Chrome' if 'Android' in a else 'computer Chrome' if 'Chrome' in a else 'iPad or Mac Safari '+m.group(1) if m else 'other'
path=lambda r:r['requestPath'].split('?')[0]
what={'/':'opens the page','/api/yard':'line to the common yard','/api/duo':'line to the games for two','/api/family':'signs in or invites'}
def complaints(words):return [str(x.get('message')).split('\n')[0][:180] for x in words if str(x.get('level')) in('error','fatal','warning') or 'yard:' in str(x.get('message'))]
if len(sys.argv)>1 and sys.argv[1]=='watch':
    h,m=map(int,sys.argv[2].split(':'));end=datetime.datetime.now().replace(hour=h,minute=m,second=0);seen={};missed=0
    if end<=datetime.datetime.now():sys.exit('%s is over already'%sys.argv[2])
    while datetime.datetime.now()<end:
        try:
            bad=complaints(rows([],'production','4m'))
            for r in rows(['requests'],'production','4m'):seen[r['requestId']]=(path(r),r['httpStatus'])
            bad+=['error %s %s'%(s,p) for p,s in seen.values() if s>=500]
            if bad:print('\n'.join(['THE SERVER COMPLAINS']+bad[:8]));break
        except Exception:missed+=1
        time.sleep(55)
    print('missed looks',missed);[print(n,*k) for k,n in collections.Counter(seen.values()).most_common(8)]
else:
    since=sys.argv[1] if len(sys.argv)>1 else '30m'
    with ThreadPoolExecutor(3) as pool:main,trials,words=[f.result() for f in [pool.submit(rows,*a) for a in((['requests'],'production',since),(['requests'],'preview',since),([],'production',since))]]
    for name,o in(('MAIN SITE',main),('OLD TRIALS',trials)):
        print('==',name)
        for r in sorted(o,key=when):
            if r['httpStatus']!=401 and (path(r) in what or r['httpStatus']>=400):print(when(r).strftime('%H:%M:%S'),r['httpStatus'],device(r.get('clientUserAgent')),'|',what.get(path(r),path(r)))
    door=collections.Counter(device(r.get('clientUserAgent')) for r in main if path(r)=='/' and r['httpStatus']==401)
    print('== stood at the password:',', '.join('%s %d times'%k for k in door.items()) or 'nobody')
    lines=sorted((x for x in words if str(x.get('message')).startswith('line: ')),key=when)
    print('== lines that have ended (the way there and back; a silent page had its screen off):','' if lines else 'none');[print(when(x).strftime('%H:%M:%S'),str(x.get('message'))[6:160].strip()) for x in lines]
    print('== the server complains:',complaints(words) or 'no')
