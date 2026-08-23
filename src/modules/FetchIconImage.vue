<template>
    <img :src="src" :alt="alt" class="ffxiv_icon iconSize" loading="lazy"/>
</template>

<script lang="ts" setup>
import { computed } from 'vue'
import { iconUrl } from './localIcons.ts'

const props = withDefaults(defineProps<{
    name?: string
    alt?: string
}>(), { alt: '' })

// Icons are bundled from src/assets/icons, so the URL is known synchronously —
// no fetch, no Cache Storage, and no generated element id to write src into.
// Artwork that doesn't exist yet resolves to undefined, which Vue omits from the
// binding entirely: the img keeps its `iconSize` box (so table rows don't shift)
// but renders nothing rather than a broken-image glyph.
const src = computed(() => iconUrl(props.name))
</script>
