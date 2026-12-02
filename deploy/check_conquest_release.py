"""Run release checks with disposable data, never the active game database."""
from datetime import datetime, timezone
import argparse
import json
import os
from pathlib import Path
import re
import subprocess
import sys
import tempfile

ROOT = Path(__file__).resolve().parents[1]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--report', required=True, type=Path)
    args = parser.parse_args()
    report = {'started_utc': datetime.now(timezone.utc).isoformat(), 'passed': False, 'checks': []}
    args.report.parent.mkdir(parents=True, exist_ok=True)
    modules = sorted({p.stem for p in (ROOT / 'tests').glob('test_conquest*.py')} | {
        'test_current_conquest', 'test_lobby_layout', 'test_lobby_overview',
        'test_public_profiles', 'test_profile_window', 'test_leaderboard_views'})
    js = sorted((ROOT / 'offline-preview/conquest-2-5d-v1').glob('*.test.js'))
    js += [ROOT / 'tests' / name for name in ('test_lobby_script.js', 'test_lobby_overview_script.js', 'test_conquest_audio_ui.js')]
    with tempfile.TemporaryDirectory(prefix='conquest-release-check-') as temporary:
        env = {k: v for k, v in os.environ.items() if not k.startswith('QUIZ_')}
        deps = ROOT / '.deps'
        if not deps.is_dir():
            deps = ROOT.parents[1] / '.deps'
        env.update(PYTHONDONTWRITEBYTECODE='1',
                   PYTHONPATH=os.pathsep.join([str(deps), str(ROOT), str(ROOT / 'tests'), os.environ.get('PYTHONPATH', '')]),
                   QUIZ_DATABASE=str(Path(temporary) / 'boot.sqlite3'),
                   QUIZ_SECRET_KEY='disposable-conquest-release', QUIZ_URL_PREFIX='/',
                   QUIZ_ENABLE_CARD_TABLE='1', QUIZ_PREVIEW_CURRENCY_BONUS='0')
        commands = [('questions', [sys.executable, '-B', 'deploy/validate_question_library.py']),
                    ('version', [sys.executable, '-B', 'deploy/validate_release.py', '--for-publication']),
                    ('python', [sys.executable, '-B', '-m', 'unittest', *modules]),
                    ('javascript', ['node', '--test', *[str(p) for p in js]])]
        try:
            for name, command in commands:
                print('Pruefung: ' + name, flush=True)
                result = subprocess.run(command, cwd=ROOT, env=env, stdout=subprocess.PIPE,
                                        stderr=subprocess.STDOUT, text=True, encoding='utf-8', errors='replace')
                log = args.report.with_name(args.report.stem + '-' + name + '.log')
                log.write_text(result.stdout, encoding='utf-8')
                entry = {'name': name, 'exit_code': result.returncode, 'log': str(log)}
                count = re.search(r'Ran (\d+) tests?', result.stdout) if name == 'python' else re.search(r'(?:#|ℹ) tests (\d+)', result.stdout)
                if count:
                    entry['tests'] = int(count.group(1))
                report['checks'].append(entry)
                if result.returncode:
                    print(result.stdout[-10000:], flush=True)
                    raise RuntimeError('Pruefung fehlgeschlagen: ' + name)
                print(name + ': OK' + (' (' + str(entry['tests']) + ' Tests)' if 'tests' in entry else ''), flush=True)
            report['passed'] = True
        finally:
            report['completed_utc'] = datetime.now(timezone.utc).isoformat()
            args.report.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')


if __name__ == '__main__':
    main()
