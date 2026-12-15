<script setup lang="ts">
import { ref } from 'vue'
import { useSwingCard } from '../composables/swingCard'
import type { Passage } from '../../shared/content'

defineProps<{ text: Passage; index: number }>()
const card = ref<HTMLElement | null>(null)
const { pulling, swinging, style, start, move, end, cancel, lostCapture, nudge } =
  useSwingCard(card)
</script>

<template>
  <button
    ref="card"
    type="button"
    class="color-card swing-card"
    :class="{ 'is-pulling': pulling, 'is-swinging': swinging }"
    :style="style"
    @click="nudge"
    @pointerdown="start"
    @pointermove="move"
    @pointerup="end"
    @pointercancel="cancel"
    @lostpointercapture="lostCapture"
    @keydown.esc.prevent="cancel"
    @dragstart.prevent
  >
    <span class="sr-only" lang="en">Sway color note {{ index + 1 }}</span>
    <span class="color-note-number" aria-hidden="true">{{
      String(index + 1).padStart(2, '0')
    }}</span>
    <span class="color-card-copy">
      <template v-if="typeof text === 'string'">{{ text }}</template>
      <template v-else>
        <strong v-if="text.title" class="story-title">{{ text.title }}</strong>
        <span v-if="text.dateLabel" class="story-date">{{ text.dateLabel }}</span>
        <span v-for="(paragraph, p) in text.paragraphs" :key="p" class="story-paragraph">{{
          paragraph
        }}</span>
      </template>
    </span>
  </button>
</template>
