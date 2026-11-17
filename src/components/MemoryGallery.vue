<script setup lang="ts">
import { computed, ref } from 'vue'
import type { ArchiveContent } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import PrivateImage from './PrivateImage.vue'
const props = defineProps<{ archive: ArchiveContent; session: ArchiveSession }>()
const selected = ref(0)
const current = computed(() => props.archive.memories[selected.value])
const photo = computed(() =>
  props.archive.photos.find((photo) => photo.id === current.value?.photoId),
)
let touch: { x: number; y: number } | null = null
function move(step: number) {
  selected.value = Math.max(0, Math.min(props.archive.memories.length - 1, selected.value + step))
}
function start(event: TouchEvent) {
  const point = event.touches[0]
  touch = point ? { x: point.clientX, y: point.clientY } : null
}
function end(event: TouchEvent) {
  const point = event.changedTouches[0]
  if (!touch || !point) return
  const dx = point.clientX - touch.x,
    dy = point.clientY - touch.y
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1)
  touch = null
}
</script>
<template>
  <div v-if="current" class="memory-gallery" :class="{ 'text-only-memory': !photo }">
    <div v-if="photo" class="polaroid" @touchstart.passive="start" @touchend.passive="end">
      <PrivateImage :photo="photo" :session="session" /><span class="photo-number"
        >{{ String(selected + 1).padStart(2, '0') }} <span aria-hidden="true">/</span> a little
        moment</span
      >
    </div>
    <div class="memory-caption">
      <p class="eyebrow">THE ORDINARY, REMEMBERED</p>
      <h3>{{ current.title }}</h3>
      <p>{{ current.caption }}</p>
      <div class="gallery-controls">
        <button
          class="arrow-button"
          type="button"
          :disabled="selected === 0"
          aria-label="Previous memory"
          @click="move(-1)"
        >
          ←</button
        ><span role="status" aria-live="polite"
          >{{ selected + 1 }} of {{ archive.memories.length }}</span
        ><button
          class="arrow-button"
          type="button"
          :disabled="selected === archive.memories.length - 1"
          aria-label="Next memory"
          @click="move(1)"
        >
          →
        </button>
      </div>
    </div>
    <div class="film-strip" aria-label="Choose a memory">
      <button
        v-for="(memory, index) in archive.memories"
        :key="memory.id"
        type="button"
        :class="{ 'is-selected': selected === index }"
        :aria-label="`View memory ${index + 1}: ${memory.title}`"
        :aria-pressed="selected === index"
        @click="selected = index"
      >
        <PrivateImage
          v-if="archive.photos.find((photo) => photo.id === memory.photoId)"
          :photo="archive.photos.find((photo) => photo.id === memory.photoId)!"
          :session="session"
          thumbnail
        /><span v-else class="thumbnail-empty">{{ String(index + 1).padStart(2, '0') }}</span
        ><span class="film-number">{{ String(index + 1).padStart(2, '0') }}</span>
      </button>
    </div>
  </div>
  <p v-else class="empty-state">
    This part of the archive is waiting for its photographs and little moments.
  </p>
</template>
