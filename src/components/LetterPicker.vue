<script setup lang="ts">
import { computed, ref } from 'vue'

type Letter = 'gratitude' | 'birthday'
const props = defineProps<{ birthday: boolean; demo: boolean }>()
const emit = defineEmits<{ open: [letter: Letter]; lock: [] }>()
const choices = computed(() => [
  { key: 'gratitude' as const, label: 'buka saat kamu pertama kali buka ini' },
  ...(props.birthday ? [{ key: 'birthday' as const, label: 'buka saat kamu ulang tahun' }] : []),
])
const heading = ref<HTMLElement | null>(null)
const envelopes = ref<HTMLButtonElement[]>([])
const pressed = ref<Letter | null>(null)
const hovering = ref<Letter | null>(null)
const tilt = ref({ x: 0, y: 0 })
let origin: { x: number; y: number } | null = null
let dragged = false
function start(event: PointerEvent, letter: Letter) {
  if (event.button !== 0) return
  origin = { x: event.clientX, y: event.clientY }
  dragged = false
  pressed.value = letter
}
function move(event: PointerEvent, letter: Letter) {
  if (origin && Math.hypot(event.clientX - origin.x, event.clientY - origin.y) > 8) dragged = true
  if (event.pointerType !== 'mouse') return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  hovering.value = letter
  tilt.value = {
    x: Math.max(-4, Math.min(4, ((event.clientY - rect.top) / rect.height - 0.5) * -8)),
    y: Math.max(-4, Math.min(4, ((event.clientX - rect.left) / rect.width - 0.5) * 8)),
  }
}
function end() {
  origin = null
  pressed.value = null
}
function cancel() {
  end()
  dragged = true
  hovering.value = null
  tilt.value = { x: 0, y: 0 }
}
function leave() {
  if (origin) cancel()
  hovering.value = null
  tilt.value = { x: 0, y: 0 }
}
function activate(event: MouseEvent, letter: Letter) {
  if (event.detail !== 0 && dragged) return
  emit('open', letter)
}
function focus(letter?: Letter) {
  const target = letter
    ? envelopes.value.find((element) => element.dataset.letter === letter)
    : heading.value
  target?.focus({ preventScroll: true })
  if (letter) target?.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'instant' })
}
defineExpose({ focus })
</script>

<template>
  <div class="archive-page letter-picker">
    <header class="masthead archive-header">
      <span class="wordmark">A little place for you<span class="wordmark-dot">.</span></span>
      <button class="lock-button" type="button" @click="$emit('lock')">Close this place</button>
    </header>
    <aside v-if="demo" class="sample-notice">A sample archive · Synthetic content only.</aside>
    <main id="main" class="letter-picker-layout" lang="id">
      <div class="letter-picker-copy">
        <h1 ref="heading" tabindex="-1">ada surat<br /><em>buat kamu.</em></h1>
      </div>
      <div
        class="letter-choices"
        :class="{ 'single-letter': !birthday }"
        @keydown.left.prevent="focus('gratitude')"
        @keydown.right.prevent="focus(birthday ? 'birthday' : 'gratitude')"
      >
        <button
          v-for="choice in choices"
          :key="choice.key"
          ref="envelopes"
          type="button"
          class="letter-choice"
          :class="[choice.key, { 'is-pressed': pressed === choice.key }]"
          :data-letter="choice.key"
          :aria-labelledby="`${choice.key}-letter-label`"
          :style="{
            '--tilt-x': `${hovering === choice.key ? tilt.x : 0}deg`,
            '--tilt-y': `${hovering === choice.key ? tilt.y : 0}deg`,
          }"
          @pointerdown="start($event, choice.key)"
          @pointermove="move($event, choice.key)"
          @pointerup="end"
          @pointercancel="cancel"
          @pointerleave="leave"
          @keydown.esc="cancel"
          @click="activate($event, choice.key)"
          @dragstart.prevent
        >
          <span class="envelope-object">
            <span class="envelope-back" aria-hidden="true"></span>
            <span class="envelope-sheet" aria-hidden="true"><i></i><i></i><i></i></span>
            <span class="envelope-pocket" aria-hidden="true"></span>
            <span class="envelope-flap" aria-hidden="true"></span>
            <span class="envelope-seal" aria-hidden="true">✳</span>

            <span :id="`${choice.key}-letter-label`" class="letter-choice-label">{{
              choice.label
            }}</span>
          </span>
        </button>
      </div>
    </main>
    <footer class="entrance-footer">
      <span>Made with care. Kept with gratitude.</span><span>TAKE YOUR TIME</span>
    </footer>
  </div>
</template>
