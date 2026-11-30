"""Create a private gateway key; never include it in deployment archives."""
import os,secrets
from pathlib import Path
root=Path(__file__).resolve().parents[1]
runtime=Path(os.environ.get('FUGGER_RUNTIME',str(root/'runtime/fugger')))
runtime.mkdir(parents=True,exist_ok=True)
path=runtime/'gateway.secret'
try:
    fd=os.open(path,os.O_WRONLY|os.O_CREAT|os.O_EXCL,0o600)
except FileExistsError:pass
else:
    with os.fdopen(fd,'w',encoding='utf-8') as handle:handle.write(secrets.token_urlsafe(48)+'\n')
if len(path.read_text(encoding='utf-8').strip())<20:raise SystemExit('Existing Fugger key is invalid; no key was overwritten.')
if not (root/'runtime/fugger/fugger2.jsdos').is_file():raise SystemExit('Private game asset runtime/fugger/fugger2.jsdos is missing.')
print('Private Fugger runtime is prepared; no game or database was started.')
