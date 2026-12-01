"""Selectable stakes use the account ledger and cannot alter committed bets."""
import unittest

import blackjack_game as game
import blackjack_store as store
from blackjack_clock import tick_clock
import tests.test_blackjack_account_wallet as fixtures


class BetChoiceTests(unittest.TestCase):
    setUp = fixtures.BlackjackAccountWalletTests.setUp
    client = fixtures.BlackjackAccountWalletTests.client
    status = fixtures.BlackjackAccountWalletTests.status
    join = fixtures.BlackjackAccountWalletTests.join
    leave = fixtures.BlackjackAccountWalletTests.leave
    rig = fixtures.BlackjackAccountWalletTests.rig
    act = fixtures.BlackjackAccountWalletTests.act

    def bet(self, amount, index=0, revision=None):
        return self.clients[index].post('/karten/blackjack/aktion', data={
            'csrf_token': 'wallet-csrf', 'action': 'bet', 'amount': str(amount),
            'revision': self.status(index)['revision'] if revision is None else revision})

    def test_all_five_stakes_are_booked_at_their_exact_amount(self):
        for amount in (100, 200, 300, 400, 500):
            with self.subTest(amount=amount):
                self.join(0, '2'); self.join(1, '1')
                before = self.status()['game']['bankroll']
                response = self.bet(amount)
                self.assertEqual(response.status_code, 200)
                view = response.get_json()['game']
                self.assertEqual(view['own_bet'], amount)
                self.assertEqual(view['bankroll'], before - amount)
                self.assertEqual(view['bet_choices'], [100, 200, 300, 400, 500])
                self.assertIsNone(view['fixed_bet'])
                self.assertEqual(view['min_bet'], 100)
                self.leave(0); self.leave(1)

    def test_other_amounts_and_stale_or_repeated_bets_do_not_debit(self):
        self.join(0, '2'); self.join(1, '1')
        before = self.status()
        for amount in (0, 10, 50, 150, 250, 600, 'invalid'):
            self.assertIn(self.bet(amount).status_code, (400, 409))
            self.assertEqual(self.status()['game']['bankroll'], before['game']['bankroll'])
        self.assertEqual(self.bet(100).status_code, 200)
        placed = self.status()
        for amount in (100, 200, 500):
            self.assertEqual(self.bet(amount).status_code, 409)
        self.assertEqual(self.bet(200, revision=before['revision']).status_code, 409)
        self.assertEqual(self.status()['game']['bankroll'], placed['game']['bankroll'])
        self.assertEqual(self.status()['game']['own_bet'], 100)

    def test_a_smaller_wallet_can_play_100_but_cannot_overdraw(self):
        self.app.config['PREVIEW_CURRENCY_BONUS'] = 150
        self.join(0, '2'); self.join(1, '1')
        self.assertTrue(self.status()['game']['can_bet'])
        self.assertEqual(self.bet(200).status_code, 409)
        self.assertEqual(self.status()['game']['bankroll'], 150)
        self.assertEqual(self.bet(100).status_code, 200)
        self.assertEqual(self.status()['game']['bankroll'], 50)

    def test_natural_pays_three_to_two_for_a_100_stake(self):
        self.join(0, '2')
        self.rig(['AS', '10H', 'KS', '7C'], automatic=False)
        self.assertEqual(self.bet(100).status_code, 200)
        response = self.act('deal')
        self.assertEqual(response.status_code, 200)
        view = response.get_json()['game']
        self.assertEqual(view['phase'], 'result')
        self.assertEqual(view['bankroll'], 5150)
        self.assertEqual(view['players'][0]['hands'][0]['net'], 150)

    def test_rule_refresh_does_not_reprice_an_existing_500_bet(self):
        self.join(0, '2'); self.join(1, '1'); self.bet(500)
        with self.app.app_context():
            db = self.app.get_db()
            db.execute('BEGIN IMMEDIATE')
            state, balances, _ = store.load(db)
            state['table_rules'] = dict(fixed_bet=500, currency=store.ACCOUNT_CURRENCY, dealer_peek=False)
            store.save(db, state, balances)
            db.commit()
        before = self.status()['game']
        tick_clock(self.app)
        after = self.status()['game']
        self.assertEqual(after['own_bet'], 500)
        self.assertEqual(after['bankroll'], before['bankroll'])
        self.assertEqual(after['bet_choices'], [100, 200, 300, 400, 500])

    def test_page_contains_one_shared_picker_and_change_button(self):
        page = self.clients[0].get('/karten/blackjack')
        self.assertEqual(page.status_code, 200)
        html = page.get_data(as_text=True)
        self.assertEqual(html.count('data-stake-picker'), 1)
        self.assertIn('data-exit-actions', html)
        self.assertNotIn('Der Grundeinsatz beträgt fest 500 iKühe.', html)


if __name__ == '__main__':
    unittest.main()
