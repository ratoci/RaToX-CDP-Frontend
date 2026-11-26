import re,glob,hashlib,json,collections
def main_script(t):
    ms=[m for m in re.finditer(r'<script([^>]*)>(.*?)</script>',t,re.S) if 'type=' not in m.group(1)]
    return ms[-1].group(2) if ms else ''
def funcs(js):
    # top-level function declarations, brace matching naive (ignores strings)
    out={}
    for m in re.finditer(r'^(?:async\s+)?function\s*\*?\s*([A-Za-z_$][\w$]*)\s*\(',js,re.M):
        i=js.index('{',m.end()); d=0; j=i
        while j<len(js):
            c=js[j]
            if c=='{': d+=1
            elif c=='}':
                d-=1
                if d==0: break
            j+=1
        body=js[m.start():j+1]
        norm=re.sub(r'\s+',' ',body)
        out[m.group(1)]=(hashlib.md5(norm.encode()).hexdigest()[:6],len(body))
    return out
R={}
for f in sorted(glob.glob('*.html')):
    if f.startswith('CDP-'): continue
    R[f[:-5]]=funcs(main_script(open(f).read()))
json.dump(R,open('../funcs.json','w'))
cnt=collections.Counter(n for v in R.values() for n in v)
for n,c in cnt.most_common(): 
    hs=collections.Counter(R[p][n][0] for p in R if n in R[p])
    print(c,n,len(hs), hs.most_common(3))
