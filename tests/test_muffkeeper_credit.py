import sqlite3
import unittest
from deploy.grant_muffkeeper_20261106 import credit,REFERENCE
import account_wallet

class OwnerCreditTests(unittest.TestCase):
    def setUp(self):
        self.db=sqlite3.connect(':memory:');self.db.row_factory=sqlite3.Row
        self.db.executescript("""CREATE TABLE users(id INTEGER PRIMARY KEY,username TEXT,display_name TEXT);
CREATE TABLE attempts(user_id INTEGER,score INTEGER,status TEXT);
CREATE TABLE shop_purchases(user_id INTEGER,price INTEGER);
CREATE TABLE currency_peaks(user_id INTEGER PRIMARY KEY,peak INTEGER,recorded_at TEXT);
INSERT INTO users VALUES(17,'muffkeeper','Muffkeeper');
INSERT INTO users VALUES(18,'another','Another');
INSERT INTO attempts VALUES(17,1000,'completed');""")
        account_wallet.init_wallet(self.db);self.db.commit()
    def tearDown(self):self.db.close()
    def test_exact_credit_repeat_and_other_account(self):
        self.db.execute('BEGIN IMMEDIATE');first=credit(self.db);self.db.commit()
        self.assertEqual((first['balance_before'],first['balance_after']),(1000,3500))
        self.db.execute('BEGIN IMMEDIATE');second=credit(self.db);self.db.commit()
        self.assertTrue(second['already_applied']);self.assertEqual(account_wallet.balance(self.db,17),3500)
        self.assertEqual(account_wallet.balance(self.db,18),0)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM currency_entries').fetchone()[0],1)
        self.assertEqual(self.db.execute('SELECT peak FROM currency_peaks WHERE user_id=17').fetchone()[0],3500)
    def test_unknown_and_ambiguous_target_fail_without_booking(self):
        self.db.execute("UPDATE users SET username='absent',display_name='Absent' WHERE id=17");self.db.commit()
        with self.assertRaises(RuntimeError):
            with self.db:self.db.execute('BEGIN IMMEDIATE');credit(self.db)
        self.db.execute("UPDATE users SET username='muffkeeper' WHERE id=17")
        self.db.execute("UPDATE users SET display_name='Muffkeeper' WHERE id=18");self.db.commit()
        with self.assertRaises(RuntimeError):
            with self.db:self.db.execute('BEGIN IMMEDIATE');credit(self.db)
        self.assertEqual(self.db.execute('SELECT COUNT(*) FROM currency_entries').fetchone()[0],0)
    def test_conflicting_reference_fails_and_unlocked_call_fails(self):
        with self.assertRaises(RuntimeError):credit(self.db)
        self.db.execute("INSERT INTO currency_entries(user_id,amount,source,reference,detail_json,created_at) VALUES(18,2500,'owner_grant',?,'{}','fixture')",(REFERENCE,));self.db.commit()
        with self.assertRaises(RuntimeError):
            with self.db:self.db.execute('BEGIN IMMEDIATE');credit(self.db)
        self.assertEqual(account_wallet.balance(self.db,17),1000)

if __name__=='__main__':unittest.main()
