"""Exact design data for a proposed 60-country board. No game files are changed."""
from __future__ import annotations
from collections import defaultdict, Counter
from pathlib import Path
from math import hypot
import json

HERE = Path(__file__).resolve().parent
WIDTH, HEIGHT = 1320, 1180
EPS = 1e-7

def signed_area(poly):
    return sum(a[0]*b[1]-b[0]*a[1] for a,b in zip(poly,poly[1:]+poly[:1]))/2

def cross(a,b,c):
    return (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])

def inside(point,poly):
    hit=False
    for a,b in zip(poly,poly[1:]+poly[:1]):
        if (a[1]>point[1])!=(b[1]>point[1]) and point[0]<(b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0]:
            hit=not hit
    return hit

def triangles(poly):
    poly=list(poly)
    if signed_area(poly)<0:poly.reverse()
    result=[]
    while len(poly)>3:
        for i,b in enumerate(poly):
            a,c=poly[i-1],poly[(i+1)%len(poly)]
            if cross(a,b,c)<=EPS:continue
            if any(p not in (a,b,c) and all(cross(x,y,p)>=-EPS for x,y in [(a,b),(b,c),(c,a)]) for p in poly):continue
            result.append([a,b,c]);poly.pop(i);break
        else:raise ValueError('Invalid coastline')
    result.append(poly)
    return result

def clip(poly,a,b,c):
    result=[]
    for p,q in zip(poly,poly[1:]+poly[:1]):
        dp,dq=a*p[0]+b*p[1]-c,a*q[0]+b*q[1]-c
        if dp<=EPS:result.append(p)
        if (dp<=EPS)!=(dq<=EPS):
            t=dp/(dp-dq);result.append((p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])))
    return result

COAST = [(340,125),(425,60),(525,45),(580,64),(660,36),(740,50),(815,32),(905,60),
         (985,48),(1055,80),(1165,80),(1215,145),(1198,200),(1250,264),(1220,310),
         (1270,365),(1250,430),(1280,465),(1250,530),(1282,590),(1250,666),(1220,688),
         (1145,725),(1170,770),(1255,778),(1290,835),(1265,885),(1280,955),(1245,1020),(1265,1050),
         (1180,1085),(1120,1060),(1045,1095),(980,1070),(900,1090),(838,1065),
         (760,1090),(690,1060),(622,1080),(570,1055),(500,1080),(440,1055),
         (365,1070),(300,1035),(265,975),(288,925),(245,860),(265,805),
         (235,740),(255,680),(225,625),(248,565),(225,515),(258,460),
         (230,410),(255,350),(232,295),(285,250),(275,210),(320,185)]

# The old broad landscape remains recognisable: frozen north, wooded west,
# misty southwest, central heights, open eastern grassland and volcanic southeast.
REGIONS = [
    dict(id='frostlande',name='Frostlande',subtitle='Mammutjäger & Eisfesten',count=10,biome='ice',label=[800,150],
         identity='Weite Jagdgründe und Winterlager. Das Frostzahngebirge ist nur an zwei Pässen überquerbar; eine Seeanbindung schafft eine dritte Front.'),
    dict(id='waldmark',name='Ogerbruch',subtitle='Stammesfesten & Ogerpfade',count=12,biome='forest',label=[452,550],
         identity='Uralte Wälder, Findlinge, Steinbrüche und grobe Stammesfesten. Breite Pfade für schwere Oger, eine tiefe Bruchschlucht im Inneren und Brücken über den östlichen Grenzfluss.'),
    dict(id='nebellande',name='Nebelmoore',subtitle='Versunkene Wege',count=8,biome='marsh',label=[485,935],
         identity='Schilf, versunkene Ruinen und feste Dämme. Offenes Sumpfwasser sperrt Abkürzungen; die wenigen Furten verbinden zwei mögliche Umgehungswege.'),
    dict(id='hochlande',name='Kronhöhen',subtitle='Burgen & Beutestädte',count=10,biome='highland',label=[842,568],
         identity='Eine lange Kette aus Höhenburgen, Vorratsfeldern und alten Straßen. Mehrere getrennte Übergänge verhindern, dass ein einzelnes Zentralgebiet die ganze Welt beherrscht.'),
    dict(id='wolfsteppe',name='Wolfsteppe',subtitle='Rudellager & Jagdpfade',count=6,biome='steppe',label=[1118,435],
         identity='Offenes Heulgras, Rudellager und alte Jagdpfade. Nach außen schützen Felsrücken und die Reißzahnklamm; innen verzweigen sich die Wege für Flankenangriffe.'),
    dict(id='feuerlande',name='Aschenlande',subtitle='Schmieden & Katapulte',count=8,biome='volcanic',label=[1045,940],
         identity='Basalt, glühende Schluchten und alte Kriegsschmieden. Zwei getrennte Landzugänge und ein Küstenweg öffnen die Region; eine innere Lavakluft verhindert den direkten Durchmarsch.'),
    dict(id='westinseln',name='Sturminseln',subtitle='Häfen & Wrackküsten',count=6,biome='islands',label=[122,555],
         identity='Ein Inselbogen mit vier Landanbindungen. Die Seerouten bilden eine Umgehung um die westlichen Blockaden und können einzeln abgeschnitten werden.'),
]

LAYOUT = [
 ('frostlande', [('Frostgrat',460,95),('Firnpass',640,90),('Nordwacht',820,85),('Eiskrone',1000,95),('Winterfeste',1160,140),('Silberhang',430,220),('Schneehain',610,210),('Hochfrost',790,210),('Eiswacht',970,215),('Mammutgrund',1130,245)]),
 ('waldmark', [('Küstenhain',300,350),('Moosfeste',455,325),('Eichenhain',600,325),('Dornwald',320,475),('Farnwacht',465,460),('Hirschfurt',600,460),('Wolfsbruch',300,600),('Steinfaust',450,600),('Knochenmulde',595,595),('Donnerhort',325,735),('Keulenhain',460,720),('Riesenpforte',600,725)]),
 ('nebellande', [('Nebelmoor',315,865),('Schilfbruch',440,850),('Moorwacht',570,865),('Dunstfurt',700,865),('Torfhain',315,1000),('Krähenried',445,990),('Versunkene Wacht',575,1000),('Schwarzfurt',705,1000)]),
 ('hochlande', [('Goldpforte',735,345),('Steinwacht',870,350),('Bernsteinwacht',750,480),('Sonnenfels',890,480),('Eisenpass',735,615),('Drachenfurt',885,615),('Weizenau',740,745),('Kornmark',880,755),('Rosenfeld',1015,710),('Hügelland',1115,790)]),
 ('wolfsteppe', [('Heulgras',1015,355),('Rudelhort',1155,365),('Windreiter',1035,480),('Schädelweide',1185,490),('Silberpfad',1030,595),('Fährtenfurt',1180,620)]),
 ('feuerlande', [('Aschenmark',835,875),('Glutgrat',960,885),('Obsidianfeste',1080,890),('Schlackental',1200,900),('Rauchklippe',835,1005),('Funkenpass',960,1010),('Schwarzschmiede',1080,1010),('Glutkessel',1200,1015)]),
 ('westinseln', [('Sturmklippe',130,120),('Inselkrone',130,300),('Windfeste',115,475),('Silberhafen',130,665),('Krummriff',115,850),('Schiffbruch',150,1030)]),
]

def slug(value):
    for a,b in [('ä','ae'),('ö','oe'),('ü','ue'),('ß','ss')]:value=value.replace(a,b)
    return value.lower().replace(' ','-')

def rounded(poly):
    out=[]
    for point in poly:
        point=tuple(round(v,5) for v in point)
        if not out or hypot(point[0]-out[-1][0],point[1]-out[-1][1])>.00001:out.append(point)
    if len(out)>1 and out[0]==out[-1]:out.pop()
    return out

def build_cells():
    rows=[]
    for region,sites in LAYOUT:
        for name,x,y in sites:
            rows.append(dict(id=slug(name),number=len(rows)+1,name=name,region=region,anchor=[x,y],parts=[]))
    land=rows[:54]
    for row in land:
        site=row['anchor'];assert inside(site,COAST),row['name']
        for triangle in triangles(COAST):
            poly=triangle
            for other in land:
                if other is row:continue
                q=other['anchor'];a,b=2*(q[0]-site[0]),2*(q[1]-site[1]);c=q[0]**2+q[1]**2-site[0]**2-site[1]**2
                poly=clip(poly,a,b,c)
                if len(poly)<3:break
            poly=rounded(poly)
            if len(poly)>=3 and abs(signed_area(poly))>.01:row['parts'].append(poly)
        assert any(inside(site,p) for p in row['parts']),row['name']
    for i,row in enumerate(rows[54:]):
        x,y=row['anchor']
        outline=[(x-46,y-32),(x-22,y-53),(x+18,y-44),(x+48,y-18),(x+37,y+12),(x+50,y+30),(x+5,y+47),(x-35,y+36),(x-52,y+4)]
        row['parts']=[outline]
    assert abs(sum(abs(signed_area(p)) for r in land for p in r['parts'])-abs(signed_area(COAST)))<.1
    return rows

def key(point):return tuple(round(v,4) for v in point)
def edgekey(a,b):return tuple(sorted((key(a),key(b))))

def borders(rows):
    fragments=[]
    for row in rows:
        counts=Counter(edgekey(a,b) for poly in row['parts'] for a,b in zip(poly,poly[1:]+poly[:1]))
        fragments += [(row['id'],a,b) for (a,b),count in counts.items() if count==1 and hypot(a[0]-b[0],a[1]-b[1])>.01]
    points={key(p) for _,a,b in fragments for p in (a,b)}
    shared=defaultdict(set)
    for ident,a,b in fragments:
        dx,dy=b[0]-a[0],b[1]-a[1];square=dx*dx+dy*dy
        cuts=[(0,a),(1,b)]
        for point in points:
            if abs(cross(a,b,point))>.02:continue
            t=((point[0]-a[0])*dx+(point[1]-a[1])*dy)/square
            if .00001<t<.99999:cuts.append((t,point))
        cuts=sorted(set(cuts))
        for (_,p),(_,q) in zip(cuts,cuts[1:]):
            if hypot(p[0]-q[0],p[1]-q[1])>.01:shared[edgekey(p,q)].add(ident)
    assert all(len(owners)<=2 for owners in shared.values())
    grouped=defaultdict(list)
    for (a,b),owners in shared.items():
        if len(owners)==2:grouped[tuple(sorted(owners))].append([a,b])
    return grouped

def reachable(rows,links,removed=None):
    neighbors={r['id']:set() for r in rows if r['id']!=removed}
    for link in links:
        a,b=link['ends']
        if removed not in (a,b):neighbors[a].add(b);neighbors[b].add(a)
    seen=set();todo=[next(iter(neighbors))]
    while todo:
        node=todo.pop()
        if node not in seen:seen.add(node);todo.extend(neighbors[node]-seen)
    return seen

def build():
    rows=build_cells();byid={r['id']:r for r in rows};segments=borders(rows)
    external=defaultdict(list)
    for a,b in segments:
        if byid[a]['region']!=byid[b]['region']:
            external[tuple(sorted((byid[a]['region'],byid[b]['region'])))].append((a,b))
    bynumber={r['number']:r for r in rows}
    def pair(a,b):return tuple(sorted((bynumber[a]['id'],bynumber[b]['id'])))
    gates={pair(a,b):dict(id=ident,name=name,type=kind) for a,b,ident,name,kind in [
        (6,12,'P1','Silberpass','pass'),(8,32,'P2','Mammutpass','pass'),
        (16,33,'B1','Hirschbrücke','bridge'),(22,37,'B2','Riesenbrücke','bridge'),
        (20,23,'D1','Knüppeldamm','causeway'),(22,26,'B3','Dunstfurt','ford'),
        (32,41,'P3','Rudelpass','pass'),(40,46,'B4','Fährtenfurt','bridge'),
        (37,47,'P4','Aschentor','pass'),(40,50,'P5','Schwarzpass','pass')
    ]}
    internal_blocks={pair(a,b):dict(name=name,type=kind) for a,b,name,kind in [
        (4,9,'Eisspalte','ice'),(18,19,'Ogerkluft','canyon'),
        (24,25,'Tiefer Sumpf','bog'),(33,34,'Kronkamm','mountain'),
        (43,44,'Reißzahnklamm','canyon'),(48,52,'Glutspalte','lava')
    ]}
    for ends in list(gates)+list(internal_blocks):assert ends in segments,ends
    constraints={
        ('frostlande','waldmark'):('Frostzahngebirge','mountain'),
        ('frostlande','hochlande'):('Frostzahngebirge','mountain'),
        ('frostlande','wolfsteppe'):('Eisgrat','ice'),
        ('hochlande','waldmark'):('Donnerstrom','river'),
        ('nebellande','waldmark'):('Bruchwasser','bog'),
        ('hochlande','nebellande'):('Tiefer Donnerstrom','river'),
        ('hochlande','wolfsteppe'):('Grauer Felswall','canyon'),
        ('feuerlande','hochlande'):('Basaltring','mountain'),
        ('feuerlande','nebellande'):('Schwarze Lavaklippen','lava'),
    }
    constraints={tuple(sorted(k)):v for k,v in constraints.items()}
    routes=[];barriers=[]
    for ends,parts in sorted(segments.items()):
        a,b=ends;regions=tuple(sorted((byid[a]['region'],byid[b]['region'])))
        same=regions[0]==regions[1]
        constraint=internal_blocks.get(ends)
        if not same:
            name,kind=constraints[regions];constraint=dict(name=name,type=kind)
        if constraint:
            barriers.append(dict(ends=list(ends),segments=parts,**constraint,crossing=gates.get(ends,{}).get('id')))
        if (same and ends not in internal_blocks) or ends in gates:
            segment=max(parts,key=lambda p:hypot(p[1][0]-p[0][0],p[1][1]-p[0][1]))
            crossing=[sum(p[0] for p in segment)/2,sum(p[1] for p in segment)/2]
            route=dict(ends=list(ends),type='road',name='Landweg',points=[byid[a]['anchor'],crossing,byid[b]['anchor']])
            if ends in gates:route.update(gates[ends],crossing=crossing)
            routes.append(route)
    sea=[
        (55,56,'Windstrom',[]),(56,57,'Wrackpassage',[]),(57,58,'Küstenfahrt',[]),
        (58,59,'Riffwasser',[]),(59,60,'Südströmung',[]),
        (55,1,'Frostfahrt',[[215,48],[340,32],[440,38]]),
        (57,11,'Ogerhafen',[[180,450],[205,355]]),
        (59,27,'Moorhafen',[[185,950],[240,1020]]),
        (60,54,'Aschenfahrt',[[270,1140],[765,1140],[1220,1120]])
    ]
    for i,(a,b,name,via) in enumerate(sea,1):
        routes.append(dict(id='S'+str(i),ends=list(pair(a,b)),type='sea',name=name,points=[bynumber[a]['anchor'],*via,bynumber[b]['anchor']]))
    for row in rows:
        row['neighbors']=sorted(other for link in routes if row['id'] in link['ends'] for other in link['ends'] if other!=row['id'])
        row['blockedNeighbors']=sorted(other for barrier in barriers if not barrier['crossing'] and row['id'] in barrier['ends'] for other in barrier['ends'] if other!=row['id'])
    assert len(rows)==len(byid)==60
    assert len(reachable(rows,routes))==60
    assert len({tuple(sorted(link['ends'])) for link in routes})==len(routes)
    for row in rows:
        assert 2<=len(row['neighbors'])<=7,(row['name'],row['neighbors'])
        assert not set(row['neighbors'])&set(row['blockedNeighbors'])
    for region in REGIONS:
        own=[r for r in rows if r['region']==region['id']]
        assert len(own)==region['count']
        links=[link for link in routes if all(byid[x]['region']==region['id'] for x in link['ends'])]
        assert len(reachable(own,links))==len(own),region['id']
    articulation=[r['name'] for r in rows if len(reachable(rows,routes,r['id']))!=59]
    assert not articulation,articulation
    for link in routes:
        if link['type']=='sea':continue
        for a,b in zip(link['points'],link['points'][1:]):
            for step in range(1,20):
                t=step/20;point=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
                assert any(inside(point,poly) for ident in link['ends'] for poly in byid[ident]['parts']),link
    boxes={r['id']:(min(p[0] for poly in r['parts'] for p in poly),min(p[1] for poly in r['parts'] for p in poly),max(p[0] for poly in r['parts'] for p in poly),max(p[1] for poly in r['parts'] for p in poly)) for r in rows}
    for link in routes:
        if link['type']!='sea':continue
        for a,b in zip(link['points'],link['points'][1:]):
            for step in range(1,151):
                t=step/151;point=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])]
                for row in rows:
                    if row['id'] in link['ends']:continue
                    x0,y0,x1,y1=boxes[row['id']]
                    if x0<point[0]<x1 and y0<point[1]<y1:
                        assert not any(inside(point,p) for p in row['parts']),(link['name'],row['name'],point)
    raw=dict(id='sturmreiche-60-design-1',title='Sturmreiche',status='Taktischer Entwurf; nicht im Spiel aktiviert',width=WIDTH,height=HEIGHT,regions=REGIONS,territories=rows,coast=COAST,
             sharedBorders=[dict(ends=[a,b],segments=parts) for (a,b),parts in segments.items()],routes=routes,barriers=barriers,
             terrainLabels=[dict(text='FROSTZAHNGEBIRGE',point=[725,278],angle=0),dict(text='DONNERSTROM',point=[674,556],angle=88),dict(text='GRAUER FELSWALL',point=[968,530],angle=88)],
             principles=['Nur eingezeichnete Verbindungen erlauben einen Angriff oder das Verschieben.',
                         'Gleiche Gebietsgrenze allein ist bei einer Blockade keine Verbindung.',
                         'Oger- und Wolfsreiterheimat prägen die Landschaft, keine neuen Einheitenboni.',
                         'Alle 60 Gebiete bleiben auch nach Entfernen eines einzelnen Gebietes verbunden.'])
    (HERE/'plan.json').write_text(json.dumps(raw,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    report=dict(territories=60,regions=len(REGIONS),routes=len(routes),land_routes=sum(x['type']!='sea' for x in routes),sea_routes=len(sea),named_crossings=len(gates),blocked_neighbor_pairs=sum(not b['crossing'] for b in barriers),internal_barriers=len(internal_blocks),connected=60,articulation_territories=articulation,
                minimum_neighbors=min(len(r['neighbors']) for r in rows),maximum_neighbors=max(len(r['neighbors']) for r in rows),
                checks=['60 eindeutige Gebiete und exakte Regionszahlen','Vollständige Landflächen ohne Lücken oder Überschneidungen','Alle 60 Gebiete und jede einzelne Großregion verbunden','Keine Sackgassen mit nur einem Nachbarn','Kein einzelnes Gebiet trennt die Welt in zwei Teile','Jeder Landweg liegt vollständig in seinen beiden Gebieten','Kein Seeweg durchquert unbeteiligtes Land','Blockierte Grenzen haben keinen unerlaubten Weg'],
                status='Geometrie und Verbindungsgraph geprüft; noch kein gespielter Balancebeleg')
    (HERE/'validation.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    template=HERE/'map.fragment.html'
    if template.exists():
        fragment=template.read_text(encoding='utf-8').replace('__PLAN_DATA__',json.dumps(raw,ensure_ascii=False,separators=(',',':')))
        assert len(fragment.encode('utf-8'))<1000000
        work=HERE.parents[3]/'work';work.mkdir(exist_ok=True)
        (work/'sturmreiche-60.html').write_text(fragment,encoding='utf-8')
    write_brief(raw,byid,report)
    print(json.dumps(report,ensure_ascii=False,indent=2))
    return raw,byid,segments

def write_brief(data,byid,report):
    lines=['# Sturmreiche: taktischer Entwurf mit 60 Gebieten',
           '', 'Stand: 01.12.2026. **Vorschlag zur Besprechung, noch nicht im laufenden Spiel aktiviert.**',
           '', '## Landschaft und Spielidee',
           '', 'Die bisherige Orientierung bleibt erkennbar: gefrorener Norden, bewaldeter Westen, Moore im Südwesten, Höhen und Grasland im Osten sowie vulkanischer Südosten. Ein westlicher Inselbogen bietet einen weiten Umgehungsweg. Die Wolfsteppe wird als eigener Landschaftsraum aus den bisherigen östlichen Hochlanden herausgearbeitet.',
           '', 'Jan hat klargestellt: Die Erwähnung von Ogern und Wolfsreitern betrifft die Bildsprache der Designansicht. Die ganze Welt soll zu diesen Bewohnern passen. Wuchtige Steinblöcke, dicke Balken, breite Tore, Lederdächer, Fell, Messing und Wolfsgehege lösen die schmalen menschlichen Märchenschlösser des alten Motivs ab. Die neuen Regionsnamen hat Jan positiv kommentiert.',
           '', 'Oger leben hier in groben Holz- und Steinfesten zwischen Findlingen, alten Baumriesen und Steinbrüchen. Ihre Wege wirken breit, schwer und eingeschnitten. Die Wolfsreiter haben Rudellager, Heulgras und alte Jagdpfade. Die Kronhöhen enthalten begehrte Felder, Vorratsplätze und verfallene Burgen; in den Aschenlanden liegen alte Schmieden und Plätze für schwere Katapulte.',
           '', 'Die Regionsnamen und lokalen Motive sind ein Gestaltungsvorschlag. Sie setzen keine ausschließlichen Siedlungsgebiete, festen Spielerbesitzer, besonderen Einheitenwerte, automatischen Gelände-Boni oder exklusiven Bewegungsrechte voraus. Die bisherigen Figurenstufen bleiben außerhalb dieses Kartenentwurfs unverändert.',
           '', '| Großregion | Gebiete | Charakter |', '|---|---:|---|']
    for region in data['regions']:lines.append(f"| {region['name']} | {region['count']} | {region['identity']} |")
    lines += ['', '## Verbindliche Bedeutung der Zeichnung',
              '', '- Eine durchgehende Landverbindung oder ein ausgewiesener Übergang verbindet genau zwei Gebiete.',
              '- Eine gemeinsame Grenze reicht bei einer eingezeichneten Blockade nicht aus. Angriff und Verschieben müssen denselben zulässigen Verbindungsgraphen benutzen.',
              '- Bergwälle, tiefe Flüsse, Sümpfe und Lava sperren die Grenze. Pässe, Brücken, Furten und Dämme sind feste Zugänge; Zerstörung oder Bau dieser Übergänge ist kein Teil dieses Entwurfs.',
              '- Gestrichelte Seewege sind feste, bidirektionale Verbindungen. Schiffe, Transportkapazitäten oder Seeschlachten werden dadurch nicht eingeführt.',
              '', '## Die zehn Übergänge', '', '| Kennung | Übergang | Zwischen |', '|---|---|---|']
    for route in data['routes']:
        if route.get('crossing'):lines.append(f"| {route['id']} | {route['name']} | {' ↔ '.join(byid[x]['name'] for x in route['ends'])} |")
    lines += ['', '## Was die Blockaden spielerisch bewirken',
              '', 'Der Ogerbruch erreicht die Kronhöhen nur über Hirschbrücke und Riesenbrücke. Wer eine Brücke hält, schützt eine Front; die zweite Brücke, die Süddämme und der Inselweg lassen Umgehungen zu. Die innere Ogerkluft zwingt zum Ausweichen zwischen Steinfaust und Knochenmulde.',
              '', 'Die Frostlande haben zwei Südpässe und einen getrennten Seezugang. Ihr östlicher Eisgrat bleibt geschlossen. Die Wolfsreitersteppe erreicht die Kronhöhen an ihrem Nord- und Südende; die Reißzahnklamm im Inneren verhindert einen beliebigen direkten Seitenwechsel.',
              '', 'Die Nebelmoore sind über zwei feste Verbindungen im Norden und einen Hafen erreichbar. Wasserflächen und die versunkene Passage zwischen Schilfbruch und Moorwacht erschweren den geraden Durchmarsch. Die Aschenlande haben zwei Landzugänge und einen langen Seezugang; ihre innere Glutspalte erzeugt eine weitere Umleitung.',
              '', 'Die Sturminseln bilden eine Kette zwischen Frostküste, Ogerhafen, Moorhafen und südlicher Aschenküste. Die lange südliche Route ist eine bewusste strategische Umgehung, keine unbeschriftete Abkürzung über eine gemeinsame Grenze.',
              '', 'Die Kronhöhen bleiben langgezogen. Ihre äußeren Zugänge liegen an vier unterschiedlichen Gebieten. Kein einzelnes Land bildet die einzige Verbindung zwischen zwei Welthälften.',
              '', '## Alle Gebiete und tatsächlichen Nachbarn', '', '| Nr. | Gebiet | Großregion | Verbindungen |', '|---:|---|---|---|']
    regions={r['id']:r for r in data['regions']}
    for row in data['territories']:
        lines.append(f"| {row['number']:02d} | {row['name']} | {regions[row['region']]['name']} | {', '.join(str(byid[x]['number']).zfill(2) for x in row['neighbors'])} |")
    lines += ['', '## Prüfung und offene Entscheidungen',
              '', f"Der Entwurf enthält {report['territories']} Gebiete, {report['land_routes']} Landverbindungen, {report['sea_routes']} Seewege, {report['named_crossings']} benannte Übergänge und {report['blocked_neighbor_pairs']} vollständig gesperrte Grenzpaare. Jedes Gebiet hat mindestens zwei Verbindungen. Alle Regionen und die gesamte Welt sind verbunden; auch nach Entfernen eines beliebigen einzelnen Gebiets zerfällt die übrige Welt nicht.",
              '', 'Geprüft sind Geometrie, Wegführung und Zusammenhang, nicht die tatsächliche Spielbalance. Regionsboni, Starttruppen, Missionsziele und Spieldauer werden erst im nächsten Schritt an einer spielbaren Rohfassung beurteilt. Die aktuellen 18-/24-Gebietsmissionen werden in diesem Schritt nicht stillschweigend ersetzt.',
              '', 'Die Darstellung ist ein genauer taktischer Plan. Küsten, Waldgrenzen, Dörfer, Ogerlager, Wolfsreiterlager und Kriegsschmieden werden später anhand dieses Plans illustriert; Blockaden und Übergänge müssen dabei an den festgelegten Stellen erhalten bleiben.',
              '', 'Quellen: `plan.json` als gemeinsamer Datensatz, `build_plan.py` als reproduzierbarer Aufbau, `map.fragment.html` als Ansicht und `validation.json` als Prüfnachweis. Vorhandene Spielwelten, laufende Partien, Originalwelt und Servercode wurden nicht umgebaut.', '']
    (HERE/'ENTWURF.md').write_text('\n'.join(lines),encoding='utf-8')

if __name__=='__main__':build()
