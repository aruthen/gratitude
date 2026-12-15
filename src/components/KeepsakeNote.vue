<script setup lang="ts">
import { ref } from 'vue'
import { useHangingCard } from '../composables/hangingCard'
import type { Photo } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import PrivateImage from './PrivateImage.vue'

defineProps<{ photo?: Photo; session?: ArchiveSession }>()

const card = ref<HTMLElement | null>(null)
const scene = ref<HTMLElement | null>(null)
const {
  pulling,
  swinging,
  style,
  anchorX,
  ropePath,
  start,
  move,
  end,
  cancel,
  reset,
  lostCapture,
  nudge,
} = useHangingCard(card, scene)
</script>

<template>
  <div ref="scene" class="keepsake-scene" :class="{ 'is-active': pulling || swinging }">
    <svg class="note-rope" aria-hidden="true">
      <path class="note-rope-path" :d="ropePath" />
      <path class="note-rope-highlight" :d="ropePath" />
      <circle class="note-anchor" :cx="anchorX" cy="8" r="5" />
    </svg>
    <button
      ref="card"
      class="keepsake-note swing-card"
      :class="{
        'is-pulling': pulling,
        'is-swinging': swinging,
        'photo-keepsake': photo && session,
      }"
      :style="style"
      type="button"
      @click="nudge"
      @pointerdown="start"
      @pointermove="move"
      @pointerup="end"
      @pointercancel="cancel"
      @lostpointercapture="lostCapture"
      @keydown.esc.prevent="reset"
      @dragstart.prevent
    >
      <span class="sr-only">{{
        photo ? 'Sway the keepsake photograph' : 'Sway the keepsake note'
      }}</span>
      <span class="note-socket" aria-hidden="true"></span>
      <PrivateImage
        v-if="photo && session"
        :photo="photo"
        :session="session"
        :aspect-ratio="3 / 4"
        suppress-retry
      />
      <template v-else>
        <span class="note-edition">A LITTLE PLACE</span>
        <span class="note-face">
          <span class="note-kicker">FOR THE LITTLE THINGS</span>
          <span class="note-title">a little<br /><em>thank you.</em></span>
          <span class="note-signature">Some things are worth keeping.</span>
        </span>
        <span class="note-bottom">A NOTE, JUST FOR YOU</span>
      </template>
    </button>
    <p v-if="!photo" class="object-hint">
      A little note. A lot of gratitude.<br /><span
        >Pull gently and let go. Tap to give it a little sway.</span
      >
    </p>
  </div>
</template>
