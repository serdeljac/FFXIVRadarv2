// Mining and botany rows are shown one card per *node*, not per item: a single
// node yields several items on the same timer, so the rows get folded together
// by `node_code` and the card renders the shared timer once.

/** A gathering node plus every item it yields. `_items` is always non-empty. */
export interface GatheringGroup {
    node_code?: string
    name: string
    time?: unknown
    _items: any[]
    [key: string]: any
}

/**
 * Folds gathering nodes into one group per `node_code`, concatenating their
 * names. The first node of each group carries the tracking state and timer the
 * card renders, so it stays at `_items[0]`.
 */
export function groupByNodeCode(nodes: any[]): GatheringGroup[] {
    const groups = new Map<string, GatheringGroup>()

    for (const n of nodes ?? []) {
        if (!n) continue
        const code = n.node_code
        const existing = groups.get(code)
        if (existing) {
            existing._items.push(n)
            existing.name += `, ${n.name}`
            if (!existing.time && n.time) existing.time = n.time
        } else {
            groups.set(code, { ...n, _items: [n] })
        }
    }

    return [...groups.values()]
}

/**
 * The rows the gathering cards may render, given whatever the page's shared
 * `tableRows` bucket currently holds.
 *
 * That bucket is refilled per data layer, so it can briefly hold sightseeing or
 * FATE rows while the selected layer already says "mining" — those rows have no
 * `_items`, and the card template used to walk straight into
 * `group._items.length` and throw during the render flush. Selecting on the
 * shape rather than trusting the two to agree makes the mismatch render an
 * empty list instead.
 */
export function gatheringGroups(rows: any[]): GatheringGroup[] {
    return (rows ?? []).filter((row: any): row is GatheringGroup =>
        Array.isArray(row?._items) && row._items.length > 0,
    )
}
