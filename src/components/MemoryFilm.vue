<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Memory, Photo } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import { useFilmRoll } from '../composables/filmRoll'
import PrivateImage from './PrivateImage.vue'
import PhotoPlaceholder from './PhotoPlaceholder.vue'

const props = defineProps<{
  memories: Memory[]
  photos: Photo[]
  session: ArchiveSession
  language?: string
  draftAlbum?: boolean
}>()
const stage = ref<HTMLElement | null>(null)
const roll = useFilmRoll(
  stage,
  computed(() => props.memories.length),
)
const frames = computed(() =>
  props.memories.map((memory) => ({
    memory,
    photo: props.photos.find((photo) => photo.id === memory.photoId),
  })),
)
const negative = ref<string | null>(null)
const preview = ref<number | null>(null)
const current = computed(() =>
  roll.frame.value > 0 ? frames.value[preview.value ?? roll.frame.value - 1] : undefined,
)
function focusFrame(index: number) {
  roll.focusFrame(index)
  preview.value = index < 0 ? null : index
}
function keydown(event: KeyboardEvent) {
  roll.keydown(event)
  preview.value = null
}
function activate(event: MouseEvent, index: number) {
  if (!roll.acceptsClick(event)) return
  const id = props.memories[index]!.id
  negative.value = negative.value === id ? null : id
  preview.value = index
}
</script>

<template>
  <div v-if="memories.length" class="film-roll">
    <div class="film-label">
      <span>ON A LITTLE FILM</span>
      <span>{{ String(memories.length).padStart(2, '0') }} FRAMES</span>
    </div>
    <div
      ref="stage"
      class="film-stage"
      :class="{ 'is-pulling': roll.pulling.value, 'is-motionless': roll.motionless.value }"
      :style="roll.style.value"
      :data-frame="roll.frame.value"
      role="region"
      aria-label="Film photographs"
      aria-describedby="film-hint"
      tabindex="0"
      @pointerdown="roll.start"
      @pointermove="roll.move"
      @pointerup="roll.end"
      @pointercancel="roll.cancel"
      @lostpointercapture="roll.lostCapture"
      @keydown="keydown"
      @dragstart.prevent
    >
      <div class="film-window">
        <div class="film-strip">
          <div class="film-frames">
            <figure
              v-for="({ memory, photo }, index) in frames"
              :key="memory.id"
              class="film-frame"
              :lang="language"
              :class="{ 'is-negative': negative === memory.id }"
              @pointerenter="preview = index"
              @pointerleave="preview = null"
            >
              <div class="film-exposure">
                <PrivateImage v-if="photo" :photo="photo" :session="session" thumbnail />
                <PhotoPlaceholder v-else-if="draftAlbum" kind="detail" :language="language" />
                <span v-else class="film-text-frame">{{ memory.title }}</span>
                <span v-if="photo || draftAlbum" class="film-photo-caption">{{
                  memory.title
                }}</span>
                <button
                  class="film-frame-trigger"
                  type="button"
                  :aria-label="`Show negative of ${memory.title}`"
                  :aria-pressed="negative === memory.id"
                  :aria-describedby="`film-description-${memory.id}`"
                  @focus="focusFrame(index)"
                  @blur="preview = null"
                  @click="activate($event, index)"
                ></button>
              </div>
              <figcaption>
                <span class="film-number">{{ String(index + 1).padStart(2, '0') }} ◇</span>
                <span :id="`film-description-${memory.id}`" class="sr-only"
                  >{{ memory.dateLabel }} {{ memory.caption }} {{ photo?.alt }}</span
                >
              </figcaption>
            </figure>
          </div>
          <button
            class="film-leader"
            type="button"
            aria-label="Pull film out of the canister"
            @click="roll.advance"
            @focus="focusFrame(-1)"
          >
            <span aria-hidden="true">PULL <span class="film-pull-arrow">→</span></span>
          </button>
        </div>
      </div>
      <div class="film-canister" aria-hidden="true">
        <div class="film-canister-label">
          <span class="film-brand">Little moments</span>
          <span class="film-stock">KEEPING THE ORDINARY</span>
          <span class="film-exposures">{{ String(memories.length).padStart(2, '0') }} EXP.</span>
        </div>
      </div>
    </div>
    <p
      id="film-hint"
      class="object-hint film-hint"
      :lang="draftAlbum && language === 'id' ? 'id' : 'en'"
    >
      <template v-if="draftAlbum && language === 'id'">
        Ruang untuk foto detail dari cerita yang sama. Tarik ke kanan untuk membuka, ke kiri untuk
        menggulung. Sorot atau ketuk bingkai untuk melihat efek negatif.
        <span class="sr-only"
          >Gunakan panah kiri dan kanan untuk menjelajah, Home untuk menggulung, dan End untuk
          bingkai terakhir.</span
        >
      </template>
      <template v-else>
        <template v-if="draftAlbum">Room for detail photographs from the same stories. </template>
        Pull right to unroll, left to rewind. Hover or tap a photograph for its negative.
        <span class="sr-only"
          >Use Left and Right arrow keys to browse, Home to rewind, and End for the last
          frame.</span
        >
      </template>
    </p>
    <div class="film-caption" :lang="language" aria-live="polite" aria-atomic="true">
      <template v-if="current">
        <h3>{{ current.memory.title }}</h3>
        <p v-if="current.memory.dateLabel" class="story-date">{{ current.memory.dateLabel }}</p>
        <p v-for="(paragraph, index) in current.memory.caption.split(/\n\s*\n/)" :key="index">
          {{ paragraph }}
        </p>
      </template>
      <p v-else-if="draftAlbum && language === 'id'">
        Tarik film untuk membaca cerita di balik setiap bingkai.
      </p>
      <p v-else lang="en">A few photographs, waiting to be unrolled.</p>
    </div>
  </div>
</template>
