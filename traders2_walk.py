"""Modern walking input for the unchanged shared four-actor construction rules."""
from collections import deque

DIRECTIONS=((1,0,1),(-1,0,2),(0,-1,4),(0,1,8))

def walk_state(doc):
    return doc.setdefault('walk',dict(started=False,goal=None,finishing=False,ticks=0))

def route(build,start,target):
    """Find a legal route using the original directional base-entry restrictions."""
    start=tuple(start);target=tuple(target)
    if start==target:return [start]
    queue=deque([start]);parents={start:None}
    while queue:
        x,y=queue.popleft()
        for dx,dy,raw in DIRECTIONS:
            cell=(x+dx,y+dy)
            if not build.inside(*cell) or cell in parents:continue
            if dy==-1 and build.plots[x,y].kind==4:continue
            if dy==1 and build.plots[cell].kind==4:continue
            parents[cell]=(x,y);queue.append(cell)
            if cell==target:
                path=[cell]
                while parents[path[-1]] is not None:path.append(parents[path[-1]])
                return path[::-1]
    return []

def command_to(build,target):
    if build.animation[0] or tuple(build.cursor[0])==tuple(target):return 0
    path=route(build,build.cursor[0],target)
    if len(path)<2:return 0
    dx=path[1][0]-path[0][0];dy=path[1][1]-path[0][1]
    return next(raw for xx,yy,raw in DIRECTIONS if (xx,yy)==(dx,dy))

def step(doc,game,raw):
    """All four actors run once, identically to GameState's build-tick action.

    The analysis-only 10000-frame guard is not a gameplay deadline. The actual
    Build.tick rules, PRNG, animation and locks remain unchanged.
    """
    w=game.world.run.weeks;k=w.kernel;b=w.build
    before=b.homes.copy()
    b.tick([raw,0,0,0]);k.frames+=1
    game.last_raw=[raw,0,0,0];game.pending=None
    game.input_sequence+=1;game.logical_steps+=1
    state=walk_state(doc);state['ticks']+=1
    for p,(old,new) in enumerate(zip(before,b.homes)):
        if old!=new:
            text=f"{'Du hast' if p==0 else ['Rot','Blau','Gelb','Violett'][p]+' hat'} den Handelsposten auf {chr(65+new[0])}{new[1]+1} gegründet."
            doc['journal']=(doc.get('journal',[])+[text])[-40:]

def ticks(doc,game,raw,count,advance):
    state=walk_state(doc)
    if not state['started']:raise ValueError('Starte zuerst den Wettlauf oder setze deine Partie fort.')
    if type(raw) is not int or not 0<=raw<=15 or type(count) is not int or not 1<=count<=12:
        raise ValueError('Ungültige Bewegungsdaten.')
    for _ in range(count):
        if game.phase()!='build-tick':break
        b=game.world.run.weeks.build
        if raw:
            state['goal']=None
            if state['finishing']:
                state['finishing']=False;doc.pop('report_start',None)
        sent=raw
        if b.modes[0]==6:sent=0
        elif state['finishing']:
            state['goal']=list(b.homes[0])
            sent=(0 if game.last_raw[0]&16 else 16) if not b.animation[0] and tuple(b.cursor[0])==tuple(b.homes[0]) else command_to(b,b.homes[0])
        elif not raw and state['goal'] is not None:
            sent=command_to(b,state['goal'])
            if not b.animation[0] and tuple(b.cursor[0])==tuple(state['goal']):state['goal']=None
        step(doc,game,sent)
        if b.active==0:
            state['finishing']=False;state['goal']=None
            doc['building_undo']=[]
            advance(doc,game)
            break

def interact(doc,game):
    b=game.world.run.weeks.build
    if b.animation[0]:raise ValueError('Dein Händler ist noch unterwegs.')
    x,y=b.cursor[0];q=b.plots[x,y]
    allowed=(b.modes[0]==2 and b.base_allowed(x,y)) or (b.modes[0]==3 and q.owner==-1 and b.permit[0] and b.adjacent_own(0,x,y))
    if not allowed:raise ValueError('Hier kannst du gerade kein Grundstück übernehmen.')
    if b.action_locks[0]>0:raise ValueError('Lass die Aktionstaste kurz los.')
    step(doc,game,16)
    walk_state(doc)['goal']=None