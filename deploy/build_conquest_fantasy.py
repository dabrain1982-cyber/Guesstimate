"""Build exactly 42 playable regions; geometry and rules share one dataset.

The raster terrain is not edited here. All borders, names, links and positions
are native map data drawn by the common client renderer.
"""
from pathlib import Path
from math import hypot
import json

ROOT=Path(__file__).resolve().parents[1]
EPS=1e-7
def area(p):return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(p,p[1:]+p[:1]))/2
def cross(a,b,c):return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])
def inside(p,poly):
    hit=False
    for a,b in zip(poly,poly[1:]+poly[:1]):
        if (a[1]>p[1])!=(b[1]>p[1]) and p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0]:hit=not hit
    return hit
def triangles(poly):
    p=[tuple(v) for v in poly]
    if area(p)<0:p.reverse()
    out=[]
    while len(p)>3:
        for i,b in enumerate(p):
            a,c=p[i-1],p[(i+1)%len(p)]
            if cross(a,b,c)<=EPS:continue
            if any(v not in (a,b,c) and all(cross(x,y,v)>=-EPS for x,y in [(a,b),(b,c),(c,a)]) for v in p):continue
            out.append([a,b,c]);p.pop(i);break
        else:raise ValueError('Self-intersecting or degenerate realm coastline')
    out.append(p)
    assert abs(sum(area(t) for t in out)-abs(area(poly)))<.01
    return out
def clip(poly,a,b,c):
    out=[]
    for p,q in zip(poly,poly[1:]+poly[:1]):
        dp,dq=a*p[0]+b*p[1]-c,a*q[0]+b*q[1]-c
        if dp<=EPS:out.append(p)
        if (dp<=EPS)!=(dq<=EPS):
            t=dp/(dp-dq);out.append((p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])))
    return out
def tidy(poly):
    out=[]
    for p in poly:
        p=tuple(round(v,5) for v in p)
        if not out or hypot(p[0]-out[-1][0],p[1]-out[-1][1])>.00001:out.append(p)
    if len(out)>1 and out[-1]==out[0]:out.pop()
    return out
def cell(site,sites,domain):
    out=[]
    for tri in triangles(domain):
        p=tri
        for other in sites:
            if site==other:continue
            a,b=2*(other[0]-site[0]),2*(other[1]-site[1]);c=other[0]**2+other[1]**2-site[0]**2-site[1]**2
            p=clip(p,a,b,c)
            if len(p)<3:break
        p=tidy(p)
        if len(p)>=3 and area(p)>.01:out.append(p)
    return out
def key(p):return tuple(round(v,4) for v in p)
def edgekey(a,b):return tuple(sorted((key(a),key(b))))
def border(parts):
    edges={}
    for poly in parts:
        for a,b in zip(poly,poly[1:]+poly[:1]):
            k=edgekey(a,b);edges[k]=edges.get(k,0)+1
    return [k for k,count in edges.items() if count==1 and hypot(k[0][0]-k[1][0],k[0][1]-k[1][1])>.01]

A=(250,210);B=(340,180);C=(470,205);D=(610,245);E=(690,300)
F=(650,430);G=(655,550);H=(600,650);I=(490,705);J=(440,820)
K=(450,940);L=(420,1040);M=(395,1120);N=(640,1155)
O=(720,975);P=(835,825);Q=(990,800);R=(1215,820);U=(145,650)
north=[A,(155,205),(170,165),(240,135),(270,95),(280,65),(340,30),(440,35),(530,20),(650,30),(740,12),(835,15),(940,25),(1030,40),(1120,48),(1180,75),(1230,145),(1220,200),(1165,240),(1085,235),(1010,240),(955,260),(890,285),(805,300),E,D,C,B]
forest=[A,B,C,D,E,F,G,H,I,(380,690),(260,700),(200,675),U,(120,620),(170,580),(110,540),(35,530),(50,485),(25,455),(15,425),(70,350),(100,335),(85,295),(135,275),(65,260),(75,230),(160,230),(155,205)]
moor=[I,J,K,L,M,(350,1120),(325,1095),(300,1080),(300,1040),(250,1010),(240,970),(180,1015),(130,1005),(100,1020),(40,980),(25,940),(20,900),(55,875),(95,850),(180,845),(175,800),(135,790),(110,805),(75,790),(60,760),(100,735),(145,715),(165,680),U,(200,675),(260,700),(380,690)]
high=[E,(805,300),(890,285),(955,260),(1010,240),(1085,235),(1165,240),(1210,280),(1205,320),(1140,340),(1110,380),(1225,355),(1240,400),(1220,445),(1165,470),(1215,500),(1200,550),(1240,580),(1225,630),(1215,680),(1245,720),(1225,780),R,Q,P,O,N,(595,1195),(520,1190),(470,1170),(420,1175),M,L,K,J,I,H,G,F]
fire=[R,(1245,860),(1230,900),(1240,930),(1230,975),(1245,1020),(1225,1065),(1235,1110),(1225,1170),(1185,1220),(1125,1235),(1050,1200),(960,1195),(890,1210),(840,1170),(750,1175),N,O,P,Q]
realms=[
    dict(id='frostlande',name='Frostlande',bonus=5,color='#8fb7cc',banner=[1070,220],domain=north,sites=[
        ('frostgrat','Frostgrat',420,75),('firnpass','Firnpass',590,70),('nordwacht','Nordwacht',775,70),('eiskrone','Eiskrone',975,80),('winterfeste','Winterfeste',1140,130),('silberhang','Silberhang',345,175),('schneehain','Schneehain',535,185),('hochfrost','Hochfrost',755,210),('eiswacht','Eiswacht',930,210)]),
    dict(id='waldmark',name='Waldmark',bonus=5,color='#5e8750',banner=[400,410],domain=forest,sites=[
        ('kuestenhain','Küstenhain',110,380),('moosfeste','Moosfeste',200,265),('eichenhain','Eichenhain',350,285),('dornwald','Dornwald',540,485),('farnwacht','Farnwacht',285,490),('hirschfurt','Hirschfurt',430,600),('wolfsbruch','Wolfsbruch',160,610)]),
    dict(id='nebellande',name='Nebellande',bonus=3,color='#7a8b82',banner=[315,875],domain=moor,sites=[
        ('nebelmoor','Nebelmoor',350,820),('schilfbruch','Schilfbruch',325,965),('moorwacht','Moorwacht',430,745),('dunstfurt','Dunstfurt',180,745),('torfhain','Torfhain',130,920),('kraehenried','Krähenried',415,1010)]),
    dict(id='hochlande',name='Hochlande',bonus=7,color='#c5a057',banner=[1035,650],domain=high,sites=[
        ('goldpforte','Goldpforte',730,335),('steinwacht','Steinwacht',960,320),('bernsteinkueste','Bernsteinküste',1150,405),('sonnenfels','Sonnenfels',1100,525),('eisenpass','Eisenpass',750,510),('drachenfurt','Drachenfurt',950,600),('weizenau','Weizenau',720,660),('kornmark','Kornmark',1050,740),('rosenfeld','Rosenfeld',790,790),('huegelland','Hügelland',600,790),('abendhain','Abendhain',545,970),('waldsaum','Waldsaum',525,1100)]),
    dict(id='feuerlande',name='Feuerlande',bonus=2,color='#a45e4d',banner=[995,1192],domain=fire,sites=[
        ('aschenmark','Aschenmark',980,880),('glutgrat','Glutgrat',1140,985),('obsidianfeste','Obsidianfeste',1150,1145),('schlackental','Schlackental',820,1085)]),
]
islands=[
    ('sturmklippe','Sturmklippe',[65,110],[(30,85),(55,68),(78,67),(88,88),(110,102),(105,122),(70,139),(29,135),(20,113)]),
    ('inselkrone','Inselkrone',[145,60],[(100,28),(135,20),(175,35),(192,58),(210,65),(196,83),(140,93),(107,80),(90,60)]),
    ('windfeste','Windfeste',[90,655],[(24,650),(45,620),(70,605),(95,615),(115,640),(140,660),(125,680),(75,690),(40,680)]),
    ('silberhafen','Silberhafen',[230,1100],[(145,1095),(165,1075),(200,1045),(235,1040),(260,1065),(295,1080),(310,1115),(300,1145),(270,1167),(205,1175),(155,1145)]),
]
rows=[]
for realm in realms:
    sites=[(r[2],r[3]) for r in realm['sites']]
    assert all(inside(p,realm['domain']) for p in sites),(realm['id'],[p for p in sites if not inside(p,realm['domain'])])
    for (ident,name,x,y),site in zip(realm['sites'],sites):
        parts=cell(site,sites,realm['domain'])
        assert any(inside(site,p) for p in parts),ident
        rows.append(dict(id=ident,name=name,continent=realm['id'],anchor=[x,y],labelAnchor=[x,y+29],parts=parts,neighbors=[]))
    assert abs(sum(abs(area(p)) for r in rows if r['continent']==realm['id'] for p in r['parts'])-abs(area(realm['domain'])))<.1
for ident,name,site,poly in islands:
    if area(poly)<0:poly.reverse()
    assert inside(site,poly)
    rows.append(dict(id=ident,name=name,continent='westinseln',anchor=site,labelAnchor=[site[0],site[1]+32],parts=triangles(poly),neighbors=[]))

# Split every collinear border at all shared endpoints. This also handles realm
# borders whose two sides were subdivided independently.
segments=[(r['id'],a,b) for r in rows for a,b in border(r['parts'])]
points={key(p) for _,a,b in segments for p in (a,b)}
shared={}
for ident,a,b in segments:
    dx,dy=b[0]-a[0],b[1]-a[1];length2=dx*dx+dy*dy
    cuts=[(0,a),(1,b)]
    for p in points:
        if abs(cross(a,b,p))>.02:continue
        t=((p[0]-a[0])*dx+(p[1]-a[1])*dy)/length2
        if .00001<t<.99999:cuts.append((t,p))
    cuts=sorted(set(cuts))
    for (_,p),(_,q) in zip(cuts,cuts[1:]):
        if hypot(q[0]-p[0],q[1]-p[1])<.01:continue
        shared.setdefault(edgekey(p,q),set()).add(ident)
assert all(len(owners)<=2 for owners in shared.values())
lengths={}
for (a,b),owners in shared.items():
    if len(owners)==2:
        pair=tuple(sorted(owners));lengths[pair]=lengths.get(pair,0)+hypot(a[0]-b[0],a[1]-b[1])
by_id={r['id']:r for r in rows}
for pair,length in lengths.items():
    if length<.05:continue
    a,b=pair;by_id[a]['neighbors'].append(b);by_id[b]['neighbors'].append(a)

sea=[['inselkrone','sturmklippe'],['sturmklippe','windfeste'],['windfeste','silberhafen'],
     ['inselkrone','silberhang'],['windfeste','wolfsbruch'],['silberhafen','waldsaum']]
for a,b in sea:
    if b not in by_id[a]['neighbors']:by_id[a]['neighbors'].append(b);by_id[b]['neighbors'].append(a)
for r in rows:r['neighbors'].sort()
by_id['sturmklippe']['labelAnchor']=[120,143]
for ident in ('frostgrat','firnpass','nordwacht','eiskrone'):
    by_id[ident]['anchor'][1]=125
    by_id[ident]['labelAnchor'][1]=154
by_id['inselkrone']['anchor']=[145,85]
by_id['inselkrone']['labelAnchor']=[170,116]
for ident in ('inselkrone','sturmklippe'):by_id[ident]['figureScale']=.72
continents=[{k:r[k] for k in ('id','name','bonus','color','banner')} for r in realms]
continents.insert(1,dict(id='westinseln',name='Westinseln',bonus=2,color='#73a49d',banner=[175,170]))
original=json.loads((ROOT/'static/conquest/world.json').read_text(encoding='utf-8'))
missions=[dict(id='mission-waldmark-feuerlande',text='Erobere die Waldmark und die Feuerlande.',continents=['waldmark','feuerlande']),
          dict(id='mission-hochlande-nebellande',text='Erobere die Hochlande und die Nebellande.',continents=['hochlande','nebellande']),
          dict(id='mission-frostlande-nebellande',text='Erobere die Frostlande und die Nebellande.',continents=['frostlande','nebellande']),
          dict(id='mission-frostlande-feuerlande',text='Erobere die Frostlande und die Feuerlande.',continents=['frostlande','feuerlande']),
          dict(id='mission-hochlande-westinseln',text='Erobere die Hochlande und die Westinseln.',continents=['hochlande','westinseln'])]
missions += [m for m in original['missions'] if m['id'] in ('mission-24-laender','mission-18-doppelt') or 'Eliminiere' in m['text']]
symbols={r['id']:['infantry','cavalry','artillery'][i%3] for i,r in enumerate(rows)}
symbols.update({'joker-1':'wild','joker-2':'wild'})
world=dict(id='fantasy-v1',name='Sturmreiche',territoryCount=42,continents=continents,seaConnections=sea,territories=rows,missions=missions,cardSymbols=symbols,
    presentation=dict(width=1254,height=1254,mapUrl='/static/conquest/maps/fantasy-terrain-v1.png',cardArt='fantasy',figures='fantasy',
        borders=[dict(points=[a,b],owners=sorted(owners)) for (a,b),owners in shared.items() if len(owners)==2 and lengths[tuple(sorted(owners))]>=.05]))
assert len(rows)==len(by_id)==42 and len({r['name'] for r in rows})==42
visited=set();todo=[rows[0]['id']]
while todo:
    key_id=todo.pop()
    if key_id in visited:continue
    visited.add(key_id);todo.extend(by_id[key_id]['neighbors'])
assert len(visited)==42,sorted(set(by_id)-visited)
assert 'eisenpass' in by_id['dornwald']['neighbors'],'Dornwald and Eisenpass must share their drawn border'
for r in rows:assert r['neighbors'],r['id']
out=ROOT/'static/conquest/worlds/fantasy-v1.json';out.parent.mkdir(parents=True,exist_ok=True)
out.write_text(json.dumps(world,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
(ROOT/'runtime/conquest-fantasy-20261105/geometry-report.json').write_text(json.dumps(dict(territories=42,connected=42,land_edges=sum(1 for n in lengths.values() if n>=.05),sea_links=len(sea),realms={r['id']:sum(t['continent']==r['id'] for t in rows) for r in continents},minimum_neighbors=min(len(r['neighbors']) for r in rows),maximum_neighbors=max(len(r['neighbors']) for r in rows),parts=sum(len(r['parts']) for r in rows)),indent=2)+'\n',encoding='utf-8')
print(out.relative_to(ROOT).as_posix(),len(rows),'regions, connected, native shared borders')
