<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import type { Photo } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import PrivateImage from './PrivateImage.vue'
const props = defineProps<{ photos: Photo[]; initial: number; session: ArchiveSession }>()
const emit = defineEmits<{ close: []; lock: [] }>()
const dialog = ref<HTMLDialogElement | null>(null),
  selected = ref(props.initial)
const current = computed(() => props.photos[selected.value]!)
function move(step: number) {
  selected.value = (selected.value + step + props.photos.length) % props.photos.length
}
onMounted(() => dialog.value?.showModal())
onBeforeUnmount(() => dialog.value?.close())
</script>
<template>
  <dialog
    ref="dialog"
    class="photo-viewer"
    aria-labelledby="photo-viewer-title"
    lang="id"
    @cancel.prevent="emit('close')"
    @click.self="emit('close')"
    @keydown.left.prevent="move(-1)"
    @keydown.right.prevent="move(1)"
  >
    <header>
      <h2 id="photo-viewer-title">foto yang tersimpan</h2>
      <button type="button" aria-label="tutup foto" @click="emit('close')">×</button>
    </header>
    <PrivateImage
      :key="current.id"
      class="photo-viewer-image"
      :photo="current"
      :session="session"
    />
    <nav aria-label="pilih foto">
      <button type="button" aria-label="foto sebelumnya" @click="move(-1)">←</button
      ><span role="status">{{ selected + 1 }} / {{ photos.length }}</span
      ><button type="button" aria-label="foto berikutnya" @click="move(1)">→</button>
    </nav>
    <button class="text-button" type="button" @click="emit('lock')">tutup tempat ini</button>
  </dialog>
</template>
