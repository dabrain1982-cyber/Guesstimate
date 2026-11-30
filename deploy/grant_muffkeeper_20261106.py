"""One owner-authorized 2500 iKuehe credit, coupled to the Traders confirmation patch.
Default: read-only preview. --apply requires the real live database and administrator.
No mail, account creation, result changes or replacement of the account database.
"""
import argparse
from contextlib import closing
from datetime import datetime, timezone
import json
import os
from pathlib import Path
import sqlite3
import sys

ROOT=Path(__file__).resolve().parents[1]
REFERENCE='owner:traders-confirmations-20261106:muffkeeper:2500'
DETAIL=json.dumps({'reason':'Owner-authorized credit with Traders confirmation patch','patch':'traders-confirmations-20261106'},sort_keys=True,separators=(',',':'))

def target(db):
    rows=db.execute("SELECT id,username,display_name FROM users WHERE lower(username)=lower(?) OR lower(display_name)=lower(?)",('Muffkeeper','Muffkeeper')).fetchall()
    if len(rows)!=1:raise RuntimeError('Muffkeeper muss genau einem bestehenden Konto entsprechen; keine Buchung ausgeführt.')
    return rows[0]

def credit(db):
    import account_wallet
    if not db.in_transaction:raise RuntimeError('Gesperrte Transaktion erforderlich.')
    user=target(db)
    existing=db.execute('SELECT * FROM currency_entries WHERE reference=?',(REFERENCE,)).fetchone()
    if existing:
        if (existing['user_id'],existing['amount'],existing['source'],existing['detail_json'])!=(user['id'],2500,'owner_grant',DETAIL):raise RuntimeError('Widersprüchliche vorhandene Buchung; abgebrochen.')
        return {'applied':False,'already_applied':True,'user_id':user['id'],'reference':REFERENCE,'amount':2500,'balance':account_wallet.balance(db,user['id'])}
    before=account_wallet.balance(db,user['id'])
    account_wallet.record_peak(db,user['id'],before)
    db.execute('INSERT INTO currency_entries(user_id,amount,source,reference,detail_json,created_at) VALUES(?,?,?,?,?,?)',(user['id'],2500,'owner_grant',REFERENCE,DETAIL,datetime.now(timezone.utc).isoformat()))
    after=account_wallet.balance(db,user['id'])
    if after-before!=2500:raise RuntimeError('Kontostand hat sich nicht um genau 2500 erhöht; Transaktion wird zurückgenommen.')
    account_wallet.record_peak(db,user['id'],after)
    return {'applied':True,'already_applied':False,'user_id':user['id'],'reference':REFERENCE,'amount':2500,'balance_before':before,'balance_after':after}

def main():
    parser=argparse.ArgumentParser(description=__doc__);parser.add_argument('--apply',action='store_true');args=parser.parse_args()
    if ROOT!=Path('/srv/guesstimate'):raise SystemExit('Nur für den bestehenden Live-Server /srv/guesstimate vorgesehen.')
    sys.path.insert(0,str(ROOT))
    database=ROOT/'runtime/quiz.sqlite3'
    if not database.is_file():raise SystemExit('Aktive Datenbank fehlt; keine neue Datenbank wird angelegt.')
    with closing(sqlite3.connect(database.as_uri()+'?mode=ro',uri=True)) as db:
        db.row_factory=sqlite3.Row;user=dict(target(db))
        import account_wallet
        preview={'user':user,'amount':2500,'reference':REFERENCE,'current_balance':account_wallet.balance(db,user['id']),'apply':args.apply}
        print(json.dumps(preview,ensure_ascii=False))
        if not args.apply:return
        if os.geteuid()!=0:raise SystemExit('Administratorrechte für die freigegebene Kontobuchung erforderlich.')
        receipt_dir=ROOT/'.version-store/traders-confirmations-20261106';receipt_dir.mkdir(exist_ok=True)
        manifest=json.loads((receipt_dir/'payload.json').read_text())
        import hashlib
        for name,item in manifest['files'].items():
            if hashlib.sha256((ROOT/name).read_bytes()).hexdigest()!=item['sha256']:raise RuntimeError('Traders-Patch ist noch nicht vollständig aktiviert: '+name)
        backup=receipt_dir/('PRIVATE-before-credit-'+datetime.now(timezone.utc).strftime('%Y%m%dT%H%M%S%fZ')+'.sqlite3')
        descriptor=os.open(backup,os.O_CREAT|os.O_EXCL|os.O_WRONLY,0o600);os.close(descriptor)
        with closing(sqlite3.connect(backup)) as saved:db.backup(saved)
    with closing(sqlite3.connect(database,timeout=20)) as db:
        db.row_factory=sqlite3.Row;db.execute('PRAGMA foreign_keys=ON');db.execute('BEGIN IMMEDIATE')
        try:result=credit(db);db.commit()
        except Exception:db.rollback();raise
    (receipt_dir/'muffkeeper-credit-result.json').write_text(json.dumps(result,indent=2))
    print(json.dumps(result,ensure_ascii=False))

if __name__=='__main__':main()
