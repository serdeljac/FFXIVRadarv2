import { afterEach, describe, expect, it, vi } from 'vitest'
import { mount, RouterLinkStub } from '@vue/test-utils'
import Error404 from './Error404.vue'
import mainSource from '../main.ts?raw'

// main.ts mounts the app on import, so its routes are read from the source instead.
const routePaths = [...mainSource.matchAll(/path: "([^"]+)"/g)].map(match => match[1])

afterEach(() => vi.restoreAllMocks())

describe('Error404', () => {
    it('only links to pages that exist', () => {
        // jsdom has no canvas. The page skips its star field when there is no context.
        vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)

        const page = mount(Error404, { global: { stubs: { RouterLink: RouterLinkStub } } })
        const links = page.findAllComponents(RouterLinkStub).map(link => link.props('to'))

        expect(routePaths).toContain('/timedMiningBotany')
        expect(links).toHaveLength(2)
        for (const link of links) expect(routePaths).toContain(link)
    })
})
