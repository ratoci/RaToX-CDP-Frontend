import re,glob,json,hashlib,sys
R=json.load(open('funcs.json'))
fam={'72263':'A','7465d':'B','72c15':'C','4ea30':'C'}
rows=[]
for f in sorted(glob.glob('strip/*.html')):
    p=f[6:-5]
    if p.startswith('CDP-'):continue
    t=open(f).read()
    body=re.sub(r'<script.*?</script>|<style.*?</style>','',t,flags=re.S)
    ids=set(re.findall(r'id="([^"]+)"',body))
    F=R[p]
    def has(*names): return any(n in F for n in names)
    shell='own'
    if 'trioSpecs' in t: shell='D trioSpecs'
    elif 'const fieldsFor' in t:
        if 'baktobak:{' in t or "baktobak:" in t[:t.find('const cfg')] and 'loop:' in t: shell='A'
        if 'doublets:' in t[:t.find('const cfg')]: shell='B'
        if 'stutter:' in t[:t.find('const cfg')]: shell='C'
        if 'pulserSpec' in t: shell='C+pulserSpec'
    ce = 'bce:'+F['buildCurveEditor'][0] if 'buildCurveEditor' in F else ('legacy' if 'cdp.breakpoint-curve' in t else '-')
    wasm=sorted(set(re.findall(r'([a-z0-9]+)\.wasm',t))-{'cdp-core'})
    feats=[]
    for name,cond in [
        ('roll',has('editRoll','paintRollNotes')),
        ('groups',has('regroup') or 'curveGroups' in t),
        ('bank',has('showSlot','syncBank') or 'bankSelect' in ids or 'bank' in ids),
        ('cuts',has('markerRows','cutView','writeCuts')),
        ('events','eventSelect' in ids or has('selectEvent')),
        ('score','scoreText' in ids or has('scoreText')),
        ('regions',p=='Repeater' or 'regionTable' in ids),
        ('route',p=='ZigZag'),
        ('segments',has('detectSyllables')),
        ('faults','ENGINE_FAULTS' in t),
        ('kept','kept' in body.lower() and 'region' in body.lower()),
        ('bpm','bpm' in ids),('sampling','sampling' in ids),
        ('manual','manual' in ids),('path','modePath' in ids),('mode','mode' in ids),
        ('multiOut',p in('Shrink',) or 'outputSelect' in ids),
    ]:
        if cond: feats.append(name)
    rows.append(dict(page=p,shell=shell,curve=ce,wasm=','.join(wasm),feats=feats,nfunc=len(F),js=sum(v[1] for v in F.values())//1000))
json.dump(rows,open('inv.json','w'),indent=1)
for r in rows: print(r['page'].ljust(13),r['shell'].ljust(13),r['curve'].ljust(11),r['wasm'].ljust(16),' '.join(r['feats']))
