"""Explicit map choices; saves without a world ID keep the original geography."""
import json
from pathlib import Path

WORLD_CHOICES = {'world': 'Originalwelt', 'fantasy-v1': 'Sturmreiche · 42 Gebiete',
                 'sturmreiche-54': 'Sturmreiche · 54 Gebiete',
                 'sturmreiche-60': 'Sturmreiche · 60 Gebiete'}
WORLD_FILES = {'world': 'conquest/world.json', 'fantasy-v1': 'conquest/worlds/fantasy-v1.json',
               'sturmreiche-54': 'conquest/worlds/sturmreiche-54.json',
               'sturmreiche-60': 'conquest/worlds/sturmreiche-60.json'}
STATIC = Path(__file__).with_name('static')


def load_world(world_id='world'):
    if world_id not in WORLD_FILES:
        raise ValueError('Unbekannte Spielwelt.')
    return json.loads((STATIC / WORLD_FILES[world_id]).read_text(encoding='utf-8'))


def saved_world_id(state):
    # The lobby setting may change for a rematch; an active save is authoritative.
    return state.get('world_id', 'world')


def world_details():
    return {key: {'count': len(world['territories']),
                  'description': world.get('description', 'Die vertraute Weltkarte mit 42 Ländern.' if key == 'world'
                                           else '42 Gebiete zwischen Frostlanden, Waldmark, Nebel und Feuer.')}
            for key in WORLD_CHOICES for world in [load_world(key)]}
