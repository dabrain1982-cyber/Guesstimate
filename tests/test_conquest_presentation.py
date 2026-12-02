"""Independent cosmetics must not change rules, saves or host permissions."""
import json
import re
import unittest
from html.parser import HTMLParser
from unittest.mock import patch
from conquest import _presentation, init_conquest_db
from conquest_turns import COLORS
from conquest_worlds import WORLD_CHOICES
import test_conquest as fixtures


class PresentationTests(unittest.TestCase):
    setUp = fixtures.ConquestTests.setUp
    tearDown = fixtures.ConquestTests.tearDown
    create_lobby = fixtures.ConquestTests.create_lobby

    def config(self, client, lobby):
        page = client.get(f'/karten/welteroberung/{lobby}').get_data(as_text=True)
        return json.loads(re.search(r'<script id="conquest-config" type="application/json">(.*?)</script>', page, re.S)[1])

    def test_one_personal_color_strip_for_host_and_guests_without_bot_controls(self):
        lobby = self.create_lobby()
        host, token = self.clients[0]
        for guest, guest_token in self.clients[1:]:
            guest.post(f'/karten/welteroberung/{lobby}/beitreten', data={'csrf_token': guest_token})
        for client, _ in self.clients:
            page = client.get(f'/karten/welteroberung/{lobby}').get_data(as_text=True)
            strips = []
            class Inputs(HTMLParser):
                def handle_starttag(self, tag, attrs):
                    attrs = dict(attrs)
                    if tag == 'input' and 'data-own-color' in attrs:
                        strips.append(attrs)
            Inputs().feed(page)
            self.assertEqual(len(strips), 6)
            self.assertEqual(sum('checked' in c for c in strips), 1)
            self.assertEqual(sum('disabled' in c for c in strips), 2)
            for choice in strips:
                self.assertEqual(choice['name'], 'own_color')
                self.assertEqual((choice['data-color'], choice['data-color-ink']), COLORS[int(choice['value'])])
            self.assertNotIn('data-army-color', page)
            self.assertNotIn('conquest/figuren.html', page)
            self.assertNotIn('conquest/audio/hoerprobe.html', page)
            self.assertIn('data-conquest-lobby-audio', page)
            self.assertIn('data-lobby-colored-name', page)
        endpoint = f'/karten/welteroberung/{lobby}/einstellungen'
        guest, guest_token = self.clients[1]
        self.assertEqual(guest.post(endpoint, data={'csrf_token': guest_token, 'own_color': 3}).status_code, 302)
        status = host.get(f'/karten/welteroberung/{lobby}/status').get_json()
        self.assertEqual([m['color'] for m in status['members']], [COLORS[0][0], COLORS[3][0], COLORS[2][0]])
        self.assertEqual(host.post(endpoint, data={'csrf_token': token, 'own_color': 3}).status_code, 409)
        self.assertEqual(host.get(f'/karten/welteroberung/{lobby}/status').get_json(), status)
        # A guest may change only their own color, never the host or game options.
        self.assertEqual(guest.post(endpoint, data={'csrf_token': guest_token, 'own_color': 4,
            'member_id': status['members'][0]['id'], 'world_id': 'sturmreiche-54'}).status_code, 302)
        self.assertEqual([m['color'] for m in host.get(f'/karten/welteroberung/{lobby}/status').get_json()['members']],
                         [COLORS[0][0], COLORS[4][0], COLORS[2][0]])
        with self.app.app_context():
            self.assertEqual(self.app.get_db().execute('SELECT world_id FROM conquest_lobbies WHERE id=?', (lobby,)).fetchone()[0], 'world')
        self.assertEqual(guest.post(endpoint, data={'own_color': 5}).status_code, 400)
        self.assertEqual(guest.post(endpoint, data={'csrf_token': guest_token, 'own_color': 6}).status_code, 400)
        host.post(f'/karten/welteroberung/{lobby}/starten', data={'csrf_token': token})
        self.assertEqual(guest.post(endpoint, data={'csrf_token': guest_token, 'own_color': 5}).status_code, 403)

    def test_all_maps_figures_and_sounds_are_independent_and_visible_to_guest(self):
        lobby = self.create_lobby()
        host, token = self.clients[0]
        guest, guest_token = self.clients[1]
        guest.post(f'/karten/welteroberung/{lobby}/beitreten', data={'csrf_token': guest_token})
        endpoint = f'/karten/welteroberung/{lobby}/einstellungen'
        for world in WORLD_CHOICES:
            for figure in ('klassisch', 'fantasy', 'modern'):
                for sound in ('fantasy', 'klassisch', 'chips'):
                    with self.subTest(world=world, figure=figure, sound=sound):
                        response = host.post(endpoint, data={'csrf_token': token, 'world_id': world, 'figure_style': figure, 'sound_style': sound})
                        self.assertEqual(response.status_code, 302)
                        with self.app.app_context():
                            row = self.app.get_db().execute('SELECT * FROM conquest_lobbies WHERE id=?', (lobby,)).fetchone()
                            self.assertEqual((row['world_id'], row['figure_style'], row['sound_style']), (world, figure, sound))
        page = guest.get(f'/karten/welteroberung/{lobby}').get_data(as_text=True)
        self.assertIn('<dt>Figuren</dt><dd>Spielchips</dd>', page)
        self.assertIn('<dt>Tonset</dt><dd>Spielchips</dd>', page)
        self.assertNotIn('name="sound_style"', page)
        self.assertEqual(guest.post(endpoint, data={'csrf_token': guest_token, 'sound_style': 'fantasy'}).status_code, 403)
        self.assertEqual(host.post(endpoint, data={'csrf_token': token, 'sound_style': '../other'}).status_code, 400)
        # A partial map edit cannot silently switch the selected figures/sound.
        self.assertEqual(host.post(endpoint, data={'csrf_token': token, 'world_id': 'world'}).status_code, 302)
        with self.app.app_context():
            row = self.app.get_db().execute('SELECT * FROM conquest_lobbies WHERE id=?', (lobby,)).fetchone()
            self.assertEqual(_presentation(row), {'figureStyle': 'modern', 'soundStyle': 'chips'})

    def test_round_freezes_cosmetics_for_every_player_and_retains_them_for_rematch(self):
        lobby = self.create_lobby()
        host, token = self.clients[0]
        guest, guest_token = self.clients[1]
        guest.post(f'/karten/welteroberung/{lobby}/beitreten', data={'csrf_token': guest_token})
        host.post(f'/karten/welteroberung/{lobby}/einstellungen', data={'csrf_token': token, 'world_id': 'sturmreiche-54', 'figure_style': 'klassisch', 'sound_style': 'chips'})
        self.assertEqual(host.post(f'/karten/welteroberung/{lobby}/starten', data={'csrf_token': token}).status_code, 302)
        expected = {'figureStyle': 'klassisch', 'soundStyle': 'chips'}
        for client, _ in self.clients[:2]:
            config = self.config(client, lobby)
            self.assertEqual({key: config[key] for key in expected}, expected)
            self.assertEqual(len(config['game']['territories']), 54)
        self.assertEqual(host.post(f'/karten/welteroberung/{lobby}/einstellungen', data={'csrf_token': token, 'sound_style': 'fantasy'}).status_code, 403)
        with self.app.app_context():
            db = self.app.get_db()
            row = db.execute('SELECT * FROM conquest_lobbies WHERE id=?', (lobby,)).fetchone()
            state = json.loads(row['state_json'])
            self.assertEqual(state['presentation'], expected)
            db.execute("UPDATE conquest_lobbies SET status='completed' WHERE id=?", (lobby,))
            db.commit()
            revision = row['revision']
        self.assertEqual(host.post(f'/karten/welteroberung/{lobby}/nochmal', data={'csrf_token': token, 'revision': revision}).status_code, 302)
        page = host.get(f'/karten/welteroberung/{lobby}').get_data(as_text=True)
        self.assertIn('name="figure_style" value="klassisch" checked', page)
        self.assertIn('name="sound_style" value="chips" checked', page)

    def test_legacy_round_appearance_does_not_follow_the_form_defaults(self):
        lobby = {'world_id': 'world', 'figure_style': 'klassisch', 'sound_style': 'klassisch'}
        self.assertEqual(_presentation(lobby, {'world_id': 'sturmreiche-54'}), {'figureStyle': 'fantasy', 'soundStyle': 'fantasy'})
        self.assertEqual(_presentation(lobby, {}), {'figureStyle': 'modern', 'soundStyle': 'fantasy'})
        self.assertEqual(_presentation({**lobby, 'sound_style': None, 'world_id': 'sturmreiche-54'}), {'figureStyle': 'fantasy', 'soundStyle': 'fantasy'})

    def test_additive_schema_migration_keeps_legacy_data(self):
        # Only an isolated test database is altered here, never a user's save.
        lobby = self.create_lobby()
        with self.app.app_context():
            db = self.app.get_db()
            before = dict(db.execute('SELECT * FROM conquest_lobbies WHERE id=?', (lobby,)).fetchone())
            db.execute('ALTER TABLE conquest_lobbies DROP COLUMN sound_style')
            db.commit()
            init_conquest_db(lambda: db)
            init_conquest_db(lambda: db)
            after = dict(db.execute('SELECT * FROM conquest_lobbies WHERE id=?', (lobby,)).fetchone())
            self.assertIsNone(after.pop('sound_style'))
            before.pop('sound_style')
            self.assertEqual(after, before)
