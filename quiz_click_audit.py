"""Optional click geometry. Separate data file; never used to score or reject answers."""
from __future__ import annotations

from contextlib import closing
from datetime import datetime, timezone
import json
import math
from pathlib import Path
import sqlite3

from flask import request


FIELD = "_quiz_click_audit"
MAX_PAYLOAD_BYTES = 8192
MAX_EVENTS = 16


def init_click_audit(app):
    app.config.setdefault(
        "QUIZ_CLICK_AUDIT_CONFIG", str(Path(app.root_path) / "config/quiz-click-audit.json")
    )
    app.config.setdefault(
        "QUIZ_CLICK_AUDIT_DATABASE",
        str(Path(app.config["DATABASE"]).with_name("quiz-click-audit.sqlite3")),
    )
    app.jinja_env.globals["quiz_click_audit_enabled"] = lambda: enabled(app)


def enabled(app):
    """Read the switch on use, so disabling also covers already-open question pages."""
    try:
        config = Path(app.config["QUIZ_CLICK_AUDIT_CONFIG"])
        if config.stat().st_size > 1024:
            return False
        return json.loads(config.read_text(encoding="utf-8-sig")).get("enabled") is True
    except (OSError, ValueError, TypeError, AttributeError):
        return False


def _number(value, minimum, maximum):
    if isinstance(value, bool) or not isinstance(value, (int, float)):
        raise ValueError("Invalid coordinate")
    if not math.isfinite(value) or not minimum <= value <= maximum:
        raise ValueError("Coordinate out of range")
    return round(value, 3)


def parse_payload(raw):
    if not isinstance(raw, str) or len(raw.encode("utf-8")) > MAX_PAYLOAD_BYTES:
        return None
    try:
        payload = json.loads(raw)
        if not isinstance(payload, dict) or payload.get("version") != 1:
            return None
        events = payload.get("events")
        if not isinstance(events, list) or not 1 <= len(events) <= MAX_EVENTS:
            return None
        clean = []
        for event in events:
            kind = event["kind"]
            method = event["method"]
            if kind not in {"choice", "match", "order", "estimate", "submit"}:
                return None
            if method not in {"mouse", "touch", "pen", "keyboard", "non_pointer"}:
                return None
            item = {"kind": kind, "method": method,
                    "target_index": int(_number(event["target_index"], 0, 100)),
                    "elapsed_ms": _number(event["elapsed_ms"], 0, 604800000)}
            if method in {"mouse", "touch", "pen"}:
                rect = event["rect"]
                x = _number(event["x"], -100000, 100000)
                y = _number(event["y"], -100000, 100000)
                left = _number(rect["left"], -100000, 100000)
                top = _number(rect["top"], -100000, 100000)
                width = _number(rect["width"], .001, 100000)
                height = _number(rect["height"], .001, 100000)
                dx, dy = x - (left + width / 2), y - (top + height / 2)
                item.update(x=x, y=y, rect=dict(left=left, top=top, width=width, height=height),
                            center_dx_px=round(dx, 3), center_dy_px=round(dy, 3),
                            center_distance_px=round(math.hypot(dx, dy), 3),
                            relative_x=round((x-left)/width, 5),
                            relative_y=round((y-top)/height, 5))
            # Keyboard / unknown activation deliberately has no invented (0, 0) click.
            clean.append(item)
        if clean[-1]["kind"] != "submit":
            return None
        return {"version": 1, "events": clean}
    except (ValueError, TypeError, KeyError, OverflowError):
        return None


def record_click_audit(app, *, answer_id, attempt_id, user_id, question_id):
    """Best effort, after an accepted answer; invalid/missing data never blocks play."""
    if not enabled(app):
        return
    payload = parse_payload(request.form.get(FIELD))
    if payload is None:
        return
    path = Path(app.config["QUIZ_CLICK_AUDIT_DATABASE"])
    # A misconfigured optional feature must never write into the normal game DB.
    if path.resolve() == Path(app.config["DATABASE"]).resolve():
        return
    try:
        with closing(sqlite3.connect(path, timeout=.02)) as connection, connection:
            connection.execute("""
                CREATE TABLE IF NOT EXISTS quiz_click_audit (
                    answer_id INTEGER PRIMARY KEY,
                    attempt_id INTEGER NOT NULL,
                    user_id INTEGER NOT NULL,
                    question_id TEXT NOT NULL,
                    recorded_at TEXT NOT NULL,
                    payload_json TEXT NOT NULL
                )
            """)
            connection.execute(
                "INSERT OR IGNORE INTO quiz_click_audit VALUES (?, ?, ?, ?, ?, ?)",
                (answer_id, attempt_id, user_id, question_id,
                 datetime.now(timezone.utc).isoformat(timespec="milliseconds"),
                 json.dumps(payload, separators=(",", ":"))),
            )
    except (sqlite3.Error, OSError):
        app.logger.warning("Optional click audit unavailable; quiz answer accepted normally")
