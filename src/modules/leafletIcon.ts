import L from 'leaflet'
import { iconUrl } from './localIcons.ts'

// Kept out of localIcons.ts on purpose: that module is imported by every row
// component, and pulling Leaflet in behind it would drag the map library into
// chunks that never render a map.

/**
 * Builds a Leaflet icon from a bundled icon name. When the artwork isn't in
 * src/assets/icons yet, falls back to a plain dot (`.localIcon_fallbackDot` in
 * style.scss) so the marker stays visible, clickable and tooltipped instead of
 * rendering as a broken image.
 */
export function markerIcon(name: string, size: number, className: string): L.Icon | L.DivIcon {
    const url = iconUrl(name)

    if (url) {
        return L.icon({
            iconUrl: url,
            iconSize: [size, size],
            iconAnchor: [size / 2, size / 2],
            className,
        })
    }

    return L.divIcon({
        html: '<span class="localIcon_fallbackDot"></span>',
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
        className: `${className} localIcon_fallback`,
    })
}
