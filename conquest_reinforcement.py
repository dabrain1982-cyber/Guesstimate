"""Keep continent reinforcements bound to their source continent."""
from __future__ import annotations


def initialize_pools(state: dict, world: dict) -> None:
    detail = state['reinforcement']
    continents = {row['name']: row['id'] for row in world['continents']}
    # Old saves record only the total still unplaced. Preserve that total and
    # every placed army; attribute previous spending to unrestricted units first.
    spent = max(0, detail['total'] - state['remaining'])
    free = detail['base'] + detail.get('cards', 0)
    detail.setdefault('free_remaining', max(0, free - spent))
    spent = max(0, spent - free)
    for row in detail['continents']:
        row.setdefault('id', continents[row['name']])
        row.setdefault('remaining', max(0, row['bonus'] - spent))
        spent = max(0, spent - row['bonus'])


def available_for(state: dict, world: dict, territory_id: str) -> int:
    initialize_pools(state, world)
    continent = next(row['continent'] for row in world['territories'] if row['id'] == territory_id)
    return state['reinforcement']['free_remaining'] + sum(
        row['remaining'] for row in state['reinforcement']['continents'] if row['id'] == continent)


def spend_on(state: dict, world: dict, territory_id: str, count: int) -> None:
    if count > available_for(state, world, territory_id):
        raise ValueError('Kontinentbonus-Truppen dürfen nur auf ihrem jeweiligen Kontinent eingesetzt werden.')
    continent = next(row['continent'] for row in world['territories'] if row['id'] == territory_id)
    # Use the local bonus first so freely placeable units remain available.
    for row in state['reinforcement']['continents']:
        if row['id'] == continent:
            used = min(count, row['remaining'])
            row['remaining'] -= used
            count -= used
    state['reinforcement']['free_remaining'] -= count
