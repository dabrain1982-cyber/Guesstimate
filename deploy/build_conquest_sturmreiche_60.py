"""Compile the approved tactical plan into one playable world and its terrain.

Only the new 60-country assets are written; existing world editions and saves
keep their original geography. The rough terrain is drawn from the same exact
geometry as roads and blockades, rather than inventing legality from a picture.
"""
from __future__ import annotations

from collections import Counter
from html import escape
import json
from math import hypot
from pathlib import Path
import random

ROOT = Path(__file__).resolve().parents[1]
PLAN = ROOT / 'docs/conquest-sturmreiche-60/plan.json'
WORLD_ID = 'sturmreiche-60'
BONUSES = {'frostlande': 5, 'waldmark': 6, 'nebellande': 4, 'hochlande': 5,
           'wolfsteppe': 3, 'feuerlande': 4, 'westinseln': 4}
START_ARMIES = {'2': 60, '3': 50, '4': 45, '5': 40, '6': 30}


def artwork_projector(layout):
    """The single projection used by country geometry, routes and the coastline."""
    xs, ys, grid = layout['sourceX'], layout['sourceY'], layout['targetRows']

    def project(p):
        x,y=p
        i=next((i for i in range(len(xs)-1) if x<=xs[i+1]),len(xs)-2)
        j=next((j for j in range(len(ys)-1) if y<=ys[j+1]),len(ys)-2)
        u=(x-xs[i])/(xs[i+1]-xs[i]);v=(y-ys[j])/(ys[j+1]-ys[j])
        return [round((1-v)*((1-u)*grid[j][i][k]+u*grid[j][i+1][k])
                      +v*((1-u)*grid[j+1][i][k]+u*grid[j+1][i+1][k]),5) for k in (0,1)]
    return project


def apply_artwork_layout(world, layout):
    """Project the existing graph onto Jan's illustration; no rule/ID changes."""
    project=artwork_projector(layout)

    def line(points, closed=False):
        result=[]
        for a,b in zip(points,points[1:]+([points[0]] if closed else [])):
            steps=max(1,int(hypot(b[0]-a[0],b[1]-a[1])/8)+1)
            result.extend(project([a[k]+(b[k]-a[k])*step/steps for k in (0,1)]) for step in range(steps))
        if not closed:result.append(project(points[-1]))
        return result

    original={r['id']:list(r['anchor']) for r in world['territories']}
    for row in world['territories']:
        if row['id'] in layout['islandAnchors']:
            a,b=original[row['id']],layout['islandAnchors'][row['id']]
            row['parts']=[[[round(b[0]+(p[0]-a[0])*1.3,5),round(b[1]+(p[1]-a[1]),5)] for p in poly] for poly in row['parts']]
            row['anchor']=b
            if row['id'] in layout.get('islandParts',{}):row['parts']=layout['islandParts'][row['id']]
        else:
            row['parts']=[line(poly,True) for poly in row['parts']]
            row['anchor']=project(row['anchor'])
        row['labelAnchor']=[row['anchor'][0],row['anchor'][1]+layout.get('labelOffset',29)]
    by_id={r['id']:r for r in world['territories']}
    for region in world['continents']:region['banner']=layout['banners'][region['id']]
    display=world['presentation']
    display['borders']=[dict(points=[a,b],owners=border['owners']) for border in display['borders']
                        for projected in [line(border['points'])] for a,b in zip(projected,projected[1:])]
    for barrier in display['blockades']:
        barrier['segments']=[[a,b] for segment in barrier['segments'] for projected in [line(segment)] for a,b in zip(projected,projected[1:])]
    for route in display['routes']:
        # Source orientation comes from the actual route, not alphabetic IDs.
        first=min(route['ends'],key=lambda ident:hypot(original[ident][0]-route['points'][0][0],original[ident][1]-route['points'][0][1]))
        last=next(ident for ident in route['ends'] if ident!=first)
        if route['type']=='sea':
            route['points']=[by_id[first]['anchor'],*layout['seaWaypoints'].get(route['id'],[]),by_id[last]['anchor']]
        else:
            route['points']=line(route['points'])
            route['points'][0]=by_id[first]['anchor'];route['points'][-1]=by_id[last]['anchor']
        if route.get('crossing'):
            route['crossing']=project(route['crossing'])
            route['labelAnchor']=[route['crossing'][0]+20,route['crossing'][1]-15]
    for joined in layout.get('joinedIslands',[]):
        route=next(r for r in display['routes'] if r.get('id')==joined['route'])
        route.update(type='road',name='Inselpfad',points=joined['points'])
        display['borders'].append(dict(points=joined['border'],owners=route['ends']))
    world['seaConnections']=[r['ends'] for r in display['routes'] if r['type']=='sea']
    display.update(width=layout['width'],height=layout['height'],mapUrl=layout['image'],
                   illustrated=True,routeLegend=False,tableAspect=layout.get('tableAspect',1.765))
    return world


def inside(point, polygon):
    hit = False
    for a, b in zip(polygon, polygon[1:] + polygon[:1]):
        if (a[1] > point[1]) != (b[1] > point[1]) and point[0] < (b[0]-a[0])*(point[1]-a[1])/(b[1]-a[1])+a[0]:
            hit = not hit
    return hit


def polygon_path(parts):
    return ''.join('M' + 'L'.join(f'{x:.2f},{y:.2f}' for x, y in p) + 'Z' for p in parts)


def line_path(points):
    return 'M' + 'L'.join(f'{x:.2f},{y:.2f}' for x, y in points)


def build_world(plan, world_id=WORLD_ID):
    original = json.loads((ROOT/'static/conquest/world.json').read_text(encoding='utf-8'))
    missions = [
        {'id': 'mission-ogerbruch-aschenlande', 'text': 'Erobere den Ogerbruch und die Aschenlande.', 'continents': ['waldmark', 'feuerlande']},
        {'id': 'mission-kronhoehen-nebel-inseln', 'text': 'Erobere die Kronhöhen, die Nebelmoore und die Sturminseln.', 'continents': ['hochlande', 'nebellande', 'westinseln']},
        {'id': 'mission-frost-nebel-steppe', 'text': 'Erobere die Frostlande, die Nebelmoore und die Wolfsteppe.', 'continents': ['frostlande', 'nebellande', 'wolfsteppe']},
        {'id': 'mission-frost-asche-inseln', 'text': 'Erobere die Frostlande, die Aschenlande und die Sturminseln.', 'continents': ['frostlande', 'feuerlande', 'westinseln']},
        {'id': 'mission-kronhoehen-steppe-inseln', 'text': 'Erobere die Kronhöhen, die Wolfsteppe und die Sturminseln.', 'continents': ['hochlande', 'wolfsteppe', 'westinseln']},
        {'id': 'mission-35-laender', 'text': 'Besetze mindestens 35 Gebiete.', 'territories': 35, 'minimumArmies': 1},
        {'id': 'mission-26-doppelt', 'text': 'Besetze mindestens 26 Gebiete mit jeweils mindestens zwei Truppen.', 'territories': 26, 'minimumArmies': 2},
    ]
    missions += [dict(m, text=m['text'].replace('24 Länder', '35 Gebiete'))
                 for m in original['missions'] if m['id'] not in ('mission-24-laender', 'mission-18-doppelt') and m['id'].startswith('mission-') and 'Eliminiere' in m['text']]
    continents = [dict(id=r['id'], name=r['name'], bonus=BONUSES[r['id']],
                       banner=[1045,966] if r['id']=='feuerlande' else r['label'], color={'ice':'#a9c5d3','forest':'#6d8b50','marsh':'#7c927f','highland':'#b9a268','steppe':'#c8af65','volcanic':'#956e59','islands':'#719a91'}[r['biome']])
                  for r in plan['regions']]
    territories = [dict(id=r['id'], name=r['name'], continent=r['region'], number=r['number'],
                        anchor=r['anchor'], labelAnchor=[r['anchor'][0],r['anchor'][1]+(38 if r['id']=='schwarzschmiede' else 33)],
                        labelWidth=112 if r['region']!='westinseln' else 130,
                        mapLabel='Schwarz- schmiede' if r['id']=='schwarzschmiede' else r['name'],
                        parts=r['parts'], neighbors=r['neighbors']) for r in plan['territories']]
    symbols = {r['id']:('infantry','cavalry','artillery')[i%3] for i,r in enumerate(territories)}
    symbols.update({'joker-1':'wild','joker-2':'wild'})
    routes = []
    for row in plan['routes']:
        route = dict(row)
        if route.get('crossing'):
            x,y = route['crossing']
            route['labelAnchor'] = [x+22, y+(-20 if route['id']=='B1' else 13)]
        routes.append(route)
    count = len(territories)
    return dict(schemaVersion=2,id=world_id,name=f'Sturmreiche · {count} Gebiete',territoryCount=count,
                description=f'{count} Gebiete mit Bergsperren, Brücken, Pässen und Seewegen.',
                continents=continents,territories=territories,missions=missions,cardSymbols=symbols,
                seaConnections=[r['ends'] for r in plan['routes'] if r['type']=='sea'],
                rules={'initialArmies':START_ARMIES,'colorMissionFallback':35,'balanceVersion':1},
                presentation=dict(width=plan['width'],height=plan['height'],
                    mapUrl='/static/conquest/maps/sturmreiche-60-terrain.svg',cardArt='fantasy',figures='tokens',
                    borders=[dict(points=s,owners=b['ends']) for b in plan['sharedBorders'] for s in b['segments']],
                    routes=routes,blockades=plan['barriers'],routeLegend=True))


def terrain_svg(plan):
    """A deterministic cartographic rough, with exact terrain obstacles."""
    width,height=plan['width'],plan['height']
    colors={'ice':'#d7e9e9','forest':'#6e9152','marsh':'#899781','highland':'#b5b174','steppe':'#cfb371','volcanic':'#7b7165','islands':'#8fa575'}
    by_id={r['id']:r for r in plan['territories']}
    out=[f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" viewBox="0 0 {width} {height}">',
         '<defs><linearGradient id="sea" x2="0" y2="1"><stop stop-color="#23616c"/><stop offset="1" stop-color="#164b55"/></linearGradient>',
         '<pattern id="waves" width="46" height="32" patternUnits="userSpaceOnUse"><path d="M0 10Q11 3 22 10T46 10 M12 27Q24 20 35 27" fill="none" stroke="#9fcece" stroke-width="1" opacity=".14"/></pattern>',
         '<filter id="paper"><feTurbulence type="fractalNoise" baseFrequency=".055" numOctaves="3" seed="12" result="n"/><feColorMatrix in="n" type="saturate" values="0"/><feBlend in="SourceGraphic" mode="soft-light"/></filter>']
    for region in plan['regions']:
        parts=[p for r in plan['territories'] if r['region']==region['id'] for p in r['parts']]
        out.append(f'<clipPath id="{region["id"]}"><path d="{polygon_path(parts)}"/></clipPath>')
    out += ['</defs>',f'<rect width="{width}" height="{height}" fill="url(#sea)"/>',f'<rect width="{width}" height="{height}" fill="url(#waves)"/>']
    coast_parts=[plan['coast'],*[p for r in plan['territories'] if r['region']=='westinseln' for p in r['parts']]]
    coast=polygon_path(coast_parts)
    out.append(f'<path d="{coast}" fill="#cdbb8a" stroke="#0d333c" stroke-width="15" stroke-linejoin="round"/>')
    for region in plan['regions']:
        parts=[p for r in plan['territories'] if r['region']==region['id'] for p in r['parts']]
        out.append(f'<path d="{polygon_path(parts)}" fill="{colors[region["biome"]]}"/>')
        rng=random.Random(region['id']);out.append(f'<g clip-path="url(#{region["id"]})">')
        own=[r for r in plan['territories'] if r['region']==region['id']]
        for x in range(35,width-15,23):
            for y in range(30,height-30,23):
                x1=x+rng.uniform(-7,7);y1=y+rng.uniform(-6,6)
                if not any(inside([x1,y1],p) for r in own for p in r['parts']):continue
                if any(hypot(x1-r['anchor'][0],y1-r['anchor'][1])<40 for r in own):continue
                kind=region['biome']
                if kind=='forest':
                    h=rng.uniform(14,24)
                    out.append(f'<path d="M{x1:.1f} {y1-h:.1f}l{-h*.45:.1f} {h:.1f}h{h*.9:.1f}Z" fill="#365f3b" stroke="#527847" stroke-width="1"/><path d="M{x1:.1f} {y1-2:.1f}v5" stroke="#746247" stroke-width="2"/>')
                elif kind=='marsh':
                    out.append(f'<path d="M{x1-5:.1f} {y1:.1f}h12 m-5 -3v-6 m4 7l3 -8" stroke="#4f7772" stroke-width="1.5" fill="none" opacity=".65"/>')
                elif kind=='ice':
                    out.append(f'<path d="M{x1-7:.1f} {y1+5:.1f}l7 -12 7 12Z" fill="#9fbac4"/><path d="M{x1-3:.1f} {y1-1:.1f}l3 -6 3 6 -3 -2Z" fill="#f5f6e9"/>')
                elif kind=='volcanic':
                    out.append(f'<path d="M{x1-8:.1f} {y1+4:.1f}l8 -13 8 13Z" fill="#575a58"/><path d="M{x1-2:.1f} {y1-6:.1f}l3 5 -2 6" stroke="#ca7244" stroke-width="1.2" fill="none"/>')
                else:
                    out.append(f'<path d="M{x1-4:.1f} {y1+3:.1f}q4 -6 9 0" stroke="{chr(35)}8d9665" stroke-width="1.5" opacity=".55" fill="none"/>')
        out.append('</g>')
    # All roads follow exactly the same intermediate crossing/sea points as moves.
    for route in plan['routes']:
        if route['type']=='sea':continue
        out.append(f'<path d="{line_path(route["points"])}" stroke="#d7c18b" stroke-width="4.8" fill="none" stroke-linecap="round" opacity=".88"/>')
    for barrier in plan['barriers']:
        kind=barrier['type']
        for a,b in barrier['segments']:
            if kind in ('river','bog','lava'):
                dark,light={'river':('#476f7a','#7fbbc4'),'bog':('#526e60','#79968a'),'lava':('#634d43','#e69254')}[kind]
                out += [f'<path d="{line_path([a,b])}" stroke="{dark}" stroke-width="12" fill="none" stroke-linecap="round"/>',
                        f'<path d="{line_path([a,b])}" stroke="{light}" stroke-width="6" fill="none" stroke-linecap="round"/>']
            else:
                dx,dy=b[0]-a[0],b[1]-a[1];length=hypot(dx,dy);steps=max(1,int(length/17))
                for i in range(steps):
                    t=(i+.5)/steps;x=a[0]+dx*t;y=a[1]+dy*t;rise=13 if kind=='canyon' else 20
                    out.append(f'<path d="M{x-12:.1f} {y+8:.1f}l12 {-rise-8} 12 {rise+8}Z" fill="#717b76" stroke="#485957" stroke-width="1.3"/><path d="M{x-5:.1f} {y-rise+10:.1f}l5 -10 6 11 -6 -3Z" fill="{("#e9eee5" if kind in ("mountain","ice") else "#b3b6a4")}"/>')
    for route in plan['routes']:
        if not route.get('crossing'):continue
        x,y=route['crossing']
        out.append(f'<ellipse cx="{x:.2f}" cy="{y:.2f}" rx="17" ry="13" fill="#baa77b"/>')
        if route['type'] in ('bridge','ford','causeway'):
            out.append(f'<path d="M{x-18:.2f} {y-5:.2f}h36 v10 h-36Z" fill="#a27f51" stroke="#5d4a36" stroke-width="2"/>')
            for step in range(-14,17,5):out.append(f'<path d="M{x+step:.2f} {y-5:.2f}v10" stroke="#5d4a36" stroke-width="1"/>')
        out.append(f'<path d="M{x-19:.2f} {y-10:.2f}v20 M{x+19:.2f} {y-10:.2f}v20" stroke="#695c45" stroke-width="3"/>')
    out.append(f'<path d="{coast}" fill="none" stroke="#d9d4a7" stroke-width="2.3" opacity=".8"/>')
    out.append('</svg>')
    return ''.join(out)


def main():
    plan=json.loads(PLAN.read_text(encoding='utf-8'));world=build_world(plan)
    layout_path=PLAN.with_name('artwork-layout.json')
    if layout_path.exists():
        layout=json.loads(layout_path.read_text(encoding='utf-8'))
        if not (ROOT/layout['image'].lstrip('/')).is_file():
            raise FileNotFoundError('The supplied illustration must be installed before activating its layout.')
        world=apply_artwork_layout(world,layout)
    rows={r['id']:r for r in world['territories']}
    assert len(rows)==len(world['territories'])==60
    assert Counter(r['continent'] for r in rows.values())==Counter({r['id']:r['count'] for r in plan['regions']})
    routes={frozenset(r['ends']) for r in world['presentation']['routes']}
    for ident,row in rows.items():
        for other in row['neighbors']:
            assert ident in rows[other]['neighbors']
            assert frozenset((ident,other)) in routes
    for barrier in world['presentation']['blockades']:
        a,b=barrier['ends']
        assert (b in rows[a]['neighbors'])==bool(barrier['crossing'])
    for count,total in START_ARMIES.items():assert total>60//(3 if count=='2' else int(count))
    assert Counter(world['cardSymbols'].values())=={'infantry':20,'cavalry':20,'artillery':20,'wild':2}
    destination=ROOT/'static/conquest/worlds/sturmreiche-60.json'
    destination.write_text(json.dumps(world,ensure_ascii=False,separators=(',',':'))+'\n',encoding='utf-8')
    (ROOT/'static/conquest/maps/sturmreiche-60-terrain.svg').write_text(terrain_svg(plan),encoding='utf-8')
    print('Sturmreiche60: 60 Gebiete, 104 Verbindungen, 39 Sperrgrenzen; Illustration mit bestehendem Spielgraphen verbunden.' if world['presentation'].get('illustrated') else 'Sturmreiche60: Welt und Rohterrain aus gemeinsamem Plan gebaut.')


if __name__=='__main__':main()
