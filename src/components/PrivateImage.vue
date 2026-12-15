<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { Photo } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
const props = defineProps<{
  photo: Photo
  session: ArchiveSession
  thumbnail?: boolean
  retainWhenHidden?: boolean
  aspectRatio?: number
  suppressRetry?: boolean
}>()
const root = ref<HTMLElement | null>(null)
const url = ref('')
const failed = ref(false)
const visible = ref(false)
let generation = 0
let observer: IntersectionObserver | undefined
function clear() {
  generation++
  if (url.value) props.session.release(url.value)
  url.value = ''
}
async function load() {
  clear()
  const request = generation
  failed.value = false
  if (!visible.value) return
  try {
    const next = await props.session.media(
      props.thumbnail ? props.photo.thumbnailFile : props.photo.file,
      props.photo.mime,
    )
    if (request !== generation) {
      props.session.release(next)
      return
    }
    url.value = next
  } catch {
    if (request === generation) failed.value = true
  }
}
watch([() => props.photo.id, () => props.thumbnail, visible], () => {
  void load()
})
onMounted(() => {
  if (!('IntersectionObserver' in window)) {
    visible.value = true
    return
  }
  observer = new IntersectionObserver(
    ([entry]) => {
      // A departing deck card keeps its decoded image until that short-lived layer unmounts.
      if (props.retainWhenHidden && url.value) return
      visible.value = !!entry?.isIntersecting
    },
    { rootMargin: '180px' },
  )
  if (root.value) observer.observe(root.value)
})
onBeforeUnmount(() => {
  observer?.disconnect()
  clear()
})
</script>
<template>
  <div
    ref="root"
    class="private-image"
    :style="{ aspectRatio: props.aspectRatio ?? photo.width / photo.height }"
  >
    <img
      v-if="url"
      :src="url"
      :alt="thumbnail ? '' : photo.alt"
      :width="photo.width"
      :height="photo.height"
      decoding="async"
    />
    <div v-else-if="failed" class="media-failure">
      <span role="status">This photograph could not be opened.</span
      ><button v-if="!thumbnail && !suppressRetry" type="button" class="text-button" @click="load">
        Try photograph again</button
      ><span v-else aria-hidden="true">—</span>
    </div>
    <div
      v-else
      class="media-wait"
      :role="thumbnail ? undefined : 'status'"
      :aria-label="thumbnail ? undefined : 'Opening photograph'"
      :aria-hidden="thumbnail || undefined"
    >
      <span class="frame-corner"></span>
    </div>
  </div>
</template>
