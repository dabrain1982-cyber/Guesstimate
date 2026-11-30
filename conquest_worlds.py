"""Explicit map choices; saves without a world ID keep the original geography."""
import json
from pathlib import Path

WORLD_CHOICES = {'world': 'Originalwelt', 'fantasy-v1': 'Fantasiewelt · Sturmreiche'}
WORLD_FILES = {'world': 'conquest/world.json', 'fantasy-v1': 'conquest/worlds/fantasy-v1.json'}
STATIC = Path(__file__).with_name('static')


def load_world(world_id='world'):
    if world_id not in WORLD_FILES:
        raise ValueError('Unbekannte Spielwelt.')
    return json.loads((STATIC / WORLD_FILES[world_id]).read_text(encoding='utf-8'))


def saved_world_id(state):
    # The lobby setting may change for a rematch; an active save is authoritative.
    return state.get('world_id', 'world')
