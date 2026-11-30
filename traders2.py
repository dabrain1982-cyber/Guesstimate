"""Local Traders II product adapter. The research corpus is imported read-only."""
from __future__ import annotations
import copy
import importlib
import json
from pathlib import Path
import secrets
import sys
from dataclasses import asdict
from flask import Blueprint, abort, jsonify, request, send_from_directory

ROOT = Path(__file__).resolve().parent
LIBRARY = ROOT / 'runtime/traders-analysis-20261104'
# Prevent even interpreter caches from changing the frozen research material.
sys.dont_write_bytecode = True
sys.path.insert(0, str(LIBRARY / 'scripts'))
from game_state_model import GameState, STOP_PHASES
from production_model import TERRAIN, INPUT, Plot
from strategy_model import PLANT
from purchase_ai_model import CAPS
from robot_shop_model import component_visual_level
import traders2_walk as walking

EVENT = (LIBRARY / 'assets/decoded/V-BERGE.bin').read_bytes()
FLIGHT = (LIBRARY / 'assets/decoded/V-RAKETE.bin').read_bytes()
TEMPLATE = LIBRARY / 'reports/unified-save-replays/state-000-new-game.traders.json'
NAMES = ['Du · Rot', 'Blau', 'Gelb', 'Violett']
GOODS = ['Blumen', 'Wasser', 'Parfüm', 'Schnecken']
PLANTS = ['Blumengärtnerei', 'Wasserwerk', 'Parfümlabor', 'Schneckenstation']
FILES = {'index.html', 'style.css', 'app.js', 'world.js', 'sound.js', 'flyer.svg', 'factions.js', 'actors.js', 'assets/comic-materials-v1.png', 'vendor/three.module.js', 'vendor/three.core.js', 'vendor/THREE-LICENSE.txt'}

def world(game):
    return game.world.run.weeks

def note(doc, text):
    doc['journal'] = (doc.get('journal', []) + [text])[-40:]

def pack(doc, game):
    doc['state'] = game.payload()
    doc['revision'] = doc.get('revision', 0) + 1
    return dict(save=doc, view=view(doc, game))

def load(doc):
    if not isinstance(doc, dict) or doc.get('format') != 'traders2-playtest-1':
        raise ValueError('Diese Datei ist kein Traders-II-Spielstand.')
    game = GameState.from_payload(doc['state'])
    if game.phase() not in {'build-tick', 'shop-tick', 'ended', 'analysis-limit'}:
        raise ValueError('Dieser Spielstand gehört zu einem anderen Entwicklungsstand.')
    if game.options['ai'] != [0, 1, 1, 1] or game.options['width'] != 8 or game.options['height'] != 6:
        raise ValueError('Dieser Spielstand passt nicht zu dieser Fassung.')
    walking.walk_state(doc)
    return game

def brief(game):
    w = world(game)
    return dict(cash=w.build.cash.copy(), stocks=copy.deepcopy(w.build.stocks), wealth=[v.total for v in w.calculate_values()], week=w.kernel.events.week)

def new_game(seed=None):
    state = json.loads(TEMPLATE.read_text(encoding='utf-8'))['state']
    game = GameState.from_payload(state)
    game.game_id = secrets.token_hex(16)
    game.setup['seed'] = secrets.randbits(32) if seed is None else int(seed) & 0xffffffff
    game.setup['max_weeks'] = 64
    game.options.update(ai=[0,1,1,1], all_ai=0, initial_cash=2000, oil=0, battle=1, robot_cycle=3, target=10000, difficulty=0, grouped=1, catastrophes=0, pirates=0, gems=0)
    doc = dict(format='traders2-playtest-1', revision=0, state=None, journal=['Willkommen auf Meridian. Gründe deinen Handelsposten auf einem hellen Hochlandfeld.'], replay=None, report=None)
    advance(doc, game)
    walking.walk_state(doc)
    doc['building_undo']=[]
    return doc, game

def frame(combat):
    return dict(t=combat.frame, actors=[dict(x=(a['worldX']/10-50)/8, y=(a['worldY']/10+9)/8, angle=a['orientation'], hp=sum(max(0,v) for v in a['parts']), phase=a['phase'], ammo=a['ammo'], shot=dict(x=(a['shot']['x']/10-50)/8, y=(a['shot']['y']/10+9)/8, active=a['shot']['active'])) for a in combat.actors])

ASSISTED_PHASES = {'source-open','source-tick','source-close','post-plan','auctions-open','lot-open','auction-roles','roles-close','auction-bids','lot-close','collect-open','collect-tick','collect-settle','contribution-open','contribution-tick','sanctions','market-open','market-tick','market-close','reward-open','award-tick','reward-close'}

def assisted_step(game):
    """Use the original economic AI for the explicitly assisted product phases."""
    if game.phase() not in ASSISTED_PHASES:
        return game.step(EVENT, FLIGHT)
    w = world(game); p = w.tail.prefix
    arrays = [w.build.ai]
    for obj in (p.role, p.auction, w.market, w.tail.collect):
        if obj is not None and hasattr(obj, 'ai'):
            arrays.append(obj.ai)
    changed = {}; values = []
    for arr in arrays:
        if id(arr) not in changed:
            changed[id(arr)] = True
            values.append((arr, arr[0])); arr[0] = 1
    try:
        return game.step(EVENT, FLIGHT)
    finally:
        for arr, previous in values: arr[0] = previous
        w.build.ai[0] = 0


def advance(doc, game):
    replay = None
    for _ in range(150000):
        phase = game.phase()
        if phase in STOP_PHASES:
            break
        w = world(game) if game.world else None
        if phase == 'build-tick' and w.build.modes[0] != 6:
            break
        if phase == 'shop-tick':
            s = game.world.run.attack.shop
            if s.modes[0] != 12 or s.shop[0] != 0:
                break
        if phase == 'combat-open':
            game.step(EVENT, FLIGHT)
            c = game.world.run.attack.combat
            # Explicit pilot assistance in this first product milestone.
            c.actors[0]['computer'] = 1
            replay = dict(week=w.kernel.events.week, terrain=copy.deepcopy(c.terrain), grid=c.grid.copy(), frames=[frame(c)])
            continue
        if phase == 'combat-tick':
            c = game.world.run.attack.combat
            c.actors[0]['computer'] = 1
            game.step(EVENT, FLIGHT)
            if replay is not None and c.frame % 24 == 0:
                replay['frames'].append(frame(c))
            continue
        if phase == 'combat-settle' and replay is not None:
            c = game.world.run.attack.combat
            replay['frames'].append(frame(c))
            replay['endGrid'] = c.grid.copy()
            replay['loot'] = [dict(cash=a['lootCash'], goods=a['lootGoods'].copy()) for a in c.actors]
            doc['replay'] = replay
            note(doc, f"Woche {replay['week']+1}: Gefecht mit {c.frame} Regelschritten abgeschlossen. Dein Pilot war automatisch gesteuert.")
        if phase == 'defense-open':
            old = w.build.ai[0]
            w.build.ai[0] = 1
            game.step(EVENT, FLIGHT)
            w.build.ai[0] = old
            continue
        if not assisted_step(game):
            raise ValueError('Der Regelablauf wartet auf eine noch offene Eingabe.')
    else:
        raise ValueError('Der Ablauf hat sein Schrittlimit erreicht. Der vorherige Speicherstand bleibt erhalten.')
    if doc.get('report_start') and game.phase() != 'shop-tick':
        before = doc.pop('report_start')
        after = brief(game)
        doc['report'] = dict(before=before, after=after)
        note(doc, f"Woche {before['week']+1} abgerechnet. Bargeld: {after['cash'][0]-before['cash'][0]:+d}; Vermögen: {after['wealth'][0]-before['wealth'][0]:+d}.")

def view(doc, game):
    w=world(game); b=w.build; m=w.market; phase=game.phase(); counts, land, unowned=b.counts()
    plots=[]
    for (x,y), q in sorted(b.plots.items(), key=lambda v:(v[0][1],v[0][0])):
        plots.append(dict(x=x,y=y,owner=q.owner,kind=q.kind,terrain=q.terrain,baseAllowed=b.base_allowed(x,y),adjacent=b.adjacent_own(0,x,y),suitability=[TERRAIN[k][q.terrain] for k in range(3)]))
    players=[dict(name=NAMES[p],cash=b.cash[p],wealth=w.calculate_values()[p].total,goods=b.stocks[p],land=land[p],counts=counts[p],parts=game.world.run.attack.components[p]) for p in range(4)]
    shop=None
    if phase=='shop-tick':
        s=game.world.run.attack.shop
        shop=dict(budget=s.budgets[0], inventory=s.staged[0], parts=s.components[0], base=s.base[0],items=[dict(id=i,price=s.value(0,i),cap=CAPS[i] if i<8 else None) for i in range(1,33)])
    actors=[dict(seat=p,x=b.cursor[p][0],y=b.cursor[p][1],direction=b.directions[p],animation=b.animation[p],mode=b.modes[p],home=b.homes[p]) for p in range(4)]
    walk=copy.deepcopy(walking.walk_state(doc))
    walk['path']=walking.route(b,b.cursor[0],walk['goal']) if walk['goal'] is not None else []
    return dict(actors=actors,walk=walk,canUndo=bool(doc.get('building_undo')),phase=phase,week=w.kernel.events.week,completed=w.completed,width=b.width,height=b.height,plots=plots,players=players,home=b.homes[0],permit=b.permit[0],banned=b.banned[0],cost=b.cost,plantCost=b.plant_cost,rockets=b.rockets[0],target=game.options['target'],scale=w.scale,prices=m.ware_prices,shop=shop,journal=doc.get('journal',[]),report=doc.get('report'),replay=doc.get('replay'),winners=(game.world.final or {}).get('winners',[]),seed=game.setup['seed'])

def act(doc, game, op, data):
    phase=game.phase(); w=world(game); b=w.build
    if op=='inspect': return
    if phase in STOP_PHASES:
        raise ValueError('Die Partie ist beendet. Du kannst den Endstand speichern oder eine neue Partie beginnen.')
    if op in {'start-walk','walk-goal','walk','interact','base','claim','plant','undo-build','finish-build','cancel-finish'}:
        if phase!='build-tick':raise ValueError('Dein Händler ist gerade nicht in der Bauphase.')
        state=walking.walk_state(doc)
        if op=='start-walk':
            state['started']=True
        elif op=='walk':
            walking.ticks(doc,game,data.get('raw',0),data.get('ticks',6),advance)
        elif op=='walk-goal':
            x,y=data.get('x'),data.get('y')
            if type(x) is not int or type(y) is not int or not b.inside(x,y):raise ValueError('Wähle ein gültiges Laufziel.')
            if b.modes[0]==6:raise ValueError('Dein Händler wartet bereits an der Zentrale.')
            if not walking.route(b,b.cursor[0],(x,y)):raise ValueError('Dein Händler kann dieses Ziel nicht erreichen.')
            state['goal']=[x,y];state['finishing']=False;doc.pop('report_start',None)
        elif op in {'interact','base','claim'}:
            if op in {'base','claim'} and (data.get('x'),data.get('y'))!=tuple(b.cursor[0]):raise ValueError('Dein Händler muss zuerst zum Grundstück laufen.')
            walking.interact(doc,game)
        elif op=='plant':
            x,y=data.get('x'),data.get('y');kind=data.get('kind')
            if type(x) is not int or type(y) is not int or not b.inside(x,y):raise ValueError('Wähle eine gültige Parzelle.')
            if tuple(b.cursor[0])!=(x,y) or b.animation[0]:raise ValueError('Dein Händler muss zuerst zur Baustelle laufen.')
            if b.modes[0]!=3:raise ValueError('Dein Händler kann hier gerade nicht bauen.')
            q=b.plots[x,y]
            if type(kind) is not int or kind not in range(4):raise ValueError('Dieser Betriebstyp ist unbekannt.')
            if q.owner!=0 or q.kind==4 or q.kind==kind:raise ValueError('Wähle eine eigene freie oder umzubauende Parzelle.')
            if kind==3 and (q.terrain==3 or b.rockets[0]<1):raise ValueError('Eine Schneckenstation benötigt eine Rakete und geeignetes Tiefland.')
            if kind<3 and b.stocks[0][PLANT[kind]]<b.plant_cost:raise ValueError('Für diesen Bau fehlen Waren.')
            record=dict(cell=[x,y],kind=q.kind,terrain=q.terrain,stocks=b.stocks[0].copy(),rockets=b.rockets[0],built=kind,week=w.kernel.events.week)
            b.modes[0]=4;b.menu[0]=kind;b.plant(0)
            record['afterStocks']=b.stocks[0].copy();record['afterRockets']=b.rockets[0]
            doc['building_undo']=(doc.get('building_undo',[])+[record])[-12:]
            note(doc,f'{PLANTS[kind]} auf {chr(65+x)}{y+1} gebaut.')
        elif op=='undo-build':
            stack=doc.get('building_undo',[])
            if not stack:raise ValueError('Es gibt keinen eigenen Bauauftrag zum Rückgängigmachen.')
            u=stack[-1];cell=tuple(u['cell']);q=b.plots[cell]
            if u['week']!=w.kernel.events.week or q.owner!=0 or q.kind!=u['built'] or b.stocks[0]!=u['afterStocks'] or b.rockets[0]!=u['afterRockets']:raise ValueError('Dieser Bauauftrag lässt sich nicht mehr zurücknehmen.')
            b.plots[cell]=Plot(0,u['kind'],u['terrain']);b.stocks[0]=u['stocks'].copy();b.rockets[0]=u['rockets'];stack.pop()
            note(doc,'Letzten eigenen Bauauftrag zurückgenommen. Die Zeit der anderen Händler wurde nicht zurückgedreht.')
        elif op=='cancel-finish':
            state['finishing']=False;state['goal']=None;doc.pop('report_start',None)
        elif op=='finish-build':
            if b.modes[0]!=3 or b.homes[0][0]==-1:raise ValueError('Gründe zuerst deinen Handelsposten.')
            if not walking.route(b,b.cursor[0],b.homes[0]):raise ValueError('Der Rückweg zur Zentrale ist gerade nicht erreichbar.')
            doc['report_start']=brief(game);doc['report']=None;doc['replay']=None
            state['finishing']=True;state['goal']=list(b.homes[0]);state['started']=True
    elif op=='buy':
        if phase!='shop-tick': raise ValueError('Die Werkstatt öffnet zu den Gefechtswochen.')
        item=data.get('item');s=game.world.run.attack.shop
        if type(item) is not int or item not in range(1,33): raise ValueError('Dieses Bauteil ist unbekannt.')
        if item>=12:
            k,t=divmod(item-12,7)
            if t==0 or t<=component_visual_level(*s.components[0][2*k:2*k+2]): raise ValueError('Dieses Bauteil ist bereits vorhanden oder niedriger eingestuft.')
        if 8<=item<12 and item-8<=s.base[0]: raise ValueError('Diese Basisstufe ist bereits vorhanden.')
        if item<8 and s.staged[0][item]>=CAPS[item]: raise ValueError('Das Lager für dieses Material ist voll.')
        price=s.value(0,item)
        if price>s.budgets[0] or price<0: raise ValueError('Das Werkstattbudget reicht dafür nicht.')
        s.selected[0]=item;s.price[0]=price;s.checkout(0)
        note(doc,f'Werkstatteinkauf: Artikel {item}, {price} Budgetpunkte. Verbleibend: {s.budgets[0]}.')
    elif op=='finish-shop':
        if phase!='shop-tick': raise ValueError('Die Werkstatt ist gerade geschlossen.')
        s=game.world.run.attack.shop
        if s.shop[0]!=0 or s.modes[0]!=12:
            s.shop[0]=0;s.modes[0]=12;s.selected[0]=0;s.speed[0]=0;s.remaining+=1
        advance(doc,game)
    else:
        raise ValueError('Diese Aktion ist unbekannt.')

def register_traders2_preview(app):
    if not app.config.get('LOCAL_DEVELOPMENT'): return
    bp=Blueprint('traders2_preview',__name__,url_prefix='/_offline/traders2')
    root=ROOT/'offline-preview/traders2'
    @bp.before_request
    def local_only():
        if request.remote_addr not in {'127.0.0.1','::1'}: abort(403)
        if request.method=='POST':
            if request.headers.get('X-Traders2')!='1' or not request.is_json: abort(403)
            origin=request.headers.get('Origin')
            if origin and origin!=request.host_url.rstrip('/'): abort(403)
            if request.content_length is None or request.content_length>4000000: abort(413)
    @bp.get('/')
    def index(): return send_from_directory(root,'index.html',max_age=0)
    @bp.get('/<path:filename>')
    def asset(filename):
        if filename not in FILES: abort(404)
        response=send_from_directory(root,filename,max_age=0)
        response.headers['Cache-Control']='no-store'
        if filename.endswith('.js'): response.headers['Content-Type']='text/javascript; charset=utf-8'
        return response
    @bp.post('/api')
    def api():
        try:
            data=request.get_json()
            if not isinstance(data,dict): raise ValueError('Ein Spielauftrag muss ein Objekt sein.')
            op=data.get('op')
            if op=='new': doc,game=new_game()
            else:
                doc=copy.deepcopy(data.get('save'));game=load(doc);act(doc,game,op,data)
            return jsonify(pack(doc,game))
        except (ValueError,KeyError,TypeError,AssertionError,IndexError,ZeroDivisionError) as error:
            app.logger.warning('Traders II action failed: %r',error)
            return jsonify(error=str(error) or 'Dieser Spielstand kann in dieser Fassung nicht fortgesetzt werden.'),400
    app.register_blueprint(bp)
    app.config['TRADERS2_PREVIEW_AVAILABLE']=True