"""Six real participants in an isolated game; no production accounts or saves."""
from datetime import datetime
import unittest
import test_dice_table as fixtures

class KniffelLayoutTests(unittest.TestCase):
    setUp = fixtures.DiceTableLobbyTests.setUp
    tearDown = fixtures.DiceTableLobbyTests.tearDown

    def test_six_player_game_keeps_all_scorecards_and_advances_to_the_next_player(self):
        with self.app.app_context():
            db = self.app.get_db()
            for i in range(3,7):
                db.execute("INSERT INTO users(id,username,display_name,pin_hash,created_at) VALUES(?,?,?,'unused',?)",
                           (i,f'player{i}',f'Spieler {i}',datetime.now().isoformat()))
                client = self.app.test_client()
                token = f'layout-{i}'
                with client.session_transaction() as session:
                    session.update(user_id=i,csrf_token=token,login_recorded_on=datetime.now().date().isoformat())
                self.clients.append((client,token))
            db.commit()
        host,token = self.clients[0]
        room = host.post('/karten/kniffel/erstellen',data={'csrf_token':token}).location
        rid = int(room.split('/')[-1])
        for client,guest_token in self.clients[1:]:
            self.assertEqual(client.post(room+'/beitreten',data={'csrf_token':guest_token}).status_code,302)
        host.post(room+'/starten',data={'csrf_token':token})
        for client,_ in self.clients:
            page = client.get(room).get_data(as_text=True)
            self.assertEqual(page.count('data-profile-window>'),6)
            self.assertEqual(page.count('data-camera-lock '),1)
            self.assertIn('kniffel-sheet-legend',page)
            state = client.get(f'/karten/wuerfeltisch/{rid}/status').json
            self.assertEqual(len(state['kniffel']['scorecards']),6)
        self.assertEqual(host.post(f'/karten/wuerfeltisch/{rid}/aktion',data={'csrf_token':token,'action':'roll'}).status_code,200)
        self.assertEqual(host.post(f'/karten/wuerfeltisch/{rid}/aktion',data={'csrf_token':token,'action':'score','category':'chance'}).status_code,200)
        next_client,next_token = self.clients[1]
        state = next_client.get(f'/karten/wuerfeltisch/{rid}/status').json
        self.assertEqual(state['kniffel']['current_member_id'],state['members'][1]['id'])
        self.assertEqual(len(state['kniffel']['scorecards']),6)
        self.assertEqual(next_client.post(f'/karten/wuerfeltisch/{rid}/aktion',data={'csrf_token':next_token,'action':'roll'}).status_code,200)

if __name__=='__main__':unittest.main()
