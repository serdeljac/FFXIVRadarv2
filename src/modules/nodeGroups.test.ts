import { describe, it, expect } from 'vitest'
import { groupByNodeCode, gatheringGroups } from './nodeGroups.ts'

const node = (over: Record<string, any> = {}) => ({
    node_code: 'mining_1',
    name: 'Copper Ore',
    time: '',
    ...over,
})

describe('groupByNodeCode', () => {
    it('folds nodes sharing a node_code into one group', () => {
        const groups = groupByNodeCode([
            node({ name: 'Copper Ore' }),
            node({ name: 'Tin Ore' }),
            node({ node_code: 'mining_2', name: 'Iron Ore' }),
        ])

        expect(groups).toHaveLength(2)
        expect(groups[0].name).toBe('Copper Ore, Tin Ore')
        expect(groups[0]._items.map((i) => i.name)).toEqual(['Copper Ore', 'Tin Ore'])
        expect(groups[1]._items).toHaveLength(1)
    })

    // The card reads its timer and tracking state off _items[0], so the first
    // node of a group has to stay first.
    it('keeps the first node at _items[0]', () => {
        const first = node({ name: 'First' })
        const groups = groupByNodeCode([first, node({ name: 'Second' })])
        expect(groups[0]._items[0]).toBe(first)
    })

    it('takes the first timer any node in the group carries', () => {
        const groups = groupByNodeCode([node({ time: '' }), node({ time: '5' }), node({ time: '9' })])
        expect(groups[0].time).toBe('5')
    })

    it('does not mutate the nodes it groups', () => {
        const n = node()
        groupByNodeCode([n, node({ name: 'Tin Ore' })])
        expect(n.name).toBe('Copper Ore')
        expect('_items' in n).toBe(false)
    })

    it('returns an empty list for no nodes', () => {
        expect(groupByNodeCode([])).toEqual([])
        expect(groupByNodeCode(undefined as any)).toEqual([])
    })

    it('gives every group a non-empty _items', () => {
        const groups = groupByNodeCode([node(), node({ node_code: 'mining_2' })])
        expect(groups.every((g) => g._items.length > 0)).toBe(true)
    })
})

describe('gatheringGroups', () => {
    // The regression: `tableRows` is a single bucket refilled per data layer, so
    // a layer switch can leave the previous job's rows in it for a render.
    // Sightseeing/FATE/fishing rows have no `_items`, and the gathering card
    // walked straight into `group._items.length` and threw mid-flush.
    it('drops rows that are not gathering groups', () => {
        const rows = [
            { name: 'Limsa Lominsa Vista', node_code: 'sight_1' },
            ...groupByNodeCode([node()]),
            { name: 'Costa del Sol', node_code: 'fishing_3' },
        ]
        const kept = gatheringGroups(rows)
        expect(kept).toHaveLength(1)
        expect(kept[0].name).toBe('Copper Ore')
    })

    it('returns nothing when the bucket holds only another job\'s rows', () => {
        expect(gatheringGroups([{ name: 'Vista', node_code: 'sight_1' }])).toEqual([])
    })

    it('drops a group whose _items is empty or the wrong type', () => {
        expect(gatheringGroups([{ _items: [] }, { _items: null }, { _items: 'nope' }])).toEqual([])
    })

    it('passes real gathering groups through untouched', () => {
        const groups = groupByNodeCode([node(), node({ node_code: 'mining_2', name: 'Iron Ore' })])
        expect(gatheringGroups(groups)).toEqual(groups)
    })

    it('tolerates an empty or missing bucket', () => {
        expect(gatheringGroups([])).toEqual([])
        expect(gatheringGroups(undefined as any)).toEqual([])
    })
})
