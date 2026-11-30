"""Shared camera review on the existing loopback-only offline service."""
from contextlib import closing,contextmanager
from datetime import datetime,timezone
import html,json,re,sqlite3
from pathlib import Path

from flask import abort,request
from dice_table import _validated_camera,KNIFFEL_CAMERA_PROPOSAL,KNIFFEL_STAGE_DEFAULTS

PREVIEW_PREFIX='/static/_qa-kniffel-camera-20261109/'
VIEW_URL='/_offline/kniffel-preview/view'
PAGES={'1-table','2-table','6-table','6-tray','6-five','6-member','6-before'}

@contextmanager
def preview_database(path):
    path=Path(path);path.parent.mkdir(parents=True,exist_ok=True)
    with closing(sqlite3.connect(path,timeout=10)) as db:
        db.row_factory=sqlite3.Row
        db.execute('''CREATE TABLE IF NOT EXISTS shared_view(
            id INTEGER PRIMARY KEY CHECK(id=1),camera_json TEXT NOT NULL,
            revision INTEGER NOT NULL,updated_at TEXT NOT NULL)''')
        yield db

def current_view(db):
    row=db.execute('SELECT camera_json,revision,updated_at FROM shared_view WHERE id=1').fetchone()
    return {'locked':True,'camera':json.loads(row['camera_json']) if row else KNIFFEL_CAMERA_PROPOSAL,
            'revision':row['revision'] if row else 0,'configured':bool(row),
            'updated_at':row['updated_at'] if row else None,'stage_defaults':KNIFFEL_STAGE_DEFAULTS}

def seed_shared_view(path,camera):
    """Preserve an existing shared choice; seed only the first migration."""
    camera=_validated_camera(camera)
    with preview_database(path) as db:
        db.execute('INSERT OR IGNORE INTO shared_view VALUES(1,?,?,?)',
                   (json.dumps(camera,separators=(',',':')),1,datetime.now(timezone.utc).isoformat()))
        db.commit()
        return current_view(db)

def register_kniffel_preview(app):
    if not app.config.get('LOCAL_DEVELOPMENT'):
        return
    store=Path(app.config.get('KNIFFEL_PREVIEW_STORE') or
               Path(app.root_path)/'runtime/kniffel-camera-20261109/shared-preview.sqlite3')
    pages=Path(app.static_folder)/'_qa-kniffel-camera-20261109'

    def local_request(write=False):
        if not app.config.get('LOCAL_DEVELOPMENT') or request.remote_addr not in {'127.0.0.1','::1'}:
            abort(403)
        if write and (request.headers.get('X-Kniffel-Preview')!='1' or
                      request.headers.get('Origin','').rstrip('/')!=request.host_url.rstrip('/')):
            abort(403)

    @app.route(VIEW_URL,methods=['GET','POST'])
    def kniffel_preview_view():
        local_request(request.method=='POST')
        with preview_database(store) as db:
            if request.method=='GET':
                result=current_view(db)
            else:
                try:
                    data=request.get_json()
                    revision=data['revision']
                    if type(revision) is not int or revision<0:raise ValueError('revision')
                    camera=_validated_camera({**KNIFFEL_CAMERA_PROPOSAL,'stage':KNIFFEL_STAGE_DEFAULTS}
                                             if data.get('reset') is True else data['camera'])
                except (KeyError,TypeError,ValueError):
                    abort(400)
                db.execute('BEGIN IMMEDIATE')
                current=current_view(db)
                if revision!=current['revision']:
                    db.rollback()
                    return {'error':'Die gemeinsame Ansicht wurde inzwischen geändert. Öffne die aktuellen Einstellungen erneut.','shared_camera':current},409
                db.execute('''INSERT INTO shared_view VALUES(1,?,?,?) ON CONFLICT(id) DO UPDATE SET
                    camera_json=excluded.camera_json,revision=excluded.revision,updated_at=excluded.updated_at''',
                    (json.dumps(camera,separators=(',',':')),current['revision']+1,datetime.now(timezone.utc).isoformat()))
                db.commit()
                result={'ok':True,'shared_camera':current_view(db)}
        response=app.json.response(result)
        response.headers['Cache-Control']='no-store'
        return response

    @app.get(PREVIEW_PREFIX+'<page>.html')
    def kniffel_preview_page(page):
        local_request()
        if page not in PAGES:abort(404)
        path=pages/(page+'.html')
        if not path.is_file():abort(404)
        with preview_database(store) as db:view=current_view(db)
        text=path.read_text(encoding='utf-8')
        attributes={'data-camera-config':json.dumps(view['camera'],separators=(',',':')),
                    'data-shared-camera-revision':str(view['revision']),
                    'data-stage-defaults':json.dumps(view['stage_defaults'],separators=(',',':'))}
        for name,value in attributes.items():
            text=re.sub(name+r'="[^"]*"',name+'="'+html.escape(value,quote=True)+'"',text)
        response=app.response_class(text,mimetype='text/html')
        response.headers['Cache-Control']='no-store'
        return response
