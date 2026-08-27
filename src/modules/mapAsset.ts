// Zone map artwork lives on xivapi as `/api/asset/map/<id>/<variant>`. Which
// variant to ask for is the awkward part, so both map surfaces — the Eorzea
// Overview page and the details pane — go through here.

const BASE_URL = 'https://v2.xivapi.com'

/** The asset URL for one map id + variant pair (`w1f5`, `00`). */
export function mapAssetUrl(idBase: string, variant: string): string {
    return `${BASE_URL}/api/asset/map/${idBase}/${variant}`
}

/**
 * Ordered image URLs to try for a zone, given the Map sheet's `Id` (`"w1f5/00"`)
 * and the variant `areas.json` asks for.
 *
 * The data's variant stays first: for several zones it deliberately differs from
 * the one the Id names — Limsa Lominsa Lower Decks asks for `00` where the sheet
 * says `01`, and both exist — so the data's pick is the intended artwork.
 *
 * It can also simply be wrong. Northern Thanalan asks for `w1f5/01`, which 404s;
 * the image then never loaded, `loadZone` threw before rendering anything, and
 * the page sat in its error state with every marker cleared and every filter
 * greyed out. The Id's own variant is the one the sheet guarantees, so it
 * follows as a fallback rather than being ignored.
 */
export function mapImageCandidates(rawId: string, dataVariant: string): string[] {
    const [idBase, sheetVariant] = String(rawId).split('/')
    if (!idBase) return []

    const variants: string[] = []
    for (const v of [dataVariant, sheetVariant]) {
        if (v && !variants.includes(v)) variants.push(v)
    }

    return variants.map((v) => mapAssetUrl(idBase, v))
}

/**
 * Resolves once the image has fully downloaded (rejects if it can't), so a
 * loading spinner reflects the real cost of switching maps.
 */
export function preloadImage(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
        const img = new Image()
        img.onload = () => resolve()
        img.onerror = () => reject(new Error('Map image failed to load'))
        img.src = url
    })
}

/** The first candidate that actually downloads. Rejects when none of them do. */
export async function preloadFirstImage(urls: string[]): Promise<string> {
    let lastErr: unknown
    for (const url of urls) {
        try {
            await preloadImage(url)
            return url
        } catch (err) {
            lastErr = err
        }
    }
    throw lastErr instanceof Error ? lastErr : new Error('Map image failed to load')
}
