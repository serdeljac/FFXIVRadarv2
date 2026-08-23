// Icons ship with the bundle instead of being fetched from S3. Every file in
// src/assets/icons is resolved to its built URL at compile time, so looking one
// up is a Map hit — no network round trip, no Cache Storage bookkeeping, and no
// blob URLs to leak.
//
// The set is deliberately allowed to be incomplete: names come from the JSON
// data (job_sub, emote, quest type, …) and artwork is still being added, so a
// miss returns undefined and every caller degrades to "no icon" rather than a
// broken image.
const modules = import.meta.glob('../assets/icons/*.{webp,png,jpg,jpeg,svg,gif}', {
    eager: true,
    query: '?url',
    import: 'default',
}) as Record<string, string>

const byName = new Map<string, string>()

for (const [path, url] of Object.entries(modules)) {
    byName.set(fileStem(path), url)
}

// Second pass so a real file always wins over another file's lower-cased alias:
// data values don't reliably match the artwork's casing (`SS` vs `ss`), but an
// exact filename match must never be shadowed.
for (const [path, url] of Object.entries(modules)) {
    const lower = fileStem(path).toLowerCase()
    if (!byName.has(lower)) byName.set(lower, url)
}

function fileStem(path: string): string {
    const file = path.slice(path.lastIndexOf('/') + 1)
    const dot = file.lastIndexOf('.')
    return dot === -1 ? file : file.slice(0, dot)
}

const warned = new Set<string>()

/**
 * Resolves a bundled icon URL by filename stem (`'coffee'` → the built URL for
 * src/assets/icons/coffee.webp). Returns undefined when no such icon exists yet,
 * which Vue drops from an attribute binding instead of rendering an empty src.
 */
export function iconUrl(name?: string | null): string | undefined {
    if (!name) return undefined

    const url = byName.get(name) ?? byName.get(name.toLowerCase())
    if (!url && import.meta.env.DEV && !warned.has(name)) {
        warned.add(name)
        console.warn(`[icons] no local icon for "${name}" — expected src/assets/icons/${name}.webp`)
    }
    return url
}

/** True when artwork for this name is bundled. Silent — no missing-icon warning. */
export function hasIcon(name?: string | null): boolean {
    if (!name) return false
    return byName.has(name) || byName.has(name.toLowerCase())
}

/** Every bundled icon name, sorted — used by tests and for auditing gaps. */
export function iconNames(): string[] {
    return Object.keys(modules).map(fileStem).sort()
}
