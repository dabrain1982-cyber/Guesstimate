"""Read-only player/audit export. Never imports app.py or opens a writable database."""
from __future__ import annotations

import argparse
import ast
from contextlib import closing
from datetime import datetime, timezone
import hashlib
import json
import os
from pathlib import Path
import sqlite3
import statistics
import subprocess
import tempfile


def read_only(path):
    db = sqlite3.connect(path.resolve().as_uri() + "?mode=ro", uri=True, timeout=2)
    db.row_factory = sqlite3.Row
    db.execute("PRAGMA query_only=ON")
    db.execute("BEGIN")
    return db


def collect(root, player):
    result = dict(schema_version=1, ok=False, read_only=True,
                  observed_at_utc=datetime.now(timezone.utc).isoformat(),
                  server_local_time=datetime.now().astimezone().isoformat(),
                  requested_player=player, root=str(root), errors=[])
    feature = result["measurement"] = {}
    config = root / "config/quiz-click-audit.json"
    feature["switch_file_exists"] = config.is_file()
    try:
        feature["enabled_now"] = json.loads(config.read_text(encoding="utf-8-sig")).get("enabled") is True
    except (OSError, ValueError, AttributeError):
        feature["enabled_now"] = None
    for name in ("app.py", "quiz_click_audit.py", "static/quiz-click-audit.js", "templates/question.html"):
        p = root/name
        feature[name] = {"exists": p.is_file()}
        if p.is_file():
            feature[name]["sha256"] = hashlib.sha256(p.read_bytes()).hexdigest()
    try:
        source = (root / "app.py").read_text(encoding="utf-8")
        feature["app_hook_blocks"] = source.count("BEGIN OPTIONAL QUIZ CLICK AUDIT")
        result["current_timing_constants"] = {}
        result["current_scoring_functions"] = {}
        for node in ast.parse(source).body:
            if isinstance(node, ast.Assign):
                for target in node.targets:
                    if isinstance(target, ast.Name) and target.id in {
                        "QUESTION_FULL_TIME_SECONDS", "QUESTION_DECAY_SECONDS", "FEEDBACK_SECONDS"}:
                        try:
                            result["current_timing_constants"][target.id] = ast.literal_eval(node.value)
                        except (ValueError, TypeError):
                            pass
            elif isinstance(node, ast.FunctionDef) and node.name in {
                "question_time_factor", "timed_question_points", "order_question_points", "estimate_points"}:
                result["current_scoring_functions"][node.name] = ast.get_source_segment(source, node)
    except (OSError, SyntaxError) as e:
        result["errors"].append("Source inspection: " + str(e))
    try:
        state = subprocess.run(["systemctl", "is-active", "guesstimate.service"],
                               capture_output=True, text=True, timeout=5)
        result["service_state"] = state.stdout.strip()
    except (OSError, subprocess.SubprocessError):
        result["service_state"] = "unavailable"
    try:
        receipts = sorted((root/".version-store").glob("click-audit-*/activation.json"))
        result["activation_receipt"] = json.loads(receipts[-1].read_text()) if receipts else None
    except (OSError, ValueError) as e:
        result["activation_receipt_error"] = str(e)
    main_path = root / "runtime/quiz.sqlite3"
    audit_path = root / "runtime/quiz-click-audit.sqlite3"
    feature["audit_database_exists"] = audit_path.is_file()
    if not main_path.is_file():
        result["errors"].append("Live game database not found")
        return result
    with closing(read_only(main_path)) as db:
        users = db.execute("SELECT id, display_name FROM users WHERE lower(trim(display_name))=?",
                           (player.strip().lower(),)).fetchall()
        result["matching_players"] = [dict(row) for row in users]
        if len(users) != 1:
            result["errors"].append("Player identity missing or ambiguous; no player data exported")
            return result
        user_id = users[0]["id"]
        result["player"] = dict(users[0])
        result["completed_history_summary"] = dict(db.execute(
            "SELECT COUNT(*) AS rounds, SUM(score) AS points, AVG(score) AS average, MAX(score) AS best "
            "FROM attempts WHERE user_id=? AND status='completed'", (user_id,)).fetchone())
        attempts = db.execute("""
            SELECT a.id, a.round_id, r.round_date, a.status, a.score,
                   a.started_at, a.completed_at, r.questions_json
            FROM attempts a JOIN daily_rounds r ON r.id=a.round_id
            WHERE a.user_id=? ORDER BY a.started_at DESC, a.id DESC LIMIT 30
        """, (user_id,)).fetchall()
        result["attempts"] = []
        peer_answer_ids = []
        for attempt in attempts:
            record = {k: attempt[k] for k in attempt.keys() if k != "questions_json"}
            questions = json.loads(attempt["questions_json"])
            keep = {"id", "category", "question_type", "prompt", "options", "left", "right",
                    "items", "unit", "answer", "percentage_base", "explanation"}
            record["questions"] = [{k: v for k, v in q.items() if k in keep} for q in questions]
            record["answers"] = []
            for answer in db.execute("SELECT * FROM answers WHERE attempt_id=? ORDER BY id", (attempt["id"],)):
                fields = ("id", "attempt_id", "question_id", "answer_json", "correct", "credit",
                          "time_factor", "response_seconds", "accuracy_points", "points", "created_at")
                item = {k: answer[k] for k in fields if k in answer.keys()}
                item["submitted"] = json.loads(item.pop("answer_json"))
                record["answers"].append(item)
            peers = db.execute("""
                SELECT ans.id, ans.question_id, ans.correct, ans.credit,
                       ans.response_seconds, ans.accuracy_points, ans.points
                FROM answers ans JOIN attempts a ON a.id=ans.attempt_id
                WHERE a.round_id=? AND a.user_id<>? AND a.status='completed'
            """, (attempt["round_id"], user_id)).fetchall()
            peer_answer_ids.extend(row["id"] for row in peers)
            record["peer_question_aggregates"] = []
            for q in questions:
                rows = [row for row in peers if row["question_id"] == q["id"]]
                if rows:
                    times = [float(row["response_seconds"]) for row in rows]
                    record["peer_question_aggregates"].append(dict(
                        question_id=q["id"], count=len(rows),
                        fully_correct=sum(float(row["credit"]) >= 1 for row in rows),
                        median_response_seconds=statistics.median(times),
                        min_response_seconds=min(times), max_response_seconds=max(times),
                        mean_accuracy_points=statistics.mean(row["accuracy_points"] for row in rows),
                        mean_points=statistics.mean(row["points"] for row in rows)))
            result["attempts"].append(record)
    result["click_records"] = []
    result["peer_click_control"] = dict(mouse_clicks=0, within_one_css_pixel_of_center=0)
    if audit_path.is_file():
        try:
            with closing(read_only(audit_path)) as audit:
                feature["audit_coverage"] = dict(audit.execute(
                    "SELECT COUNT(*) AS answers, MIN(recorded_at) AS first_recorded_at, "
                    "MAX(recorded_at) AS last_recorded_at FROM quiz_click_audit").fetchone())
                ids = {a["id"] for a in result["attempts"]}
                if ids:
                    marks = ",".join("?" for _ in ids)
                    target_rows = audit.execute(
                        "SELECT * FROM quiz_click_audit WHERE user_id=? AND attempt_id IN (" + marks + ") ORDER BY answer_id",
                        (user_id, *sorted(ids)))
                    for row in target_rows:
                        item = dict(row)
                        item["payload"] = json.loads(item.pop("payload_json"))
                        result["click_records"].append(item)
                peer_ids = sorted(set(peer_answer_ids))
                for offset in range(0, len(peer_ids), 400):
                    batch = peer_ids[offset:offset+400]
                    marks = ",".join("?" for _ in batch)
                    for row in audit.execute("SELECT payload_json FROM quiz_click_audit WHERE answer_id IN ("+marks+")", batch):
                        for event in json.loads(row["payload_json"]).get("events", []):
                            if event.get("method") != "mouse" or "center_distance_px" not in event:
                                continue
                            result["peer_click_control"]["mouse_clicks"] += 1
                            if event["center_distance_px"] <= 1:
                                result["peer_click_control"]["within_one_css_pixel_of_center"] += 1
        except (sqlite3.Error, OSError, ValueError) as e:
            result["errors"].append("Click database: " + str(e))
    result["ok"] = True
    return result


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path("/srv/guesstimate"))
    parser.add_argument("--player", default="The Stig")
    parser.add_argument("--output", type=Path)
    args = parser.parse_args()
    try:
        result = collect(args.root.resolve(), args.player)
    except (OSError, sqlite3.Error, ValueError, KeyError) as e:
        result = dict(ok=False, read_only=True, observed_at_utc=datetime.now(timezone.utc).isoformat(),
                      requested_player=args.player, errors=[str(e)])
    data = json.dumps(result, ensure_ascii=False, indent=2, allow_nan=False)
    if args.output:
        output = args.output.expanduser().resolve()
        if output.parent != Path(__file__).resolve().parent:
            raise SystemExit("Export output must be next to this script")
        with tempfile.NamedTemporaryFile(dir=output.parent, prefix=".stig-export-", delete=False) as f:
            staged = Path(f.name)
            f.write(data.encode("utf-8"))
        try:
            os.chmod(staged, 0o600)
            if hasattr(os, "geteuid") and os.geteuid() == 0:
                owner = Path(__file__).stat()
                os.chown(staged, owner.st_uid, owner.st_gid)
            os.replace(staged, output)
        finally:
            staged.unlink(missing_ok=True)
        print("Read-only export saved: " + str(output))
        print("Player answers: " + str(sum(len(a["answers"]) for a in result.get("attempts", []))))
        print("Matching click records: " + str(len(result.get("click_records", []))))
        for error in result.get("errors", []):
            print("Notice: " + error)
    else:
        print(data)
    raise SystemExit(0 if result.get("ok") else 1)


if __name__ == "__main__":
    main()
