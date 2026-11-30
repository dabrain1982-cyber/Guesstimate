"""Complete the private server baseline backup; never restart or migrate."""
from pathlib import Path
from datetime import datetime, timezone
import hashlib
import json
import os
import sqlite3
import stat
import tarfile
from contextlib import closing

ROOT = Path('/srv/guesstimate')
BASE = ROOT / '.version-store/1.0-20261102T024248Z'
EXPECTED = 'e80c6c709f395d9387e7a05f9521f9b281123c8c93932260896cb9a99ee18443'

def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()

def snapshot_private(root, destination):
    destination.mkdir(mode=0o700, exist_ok=False)
    source = root / 'runtime/quiz.sqlite3'
    assert source.is_file() and not source.is_symlink(), 'Database path invalid'
    target = destination / 'quiz.sqlite3'
    with closing(sqlite3.connect(source.resolve().as_uri() + '?mode=ro', uri=True, timeout=30)) as original:
        original.execute('PRAGMA query_only=ON')
        with closing(sqlite3.connect(target)) as copy:
            original.backup(copy, pages=256, sleep=.02)
            assert copy.execute('PRAGMA quick_check').fetchall() == [('ok',)], 'Database check failed'
    target.chmod(0o600)
    entries = []
    config = root / 'config'
    assert config.is_dir() and not config.is_symlink(), 'Config path invalid'
    archive = destination / 'config.tar.gz'
    with tarfile.open(archive, 'x:gz') as out:
        for path in sorted(config.rglob('*')):
            assert not path.is_symlink(), 'Review config symlink first'
            if path.is_file():
                relative = path.relative_to(config).as_posix()
                entries.append({'path': relative, 'sha256': digest(path)})
                out.add(path, arcname=relative, recursive=False)
    archive.chmod(0o600)
    with tarfile.open(archive, 'r:gz') as saved:
        expected = {entry['path']: entry['sha256'] for entry in entries}
        members = saved.getmembers()
        assert len(members) == len(entries)
        for member in members:
            assert member.isfile()
            assert hashlib.file_digest(saved.extractfile(member), 'sha256').hexdigest() == expected[member.name]
    for entry in entries:
        assert digest(config / entry['path']) == entry['sha256'], 'Config changed during backup'
    manifest = {'time_utc': datetime.now(timezone.utc).isoformat(),
                'database': {'path': target.name, 'sha256': digest(target), 'quick_check': 'ok'},
                'config_archive': {'path': archive.name, 'sha256': digest(archive)},
                'config_files': entries, 'private_backup_verified': True,
                'activation_performed': False}
    (destination / 'manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
    (destination / 'manifest.json').chmod(0o600)
    return manifest

def main():
    if os.geteuid() != 0:
        raise SystemExit('Bitte diesen Sicherungsbefehl mit sudo ausfuehren.')
    os.umask(0o077)
    assert ROOT.resolve() == ROOT and not BASE.is_symlink()
    assert digest(BASE / 'program-and-assets.tar.gz') == EXPECTED, 'Baseline archive differs'
    receipt_path = BASE / 'private-backup-receipt.json'
    if receipt_path.exists():
        receipt = json.loads(receipt_path.read_text())
        folder = Path(receipt['private_directory'])
        manifest = json.loads((folder / 'manifest.json').read_text())
        assert digest(folder / manifest['database']['path']) == manifest['database']['sha256']
        assert digest(folder / manifest['config_archive']['path']) == manifest['config_archive']['sha256']
        print('Private Sicherung bereits vorhanden und erneut geprueft. Kein Neustart.')
        return
    stamp = datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')
    destination = BASE / ('PRIVATE-' + stamp)
    manifest = snapshot_private(ROOT, destination)
    receipt = {'version': '1.0', 'private_directory': str(destination),
               'private_backup_verified': True, 'time_utc': manifest['time_utc'],
               'manifest_sha256': digest(destination / 'manifest.json'),
               'activation_performed': False}
    with receipt_path.open('x') as out:
        json.dump(receipt, out, indent=2)
        out.write('\n')
    receipt_path.chmod(0o644)
    print('Sicherung von Datenbank und Konfiguration erfolgreich geprueft. Kein Neustart.')
    print('Beleg: ' + str(receipt_path))

if __name__ == '__main__':
    main()
