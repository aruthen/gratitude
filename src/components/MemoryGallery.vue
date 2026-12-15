<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import type { ArchiveContent } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import MemoryFilm from './MemoryFilm.vue'
import PhotoDeck from './PhotoDeck.vue'
const props = defineProps<{ archive: ArchiveContent; session: ArchiveSession }>()
const gallery = ref<HTMLElement | null>(null)
const memories = computed(() =>
  props.archive.memories.filter((memory) => memory.collection !== 'film'),
)
const film = computed(() => props.archive.memories.filter((memory) => memory.collection === 'film'))
const draftAlbum = computed(
  () =>
    !props.archive.memories.some(
      (memory) =>
        memory.photoId && props.archive.photos.some((photo) => photo.id === memory.photoId),
    ) &&
    !!memories.value.length &&
    !film.value.length,
)
const selected = ref(0)
const current = computed(() => memories.value[selected.value])
const photo = computed(() =>
  props.archive.photos.find((photo) => photo.id === current.value?.photoId),
)
const direction = ref<'left' | 'right'>('left')
const previews = computed(() =>
  Array.from({ length: Math.min(2, memories.value.length - 1) }, (_, offset) => {
    const index = (selected.value + offset + 1) % memories.value.length
    return {
      index,
      photo: props.archive.photos.find((photo) => photo.id === memories.value[index]?.photoId),
    }
  }),
)
function select(index: number, side?: 'left' | 'right') {
  const hadPhoto = !!photo.value
  const triggerFocused = !!gallery.value?.querySelector('.deck-trigger:focus')
  const next = Math.max(0, Math.min(memories.value.length - 1, index))
  direction.value = side ?? (next > selected.value ? 'left' : 'right')
  selected.value = next
  if (triggerFocused && hadPhoto !== !!photo.value)
    void nextTick(() => {
      gallery.value
        ?.querySelector<HTMLButtonElement>(
          '.polaroid-face .deck-trigger, .memory-caption .deck-trigger',
        )
        ?.focus({ preventScroll: true })
    })
}
function move(step: number) {
  select(selected.value + step)
}
function advance(side: 'left' | 'right') {
  select((selected.value + 1) % memories.value.length, side)
}
</script>
<template>
  <div
    v-if="current || film.length"
    ref="gallery"
    class="memory-gallery"
    :class="{ 'text-only-memory': !photo && !draftAlbum }"
    role="group"
    aria-label="Memory gallery"
    :aria-describedby="photo || draftAlbum ? 'deck-hint' : undefined"
    :tabindex="current ? 0 : undefined"
    @keydown.left.self.prevent="move(-1)"
    @keydown.right.self.prevent="move(1)"
  >
    <PhotoDeck
      v-if="(photo || draftAlbum) && current"
      :photo="photo"
      :title="current.title"
      :date-label="current.dateLabel"
      :language="archive.language"
      :draft-album="draftAlbum"
      :selected="selected"
      :count="memories.length"
      :previews="previews"
      :side="direction"
      :session="session"
      @advance="advance"
    />
    <div v-if="current" class="memory-caption" :lang="archive.language">
      <h3>{{ current.title }}</h3>
      <p v-if="current.dateLabel" class="story-date">{{ current.dateLabel }}</p>
      <div class="memory-prose">
        <p v-for="(paragraph, index) in current.caption.split(/\n\s*\n/)" :key="index">
          {{ paragraph }}
        </p>
      </div>
      <span class="sr-only" role="status" aria-live="polite"
        >{{ selected + 1 }} of {{ memories.length }}</span
      >
      <button
        v-if="!photo && !draftAlbum && memories.length > 1"
        class="deck-trigger"
        type="button"
        aria-label="Next memory note"
        @click="advance('left')"
      ></button>
      <p v-if="!photo && !draftAlbum && memories.length > 1" class="object-hint" lang="en">
        Tap this note for the next memory.
      </p>
    </div>
    <MemoryFilm
      :memories="draftAlbum ? memories : film"
      :draft-album="draftAlbum"
      :photos="archive.photos"
      :session="session"
      :language="archive.language"
    />
  </div>
  <p v-else class="empty-state">
    This part of the archive is waiting for its photographs and little moments.
  </p>
</template>
