"""Repartition the existing landscape; old editions and saved games stay intact.

Reuse the seven biome meshes, painted terrain, crossings and world compiler.
Only the political subdivision changes: 48 staggered mainland sites + 6 islands.
"""
from __future__ import annotations
from collections import Counter
import copy
import heapq
import importlib.util
import json
from math import hypot, ceil, sin, exp
from functools import lru_cache
from collections import defaultdict
from build_conquest_sturmreiche_60 import ROOT, build_world, apply_artwork_layout, artwork_projector

spec = importlib.util.spec_from_file_location('plan_geometry', ROOT/'docs/conquest-sturmreiche-60/build_plan.py')
geometry = importlib.util.module_from_spec(spec)
spec.loader.exec_module(geometry)
SOURCE = ROOT/'docs/conquest-sturmreiche-60/plan.json'
DESTINATION = ROOT/'static/conquest/worlds/sturmreiche-54.json'

# Unequal spacing creates bays, wedges and long hinterlands instead of rows.
# Coordinates use the original landscape's design space.
SITES = {
    'frostgrat': (520, 90), 'silberhang': (405, 170),
    'schneehain': (610, 190), 'nordwacht': (695, 72),
    'hochfrost': (810, 216), 'eiskrone': (936, 97),
    'eiswacht': (1015, 226), 'winterfeste': (1158, 118),
    'mammutgrund': (1180, 257),
    'kuestenhain': (300, 348), 'moosfeste': (505, 310),
    'dornwald': (365, 461), 'farnwacht': (515, 422),
    'hirschfurt': (628, 486), 'wolfsbruch': (291, 605),
    'steinfaust': (452, 555), 'knochenmulde': (602, 624),
    'donnerhort': (360, 750), 'riesenpforte': (547, 732),
    'nebelmoor': (310, 891), 'schilfbruch': (445, 830),
    'moorwacht': (605, 884), 'dunstfurt': (732, 825),
    'kraehenried': (415, 1015), 'versunkene-wacht': (566, 1015),
    'schwarzfurt': (714, 1005),
    'goldpforte': (727, 331), 'steinwacht': (891, 357),
    'bernsteinwacht': (750, 462), 'sonnenfels': (904, 509),
    'eisenpass': (727, 596), 'drachenfurt': (885, 656),
    'weizenau': (741, 765), 'rosenfeld': (1018, 723),
    'huegelland': (1151, 780),
    'heulgras': (1025, 342), 'rudelhort': (1167, 398),
    'windreiter': (1023, 464), 'schaedelweide': (1193, 536),
    'silberpfad': (1031, 601), 'faehrtenfurt': (1188, 652),
    'aschenmark': (845, 883), 'glutgrat': (990, 841),
    'obsidianfeste': (1104, 927), 'schlackental': (1219, 875),
    'rauchklippe': (864, 1016), 'schwarzschmiede': (1031, 1031),
    'glutkessel': (1202, 1026),
}
REMOVED = {'firnpass','eichenhain','keulenhain','torfhain','kornmark','funkenpass'}
ANCHORS = {'silberhang': (405,215), 'dunstfurt': (730,865)}


def nearest(p, segment):
    a,b=segment; dx,dy=b[0]-a[0],b[1]-a[1]
    t=max(0,min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dy)/(dx*dx+dy*dy)))
    return [a[0]+t*dx,a[1]+t*dy]


def contains(p, parts):
    for poly in parts:
        if geometry.inside(p,poly): return True
        for a,b in zip(poly,poly[1:]+poly[:1]):
            if hypot(b[0]-a[0],b[1]-a[1])<.00001: continue
            q=nearest(p,(a,b))
            if hypot(p[0]-q[0],p[1]-q[1])<.001: return True
    return False


def visible(a,b,parts):
    n=max(2,ceil(hypot(b[0]-a[0],b[1]-a[1])/3))
    return all(contains([a[k]+(b[k]-a[k])*i/n for k in (0,1)],parts) for i in range(1,n))


def path_inside(a,b,parts):
    if visible(a,b,parts): return [a,b]
    # Route around concave coastline/biome edges using the polygon mesh.
    nodes=[a,b]+[list(p) for p in sorted({tuple(p) for poly in parts for p in poly})]
    queue=[(0,0)]; cost={0:0}; prev={}; visited=set()
    while queue:
        distance,i=heapq.heappop(queue)
        if i in visited: continue
        visited.add(i)
        if i==1: break
        for j,q in enumerate(nodes):
            if j in visited: continue
            candidate=distance+hypot(q[0]-nodes[i][0],q[1]-nodes[i][1])
            if candidate>=cost.get(j,float('inf')): continue
            if visible(nodes[i],q,parts):
                cost[j]=candidate;prev[j]=i;heapq.heappush(queue,(candidate,j))
    assert 1 in prev, ('No route within country',a,b)
    result=[b]; i=1
    while i!=0: i=prev[i];result.append(nodes[i])
    return result[::-1]


def point_distance(a,b):return hypot(a[0]-b[0],a[1]-b[1])


def join_segments(segments):
    """Continuous frontiers; mesh subdivisions must not restart each pen stroke."""
    nodes={}; adjacency=defaultdict(list);edges=[]
    for a,b in segments:
        ka,kb=(tuple(round(v,2) for v in p) for p in (a,b))
        if ka==kb:continue
        index=len(edges);edges.append((ka,kb));nodes[ka]=a;nodes[kb]=b
        adjacency[ka].append(index);adjacency[kb].append(index)
    unused=set(range(len(edges)));paths=[]
    starts=[k for k in adjacency if len(adjacency[k])!=2]+list(adjacency)
    for start in starts:
        for edge in adjacency[start]:
            if edge not in unused:continue
            path=[nodes[start]];current=start
            while edge in unused:
                unused.remove(edge);a,b=edges[edge];current=b if a==current else a
                path.append(nodes[current])
                options=[i for i in adjacency[current] if i in unused]
                if len(adjacency[current])!=2 or not options:break
                edge=options[0]
            paths.append(path)
    return paths


def organic_geometry(world, coast):
    """One smooth deformation for borders, territory meshes and travel routes.

    Coast and named crossings are pinned. Broad bends follow the landscape;
    local brush bends skirt the ice hall, forest crowns, waterfall and huts.
    A continuous field keeps shared borders identical on both sides.
    """
    display=world['presentation'];rows={r['id']:r for r in world['territories']}
    gates=[r['crossing'] for r in display['routes'] if r.get('crossing')]
    coast_segments=list(zip(coast,coast[1:]+coast[:1]))
    bends=[(505,126,100,42,0,23),(330,310,64,50,0,-13),
           (480,324,63,52,-16,9),(596,490,48,90,-15,2),
           (430,790,68,46,3,17),(1065,755,70,42,4,10)]

    @lru_cache(maxsize=None)
    def warp(x,y):
        shore=min(point_distance((x,y),nearest((x,y),s)) for s in coast_segments)
        fade=min(1,shore/55);fade=fade*fade*(3-2*fade)
        for g in gates:
            proximity=min(1,point_distance((x,y),g)/55)
            fade*=proximity*proximity*(3-2*proximity)
        dx=9*sin(y/62+x/119)+3*sin(y/27-x/86)
        dy=11*sin(x/72-y/113)+3*sin(x/31+y/77)
        for cx,cy,rx,ry,vx,vy in bends:
            strength=exp(-((x-cx)/rx)**2-((y-cy)/ry)**2)
            dx+=vx*strength;dy+=vy*strength
        return [round(x+fade*dx,5),round(y+fade*dy,5)]

    def point(p):return warp(*p)
    def line(points,closed=False):
        result=[]
        for a,b in zip(points,points[1:]+([points[0]] if closed else [])):
            steps=max(1,ceil(point_distance(a,b)/4))
            result.extend(point([a[k]+(b[k]-a[k])*i/steps for k in (0,1)]) for i in range(steps))
        if not closed:result.append(point(points[-1]))
        return result

    for row in rows.values():
        if row['continent']=='westinseln':continue
        row['parts']=[line(poly,True) for poly in row['parts']]
        row['anchor']=point(row['anchor']);row['labelAnchor']=[row['anchor'][0],row['anchor'][1]+26]
    for border in display['borders']:
        if all(rows[x]['continent']=='westinseln' for x in border['owners']):continue
        border['points']=line(border['points'])
    # Keep the existing two-point border format, used by older editions too.
    display['borders']=[dict(points=[a,b],owners=r['owners']) for r in display['borders']
                        for a,b in zip(r['points'],r['points'][1:])]
    for block in display['blockades']:
        block['segments']=[[a,b] for s in block['segments'] for p in [line(s)] for a,b in zip(p,p[1:])]
        block['paths']=join_segments(block['segments'])
    for route in display['routes']:
        first=min(route['ends'],key=lambda x:point_distance(rows[x]['anchor'],route['points'][0]))
        last=next(x for x in route['ends'] if x!=first)
        if route['type']!='sea' and not all(rows[x]['continent']=='westinseln' for x in route['ends']):
            route['points']=line(route['points'])
        route['points'][0]=rows[first]['anchor'];route['points'][-1]=rows[last]['anchor']
        if route.get('crossing'):route['crossing']=point(route['crossing'])
    grouped=defaultdict(list)
    for border in display['borders']:grouped[tuple(sorted(border['owners']))].append(border['points'])
    display['borderPaths']=[dict(owners=list(owners),points=p) for owners,segments in grouped.items() for p in join_segments(segments)]
    display['organicBorders']=True
    display['strongBlockades']=True
    return world


def transform_world_points(world, point):
    """Keep every representation of the same frontier and road in register."""
    display=world['presentation']
    def line(points):return [point(p) for p in points]
    for row in world['territories']:
        if row['continent']=='westinseln':continue
        row['parts']=[line(poly) for poly in row['parts']]
        row['anchor']=point(row['anchor']);row['labelAnchor']=[row['anchor'][0],row['anchor'][1]+26]
    for b in display['borders']:b['points']=line(b['points'])
    for b in display['borderPaths']:b['points']=line(b['points'])
    for b in display['blockades']:
        b['segments']=[line(s) for s in b['segments']];b['paths']=[line(p) for p in b['paths']]
    for r in display['routes']:
        if r['type']!='sea':r['points']=line(r['points'])
        else:r['points'][0]=point(r['points'][0]);r['points'][-1]=point(r['points'][-1])
        if r.get('crossing'):
            r['crossing']=point(r['crossing']);r['labelAnchor']=[r['crossing'][0]+20,r['crossing'][1]-15]
    return world


def align_stair_crossing(world, coast):
    """The painted stairs, legal crossing and visible opening share one point."""
    route=next(r for r in world['presentation']['routes'] if r.get('id')=='D1')
    original=list(route['crossing']);target=[414,681]
    coast_segments=list(zip(coast,coast[1:]+coast[:1]))
    @lru_cache(maxsize=None)
    def warp(x,y):
        u,v=(x-original[0])/160,(y-original[1])/90
        if abs(u)>=1 or abs(v)>=1:return [x,y]
        shore=min(point_distance((x,y),nearest((x,y),s)) for s in coast_segments)
        fade=min(1,shore/40);fade=fade*fade*(3-2*fade)
        weight=(1-u*u)**3*(1-v*v)**3*fade
        return [round(x+(target[0]-original[0])*weight,5),
                round(y+(target[1]-original[1])*weight,5)]
    transform_world_points(world,lambda p:warp(*p))
    assert point_distance(route['crossing'],target)<.01
    rows={r['id']:r for r in world['territories']}
    north,south=rows['donnerhort'],rows['nebelmoor']
    entry,exit_point=[407,672],[427,698]
    assert contains(entry,north['parts']) and contains(exit_point,south['parts'])
    # Follow the stair treads before turning towards the country's marker.
    route['points']=(path_inside(north['anchor'],entry,north['parts'])+[target,exit_point]
                     +path_inside(exit_point,south['anchor'],south['parts'])[1:])
    return world


def align_southern_terrain(world, coast):
    """Trace the painted river and volcanic ridge without moving the artwork.

    The same continuous vertical adjustment maps every mesh, frontier, route
    and anchor. Its influence ends above the lower bridge and before the coast.
    """
    display=world['presentation'];rows={r['id']:r for r in world['territories']}
    source=[p for b in display['borderPaths']
            if {rows[x]['continent'] for x in b['owners']} in
            [{'hochlande','nebellande'},{'hochlande','feuerlande'}] for p in b['points']]
    ford=next(r['crossing'] for r in display['routes'] if r.get('id')=='B3')
    source=sorted({tuple(p) for p in [ford,*source]})
    target=[ford,[710,670],[722,680],[739,684],[756,687],[772,691],
            [790,698],[807,700],[823,704],[840,705],[852,710],[864,705],
            [877,694],[890,680],[900,677],[912,687],[928,695],[943,697],
            [956,686],[968,694],[981,699],[1000,700],[1020,696],[1040,686],
            [1055,687],[1072,680],[1084,668],[1097,664],[1110,667],[1123,672],
            [1140,678],[1154,678],[1166,684],[1180,686],[1195,694],[1208,694],
            [1220,695],[1238,702],[1260,704],[1280,712],[1300,716],[1320,722],
            [1340,720],[1360,710],[1380,693],[1400,678],[1415,660],[1435,647],source[-1]]
    coast_segments=list(zip(coast,coast[1:]+coast[:1]))

    def height_at(points,x,smooth=False):
        from bisect import bisect_right
        i=max(0,min(len(points)-2,bisect_right(points,(x,float('inf')))-1))
        a,b=points[i:i+2];t=(x-a[0])/(b[0]-a[0])
        if not smooth:return a[1]+(b[1]-a[1])*t
        def slope(j):
            if j==0:return (points[1][1]-points[0][1])/(points[1][0]-points[0][0])
            if j==len(points)-1:return (points[-1][1]-points[-2][1])/(points[-1][0]-points[-2][0])
            left=(points[j][1]-points[j-1][1])/(points[j][0]-points[j-1][0])
            right=(points[j+1][1]-points[j][1])/(points[j+1][0]-points[j][0])
            return 2*left*right/(left+right) if left*right>0 else 0
        return ((2*t**3-3*t*t+1)*a[1]+(t**3-2*t*t+t)*(b[0]-a[0])*slope(i)
                +(-2*t**3+3*t*t)*b[1]+(t**3-t*t)*(b[0]-a[0])*slope(i+1))

    target=[tuple(p) for p in target]
    @lru_cache(maxsize=None)
    def warp(x,y):
        if x<=source[0][0] or x>=source[-1][0]:return [x,y]
        edge=height_at(source,x);distance=y-edge;radius=65 if distance<0 else 150
        if abs(distance)>=radius:return [x,y]
        shore=min(point_distance((x,y),nearest((x,y),s)) for s in coast_segments)
        fade=min(1,shore/25);fade=fade*fade*(3-2*fade)
        weight=(1-(distance/radius)**2)**2
        return [x,round(y+(height_at(target,x,True)-edge)*weight*fade,5)]
    def point(p):return warp(*p)
    return transform_world_points(world,point)


def finalize_crossings(world):
    display=world['presentation'];rows={r['id']:r for r in world['territories']}
    for route in display['routes']:
        if not route.get('crossing'):continue
        block=next(b for b in display['blockades'] if b['crossing']==route['id'])
        old=route['crossing']
        segment=min(block['segments'],key=lambda s:point_distance(old,nearest(old,s)))
        exact=[round(v,5) for v in nearest(old,segment)]
        # A sampled curved frontier can miss an independently warped point by
        # a pixel. Opening, sign and travel route must use the actual frontier.
        route['points']=[exact if point_distance(p,old)<.001 else p for p in route['points']]
        route['crossing']=exact;route['labelAnchor']=[exact[0]+20,exact[1]-15]
    for ident,left,right,entry_x,exit_x in [
            ('B1','hirschfurt','bernsteinwacht',733,779),
            ('B2','knochenmulde','weizenau',715,760)]:
        route=next(r for r in display['routes'] if r.get('id')==ident)
        gate=route['crossing'];entry=[entry_x,gate[1]];exit_point=[exit_x,gate[1]]
        assert contains(entry,rows[left]['parts']) and contains(exit_point,rows[right]['parts'])
        route['points']=(path_inside(rows[left]['anchor'],entry,rows[left]['parts'])+[gate,exit_point]
                         +path_inside(exit_point,rows[right]['anchor'],rows[right]['parts'])[1:])
    return world


def mark_open_borders(world):
    """Every land connection has a sign at its actual shared frontier."""
    display=world['presentation']
    for route in display['routes']:
        if route['type']=='sea' or route.get('crossing'):continue
        segments=[b['points'] for b in display['borders'] if set(b['owners'])==set(route['ends'])]
        assert segments,route['ends']
        p,s=min(((p,s) for p in route['points'] for s in segments),
                key=lambda pair:point_distance(pair[0],nearest(*pair)))
        opening=nearest(p,s)
        assert point_distance(p,opening)<1.5,route['ends']
        route['opening']=[round(v,5) for v in opening]
    display['clearTravel']=True
    display['labelStyle']='compact-country-and-region-ribbon'
    display['labelTopMargin']=23
    return world


def build(destination=DESTINATION, placements=None):
    source=json.loads(SOURCE.read_text(encoding='utf8'))
    old={r['id']:r for r in source['territories']}
    assert set(SITES)==set(old)-REMOVED-{r['id'] for r in old.values() if r['region']=='westinseln'}
    rows=[]
    for region in source['regions']:
        own=[r for r in source['territories'] if r['region']==region['id']]
        if region['id']=='westinseln':
            rows.extend(copy.deepcopy(own));continue
        mesh=[poly for row in own for poly in row['parts']]
        sites={r['id']:SITES[r['id']] for r in own if r['id'] not in REMOVED}
        for ident,site in sites.items():
            assert contains(site,mesh), ('Anchor outside region',ident,site)
            row=copy.deepcopy(old[ident]);row.update(anchor=list(ANCHORS.get(ident,site)),parts=[])
            for triangle in mesh:
                poly=triangle
                for other,q in sites.items():
                    if other==ident: continue
                    poly=geometry.clip(poly,2*(q[0]-site[0]),2*(q[1]-site[1]),q[0]**2+q[1]**2-site[0]**2-site[1]**2)
                    if len(poly)<3: break
                poly=geometry.rounded(poly)
                if len(poly)>=3 and abs(geometry.signed_area(poly))>.005:row['parts'].append(poly)
            assert contains(row['anchor'],row['parts']),ident
            rows.append(row)
    for i,row in enumerate(rows):row['number']=i+1
    byid={r['id']:r for r in rows}
    segments={ends:parts for ends,parts in geometry.borders(rows).items()
              if sum(point_distance(a,b) for a,b in parts)>3}
    gates={}; blocks={}
    for route in source['routes']:
        if not route.get('crossing'): continue
        regions=sorted(old[x]['region'] for x in route['ends'])
        candidates=[(ends,s) for ends,parts in segments.items()
                    if sorted(byid[x]['region'] for x in ends)==regions for s in parts]
        ends,segment=min(candidates,key=lambda item:point_distance(nearest(route['crossing'],item[1]),route['crossing']))
        point=nearest(route['crossing'],segment)
        assert point_distance(point,route['crossing'])<.05, route['id']
        assert ends not in gates,ends
        gates[ends]=dict(id=route['id'],name=route['name'],type=route['type'],crossing=point)
    for barrier in source['barriers']:
        if old[barrier['ends'][0]]['region']!=old[barrier['ends'][1]]['region']:continue
        region=old[barrier['ends'][0]]['region']
        midpoint=[sum(p[k] for p in max(barrier['segments'],key=lambda s:point_distance(*s)))/2 for k in (0,1)]
        choices=[(ends,s) for ends,parts in segments.items() if all(byid[x]['region']==region for x in ends) for s in parts]
        ends,_=min(choices,key=lambda item:point_distance(nearest(midpoint,item[1]),midpoint))
        blocks[ends]=dict(name=barrier['name'],type=barrier['type'])
    constraints={tuple(sorted(old[x]['region'] for x in b['ends'])):dict(name=b['name'],type=b['type'])
                 for b in source['barriers'] if old[b['ends'][0]]['region']!=old[b['ends'][1]]['region']}
    routes=[]; barriers=[]
    for ends,parts in sorted(segments.items()):
        a,b=ends;regions=tuple(sorted(byid[x]['region'] for x in ends)); same=regions[0]==regions[1]
        constraint=blocks.get(ends) if same else constraints[regions]
        if constraint:barriers.append(dict(ends=list(ends),segments=parts,**constraint,crossing=gates.get(ends,{}).get('id')))
        if (same and ends not in blocks) or ends in gates:
            segment=max(parts,key=lambda p:point_distance(*p))
            crossing=gates.get(ends,{}).get('crossing',[sum(p[k] for p in segment)/2 for k in (0,1)])
            points=path_inside(byid[a]['anchor'],crossing,byid[a]['parts'])+path_inside(crossing,byid[b]['anchor'],byid[b]['parts'])[1:]
            routes.append(dict(ends=list(ends),name='Landweg',type='road',points=points)|gates.get(ends,{}))
    for old_route in source['routes']:
        if old_route['type']!='sea':continue
        route=copy.deepcopy(old_route)
        replacements={'torfhain':'nebelmoor','kuestenhain':'dornwald','frostgrat':'silberhang'}
        route['ends']=[replacements.get(x,x) for x in route['ends']]
        if route['id']=='S6':route['name']='Silberfahrt'
        first=min(old_route['ends'],key=lambda x:point_distance(old[x]['anchor'],route['points'][0]))
        first=replacements.get(first,first)
        last=next(x for x in route['ends'] if x!=first)
        route['points'][0]=byid[first]['anchor'];route['points'][-1]=byid[last]['anchor']
        routes.append(route)
    for row in rows:
        row['neighbors']=sorted(other for link in routes if row['id'] in link['ends'] for other in link['ends'] if other!=row['id'])
        row['blockedNeighbors']=sorted(other for block in barriers if not block['crossing'] and row['id'] in block['ends'] for other in block['ends'] if other!=row['id'])
    plan=source|dict(id='sturmreiche-54',title='Sturmreiche · 54 Gebiete',territories=rows,routes=routes,barriers=barriers,
                    sharedBorders=[dict(ends=list(ends),segments=parts) for ends,parts in sorted(segments.items())])
    for region in plan['regions']:region['count']=sum(r['region']==region['id'] for r in rows)
    assert len(rows)==54
    assert len(geometry.reachable(rows,routes))==54
    for region in plan['regions']:
        own=[r for r in rows if r['region']==region['id']]
        links=[r for r in routes if all(byid[x]['region']==region['id'] for x in r['ends'])]
        assert len(geometry.reachable(own,links))==len(own),region['id']
    articulation=[r['id'] for r in rows if len(geometry.reachable(rows,routes,r['id']))!=53]
    assert not articulation,articulation
    assert min(len(r['neighbors']) for r in rows)>=2
    layout=json.loads(SOURCE.with_name('artwork-layout.json').read_text(encoding='utf8'))
    layout['image']='/static/conquest/maps/sturmreiche-54-biomes.png'
    layout['seaWaypoints']['S8']=[[192,723],[245,780]]
    layout['seaWaypoints']['S7']=[[219,365],[259,355]]
    layout['seaWaypoints']['S6']=[[245,100],[315,115]]
    layout['seaWaypoints']['S9']=[[210,939],[255,967],[390,985],[780,989],[1120,990],[1465,988],[1490,945]]
    layout['banners'].update(wolfsteppe=[1370,274],hochlande=[900,450],waldmark=[410,425])
    world=apply_artwork_layout(build_world(plan,'sturmreiche-54'),layout)
    world['presentation']['figures']='miniatures'
    for continent in world['continents']:
        if continent['id']=='waldmark':continent['color']='#2f6148'
        elif continent['id']=='nebellande':continent['color']='#658694'
        elif continent['id']=='hochlande':continent['color']='#8cae63'
        elif continent['id']=='wolfsteppe':continent['color']='#d5ad61'
        elif continent['id']=='feuerlande':continent['color']='#ad5949'
        if continent['id'] in {'frostlande','waldmark','hochlande'}:
            continent['banner']={'frostlande':[950,65],'waldmark':[370,414],'hochlande':[965,337]}[continent['id']]
    project=artwork_projector(layout)
    organic_geometry(world,[project(p) for p in source['coast']])
    align_southern_terrain(world,[project(p) for p in source['coast']])
    align_stair_crossing(world,[project(p) for p in source['coast']])
    finalize_crossings(world)
    mark_open_borders(world)
    # Keep the southern sea lane visible below the coastline and its labels.
    for row in world['territories']:
        if row['id'] in {'schwarzschmiede','glutkessel'}:
            row['labelAnchor']=[row['anchor'][0],row['anchor'][1]-32]
        elif row['id']=='faehrtenfurt':
            row['labelAnchor']=[row['anchor'][0]+35,row['anchor'][1]+26]
        northern_stands={
            'sturmklippe': [105,135],
            'frostgrat': [620,125],
            'silberhang': [390,165],
            'moosfeste': [570,260],
            'mammutgrund': [1395,190],
            'rudelhort': [1288,345],
            'nordwacht': [row['anchor'][0]+22,122],
            'eiskrone': [row['anchor'][0],row['anchor'][1]+65],
            'winterfeste': [row['anchor'][0],row['anchor'][1]+50],
        }
        northern_stands.update(placements or {})
        if row['id'] in northern_stands:
            row['miniatureAnchor']=row['anchor'] if northern_stands[row['id']]=='anchor' else northern_stands[row['id']]
            row['labelAnchor']=[row['miniatureAnchor'][0],row['miniatureAnchor'][1]+26]
            if row['id']=='sturmklippe': row['labelAnchor']=[210,120]
            elif row['id']=='winterfeste': row['labelAnchor']=[1440,145]
            elif row['id']=='frostgrat': row['labelAnchor']=[520,90]
            elif row['id']=='silberhang': row['labelAnchor']=[500,166]
            elif row['id']=='moosfeste': row['labelAnchor']=[465,245]
            elif row['id']=='mammutgrund': row['labelAnchor']=[1370,212]
        elif row['id'] in {'schwarzschmiede','glutkessel'}:
            row['miniatureAnchor']=[row['anchor'][0],row['anchor'][1]-65]
        if row.get('miniatureAnchor'):assert contains(row['miniatureAnchor'],row['parts']),row['id']
    for region in world['continents']:
        if region['id']=='frostlande':region['banner']=[390,65]
        elif region['id']=='feuerlande':region['banner']=[1198,970]
    # Authored positions from the user's occupied-board review. Keep these
    # fixed instead of letting the search undo the requested directions.
    label_positions={'frostgrat': [535, 152], 'nordwacht': [714, 34], 'eiskrone': [966, 35], 'eiswacht': [1254, 180], 'mammutgrund': [1400, 220], 'winterfeste': [1446, 69], 'huegelland': [1319, 680], 'silberpfad': [1289, 520], 'drachenfurt': [984, 590], 'bernsteinwacht': [924, 414], 'knochenmulde': [720, 532], 'schneehain': [701.48426, 184.78419], 'heulgras': [1191.97518, 316.01315], 'hochfrost': [922.20303, 195.95868]}
    for row in world['territories']:
        if row['id'] in label_positions:
            row['labelPosition']=label_positions[row['id']]
            row['labelRevision']=3 if row['id'] in {'heulgras','hochfrost'} else 2 if row['id']=='schneehain' else 1
    world['description']='54 unterschiedlich große Gebiete, zwei Flussbrücken, Gebirgspässe und acht Seewege.'
    assert Counter(world['cardSymbols'].values())=={'infantry':18,'cavalry':18,'artillery':18,'wild':2}
    destination.write_text(json.dumps(world,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf8')
    print(f'Sturmreiche54: {len(rows)} Länder, {len(routes)} Wege, {len(barriers)} Sperrgrenzen; Regionen und Gesamtkarte ohne Engpassland verbunden.')
    print('Entfallen: '+', '.join(sorted(REMOVED)))
    return world


if __name__=='__main__':build()
