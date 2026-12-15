<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Photo } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import { usePhotoCanvas } from '../composables/photoCanvas'
import PrivateImage from './PrivateImage.vue'
import PhotoViewer from './PhotoViewer.vue'
const props = defineProps<{ photos: Photo[]; session: ArchiveSession }>()
defineEmits<{ lock: [] }>()
const canvas = ref<HTMLElement | null>(null),
  section = ref<HTMLElement | null>(null)
const collection = usePhotoCanvas(canvas, props.photos.length)
const selected = ref<number | null>(null)
let origin: HTMLElement | null = null
const fullscreenAllowed = ref(false),
  full = ref(false)
function open(event: MouseEvent, index: number) {
  if ((event.currentTarget as HTMLElement).matches('.canvas-photo') && !collection.canOpen(event))
    return
  origin = event.currentTarget as HTMLElement
  selected.value = index
}
async function close() {
  selected.value = null
  await nextTick()
  origin?.focus({ preventScroll: true })
}
function fullscreenChange() {
  full.value = document.fullscreenElement === section.value
}
async function fullscreen() {
  try {
    if (full.value) await document.exitFullscreen()
    else await section.value?.requestFullscreen()
  } catch {
    fullscreenAllowed.value = false
  }
}
onMounted(() => {
  fullscreenAllowed.value = document.fullscreenEnabled
  document.addEventListener('fullscreenchange', fullscreenChange)
})
onBeforeUnmount(() => {
  document.removeEventListener('fullscreenchange', fullscreenChange)
  if (full.value) void document.exitFullscreen().catch(() => undefined)
})
</script>
<template>
  <section ref="section" class="photo-canvas-section" aria-label="foto-foto lainnya" lang="id">
    <h2>foto-foto<br /><em>lainnya.</em></h2>
    <p class="canvas-intro">geser sesukamu. ada banyak hal kecil di sini.</p>
    <div
      ref="canvas"
      class="photo-canvas"
      :class="{ 'is-moving': collection.active.value }"
      tabindex="0"
      role="group"
      aria-label="papan foto; gunakan panah untuk menjelajah, plus dan minus untuk zoom, nol untuk melihat semua"
      @pointerdown="collection.start"
      @pointermove="collection.move"
      @pointerup="collection.end"
      @pointercancel="collection.cancel"
      @lostpointercapture="collection.end"
      @keydown.self="collection.key($event)"
      @dragstart.prevent
    >
      <div class="canvas-world" :style="collection.worldStyle.value">
        <button
          v-for="(photo, index) in photos"
          :key="photo.id"
          class="canvas-photo"
          :class="{ 'is-lifted': collection.lifted.value === index }"
          type="button"
          :data-canvas-index="index"
          :data-photo-id="photo.id"
          :style="{
            transform: `translate(${collection.positions.value[index]!.x}px, ${collection.positions.value[index]!.y}px) rotate(${collection.positions.value[index]!.angle}deg)`,
          }"
          :aria-label="`lihat foto ${String(index + 1).padStart(2, '0')}: ${photo.alt}`"
          @click="open($event, index)"
          @keydown="collection.key($event, index)"
          @focus="collection.reveal(index)"
        >
          <PrivateImage :photo="photo" :session="session" :aspect-ratio="4 / 5" thumbnail />
          <span aria-hidden="true">{{ String(index + 1).padStart(2, '0') }}</span>
        </button>
      </div>
    </div>
    <div class="canvas-toolbar" aria-label="kontrol galeri">
      <button type="button" class="text-button" @click="open($event, 0)">lihat satu-satu</button>
      <div>
        <button type="button" aria-label="perkecil galeri" @click="collection.zoom(1 / 1.25)">
          −</button
        ><output aria-label="perbesaran galeri"
          >{{ Math.round(collection.view.value.scale * 100) }}%</output
        ><button type="button" aria-label="perbesar galeri" @click="collection.zoom(1.25)">
          +
        </button>
      </div>
      <button type="button" @click="collection.fit">lihat semua</button
      ><button type="button" aria-label="atur ulang foto" @click="collection.reset">↺</button
      ><button
        v-if="fullscreenAllowed"
        type="button"
        :aria-label="full ? 'keluar layar penuh' : 'layar penuh'"
        @click="fullscreen"
      >
        ⛶
      </button>
    </div>
    <p class="object-hint">
      ketuk foto untuk melihat lebih dekat.
      <span class="sr-only">foto juga bisa dipindahkan dengan tombol panah saat dipilih.</span>
    </p>
    <PhotoViewer
      v-if="selected !== null"
      :initial="selected"
      :photos="photos"
      :session="session"
      @close="close"
      @lock="$emit('lock')"
    />
  </section>
</template>
