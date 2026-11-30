"""Authenticated Hotel entry; the existing offline preview stays local-only."""
from pathlib import Path
from flask import Blueprint, abort, send_from_directory

FILES = frozenset({"index.html", "rules.html", "rules.css", "rules-client.mjs", "rules-core.mjs", "hotel-audio.mjs", "computer52.mjs", "app.js", "world.js", "drive-core.mjs", "style.css", "flyer.svg", "room-lobby.css", "room.mjs", "players.mjs", "room-lobby.mjs", "tile-art.jpg", "lobby-background.jpg",
                   "vendor/three.module.min.js", "vendor/three.core.min.js", "vendor/THREE-LICENSE.txt"})


def register_hotel(app, login_required):
    root = Path(app.root_path) / "offline-preview" / "hotel-3d"
    hotel = Blueprint("hotel", __name__, url_prefix="/hotel")

    def deliver(filename):
        if filename not in FILES:
            abort(404)
        response = send_from_directory(root, filename)
        response.headers["Cache-Control"] = "no-store"
        if filename.endswith((".js", ".mjs")):
            response.headers["Content-Type"] = "text/javascript; charset=utf-8"
        return response

    @hotel.get("/lokal/")
    @login_required
    def local_index():
        response = deliver("index.html")
        response.direct_passthrough = False
        from flask import url_for
        response.set_data(response.get_data(as_text=True).replace('<head>', '<head><base href="'+url_for('hotel.asset',filename='index.html').rsplit('/',1)[0]+'/">',1))
        return response

    @hotel.get("/<path:filename>")
    @login_required
    def asset(filename):
        return deliver(filename)

    from hotel_rules_rooms import register_hotel_rooms
    register_hotel_rooms(app, hotel, login_required, deliver)
    app.register_blueprint(hotel)
    app.config["HOTEL_AVAILABLE"] = True
