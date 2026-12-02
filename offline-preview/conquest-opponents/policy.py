"""Rule-bound computer decisions using only the acting player's public view."""
from collections import Counter, deque
from functools import lru_cache
from itertools import combinations, product
import json
from math import ceil, erf, sqrt
import random

from conquest_cards import valid_set
from conquest_victory import COLOR_SEATS, CONTINENT_MISSIONS

# A bounded turn budget prevents very long bot turns; evaluate each new roll.
MAX_ATTACKS = 24


@lru_cache(maxsize=6)
def roll_outcomes(attacking, defending):
    counts = Counter()
    for dice in product(range(1, 7), repeat=attacking + defending):
        a, d = sorted(dice[:attacking], reverse=True), sorted(dice[attacking:], reverse=True)
        losses = sum(x <= y for x, y in zip(a, d))
        counts[(losses, min(attacking, defending) - losses)] += 1
    total = 6 ** (attacking + defending)
    return tuple((a, d, n / total) for (a, d), n in counts.items())


@lru_cache(maxsize=20000)
def win_probability(attackers, defenders):
    """Chance of taking a territory with maximum legal dice; one guard excluded."""
    if defenders <= 0:
        return 1.0
    if attackers <= 0:
        return 0.0
    if max(attackers, defenders) > 80:
        # Large stacks use a bounded normal approximation, avoiding deep recursion.
        return .5 * (1 + erf((attackers - .86 * defenders) / sqrt(1.6 * (attackers + defenders))))
    return sum(chance * win_probability(attackers - a, defenders - d)
               for a, d, chance in roll_outcomes(min(3, attackers), min(2, defenders)))


class Position:
    def __init__(self, game, world, owner):
        self.game, self.world, self.owner = game, world, str(owner)
        self.board = game['territories']
        self.rows = {r['id']: r for r in world['territories']}
        self.own = [k for k, r in self.board.items() if str(r['owner']) == self.owner]
        self.groups = {c['id']: [r['id'] for r in world['territories'] if r['continent'] == c['id']]
                       for c in world['continents']}
        self.bonuses = {c['id']: c['bonus'] for c in world['continents']}
        self.owned = {c: sum(k in self.own for k in keys) for c, keys in self.groups.items()}
        self.mission = game.get('inventory', {}).get('mission') or {}
        self.mission_regions = self.mission.get('continents', CONTINENT_MISSIONS.get(self.mission.get('id'), ()))
        self.minimum = self.mission.get('minimumArmies', 2 if self.mission.get('id') == 'mission-18-doppelt' else 1)
        self.goal_count = self.mission.get('territories', 18 if self.mission.get('id') == 'mission-18-doppelt' else 0)
        seat = COLOR_SEATS.get(self.mission.get('id'))
        self.target_owner = next((str(a['id']) for i, a in enumerate(game.get('armies', []))
                                  if a.get('color_index', i) == seat), None) if seat is not None else None
        self.distance = {k: 0 for k in self.own if self.enemies(k)}
        queue = deque(self.distance)
        while queue:
            key = queue.popleft()
            for neighbor in self.rows[key]['neighbors']:
                if neighbor in self.own and neighbor not in self.distance:
                    self.distance[neighbor] = self.distance[key] + 1
                    queue.append(neighbor)

    def enemies(self, key):
        return [n for n in self.rows[key]['neighbors'] if str(self.board[n]['owner']) != self.owner]

    def reserve(self, key):
        threats = [max(0, self.board[n]['armies'] - 1) for n in self.enemies(key)]
        return max(self.minimum, ceil(max(threats, default=0) * .65), 2 if threats else 1)

    def value(self, key):
        region = self.rows[key]['continent']
        keys = self.groups[region]
        missing = len(keys) - self.owned[region]
        fraction = self.owned[region] / len(keys)
        value = 2 + 5 * fraction ** 2 + self.bonuses[region] / max(1, missing)
        if missing == 1:
            value += 6
        if region in self.mission_regions:
            value += 5
        owners = {str(self.board[k]['owner']) for k in keys}
        if len(owners) == 1 and self.owner not in owners and 'neutral' not in owners:
            value += self.bonuses[region] * 1.5
        target = str(self.board[key]['owner'])
        if self.target_owner == target and target != self.owner:
            value += 5
        if target != self.owner and target != 'neutral' and sum(str(r['owner']) == target for r in self.board.values()) == 1:
            value += 6
        return value

    def placement(self, choices, count):
        # Complete a doubled-territory mission once enough countries are owned.
        doubled = self.minimum > 1 and len(self.own) >= self.goal_count > 0
        def score(key):
            armies = self.board[key]['armies']
            enemies = self.enemies(key)
            deficit = max(0, self.reserve(key) - armies)
            if doubled and armies < self.minimum:
                return 100 + self.minimum - armies
            if not enemies:
                return -5 - self.distance.get(key, 99) - armies * .1
            opportunity = max((self.value(n) - max(0, self.board[n]['armies'] + 2 - armies) * .7 for n in enemies), default=0)
            complete = self.owned[self.rows[key]['continent']] == len(self.groups[self.rows[key]['continent']])
            return 8 + deficit * (1.5 if complete else .8) + opportunity - max(0, armies - 12) * .4
        key = max(choices, key=lambda k: (score(k), -self.board[k]['armies'], k))
        amount = count(key)
        if doubled and self.board[key]['armies'] < self.minimum:
            amount = min(amount, self.minimum - self.board[key]['armies'])
        return key, amount


def choose_action(game, world, human_id, attacks=0, rng=None):
    """Return a legal decision, never acting on a human turn or hidden inventory."""
    rng = rng or random
    human = str(human_id)
    if game.get('winner') or game['phase'] == 'completed' or game.get('waiting_for_member'):
        return None
    board = game['territories']
    request = game.get('battle_request')
    if request:
        defender = str(request['defender'])
        return None if defender == human else (defender, 'defend', {'dice': min(2, board[request['to']]['armies'])})
    actor = str(game['current_member_id'])
    if actor == human:
        return None
    position = Position(game, world, actor)
    pending = game.get('pending_conquest')
    if pending:
        source, target = pending['from'], pending['to']
        source_guard = position.reserve(source)
        desired = board[source]['armies'] - source_guard if position.enemies(target) else pending['min']
        count = max(pending['min'], min(pending['max'], desired))
        return actor, 'occupy', {'count': count}
    phase = game['phase']
    if phase == 'setup':
        target = str(game['setup']['target_owner'])
        choices = [key for key, row in board.items() if str(row['owner']) == target]
        count = game['setup'].get('placement_count', 1)
        if target != actor:  # Neutral placement is a normal setup rule, not bot ownership.
            weakest = min(board[k]['armies'] for k in choices)
            key = rng.choice([k for k in choices if board[k]['armies'] == weakest])
        else:
            # Establish useful borders without putting every initial point in one stack.
            def setup_score(k):
                enemies = position.enemies(k)
                return (max((position.value(n) for n in enemies), default=0) + (4 if enemies else 0)
                        - board[k]['armies'] * 2.5)
            key = max(choices, key=lambda k: (setup_score(k), -board[k]['armies'], k))
        return actor, 'place', {'to': key, 'count': count}
    if phase == 'reinforce':
        trade = game['trade']
        cards = game['inventory']['territory_cards']
        if trade['mandatory'] or trade.get('can_trade'):
            sets = [rows for rows in combinations(cards, 3) if valid_set([row['symbol'] for row in rows])]
            if not sets and trade['mandatory']:
                raise ValueError('Kein regelkonformer Pflichtkartensatz gefunden.')
            if sets:
                selected = max(sets, key=lambda rows: (sum(r['id'] in position.own for r in rows),
                                                       -sum(r['symbol'] == 'wild' for r in rows)))
                return actor, 'trade', {'cards': json.dumps([r['id'] for r in selected])}
        if game['remaining']:
            available = game['reinforcement_available']
            choices = [k for k in position.own if available.get(k, 0) > 0]
            key, count = position.placement(choices, lambda k: min(game['remaining'], available[k]))
            return actor, 'place', {'to': key, 'count': count}
        return actor, 'advance', {}
    if phase == 'attack':
        candidates = []
        if attacks < MAX_ATTACKS:
            for source in position.own:
                attackers = board[source]['armies'] - 1
                if attackers < 1:
                    continue
                for target in position.enemies(source):
                    defenders = board[target]['armies']
                    chance = win_probability(attackers, defenders)
                    value = position.value(target)
                    threshold = .72 if game.get('conquered_count', 0) else .62
                    if chance < threshold:
                        continue
                    # Losing troops at an exposed source makes subsequent attacks less attractive.
                    exposure = max(0, position.reserve(source) - (attackers - .86 * defenders))
                    score = chance * value - (1 - chance) * (defenders + 3) - exposure * .35
                    candidates.append((score, chance, source, target))
        if candidates:
            score, _, source, target = max(candidates)
            if score > 0:
                return actor, 'attack', {'from': source, 'to': target, 'dice': min(3, board[source]['armies'] - 1)}
        return actor, 'advance', {}
    if phase == 'fortify':
        moves = []
        if not game['fortified']:
            for source in position.own:
                spare = board[source]['armies'] - position.reserve(source)
                if spare < 1:
                    continue
                for target in position.rows[source]['neighbors']:
                    if target not in position.own:
                        continue
                    ds, dt = position.distance.get(source, 99), position.distance.get(target, 99)
                    deficit = max(0, position.reserve(target) - board[target]['armies'])
                    if dt < ds:
                        count, score = spare, spare + 6 / (dt + 1) + deficit
                    elif dt == ds == 0 and deficit:
                        count = min(spare, deficit)
                        score = count + deficit
                    else:
                        continue
                    moves.append((score, source, target, count))
        if moves:
            _, source, target, count = max(moves)
            return actor, 'fortify', {'from': source, 'to': target, 'count': count}
        return actor, 'advance', {}
    if phase == 'ended':
        return actor, 'pass', {}
    raise ValueError(f'Unbekannte Zugphase: {phase}')
