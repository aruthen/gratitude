<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { Soundtrack } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import { usePrivateMedia } from '../composables/privateMedia'
const props = defineProps<{ track: Soundtrack; session: ArchiveSession }>()
const player = ref<HTMLAudioElement | null>(null)
const { loading, failed, playing, play, pause, started, stopped } = usePrivateMedia(
  player,
  props.track,
  props.session,
)
onMounted(() => {
  if (player.value) player.value.volume = 0.35
  void play()
})
</script>
<template>
  <aside class="letter-music" aria-label="musik surat" lang="id">
    <audio ref="player" loop preload="none" @play="started" @pause="stopped" @ended="stopped" />
    <button
      type="button"
      :disabled="loading"
      :aria-label="playing ? 'jeda musik' : 'putar musik'"
      @click="playing ? pause() : play()"
    >
      <span aria-hidden="true">{{ playing ? 'Ⅱ' : '▷' }}</span>
    </button>
    <div>
      <span class="music-title">{{ track.title }}</span><small>{{
        failed ? 'belum bisa diputar, coba lagi ya' : loading ? 'menyiapkan lagu…' : track.artist
      }}</small>
    </div>
  </aside>
</template>
