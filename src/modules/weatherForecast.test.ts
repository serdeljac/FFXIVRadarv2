import { describe, expect, it } from 'vitest'
import { getWeatherForecast, getWeatherHistory, resolveWeather, zoneWeatherCode } from './weatherForecast'
import areas from '../assets/json/areas.json'

const ENDWALKER_AND_DAWNTRAIL_ZONES = [
    'Old Sharlayan', 'Radz-at-Han', 'Labyrinthos', 'Thavnair',
    'Garlemald', 'Mare Lamentorum', 'Elpis', 'Ultima Thule',
    'Tuliyollal', 'Solution Nine', 'Urqopacha', "Kozama'uka",
    "Yak T'el", 'Shaaloani', 'Heritage Found', 'Living Memory',
]

describe('zoneWeatherCode', () => {
    it('prefers an explicit mapcode', () => {
        expect(zoneWeatherCode({ zone: 'Central Thanalan', mapcode: 'centralThanalan' })).toBe('centralThanalan')
    })

    it('falls back to the zone name when the stored mapcode is not a real code', () => {
        // areas.json is hand-maintained: it shipped "radzatHan" for Radz-at-Han,
        // which no weather source knows. Trusting it blindly cost the zone its
        // weather entirely, so an unrecognised mapcode has to lose to the zone name.
        expect(zoneWeatherCode({ zone: 'Radz-at-Han', mapcode: 'radzatHan' })).toBe('radzAtHan')
        expect(zoneWeatherCode({ zone: 'Thavnair', mapcode: 'not-a-zone' })).toBe('thavnair')
    })

    it('derives the code from the zone name when the mapcode is blank', () => {
        // Sub-area rows (fishing holes, gathering points) carry mapcode: "".
        expect(zoneWeatherCode({ zone: 'Thavnair', mapcode: '' })).toBe('thavnair')
        expect(zoneWeatherCode({ zone: 'Radz-at-Han', mapcode: '' })).toBe('radzAtHan')
        expect(zoneWeatherCode({ zone: 'Old Sharlayan', mapcode: '' })).toBe('oldSharlayan')
        expect(zoneWeatherCode({ zone: "Kozama'uka", mapcode: '' })).toBe('kozamauka')
        expect(zoneWeatherCode({ zone: "Yak T'el", mapcode: '' })).toBe('yakTel')
        expect(zoneWeatherCode({ zone: 'Mare Lamentorum' })).toBe('mareLamentorum')
    })

    it('returns an empty string when there is nothing to derive from', () => {
        // Fishing holes missing from areas.json keep `area` as the raw name string.
        expect(zoneWeatherCode('Blustery Cloudtop')).toBe('')
        expect(zoneWeatherCode(undefined)).toBe('')
        expect(zoneWeatherCode(null)).toBe('')
        expect(zoneWeatherCode({ zone: '', mapcode: '' })).toBe('')
    })
})

describe('resolveWeather', () => {
    it('resolves every Endwalker and Dawntrail zone', () => {
        // These are the zones the eorzea-weather library predates; before the rate
        // tables covered them their nodes could never match a weather condition.
        for (const zone of ENDWALKER_AND_DAWNTRAIL_ZONES) {
            const code = zoneWeatherCode({ zone })
            expect(resolveWeather(code, new Date()), zone).not.toBeNull()
        }
    })

    it('resolves every zone in areas.json except The Gold Saucer', () => {
        const unresolved = new Set<string>()
        for (const area of areas as any[]) {
            if (!area.zone) continue
            const code = zoneWeatherCode(area)
            if (!code || resolveWeather(code, new Date()) === null) unresolved.add(area.zone)
        }
        // The Gold Saucer has no weather of its own and the pages exclude it.
        expect([...unresolved]).toEqual(['The Gold Saucer'])
    })

    it('still answers from the library for pre-Endwalker zones', () => {
        expect(resolveWeather('centralThanalan', new Date())).not.toBeNull()
        expect(resolveWeather('theRubySea', new Date())).not.toBeNull()
    })
})

// Weather rerolls every 8 Eorzea hours, which is 23m 20s of real time.
const WEATHER_WINDOW_MS = 1_400_000
const midWindow = (index: number) => new Date(index * WEATHER_WINDOW_MS + WEATHER_WINDOW_MS / 2)
const firstWindow = Math.floor(Date.UTC(2026, 0, 1) / WEATHER_WINDOW_MS)
const names = (forecast: ReturnType<typeof getWeatherForecast>) =>
    [forecast.previous, forecast.current, forecast.next1, forecast.next2].map(slot => slot.name)

describe('getWeatherForecast', () => {
    // One zone the library covers and one from the rate tables.
    it.each(['centralThanalan', 'garlemald'])('shows the weather windows around now for %s', code => {
        for (let i = firstWindow; i < firstWindow + 200; i++) {
            const expected = [-1, 0, 1, 2].map(step => resolveWeather(code, midWindow(i + step)))
            expect(names(getWeatherForecast(code, midWindow(i)))).toEqual(expected)
        }
    })

    it('gives the same forecast from the first to the last moment of a window', () => {
        for (let i = firstWindow; i < firstWindow + 50; i++) {
            const start = getWeatherForecast('garlemald', new Date(i * WEATHER_WINDOW_MS))
            const end = getWeatherForecast('garlemald', new Date((i + 1) * WEATHER_WINDOW_MS - 1))
            expect(names(end)).toEqual(names(start))
        }
    })

    it('moves the made-up cycle one step per window for a zone with no weather', () => {
        for (let i = firstWindow; i < firstWindow + 50; i++) {
            const [, , next1, next2] = names(getWeatherForecast('notAZone', midWindow(i)))
            const [previous, current, following] = names(getWeatherForecast('notAZone', midWindow(i + 1)))
            expect([next1, next2]).toEqual([current, following])
            expect(previous).toBe(names(getWeatherForecast('notAZone', midWindow(i)))[1])
        }
    })
})

describe('getWeatherHistory', () => {
    it('lists one entry per window, oldest first', () => {
        const history = getWeatherHistory('garlemald', 24, midWindow(firstWindow))
        const expected = [-3, -2, -1, 0].map(step => resolveWeather('garlemald', midWindow(firstWindow + step)))
        expect(history.map(entry => entry.name)).toEqual(expected)
    })
})
