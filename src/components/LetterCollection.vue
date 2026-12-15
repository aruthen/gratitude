<script setup lang="ts">
import { computed, nextTick, onMounted, provide, ref } from 'vue'
import type { ArchiveContent } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import LetterPicker from './LetterPicker.vue'
import ArchiveView from './ArchiveView.vue'
import BirthdayLetter from './BirthdayLetter.vue'
import LetterMusic from './LetterMusic.vue'
import { createPlayback, playbackKey } from '../composables/playback'

const props = defineProps<{ archive: ArchiveContent; session: ArchiveSession }>()
defineEmits<{ lock: [] }>()
type Letter = 'gratitude' | 'birthday'
const selected = ref<Letter | null>(null)
provide(playbackKey, createPlayback())
const soundtrack = computed(() =>
  props.archive.soundtracks?.find((track) => track.letter === selected.value),
)
const picker = ref<InstanceType<typeof LetterPicker> | null>(null)
function resetPosition() {
  // An old chapter URL must not choose a private screen on a new unlock.
  history.replaceState(null, '', location.pathname + location.search)
  window.scrollTo({ top: 0, behavior: 'instant' })
}
async function open(letter: Letter) {
  if (letter === 'birthday' && !props.archive.birthday) return
  resetPosition()
  selected.value = letter
  await nextTick()
  document
    .getElementById(letter === 'birthday' ? 'birthday-title' : 'thanks')
    ?.focus({ preventScroll: true })
}
async function back() {
  const previous = selected.value
  selected.value = null
  resetPosition()
  await nextTick()
  picker.value?.focus(previous ?? undefined)
}
onMounted(() => {
  resetPosition()
  picker.value?.focus()
})
</script>

<template>
  <LetterPicker
    v-if="!selected"
    ref="picker"
    :birthday="!!archive.birthday"
    :demo="archive.mode === 'demo'"
    @open="open"
    @lock="$emit('lock')"
  />
  <div v-else class="letter-reading" :class="{ 'has-music': soundtrack }">
    <ArchiveView
      v-if="selected === 'gratitude'"
      :archive="archive"
      :session="session"
      @back="back"
      @lock="$emit('lock')"
    />
    <BirthdayLetter
      v-else-if="archive.birthday"
      :birthday="archive.birthday"
      :photos="archive.photos"
      :session="session"
      :language="archive.language"
      :demo="archive.mode === 'demo'"
      @back="back"
      @lock="$emit('lock')"
    />
    <LetterMusic v-if="soundtrack" :key="soundtrack.file" :track="soundtrack" :session="session" />
  </div>
</template>
