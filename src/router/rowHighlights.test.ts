import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { flushPromises, mount, shallowMount } from '@vue/test-utils'
import type { VueWrapper } from '@vue/test-utils'
import EorzeaOverview from './1_EorzeaOverview.vue'
import TimedMiningBotany from './2_TimedMiningBotany.vue'
import { registerNodeTimeSources, useNow } from '../hooks/hooks.ts'
import { resolveWeather, zoneWeatherCode } from '../modules/weatherForecast'
import timerJson from '../assets/json/data_timer.json'
import areasJson from '../assets/json/areas.json'

// jsdom never loads images, so the Overview's map artwork is reported as loaded.
vi.mock('../modules/mapAsset.ts', async importOriginal => ({
    ...(await importOriginal<typeof import('../modules/mapAsset.ts')>()),
    preloadFirstImage: async (urls: string[]) => urls[0],
}))

const ET_MINUTE_MS = 175_000 / 60
const ET_DAY_MS = 1440 * ET_MINUTE_MS
const firstDay = Math.ceil(Date.UTC(2026, 0, 1) / ET_DAY_MS) * ET_DAY_MS
// The middle of an ET minute, so rounding never lands on its edge.
const atEorzeaTime = (hour: number) => firstDay + (hour * 60 + 0.5) * ET_MINUTE_MS

// 18:00 to 05:00 ET, so it is open on both sides of midnight.
const WRAPPING_TIMER = 'timer36'
const ZONE = 'Middle La Noscea'
const area = (areasJson as any[]).find(o => o.zone === ZONE)
const weatherCode = zoneWeatherCode(area)

const cases: Array<[string, number, boolean]> = [
    ['before it opens', 12, false],
    ['at the minute it opens', 18, true],
    ['before midnight', 20, true],
    ['after midnight', 1, true],
    ['once it has closed', 5, false],
]

// The tracking bar keeps the shared clock running in the app, so a page's first
// render already has the right time. This stands in for it.
const ClockSubscriber = { setup: () => (useNow(), () => null) }

let clock: VueWrapper | undefined
let page: VueWrapper | undefined

function freezeAt(hour: number): number {
    const now = atEorzeaTime(hour)
    vi.useFakeTimers({ now, toFake: ['Date', 'setInterval', 'clearInterval'] })
    clock = mount(ClockSubscriber)
    return now
}

function sharedProps(now: number) {
    const weatherList = { [weatherCode]: resolveWeather(weatherCode, new Date(now)) }
    registerNodeTimeSources(timerJson as any[], weatherList)
    return { timerList: timerJson as any[], weatherList, windowWidth: 'desktop-large', eorzeaClock: {} }
}

beforeEach(() => {
    // The Overview looks its map up on xivapi before it lists anything.
    const mapSearch = { results: [{ fields: { Id: 's1f1/00' } }] }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => mapSearch }))
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
})

afterEach(() => {
    page?.unmount()
    clock?.unmount()
    page = clock = undefined
    vi.useRealTimers()
    vi.unstubAllGlobals()
})

describe('row highlights for a timer that crosses midnight', () => {
    it.each(cases)('Mining and Botany: %s', (_, hour, expected) => {
        const now = freezeAt(hour)
        const node = { ID: `miner-${hour}`, name: 'Ore', job: 'miner', job_sub: 'mining', time: WRAPPING_TIMER, area }
        page = shallowMount(TimedMiningBotany, {
            props: { ...sharedProps(now), ffxivData: { miner: [node], botany: [], expansion: [] } },
        })

        expect(page.find('.rdrTable_body .rdrTable_row').classes('nodeIsActive')).toBe(expected)
    })

    it.each(cases)('Eorzea Overview: %s', async (_, hour, expected) => {
        const now = freezeAt(hour)
        const vista = {
            ID: `vista-${hour}`, name: 'Vista', job: 'sightseeing', job_sub: 'sightseeing', zone: ZONE, area,
            node_code: 'vista', transx: 400, transy: 400, time: WRAPPING_TIMER, weather1: resolveWeather(weatherCode, new Date(now)), weather2: false,
        }
        page = shallowMount(EorzeaOverview, {
            attachTo: document.body,
            props: { ...sharedProps(now), ffxivData: { areas: [area], sightseeing: [vista] } },
        })
        await flushPromises()
        await page.find('input[value="sightseeing"]').trigger('change')

        const row = page.find('.rdrTable--sightseeing .rdrTable_body .rdrTable_row')
        expect(row.attributes('data-rowactive')).toBe(expected ? 'true' : undefined)
    })
})
