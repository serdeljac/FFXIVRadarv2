import { describe, expect, it, vi } from 'vitest'
import { hasIcon, iconNames, iconUrl } from './localIcons'

// Icons currently committed to src/assets/icons. The suite is written so adding
// artwork never breaks it: only the "at least these exist" direction is
// asserted. `aetheryte` is named because it went missing once — see
// leafletIcon.test.ts for the map-marker coverage that would have caught it.
const PRESENT = ['coffee', 'sightseeing', 'aetheryte']

describe('iconUrl', () => {
    it('resolves every committed icon to a bundled URL', () => {
        for (const name of PRESENT) {
            expect(iconUrl(name), name).toBeTypeOf('string')
            expect(iconUrl(name), name).toContain(name)
        }
    })

    it('matches names case-insensitively', () => {
        expect(iconUrl('Coffee')).toBe(iconUrl('coffee'))
        expect(iconUrl('SIGHTSEEING')).toBe(iconUrl('sightseeing'))
    })

    it('returns undefined for artwork that has not been added yet', () => {
        // Vue drops an undefined binding, so the img renders no src at all
        // rather than a broken image.
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        expect(iconUrl('no_such_icon_yet')).toBeUndefined()
        warn.mockRestore()
    })

    it('returns undefined for an empty or missing name', () => {
        expect(iconUrl('')).toBeUndefined()
        expect(iconUrl(undefined)).toBeUndefined()
        expect(iconUrl(null)).toBeUndefined()
    })

    it('warns once per missing name in dev', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        iconUrl('missing_warn_once')
        iconUrl('missing_warn_once')
        expect(warn.mock.calls.length).toBe(import.meta.env.DEV ? 1 : 0)
        warn.mockRestore()
    })
})

describe('hasIcon', () => {
    it('reports committed icons without warning about misses', () => {
        const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
        for (const name of PRESENT) expect(hasIcon(name)).toBe(true)
        expect(hasIcon('no_such_icon_yet')).toBe(false)
        expect(hasIcon('')).toBe(false)
        expect(warn).not.toHaveBeenCalled()
        warn.mockRestore()
    })
})

describe('iconNames', () => {
    it('lists the bundled icons, sorted and extension-free', () => {
        const names = iconNames()
        expect(names).toEqual([...names].sort())
        for (const name of names) expect(name).not.toContain('.')
        for (const name of PRESENT) expect(names).toContain(name)
    })
})
