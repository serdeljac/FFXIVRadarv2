import { describe, it, expect, afterEach, vi } from 'vitest'
import { mapAssetUrl, mapImageCandidates, preloadFirstImage } from './mapAsset.ts'

const ASSET = 'https://v2.xivapi.com/api/asset/map'

describe('mapAssetUrl', () => {
    it('builds the xivapi asset path for an id + variant', () => {
        expect(mapAssetUrl('w1f5', '00')).toBe(`${ASSET}/w1f5/00`)
    })
})

describe('mapImageCandidates', () => {
    // areas.json is the authority on which artwork the app wants, so it is tried
    // first even when the Map sheet's Id names a different one.
    it('puts the variant areas.json asks for first', () => {
        expect(mapImageCandidates('s1t2/01', '00')).toEqual([
            `${ASSET}/s1t2/00`,
            `${ASSET}/s1t2/01`,
        ])
    })

    // The regression this module exists for: Northern Thanalan's row says
    // variant 1, but only w1f5/00 exists. Without the fallback the image 404s,
    // loadZone throws before rendering, and the page clears every marker.
    it('falls back to the variant the sheet Id names', () => {
        expect(mapImageCandidates('w1f5/00', '01')).toEqual([
            `${ASSET}/w1f5/01`,
            `${ASSET}/w1f5/00`,
        ])
    })

    it('does not repeat a variant when the two agree', () => {
        expect(mapImageCandidates('s1f1/00', '00')).toEqual([`${ASSET}/s1f1/00`])
    })

    it('handles an Id with no variant segment', () => {
        expect(mapImageCandidates('s1f1', '00')).toEqual([`${ASSET}/s1f1/00`])
    })

    it('uses the sheet variant when the data has none', () => {
        expect(mapImageCandidates('s1f1/01', '')).toEqual([`${ASSET}/s1f1/01`])
    })

    it('returns nothing for an empty Id rather than a broken URL', () => {
        expect(mapImageCandidates('', '00')).toEqual([])
    })
})

describe('preloadFirstImage', () => {
    // jsdom builds an <img> but never fetches it, so neither handler would ever
    // fire and every await would hang. Stub Image with one that reports back on
    // the next tick according to which URLs are meant to exist.
    const tried: string[] = []

    function serve(loadable: string[]) {
        const ok = new Set(loadable)
        vi.stubGlobal(
            'Image',
            class {
                onload: (() => void) | null = null
                onerror: (() => void) | null = null
                set src(url: string) {
                    tried.push(url)
                    queueMicrotask(() => (ok.has(url) ? this.onload?.() : this.onerror?.()))
                }
            },
        )
    }

    afterEach(() => {
        tried.length = 0
        vi.unstubAllGlobals()
    })

    it('resolves the first candidate when it loads, without trying the rest', async () => {
        const urls = [`${ASSET}/s1f1/00`, `${ASSET}/s1f1/01`]
        serve(urls)
        await expect(preloadFirstImage(urls)).resolves.toBe(urls[0])
        expect(tried).toEqual([urls[0]])
    })

    it('skips a candidate that fails and resolves the next one', async () => {
        const urls = [`${ASSET}/w1f5/01`, `${ASSET}/w1f5/00`]
        serve([urls[1]])
        await expect(preloadFirstImage(urls)).resolves.toBe(urls[1])
        expect(tried).toEqual(urls)
    })

    it('rejects once every candidate has failed', async () => {
        serve([])
        await expect(preloadFirstImage([`${ASSET}/w1f5/01`])).rejects.toThrow('Map image failed to load')
    })

    it('rejects with a map-image error when the list is empty', async () => {
        await expect(preloadFirstImage([])).rejects.toThrow('Map image failed to load')
    })
})
