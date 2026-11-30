"""Narrow Live-1.3 update. Default: review only; --apply requires root on the server."""
from __future__ import annotations

import argparse
from datetime import datetime, timezone
import difflib
import hashlib
import json
import os
from pathlib import Path
import shutil
import subprocess
import sys
import tempfile
import time
from urllib.request import urlopen


INIT = '''    # BEGIN OPTIONAL QUIZ CLICK AUDIT (remove with its isolated module/config/template block)
    from quiz_click_audit import init_click_audit
    init_click_audit(app)
    # END OPTIONAL QUIZ CLICK AUDIT
'''
RECORD = '''        # BEGIN OPTIONAL QUIZ CLICK AUDIT (no score, account or history changes)
        from quiz_click_audit import record_click_audit
        record_click_audit(app, answer_id=cursor.lastrowid, attempt_id=attempt["id"],
                          user_id=g.user["id"], question_id=item["id"])
        # END OPTIONAL QUIZ CLICK AUDIT
'''
TEMPLATE = '''    {# BEGIN OPTIONAL QUIZ CLICK AUDIT #}
    {% if quiz_click_audit_enabled is defined and quiz_click_audit_enabled() %}
      <script src="{{ url_for('static', filename='quiz-click-audit.js', v='1') }}" defer></script>
    {% endif %}
    {# END OPTIONAL QUIZ CLICK AUDIT #}
'''
PAYLOAD_FILES = ("quiz_click_audit.py", "static/quiz-click-audit.js",
                 "config/quiz-click-audit.json", "docs/QUIZ_KLICKMESSUNG.md")


def once(text, anchor, replacement):
    if text.count(anchor) != 1:
        raise RuntimeError("Unexpected current source; no files changed")
    return text.replace(anchor, replacement, 1)


def patched_sources(root):
    """Patch current files in memory, never replace them with the Offline-1.4 copies."""
    app = (root / "app.py").read_text(encoding="utf-8")
    template = (root / "templates/question.html").read_text(encoding="utf-8")
    if "BEGIN OPTIONAL QUIZ CLICK AUDIT" not in app:
        app = once(app, "    register_database(app)\n    register_routes(app)",
                   "    register_database(app)\n" + INIT + "    register_routes(app)")
        begin = app.index("    def answer_question():")
        end = app.index('    @app.post("/runde/weiter")', begin)
        answer = app[begin:end]
        anchor = '''        if not cursor.rowcount:
            return redirect(url_for("question"))
        return redirect(url_for("question"))'''
        answer = once(answer, anchor, anchor.rsplit('        return redirect', 1)[0]
                      + RECORD + '        return redirect(url_for("question"))')
        app = app[:begin] + answer + app[end:]
    elif app.count(INIT) != 1 or app.count(RECORD) != 1:
        raise RuntimeError("An unknown click-audit integration already exists")
    if "BEGIN OPTIONAL QUIZ CLICK AUDIT" not in template:
        anchor = '    <script src="{{ url_for(\'static\', filename=\'timer.js\', v=\'3\') }}" defer></script>\n'
        template = once(template, anchor, anchor + TEMPLATE)
    elif TEMPLATE not in template:
        raise RuntimeError("An unknown click-audit template already exists")
    compile(app, str(root / "app.py"), "exec")
    return {"app.py": app.encode(), "templates/question.html": template.encode()}


def write_atomic(path, data, owner):
    path.parent.mkdir(parents=True, exist_ok=True)
    with tempfile.NamedTemporaryFile(dir=path.parent, prefix=".click-audit-", delete=False) as f:
        temp = Path(f.name)
        f.write(data)
        f.flush()
        os.fsync(f.fileno())
    try:
        os.chown(temp, owner.st_uid, owner.st_gid)
        os.chmod(temp, 0o644)
        os.replace(temp, path)
    finally:
        temp.unlink(missing_ok=True)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--root", type=Path, default=Path("/srv/guesstimate"))
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()
    root = args.root.resolve()
    bundle = Path(__file__).resolve().parent
    release = json.loads((root / "release.json").read_text(encoding="utf-8"))
    if release.get("version") != "1.3":
        raise RuntimeError("This update is only for the existing Live 1.3")
    # Read the complete current log before planning; its hash records the exact baseline.
    log_hash = hashlib.sha256((root / "PROJEKTLOG.md").read_bytes()).hexdigest()
    changes = patched_sources(root)
    manifest = json.loads((bundle / "manifest.json").read_text(encoding="utf-8"))
    for name in (*PAYLOAD_FILES, "verification/test_quiz_click_audit.py"):
        data = (bundle / name).read_bytes()
        if hashlib.sha256(data).hexdigest() != manifest[name]:
            raise RuntimeError("Package hash mismatch: " + name)
        if name in PAYLOAD_FILES:
            path = root / name
            if path.exists() and path.read_bytes() != data:
                raise RuntimeError("Existing different feature file; review first: " + name)
            changes[name] = data
    for name in ("app.py", "templates/question.html"):
        print("".join(difflib.unified_diff(
            (root/name).read_text(encoding="utf-8").splitlines(True),
            changes[name].decode().splitlines(True), fromfile=name, tofile=name)), end="")
    if not args.apply:
        print("Review only: no server files, data or services changed.")
        return
    if sys.platform != "linux" or os.geteuid() != 0 or root != Path("/srv/guesstimate"):
        raise RuntimeError("--apply is allowed only as root in /srv/guesstimate on Linux")
    service = ["systemctl"]
    subprocess.run(service + ["is-active", "--quiet", "guesstimate.service"], check=True)
    env = dict(os.environ, PYTHONPATH=str(root)+os.pathsep+str(root/".deps"))
    subprocess.run([sys.executable, str(root/"deploy/validate_question_library.py")],
                   cwd=root, env=env, check=True)
    stamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    backup = root / ".version-store" / ("click-audit-" + stamp)
    backup.mkdir(parents=True, mode=0o700)
    owner = (root / "app.py").stat()
    originals = {name: (root/name).read_bytes() if (root/name).exists() else None for name in changes}
    for name, data in originals.items():
        if data is not None:
            dest = backup/name
            dest.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(root/name, dest)
    (backup/"baseline.json").write_text(json.dumps({"project_log_sha256": log_hash,
        "originals": {name: hashlib.sha256(data).hexdigest() if data is not None else None
                      for name, data in originals.items()}}, indent=2), encoding="utf-8")
    written = []
    stopped = False
    try:
        subprocess.run(service + ["stop", "guesstimate.service"], check=True)
        stopped = True
        for name, old in originals.items():
            now = (root/name).read_bytes() if (root/name).exists() else None
            if now != old:
                raise RuntimeError("Concurrent change; update aborted: " + name)
        for name, data in changes.items():
            write_atomic(root/name, data, owner)
            written.append(name)
        tests = backup/"isolated-tests"
        tests.mkdir()
        test_env = dict(env, QUIZ_DATABASE=str(tests/"bootstrap.sqlite3"),
                        QUIZ_SECRET_KEY="isolated-click-audit-release-check",
                        QUIZ_MAIL_USER="", QUIZ_TEST_TEMP_DIR=str(tests), TMPDIR=str(tests))
        test_env.pop("QUIZ_SECRET_KEY_FILE", None)
        subprocess.run([sys.executable, "-m", "unittest", "discover", "-s",
                       str(bundle/"verification"), "-p", "test_quiz_click_audit.py"],
                       cwd=root, env=test_env, check=True)
        subprocess.run(service + ["start", "guesstimate.service"], check=True)
        stopped = False
        healthy = False
        for attempt in range(15):
            try:
                with urlopen("http://127.0.0.1:8765/health", timeout=3) as response:
                    if json.load(response).get("status") == "ok":
                        healthy = True
                        break
            except (OSError, ValueError):
                if attempt == 14:
                    raise
                time.sleep(1)
        if not healthy:
            raise RuntimeError("Updated service did not become healthy")
        url = "https://igroup.it-sauther.de/guesstimate/static/quiz-click-audit.js?v=1"
        with urlopen(url, timeout=10) as response:
            if hashlib.sha256(response.read()).hexdigest() != manifest["static/quiz-click-audit.js"]:
                raise RuntimeError("Public script does not match the update")
    except Exception:
        if not stopped:
            subprocess.run(service + ["stop", "guesstimate.service"], check=True)
        for name in reversed(written):
            if originals[name] is None:
                (root/name).unlink(missing_ok=True)
            else:
                shutil.copy2(backup/name, root/name)
                os.chown(root/name, owner.st_uid, owner.st_gid)
        subprocess.run(service + ["start", "guesstimate.service"], check=True)
        raise
    result = dict(activated_at_utc=stamp, service="guesstimate.service", backup=str(backup),
                  public_script_verified=True, genuine_player_click_verified=False,
                  main_database_replaced=False, switch="config/quiz-click-audit.json")
    (backup/"activation.json").write_text(json.dumps(result, indent=2), encoding="utf-8")
    with (root/"PROJEKTLOG.md").open("a", encoding="utf-8") as f:
        f.write("\n\n## " + stamp + " - Freigegebene optionale Klickmessung in Live1.3\n\n"
                "Nur zwei markierte App-Hooks, ein Vorlagenblock und vier isolierte Zusatzdateien "
                "uebernommen. Vorheriger Code gesichert unter " + str(backup) + ". "
                "Fragenvalidator und sieben isolierte Backend-Tests bestanden; Dienst und "
                "oeffentliches Skript geprueft. Keine Konten/Ergebnisse/Verbrauchsdaten ersetzt. "
                "Messschalter true. Echte Browser-/Spielerklick-Speicherung noch gesondert pruefen; "
                "daraus keine Betrugsfeststellung ableiten. Abschalten/Rueckbau: "
                "docs/QUIZ_KLICKMESSUNG.md.\n")
    print(json.dumps(result, indent=2))
    print("Activated; an actual player click still needs verification. No quiz was played by this installer.")


if __name__ == "__main__":
    main()
