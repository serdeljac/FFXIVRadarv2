import { describe, it, expect, vi } from 'vitest'
import L from 'leaflet'
import { markerIcon } from './leafletIcon.ts'
import minerNodes from '../assets/json/nodes_miner.json'
import botanyNodes from '../assets/json/nodes_botany.json'
import fateNodes from '../assets/json/nodes_fates.json'

/**
 * Every marker icon name the two Leaflet surfaces can ask for. The fixed names
 * are hard-coded by 1_EorzeaOverview.vue and DetailsPane.vue; the rest come out
 * of the node data, which is where a new job_sub or FATE type would appear.
 */
function markerNames(): string[] {
    const names = new Set(['aetheryte', 'sightseeing', 'fishing', 'hunts', 'hunts_ss'])
    for (const n of minerNodes as any[]) names.add(n.job_sub)
    for (const n of botanyNodes as any[]) names.add(n.job_sub)
    for (const n of fateNodes as any[]) names.add(`fate_${n.job_sub}`)
    return [...names].filter(Boolean)
}

describe('markerIcon', () => {
    // `aetheryte.webp` was dropped when the icons moved to S3 and missed when
    // they came back, so every aetheryte on the details-pane map rendered as the
    // fallback dot. Naming it explicitly keeps that from going unnoticed again.
    it('builds a real image icon for an aetheryte, not the fallback dot', () => {
        const icon = markerIcon('aetheryte', 26, 'details_markerIcon')
        expect(icon).toBeInstanceOf(L.Icon)
        expect(icon).not.toBeInstanceOf(L.DivIcon)
        expect(icon.options.iconUrl).toBeTypeOf('string')
    })

    it('has artwork for every marker the map data can request', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const missing = markerNames().filter(
            (name) => markerIcon(name, 26, 'x') instanceof L.DivIcon,
        )
        warn.mockRestore()
        expect(missing).toEqual([])
    })

    it('sizes and anchors the icon so it centres on its coordinate', () => {
        const icon = markerIcon('aetheryte', 26, 'details_markerIcon')
        expect(icon.options.iconSize).toEqual([26, 26])
        expect(icon.options.iconAnchor).toEqual([13, 13])
        expect(icon.options.className).toBe('details_markerIcon')
    })

    // Artwork is still being added, so an unknown name must stay visible and
    // clickable rather than rendering a broken image.
    it('falls back to a dot for artwork that has not been added yet', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        const icon = markerIcon('no_such_icon_yet', 26, 'details_markerIcon')
        warn.mockRestore()

        expect(icon).toBeInstanceOf(L.DivIcon)
        expect((icon as L.DivIcon).options.html).toContain('localIcon_fallbackDot')
        expect(icon.options.className).toContain('localIcon_fallback')
        expect(icon.options.iconSize).toEqual([26, 26])
    })
})
