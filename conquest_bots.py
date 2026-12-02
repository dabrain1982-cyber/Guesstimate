"""Local computer seats use the shared tactical policy and normal game rules."""
from functools import lru_cache
import importlib.util
from pathlib import Path
from time import time as bot_time

from conquest_turns import public_game


@lru_cache(maxsize=1)
def _policy():
    path = Path(__file__).parent / 'offline-preview/conquest-opponents/policy.py'
    spec = importlib.util.spec_from_file_location('conquest_local_bot_policy', path)
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def next_bot_action(state, world, human_id):
    if state.get('winner') or state['phase'] == 'completed':
        return None
    actor = str((state.get('battle_request') or {}).get('defender', state['current_member_id']))
    if actor not in state.get('offline_bots', []) or actor == str(human_id):
        return None
    turn = [state['turn_number'], str(state['current_member_id'])]
    if state.get('bot_control', {}).get('turn') != turn:
        state['bot_control'] = {'turn': turn, 'attacks': 0}
    game = public_game(state, world, actor, False)
    return _policy().choose_action(game, world, human_id, attacks=state['bot_control']['attacks'])
