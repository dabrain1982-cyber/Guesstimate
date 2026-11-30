"""PC games navigation and isolated shared Traders rooms.

Game execution/media lives in a separate loopback service. Guesstimate owns
identity, membership, host actions and signed seat permissions, never game money.
"""
from datetime import datetime
import base64
import hashlib
import hmac
import json
from pathlib import Path
import time
import urllib.error
import urllib.request

from flask import abort, current_app, flash, g, redirect, render_template, request, url_for
from lobby_overview import render_overview
import game_presence as presence
from lobby_view import lobby_player_profiles

COLORS = ("#ee494f", "#f9dc41", "#c49062", "#5792ff")
COLOR_NAMES = ("Rot", "Gelb", "Braun", "Blau")


def init_pc_games(database):
    presence.init_presence(database)
    database.executescript("""
        CREATE TABLE IF NOT EXISTS pc_game_rooms (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL, host_user_id INTEGER NOT NULL REFERENCES users(id),
            status TEXT NOT NULL DEFAULT 'waiting', created_at TEXT NOT NULL,
            started_at TEXT, revision INTEGER NOT NULL DEFAULT 0
        );
        CREATE TABLE IF NOT EXISTS pc_game_members (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            room_id INTEGER NOT NULL REFERENCES pc_game_rooms(id),
            user_id INTEGER NOT NULL REFERENCES users(id),
            seat INTEGER NOT NULL CHECK(seat BETWEEN 1 AND 4),
            status TEXT NOT NULL DEFAULT 'active', joined_at TEXT NOT NULL,
            UNIQUE(room_id, user_id), UNIQUE(room_id, seat)
        );
    """)
    database.commit()


def _db():
    return current_app.get_db()


def _room(room_id):
    room = _db().execute("SELECT * FROM pc_game_rooms WHERE id=?", (room_id,)).fetchone()
    if room is None:
        abort(404)
    return room


def _member(room_id):
    member = _db().execute("SELECT * FROM pc_game_members WHERE room_id=? AND user_id=?",
                           (room_id, g.user["id"])).fetchone()
    if member is None or member['status'] != 'active':
        abort(403)
    return member


def _host(room):
    if room["host_user_id"] != g.user["id"]:
        abort(403)


def _members(room_id):
    rows = _db().execute("""SELECT m.*, m.room_id AS lobby_id, u.display_name
                           FROM pc_game_members m JOIN users u ON u.id=m.user_id
                           WHERE room_id=? ORDER BY seat""", (room_id,)).fetchall()
    result = lobby_player_profiles(rows)
    for member in result:
        member.update(color=COLORS[member["seat"]-1], army_name=COLOR_NAMES[member["seat"]-1])
    return result


def _secret():
    path = current_app.config.get("TRADERS_SECRET_FILE")
    if not path or not Path(path).is_file():
        raise RuntimeError("Die lokale Traders-Spielumgebung ist noch nicht gestartet.")
    return Path(path).read_text(encoding="utf-8").strip()


def _service(path, data=None):
    address = current_app.config.get("TRADERS_SERVICE_URL", "http://127.0.0.1:8792")
    headers = {"Authorization": "Bearer " + _secret(), "Content-Type": "application/json"}
    payload = json.dumps(data).encode() if data is not None else None
    req = urllib.request.Request(address + path, data=payload, headers=headers,
                                 method="POST" if data is not None else "GET")
    try:
        with urllib.request.urlopen(req, timeout=8) as response:
            return json.load(response)
    except urllib.error.HTTPError as error:
        try:
            detail = json.load(error).get('error', 'Die Spielaktion konnte nicht ausgeführt werden.')
        except (ValueError, AttributeError):
            detail = 'Die Spielaktion konnte nicht ausgeführt werden.'
        raise RuntimeError(detail) from error
    except (urllib.error.URLError, TimeoutError, OSError) as error:
        raise RuntimeError("Die Spielumgebung ist gerade nicht erreichbar. Bitte erneut versuchen.") from error


def _token(room, member):
    claims = {"room": room["id"], "uid": g.user["id"], "seat": member["seat"],
              "host": room["host_user_id"] == g.user["id"], "exp": int(time.time()) + 300}
    encoded = base64.urlsafe_b64encode(json.dumps(claims, separators=(",", ":")).encode()).rstrip(b"=")
    signature = hmac.new(_secret().encode(), encoded, hashlib.sha256).digest()
    return encoded.decode() + "." + base64.urlsafe_b64encode(signature).rstrip(b"=").decode()


def _overview_rows():
    rows = _db().execute("""SELECT r.*, u.display_name AS host_name,
        (SELECT count(*) FROM pc_game_members m WHERE m.room_id=r.id) AS member_count,
        EXISTS(SELECT 1 FROM pc_game_members m WHERE m.room_id=r.id AND m.user_id=? AND m.status='active') AS is_member,
        EXISTS(SELECT 1 FROM pc_game_members m WHERE m.room_id=r.id AND m.user_id=? AND m.status='away') AS is_reserved
        FROM pc_game_rooms r JOIN users u ON u.id=r.host_user_id
        WHERE r.status!='closed' ORDER BY r.created_at DESC""", (g.user["id"], g.user["id"])).fetchall()
    return presence.overview(_db(), "traders", rows, g.user["id"])


def register_pc_games(app, login_required, require_csrf):
    presence.register_presence(app, login_required, require_csrf)
    @app.get("/karten/pc-spiele")
    @login_required
    def pc_games():
        return render_template("tabletop_family.html", family="pc")

    @app.get("/karten/pc-spiele/traders")
    @login_required
    def traders_index():
        return render_overview("traders_index.html", _overview_rows())

    @app.post("/karten/pc-spiele/traders/erstellen")
    @login_required
    def traders_create():
        require_csrf()
        db = _db()
        db.execute("BEGIN IMMEDIATE")
        presence.prune_waiting(db, "traders")
        existing = db.execute("""SELECT r.id FROM pc_game_rooms r JOIN pc_game_members m ON m.room_id=r.id
            WHERE m.user_id=? AND m.status='active' AND r.status!='closed'
            AND EXISTS(SELECT 1 FROM game_presence p WHERE p.game='traders' AND p.room_id=r.id AND p.user_id=m.user_id AND p.seen>?) ORDER BY r.id DESC LIMIT 1""", (g.user["id"],time.time()-presence.TTL)).fetchone()
        if existing:
            db.rollback()
            return redirect(url_for("traders_lobby", lobby_id=existing["id"]))
        if db.execute("SELECT count(DISTINCT r.id) FROM pc_game_rooms r JOIN game_presence p ON p.game='traders' AND p.room_id=r.id WHERE r.status!='closed' AND p.seen>?", (time.time()-presence.TTL,)).fetchone()[0] >= 4:
            db.rollback()
            abort(409, "Es sind bereits vier Traders-Lobbys geöffnet.")
        now = datetime.now().isoformat()
        room_id = db.execute("INSERT INTO pc_game_rooms(name,host_user_id,created_at) VALUES(?,?,?)",
                             (g.user["display_name"] + "s Traders-Runde", g.user["id"], now)).lastrowid
        db.execute("INSERT INTO pc_game_members(room_id,user_id,seat,joined_at) VALUES(?,?,1,?)",
                   (room_id, g.user["id"], now))
        presence.touch(db,"traders",room_id,g.user["id"])
        db.commit()
        return redirect(url_for("traders_lobby", lobby_id=room_id))

    @app.post("/karten/pc-spiele/traders/<int:lobby_id>/beitreten")
    @login_required
    def traders_join(lobby_id):
        require_csrf()
        db = _db()
        db.execute("BEGIN IMMEDIATE")
        presence.prune_waiting(db,"traders")
        room = _room(lobby_id)
        own = db.execute("SELECT * FROM pc_game_members WHERE room_id=? AND user_id=?", (lobby_id,g.user["id"])).fetchone()
        if room["status"] == "closed":
            db.rollback(); abort(409)
        if own:
            db.execute("UPDATE pc_game_members SET status='active' WHERE id=?", (own["id"],))
            if room['status'] in ('playing','paused'):
                try:
                    _service(f'/rooms/{lobby_id}/allow', {'seat':own['seat']})
                except RuntimeError as error:
                    db.rollback()
                    flash(str(error), 'error')
                    return redirect(url_for('traders_index'))
        else:
            if room["status"] != "waiting":
                db.rollback(); abort(409, "Die Partie läuft bereits.")
            seats = {row[0] for row in db.execute("SELECT seat FROM pc_game_members WHERE room_id=?", (lobby_id,))}
            if len(seats) >= 4:
                db.rollback(); abort(409, "Diese Lobby ist voll.")
            seat = next(i for i in range(1,5) if i not in seats)
            db.execute("INSERT INTO pc_game_members(room_id,user_id,seat,joined_at) VALUES(?,?,?,?)",
                       (lobby_id,g.user["id"],seat,datetime.now().isoformat()))
        presence.touch(db,"traders",lobby_id,g.user["id"])
        db.execute("UPDATE pc_game_rooms SET revision=revision+1 WHERE id=?", (lobby_id,))
        db.commit()
        return redirect(url_for("traders_lobby", lobby_id=lobby_id))

    @app.get("/karten/pc-spiele/traders/<int:lobby_id>")
    @login_required
    def traders_lobby(lobby_id):
        room = _room(lobby_id)
        _member(lobby_id)
        members = _members(lobby_id)
        return render_template("traders_lobby.html", lobby=dict(room), players=members,
                               is_host=room["host_user_id"]==g.user["id"], active_count=len(members))

    @app.get("/karten/pc-spiele/traders/<int:lobby_id>/status")
    @login_required
    def traders_status(lobby_id):
        room = _room(lobby_id)
        _member(lobby_id)
        return {"revision": room["revision"], "status": room["status"],
                "players": [{"name": m["display_name"], "seat": m["seat"], "status": m["status"]} for m in _members(lobby_id)]}

    @app.post("/karten/pc-spiele/traders/<int:lobby_id>/starten")
    @login_required
    def traders_start(lobby_id):
        require_csrf()
        db = _db()
        db.execute('BEGIN IMMEDIATE')
        room = _room(lobby_id)
        _host(room)
        _member(lobby_id)
        if room["status"] == "closed":
            abort(409)
        if room['status'] in ('playing','paused'):
            db.rollback()
            return redirect(url_for('traders_room',lobby_id=lobby_id))
        if room['status'] == 'countdown':
            db.rollback()
            return redirect(url_for('traders_lobby',lobby_id=lobby_id))
        seats = [m['seat'] for m in _members(lobby_id)]
        db.execute("UPDATE pc_game_rooms SET status='countdown',revision=revision+1 WHERE id=?",(lobby_id,))
        db.commit()
        try:
            _service(f"/rooms/{lobby_id}/start", {"seats": seats})
        except RuntimeError as error:
            db.execute("UPDATE pc_game_rooms SET status='waiting',revision=revision+1 WHERE id=?",(lobby_id,))
            db.commit()
            flash(str(error), "error")
            return redirect(url_for("traders_lobby", lobby_id=lobby_id))
        started = _db().execute("UPDATE pc_game_rooms SET status='playing',started_at=coalesce(started_at,?),revision=revision+1 WHERE id=? AND status='countdown'",
                                (datetime.now().isoformat(),lobby_id)).rowcount
        _db().commit()
        if not started:
            try:
                _service(f"/rooms/{lobby_id}/close", {})
            except RuntimeError:
                pass
            return redirect(url_for("traders_index"))
        return redirect(url_for("traders_room", lobby_id=lobby_id))

    @app.get("/karten/pc-spiele/traders/<int:lobby_id>/spiel")
    @login_required
    def traders_room(lobby_id):
        room = _room(lobby_id)
        member = _member(lobby_id)
        if room["status"] not in ("playing", "paused"):
            return redirect(url_for("traders_lobby", lobby_id=lobby_id))
        try:
            token = _token(room,member)
        except RuntimeError:
            abort(503, "Die lokale Spielumgebung ist nicht gestartet.")
        websocket = app.config.get("TRADERS_WEBSOCKET_URL", "ws://127.0.0.1:8792/stream")
        return render_template("traders_room.html", lobby=dict(room), players=_members(lobby_id),
                               seat=member["seat"], seat_name=COLOR_NAMES[member["seat"]-1],
                               color=COLORS[member["seat"]-1], is_host=room["host_user_id"]==g.user["id"],
                               connection={"url":websocket,"token":token,"room":lobby_id,"seat":member["seat"]})

    @app.post("/karten/pc-spiele/traders/<int:lobby_id>/sitzung")
    @login_required
    def traders_ticket(lobby_id):
        require_csrf()
        room = _room(lobby_id)
        member = _member(lobby_id)
        if room["status"] not in ("playing","paused"):
            abort(409)
        return {"token": _token(room,member)}

    @app.post("/karten/pc-spiele/traders/<int:lobby_id>/aktion")
    @login_required
    def traders_action(lobby_id):
        require_csrf()
        db = _db()
        db.execute("BEGIN IMMEDIATE")
        room = _room(lobby_id)
        _host(room)
        command = request.form.get("command")
        if command not in ("pause", "resume", "save", "restore", "restart", "close"):
            abort(400)
        if room["status"] == "closed":
            db.rollback()
            if command == "close":
                return {"ok": True, "redirect": url_for("traders_index")}
            return {"error": "Diese Lobby ist bereits beendet."}, 409
        if command != "close" and room["status"] not in ("playing", "paused"):
            db.rollback()
            return {"error": "Die Partie läuft noch nicht. Starte sie in der Lobby."}, 409
        try:
            result = _service(f"/rooms/{lobby_id}/{'reset' if command == 'restart' else command}", {})
        except RuntimeError as error:
            if command != "close":
                db.rollback()
                return {"error": str(error)}, 503
            # Closing must also free a waiting lobby or a failed emulator.
            result = {"ok": True}
        status = {"pause": "paused", "resume": "playing", "save": "paused",
                  "restore": "paused", "restart": "waiting", "close": "closed"}[command]
        db.execute("UPDATE pc_game_rooms SET status=?, revision=revision+1 WHERE id=?", (status, lobby_id))
        if command == "restart":
            db.execute("UPDATE pc_game_rooms SET started_at=NULL WHERE id=?", (lobby_id,))
        db.commit()
        if command in ("restart", "close"):
            result["redirect"] = url_for("traders_lobby", lobby_id=lobby_id) if command == "restart" else url_for("traders_index")
        return result

    @app.post("/karten/pc-spiele/traders/<int:lobby_id>/verlassen")
    @login_required
    def traders_leave(lobby_id):
        require_csrf()
        room = _room(lobby_id)
        member = _member(lobby_id)
        presence.release(_db(),"traders",lobby_id,g.user["id"])
        if room["status"] == "waiting":
            _db().execute("DELETE FROM pc_game_members WHERE id=?", (member["id"],))
            if room["host_user_id"] == g.user["id"]:
                successor = _db().execute("SELECT user_id FROM pc_game_members WHERE room_id=? ORDER BY seat LIMIT 1", (lobby_id,)).fetchone()
                if successor:
                    _db().execute("UPDATE pc_game_rooms SET host_user_id=? WHERE id=?", (successor[0],lobby_id))
                else:
                    _db().execute("UPDATE pc_game_rooms SET status='closed' WHERE id=?", (lobby_id,))
        else:
            _db().execute("UPDATE pc_game_members SET status='away' WHERE id=?", (member["id"],))
            try:
                _service(f"/rooms/{lobby_id}/release", {"seat":member["seat"]})
            except RuntimeError:
                pass
        _db().execute("UPDATE pc_game_rooms SET revision=revision+1 WHERE id=?", (lobby_id,))
        _db().commit()
        return redirect(url_for("traders_index"))
