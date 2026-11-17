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
const dragX = ref(0)
const dragging = ref(false)
let pointer: { id: number; x: number; y: number } | null = null
let touch: { x: number; y: number } | null = null
function move(step: number) {
  selected.value = Math.max(0, Math.min(props.archive.memories.length - 1, selected.value + step))
  dragX.value = 0
}
function finish(dx: number, dy: number) {
  if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) move(dx < 0 ? 1 : -1)
  dragX.value = 0
  dragging.value = false
}
function pointerStart(event: PointerEvent) {
  if (
    event.pointerType !== 'mouse' ||
    event.button !== 0 ||
    (event.target as HTMLElement).closest('button')
  )
    return
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY }
  dragging.value = true
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)
}
function pointerMove(event: PointerEvent) {
  if (!pointer || pointer.id !== event.pointerId) return
  dragX.value = Math.max(-100, Math.min(100, event.clientX - pointer.x))
}
function pointerEnd(event: PointerEvent) {
  if (!pointer || pointer.id !== event.pointerId) return
  finish(event.clientX - pointer.x, event.clientY - pointer.y)
  pointer = null
}
function cancelPointer(event: PointerEvent) {
  // Touch browsers release implicit pointer capture before dispatching touchend.
  if (pointer?.id !== event.pointerId) return
  pointer = null
  dragging.value = false
  dragX.value = 0
}
function cancel() {
  pointer = null
  touch = null
  dragging.value = false
  dragX.value = 0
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
  finish(dx, dy)
  touch = null
}
</script>
<template>
  <div
    v-if="current"
    class="memory-gallery"
    :class="{ 'text-only-memory': !photo }"
    role="group"
    aria-label="Memory gallery"
    :aria-describedby="photo ? 'deck-hint' : undefined"
    tabindex="0"
    @keydown.left.self.prevent="move(-1)"
    @keydown.right.self.prevent="move(1)"
  >
    <div v-if="photo" class="photo-stage">
      <div
        class="polaroid"
        :class="{ 'is-dragging': dragging, 'has-deck': archive.memories.length > 1 }"
        :style="{ '--drag-x': `${dragX}px`, '--drag-angle': `${dragX / 20}deg` }"
        @pointerdown="pointerStart"
        @pointermove="pointerMove"
        @pointerup="pointerEnd"
        @pointercancel="cancelPointer"
        @lostpointercapture="cancelPointer"
        @touchstart.passive="start"
        @touchend.passive="end"
        @touchcancel="cancel"
        @dragstart.prevent
      >
        <div :key="current.id" class="polaroid-face">
          <PrivateImage :photo="photo" :session="session" /><span class="photo-number"
            >{{ String(selected + 1).padStart(2, '0') }} <span aria-hidden="true">/</span> a little
            moment</span
          >
        </div>
      </div>
      <p id="deck-hint" class="object-hint">
        A few moments worth keeping.<br /><span
          >Drag sideways, use the arrows, or choose a frame.</span
        >
      </p>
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
    <div class="film-roll">
      <div class="film-label">
        <span>THE LITTLE MOMENTS</span
        ><span>{{ String(archive.memories.length).padStart(2, '0') }} FRAMES</span>
      </div>
      <div class="film-strip" role="group" aria-label="Choose a memory">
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
  </div>
  <p v-else class="empty-state">
    This part of the archive is waiting for its photographs and little moments.
  </p>
</template>
