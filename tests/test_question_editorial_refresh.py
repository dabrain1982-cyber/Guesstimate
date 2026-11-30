"""Editorial withdrawals preserve history and cannot bypass consumed facts."""
from collections import Counter
import json
from pathlib import Path
import tempfile
import unittest
from unittest.mock import patch

from app import (create_app, daily_questions, get_or_create_round,
                 question_fingerprint, question_is_available,
                 question_pool_status, reserve_question_sets, QuestionPoolExhausted)
from questions import (CATEGORY_ORDER, QUESTION_BANK, QUESTION_BY_ID,
                       QUESTION_RETIREMENTS, RETIRED_QUESTION_IDS,
                       REVISION_PREDECESSORS, library_record_digest,
                       load_selection_policy)

ROOT = Path(__file__).resolve().parents[1]


class EditorialPolicyTests(unittest.TestCase):
    def test_all_review_decisions_and_originals_are_preserved(self):
        review=json.loads((ROOT/'docs/FRAGENPRUEFUNG_2026-11-08.json').read_text(encoding='utf-8'))
        expected={q['id']:q for q in review['questions'] if q['decision']!='Behalten'}
        self.assertEqual(set(expected),set(QUESTION_RETIREMENTS))
        self.assertEqual(Counter(e['kind'] for e in QUESTION_RETIREMENTS.values()),
                         {'revision':54,'replacement':55})
        for item in review['questions']:
            original=item['original']
            self.assertEqual(library_record_digest(QUESTION_BY_ID[item['id']]),
                             library_record_digest(original),item['id'])
            if item['decision']=='Behalten':
                self.assertNotIn(item['id'],RETIRED_QUESTION_IDS)
        self.assertNotIn('tf705',RETIRED_QUESTION_IDS)

    def test_revisions_inherit_consumption_by_id_or_original_hash(self):
        crossed=0
        for new_id,old in REVISION_PREDECESSORS.items():
            new=QUESTION_BY_ID[new_id];kind=new['question_type']
            self.assertTrue(question_is_available(new,kind,set(),set()),new_id)
            self.assertFalse(question_is_available(new,kind,{old['id']},set()),new_id)
            # A different historic ID may have carried the original content.
            old_hash=question_fingerprint(old,old['question_type'])
            self.assertFalse(question_is_available(new,kind,{'legacy-alias'}, {old_hash}),new_id)
            self.assertFalse(question_is_available(new,kind,{new_id},set()),new_id)
            self.assertFalse(question_is_available(new,kind,set(),{question_fingerprint(new,kind)}),new_id)
            crossed+=old['question_type']!=kind
        self.assertGreater(crossed,0)

    def test_new_replacements_do_not_inherit_unrelated_old_topic_consumption(self):
        for old_id,entry in QUESTION_RETIREMENTS.items():
            old=QUESTION_BY_ID[old_id];new=QUESTION_BY_ID[entry['replacement_id']]
            self.assertFalse(question_is_available(old,old['question_type'],set(),set()),old_id)
            if entry['kind']=='replacement':
                self.assertTrue(question_is_available(new,new['question_type'],{old_id},
                    {question_fingerprint(old,old['question_type'])}),new['id'])

    def test_legacy_daily_plan_also_excludes_withdrawn_versions(self):
        from datetime import date,timedelta
        for offset in range(max(map(len,QUESTION_BANK.values()))):
            selected=daily_questions((date(2027,1,1)+timedelta(days=offset)).isoformat())
            self.assertFalse({q['id'] for q in selected}&RETIRED_QUESTION_IDS)

    def test_policy_rejects_changed_original_or_retired_replacement(self):
        policy=json.loads((ROOT/'fragen/auswahlregeln.json').read_text(encoding='utf-8'))
        with tempfile.TemporaryDirectory() as directory:
            path=Path(directory)/'policy.json'
            with patch('questions.QUESTION_LIBRARY_ROOT',Path(directory)), \
                 patch.dict('questions.QUESTION_LIBRARY_MANIFEST',{'selection_policy':'policy.json'}):
                broken=json.loads(json.dumps(policy))
                broken['retirements'][0]['original_record_sha256']='0'*64
                path.write_text(json.dumps(broken),encoding='utf-8')
                with self.assertRaisesRegex(RuntimeError,'Historischer Fragenbestand'):
                    load_selection_policy()
                broken=json.loads(json.dumps(policy))
                broken['retirements'][0]['replacement_id']=broken['retirements'][1]['id']
                path.write_text(json.dumps(broken),encoding='utf-8')
                with self.assertRaisesRegex(RuntimeError,'zugleich aussortiert'):
                    load_selection_policy()


class EditorialReservationTests(unittest.TestCase):
    def setUp(self):
        self.directory=tempfile.TemporaryDirectory()
        self.addCleanup(self.directory.cleanup)
        self.app=create_app(dict(TESTING=True,SECRET_KEY='disposable-editorial-test',
            DATABASE=str(Path(self.directory.name)/'editorial.sqlite3'),
            APPLICATION_ROOT='/guesstimate',PUBLIC_URL='https://example.test/guesstimate'))

    def test_corrected_supply_uses_no_retired_ids_and_preserves_history(self):
        # Simulate the older stock already consumed, leaving the reviewed250.
        new_ids={entry['replacement_id'] for entry in QUESTION_RETIREMENTS.values()}
        review_ids={prefix+str(n) for prefix in ('tf','mc','ma','or','es') for n in range(700,750)}
        with self.app.app_context():
            db=self.app.get_db()
            originals=[(q['id'],question_fingerprint(q,kind),kind,'test','older-stock','2026-11-01')
                for kind,bank in QUESTION_BANK.items() for q in bank
                if q['id'] not in new_ids|review_ids]
            db.executemany('INSERT INTO question_usage(question_id,content_hash,category,source_type,source_id,used_at) VALUES(?,?,?,?,?,?)',originals)
            db.commit()
            self.assertEqual(len(originals),1343)
            snapshot=[tuple(row) for row in db.execute('SELECT * FROM question_usage ORDER BY rowid')]
            expected=Counter(q['question_type'] for q in QUESTION_BY_ID.values()
                             if q['id'] in new_ids|(review_ids-RETIRED_QUESTION_IDS))
            status=question_pool_status()
            self.assertEqual(status['remaining'],dict(expected))
            rounds=min(expected.values())
            self.assertGreaterEqual(rounds,30)
            reserved=reserve_question_sets('test','corrected-supply',rounds)
            selected=[q for qs in reserved for q in qs]
            self.assertEqual(len({q['id'] for q in selected}),5*rounds)
            self.assertFalse({q['id'] for q in selected}&RETIRED_QUESTION_IDS)
            self.assertTrue(all([q['question_type'] for q in qs]==CATEGORY_ORDER for qs in reserved))
            self.assertEqual([tuple(row) for row in db.execute("SELECT * FROM question_usage WHERE source_id='older-stock' ORDER BY rowid")],snapshot)
            self.assertEqual(question_pool_status()['complete_rounds'],0)
            before=db.execute('SELECT COUNT(*) FROM question_usage').fetchone()[0]
            with self.assertRaises(QuestionPoolExhausted):reserve_question_sets('test','exhausted')
            self.assertEqual(db.execute('SELECT COUNT(*) FROM question_usage').fetchone()[0],before)

    def test_already_reserved_round_and_consumed_revision_survive_reload(self):
        old_id=next(iter(QUESTION_RETIREMENTS))
        old=QUESTION_BY_ID[old_id]
        questions=[old]+[QUESTION_BANK[kind][0] for kind in CATEGORY_ORDER if kind!=old['question_type']]
        payload=json.dumps(questions,ensure_ascii=False)
        with self.app.app_context():
            db=self.app.get_db()
            db.execute('INSERT INTO daily_rounds(round_date,questions_json,created_at) VALUES(?,?,?)',
                       ('2099-01-01',payload,'2026-11-08'))
            db.execute('INSERT INTO question_usage(question_id,category,source_type,source_id,used_at) VALUES(?,?,?,?,?)',
                       (old_id,old['question_type'],'daily','2099-01-01','2026-11-08'))
            db.commit()
            before=[tuple(row) for row in db.execute('SELECT * FROM question_usage')]
            self.assertEqual(get_or_create_round('2099-01-01')['questions_json'],payload)
            # Merely inspecting availability does not backfill aliases into SQL.
            question_pool_status()
            self.assertEqual([tuple(row) for row in db.execute('SELECT * FROM question_usage')],before)


if __name__=='__main__':unittest.main()
