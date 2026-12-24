# 게임에 쓰인 글자만 남긴 글꼴을 만든다: 첫 화면·대전 글자(a)와 나머지(b)로 나눠, 첫 화면에서는 a 만 받게 한다.
# IBM Plex(OFL 1.1)는 'Plex' 가 예약 이름이라, 글자를 덜어 낸 글꼴의 이름은 Duel Sans KR / Duel Mono 로 바꾼다.
# 게임 글을 고쳐 새 글자가 생기면 다시 돌린다: python3 fonts.py <원본 글꼴 폴더>
#   → 이 폴더의 *.woff2 를 새로 만들고, ../index.html 안의 @font-face 여섯 줄을 바꾼다. 원본 글꼴을 받는 곳은 README.md
#   core.txt: 제목·도감·대전 화면에 나오는 글자(a 묶음). pip: fonttools, brotli
import sys, os, re
from fontTools.ttLib import TTFont
from fontTools import subset
fd=sys.argv[1]; out=os.path.dirname(os.path.abspath(__file__)); src=os.path.join(out,'../index.html'); page=open(src,encoding='utf-8').read()
h=re.sub(r"@font-face\{font-family:'Duel[^}]*\}\n",'',page)+open(os.path.join(out,'../extra.js'),encoding='utf-8').read()
base=set(range(32,127))|{0xA0,0xB7,0xD7,0xB1,0x2013,0x2014,0x2018,0x2019,0x201C,0x201D,0x2026,0x2192,0x2605,0x2212,0x300C,0x300D,0x00B0}
U=set(map(ord,h))|base; A=(set(map(ord,open(out+'/core.txt',encoding='utf-8').read()))|base)&U
def rng(c):
    c=sorted(c); r=[]; i=0
    while i<len(c):
        j=i
        while j+1<len(c) and c[j+1]==c[j]+1: j+=1
        r.append('U+%X'%c[i] if i==j else 'U+%X-%X'%(c[i],c[j])); i=j+1
    return ','.join(r)
def make(f,keep,name,fn):
    ft=TTFont(f); keep=set(ft.getBestCmap())&keep
    if not keep: return None
    o=subset.Options(); o.hinting=False; o.desubroutinize=True; o.layout_features=['kern','liga','calt','ccmp','mark','locl']; o.name_IDs=[1,2,3,4,5,6,13,14]; o.notdef_outline=True; s=subset.Subsetter(o); s.populate(unicodes=keep); s.subset(ft)
    for r in list(ft['name'].names):
        if r.nameID in (1,16): r.string=name
        elif r.nameID in (3,4): r.string=name+' subset'
        elif r.nameID==6: r.string=name.replace(' ','')
    ft.flavor='woff2'; ft.save(f'{out}/{fn}.woff2'); return keep,os.path.getsize(f'{out}/{fn}.woff2')
css=[]; tot={}
for fam,var,files in (('Duel Sans KR','kr',((400,'100 500','IBMPlexSansKR-Regular'),(600,'501 900','IBMPlexSansKR-SemiBold'))),('Duel Mono','mono',((400,'100 500','IBMPlexMono-Regular'),(600,'501 900','IBMPlexMono-SemiBold')))):
    for w,wr,f in files:
        for part,set_ in ((('a',A),('b',U-A)) if var=='kr' else (('',U),)):
            r=make(f'{fd}/{f}.woff2',set_,fam,f'{var}{w}{part}')
            if r: css.append(f"@font-face{{font-family:'{fam}';font-weight:{wr};font-display:swap;src:url(font/{var}{w}{part}.woff2) format('woff2'){';unicode-range:'+rng(r[0]) if part=='b' else ''}}}"); tot[f'{var}{w}{part}']=round(r[1]/1024,1)
new,n=re.subn(r"(?:@font-face\{font-family:'Duel[^}]*\}\n)+",lambda m:'\n'.join(css)+'\n',page); assert n==1,n
open(src,'w',encoding='utf-8').write(new); print(tot,'KB')
