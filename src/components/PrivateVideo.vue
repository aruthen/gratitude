<script setup lang="ts">
import { ref } from 'vue'
import type { Video } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import { usePrivateMedia } from '../composables/privateMedia'
const props = defineProps<{ video: Video; session: ArchiveSession }>()
const player = ref<HTMLVideoElement | null>(null)
const { loading, failed, play, started, stopped } = usePrivateMedia(
  player,
  props.video,
  props.session,
)
const opened = ref(false)
async function open() {
  opened.value = true
  await play()
}
</script>
<template>
  <figure class="memory-video">
    <div class="video-frame">
      <video
        ref="player"
        :controls="opened"
        playsinline
        preload="none"
        :aria-label="video.title"
        :aria-describedby="`video-caption-${video.id}`"
        @play="started"
        @pause="stopped"
        @ended="stopped"
      />
      <button
        v-if="!opened || failed"
        type="button"
        class="video-open"
        :aria-label="`putar video: ${video.title}`"
        @click="open"
      >
        <span aria-hidden="true">▷</span>{{ failed ? 'coba putar lagi' : video.title }}
      </button>
      <span v-if="loading" class="video-loading" role="status">menyiapkan video…</span>
    </div>
    <figcaption :id="`video-caption-${video.id}`">{{ video.caption }}</figcaption>
  </figure>
</template>
