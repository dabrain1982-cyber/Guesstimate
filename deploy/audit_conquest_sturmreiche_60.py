"""Disposable full-game rule exercise. Does not read or write player databases."""
from collections import Counter, deque
from itertools import combinations
import json
from pathlib import Path
import random
from unittest.mock import patch

from conquest import _prepare_automatic_state
from conquest_cards import valid_set
from conquest_turns import apply_action, hydrate, public_game
from conquest_worlds import load_world


def decision(game, world):
    board = game['territories']; actor = str(game['current_member_id'])
    rows = {r['id']: r for r in world['territories']}
    own = [key for key, row in board.items() if str(row['owner']) == actor]
    enemies = lambda key: [n for n in rows[key]['neighbors'] if str(board[n]['owner']) != actor]
    request = game['battle_request']
    if request: return request['defender'], 'defend', {}
    pending = game['pending_conquest']
    if pending: return actor, 'occupy', {'count': pending['max']}
    phase = game['phase']
    if phase == 'setup':
        target = game['setup']['target_owner']
        keys = [key for key, row in board.items() if str(row['owner']) == target]
        key = min(keys, key=lambda k: board[k]['armies'])
        return actor, 'place', {'to': key, 'count': game['setup']['placement_count']}
    if phase == 'reinforce':
        if game['trade']['can_trade']:
            cards = game['inventory']['territory_cards']
            group = next(group for group in combinations(cards, 3) if valid_set([row['symbol'] for row in group]))
            return actor, 'trade', {'cards': json.dumps([r['id'] for r in group])}
        if game['remaining']:
            keys = [key for key in own if game['reinforcement_available'].get(key, 0)]
            key = max(keys, key=lambda k: (bool(enemies(k)), game['reinforcement_available'][k], board[k]['armies']))
            return actor, 'place', {'to': key, 'count': min(game['remaining'], game['reinforcement_available'][key])}
        return actor, 'advance', {}
    if phase == 'attack':
        pairs = [(a, b) for a in own if board[a]['armies'] > 1 for b in enemies(a)]
        if pairs:
            source, target = max(pairs, key=lambda pair: board[pair[0]]['armies'] - board[pair[1]]['armies'])
            if board[source]['armies'] >= 4 or board[source]['armies'] > board[target]['armies']:
                return actor, 'attack', {'from': source, 'to': target, 'dice': min(3, board[source]['armies']-1)}
        return actor, 'advance', {}
    if phase == 'fortify':
        if not game['fortified']:
            # Move stranded reserves one legal friendly step towards a frontier.
            frontier = [k for k in own if enemies(k)]; distance = {k: 0 for k in frontier}; todo = deque(frontier)
            while todo:
                key = todo.popleft()
                for other in rows[key]['neighbors']:
                    if other in own and other not in distance:
                        distance[other] = distance[key]+1; todo.append(other)
            sources = [k for k in own if board[k]['armies'] > 1 and distance.get(k, 0) > 0]
            if sources:
                source = max(sources, key=lambda k: board[k]['armies'])
                target = next(n for n in rows[source]['neighbors'] if distance.get(n, 1000) < distance[source])
                return actor, 'fortify', {'from': source, 'to': target, 'count': board[source]['armies']-1}
        return actor, 'advance', {}
    if phase == 'ended': return actor, 'pass', {}
    raise AssertionError(phase)


def play(count, mode):
    world = load_world('sturmreiche-60'); rng = random.Random(600+count)
    members = [{'id': str(i), 'display_name': f'Simulation {i}'} for i in range(1, count+1)]
    with patch('conquest._first_player', return_value=('1', [])), patch('conquest.secrets.SystemRandom', return_value=rng):
        state = _prepare_automatic_state(members, mode, world)
    state['setup']['batch'] = 3
    hydrate(state, world, members)
    actions = Counter(); used_routes = set(); closed = {frozenset(b['ends']) for b in world['presentation']['blockades'] if not b['crossing']}
    with patch('conquest_turns.secrets.randbelow', side_effect=rng.randrange):
        for step in range(30000):
            if state['winner']: break
            viewer = (state.get('battle_request') or {}).get('defender', state['current_member_id'])
            game = public_game(state, world, viewer, False)
            member, action, fields = decision(game, world)
            if action in ('attack', 'fortify'):
                pair = frozenset((fields['from'], fields['to']))
                assert pair not in closed
                used_routes.add(pair)
            apply_action(state, world, action, fields, member, False)
            actions[action] += 1
            assert len(state['territories']) == 60
            assert all(row['armies'] >= 1 or (state.get('pending_conquest') or {}).get('to') == key for key, row in state['territories'].items())
            cards = state['card_deck'] + state['card_discard'] + [key for hand in state['hands'].values() for key in hand]
            assert len(cards) == len(set(cards)) == 62
            if step % 100 == 0:
                # The exact save/reload operation must retain the graph edition and progress.
                state = hydrate(json.loads(json.dumps(state)), world, members)
        else: raise AssertionError(f'No completed game after {step+1} actions: {count}/{mode}')
    assert state['phase'] == 'completed' and state['winner']
    return {'players': count, 'mode': mode, 'turns': state['turn_number'], 'actions': dict(actions),
            'routes_used': len(used_routes), 'winner': state['winner']['member_id'], 'reason': state['winner']['reason']}


if __name__ == '__main__':
    results = [play(count, mode) for count in range(2, 7) for mode in ('world', 'missions')]
    print(json.dumps(results, ensure_ascii=False, indent=2))
