"""Read-only Hotel 3D driving preview on the existing offline service."""
from pathlib import Path
from flask import Blueprint, abort, request, send_from_directory

FILES = frozenset({"index.html", "app.js", "world.js", "drive-core.mjs", "style.css", "flyer.svg", "tile-art.jpg", "lobby-background.jpg",
                   "vendor/three.module.min.js", "vendor/three.core.min.js", "vendor/THREE-LICENSE.txt"})


def register_hotel_preview(app):
    if not app.config.get("LOCAL_DEVELOPMENT"):
        return
    root = Path(app.root_path) / "offline-preview" / "hotel-3d"
    preview = Blueprint("hotel_preview", __name__, url_prefix="/_offline/hotel-3d")

    @preview.before_request
    def only_local():
        if not app.config.get("LOCAL_DEVELOPMENT") or request.remote_addr not in {"127.0.0.1", "::1"}:
            abort(403)

    def deliver(filename):
        if filename not in FILES:
            abort(404)
        response = send_from_directory(root, filename)
        response.headers["Cache-Control"] = "no-store"
        if filename.endswith((".js", ".mjs")):
            response.headers["Content-Type"] = "text/javascript; charset=utf-8"
        return response

    @preview.get("/")
    def index():
        return deliver("index.html")

    @preview.get("/<path:filename>")
    def asset(filename):
        return deliver(filename)

    app.register_blueprint(preview)
    app.config["HOTEL_PREVIEW_AVAILABLE"] = True
