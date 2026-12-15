<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
  type ComponentPublicInstance,
} from 'vue'
import type { Photo } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import PrivateImage from './PrivateImage.vue'
import PhotoPlaceholder from './PhotoPlaceholder.vue'

const props = defineProps<{
  photo?: Photo
  title: string
  dateLabel?: string
  language?: string
  draftAlbum?: boolean
  selected: number
  count: number
  previews: { photo?: Photo; index: number }[]
  side: 'left' | 'right'
  session: ArchiveSession
}>()
const emit = defineEmits<{ advance: [side: 'left' | 'right'] }>()
type Frame = { photo?: Photo; title: string; dateLabel?: string; index: number }
const snapshot = (): Frame => ({
  photo: props.photo,
  title: props.title,
  dateLabel: props.dateLabel,
  index: props.selected,
})
let previous = snapshot()
const outgoing = ref<Frame | null>(null)
const faces = computed(() => (outgoing.value ? [outgoing.value, snapshot()] : [snapshot()]))
const front = ref<HTMLElement | null>(null)
const departing = ref<HTMLElement | null>(null)
const deck = ref<HTMLElement | null>(null)
const busy = ref(false)
const dragX = ref(0)
const dragging = ref(false)
let animations: Animation[] = []
let generation = 0
let motion: MediaQueryList | null = null
let pointer: { id: number; x: number; y: number; target: HTMLElement } | null = null
let touch: { id: number; x: number; y: number } | null = null
let axis: 'horizontal' | 'vertical' | null = null
let suppressClick = false
let departureTransform: string | null = null

function bindFace(element: Element | ComponentPublicInstance | null, index: number) {
  if (!(element instanceof HTMLElement)) return
  if (index === props.selected) front.value = element
  else departing.value = element
}

function stopMotion() {
  generation++
  for (const animation of animations) {
    animation.onfinish = null
    animation.cancel()
  }
  animations = []
  outgoing.value = null
  busy.value = false
}
watch(
  () => props.selected,
  async () => {
    const keepFocus = front.value?.querySelector('.deck-trigger') === document.activeElement
    const from =
      departureTransform ?? (front.value ? getComputedStyle(front.value).transform : 'none')
    departureTransform = null
    const old = previous
    previous = snapshot()
    stopMotion()
    cancelGesture()
    const animate = !motion?.matches && !document.hidden
    if (animate) outgoing.value = old
    busy.value = animate
    const revision = generation
    await nextTick()
    if (revision !== generation) return
    if (keepFocus)
      front.value?.querySelector<HTMLButtonElement>('.deck-trigger')?.focus({ preventScroll: true })
    if (!animate || !front.value || !departing.value) return
    const distance = front.value.offsetWidth * 0.8 * (props.side === 'left' ? -1 : 1)
    const angle = props.side === 'left' ? -20 : 20
    const exit = departing.value.animate(
      [
        { transform: from, zIndex: 4, offset: 0 },
        {
          transform: `translateX(${distance}px) rotate(${angle}deg) scale(1.02)`,
          zIndex: 4,
          offset: 0.4,
        },
        {
          transform: `translateX(${distance}px) rotate(${angle}deg) scale(0.94)`,
          zIndex: 0,
          offset: 0.5,
        },
        { transform: 'translateX(10px) rotate(7deg) scale(0.94)', zIndex: 0, offset: 1 },
      ],
      { duration: 620, easing: 'cubic-bezier(.22,.8,.28,1)', fill: 'both' },
    )
    const arrival = front.value.animate(
      [
        { transform: 'translate(8px, 3px) rotate(5deg) scale(.96)' },
        { transform: 'translate(-2px, -1px) rotate(-4deg) scale(1.005)', offset: 0.72 },
        { transform: 'translate(0, 0) rotate(-3deg) scale(1)' },
      ],
      { duration: 620, easing: 'cubic-bezier(.22,.8,.28,1)' },
    )
    animations = [exit, arrival]
    exit.onfinish = () => {
      if (revision === generation) stopMotion()
    }
  },
)
function cancelGesture() {
  const captured = pointer
  pointer = null
  touch = null
  axis = null
  dragging.value = false
  dragX.value = 0
  if (captured?.target.hasPointerCapture(captured.id))
    captured.target.releasePointerCapture(captured.id)
}
function cancel() {
  suppressClick = true
  cancelGesture()
}
function advance(side: 'left' | 'right') {
  if (busy.value || props.count < 2) return
  departureTransform = front.value ? getComputedStyle(front.value).transform : null
  emit('advance', side)
}
function activate(event: MouseEvent) {
  if (event.detail && suppressClick) return
  advance('left')
}
function feedback(dx: number, dy: number) {
  if (!axis && Math.max(Math.abs(dx), Math.abs(dy)) > 8) {
    axis = Math.abs(dx) > Math.abs(dy) * 1.5 ? 'horizontal' : 'vertical'
    suppressClick = true
  }
  if (axis !== 'horizontal') return
  dragging.value = true
  const limit = (deck.value?.offsetWidth ?? 300) * 0.8
  dragX.value = limit * Math.tanh(dx / limit)
}
function finish(dx: number, dy: number) {
  if (axis !== 'vertical' && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
    suppressClick = true
    advance(dx < 0 ? 'left' : 'right')
  }
  cancelGesture()
}
function isControl(target: EventTarget | null) {
  const button = (target as HTMLElement).closest('button')
  return button && !button.classList.contains('deck-trigger')
}
function pointerStart(event: PointerEvent) {
  if (event.pointerType === 'touch') return
  if (!event.isPrimary) return cancel()
  if (event.button !== 0 || busy.value || props.count < 2 || isControl(event.target)) return
  cancelGesture()
  suppressClick = false
  // Capture on the trigger so a stationary press still produces its native click.
  const target = (event.target as HTMLElement).closest<HTMLElement>('.deck-trigger') ?? deck.value!
  pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, target }
  target.setPointerCapture(event.pointerId)
}
function pointerMove(event: PointerEvent) {
  if (pointer?.id === event.pointerId)
    feedback(event.clientX - pointer.x, event.clientY - pointer.y)
}
function pointerEnd(event: PointerEvent) {
  if (pointer?.id === event.pointerId) finish(event.clientX - pointer.x, event.clientY - pointer.y)
}
function cancelPointer(event: PointerEvent) {
  if (pointer?.id === event.pointerId) cancel()
}
function start(event: TouchEvent) {
  cancelGesture()
  if (event.touches.length !== 1 || busy.value || props.count < 2 || isControl(event.target)) return
  suppressClick = false
  const point = event.touches[0]
  touch = point ? { id: point.identifier, x: point.clientX, y: point.clientY } : null
}
function touchMove(event: TouchEvent) {
  if (event.touches.length !== 1) return cancel()
  const point = event.touches[0]
  if (touch && point && point.identifier === touch.id)
    feedback(point.clientX - touch.x, point.clientY - touch.y)
}
function end(event: TouchEvent) {
  if (event.touches?.length) return cancel()
  const point = event.changedTouches[0]
  if (!touch || !point || point.identifier !== touch.id) return cancel()
  finish(point.clientX - touch.x, point.clientY - touch.y)
}
function reset() {
  cancel()
  stopMotion()
}
function hidden() {
  if (document.hidden) reset()
}
onMounted(() => {
  motion = matchMedia('(prefers-reduced-motion: reduce)')
  motion.addEventListener('change', reset)
  document.addEventListener('visibilitychange', hidden)
  window.addEventListener('resize', reset)
})
onBeforeUnmount(() => {
  reset()
  motion?.removeEventListener('change', reset)
  document.removeEventListener('visibilitychange', hidden)
  window.removeEventListener('resize', reset)
})
</script>

<template>
  <div class="photo-stage">
    <div
      ref="deck"
      class="polaroid"
      :class="{ 'is-dragging': dragging, 'is-shuffling': busy }"
      :style="{ '--drag-x': `${dragX}px`, '--drag-angle': `${dragX / 20 - 3}deg` }"
      @pointerdown="pointerStart"
      @pointermove="pointerMove"
      @pointerup="pointerEnd"
      @pointercancel="cancelPointer"
      @lostpointercapture="cancelPointer"
      @touchstart.passive="start"
      @touchmove.passive="touchMove"
      @touchend.passive="end"
      @touchcancel="cancel"
      @keydown.esc.prevent="reset"
      @dragstart.prevent
    >
      <div
        v-for="(preview, depth) in previews"
        :key="preview.index"
        class="deck-back"
        :class="`deck-back-${depth + 1}`"
        aria-hidden="true"
        inert
      >
        <PrivateImage
          v-if="preview.photo"
          :photo="preview.photo"
          :session="session"
          :aspect-ratio="4 / 5"
          thumbnail
        />
        <PhotoPlaceholder v-else-if="draftAlbum" kind="main" :language="language" />
        <span class="photo-number">{{ String(preview.index + 1).padStart(2, '0') }}</span>
      </div>
      <div
        v-for="face in faces"
        :key="face.index"
        :ref="(element) => bindFace(element, face.index)"
        class="polaroid-face"
        :class="{ 'deck-departing': face.index !== selected }"
        :aria-hidden="face.index !== selected || undefined"
        :inert="face.index !== selected"
        :lang="language"
      >
        <PrivateImage
          v-if="face.photo"
          :photo="face.photo"
          :session="session"
          :aspect-ratio="4 / 5"
          :retain-when-hidden="face.index !== selected"
        />
        <PhotoPlaceholder v-else kind="main" :language="language" />
        <span class="photo-number"
          >{{ face.title }}<small v-if="face.dateLabel">{{ face.dateLabel }}</small
          ><small
            >{{ String(face.index + 1).padStart(2, '0') }} /
            {{ String(count).padStart(2, '0') }}</small
          ></span
        >
        <button
          v-if="face.index === selected"
          class="deck-trigger"
          type="button"
          :aria-disabled="busy || count < 2"
          aria-label="Next photograph. Drag sideways or click to browse."
          aria-describedby="deck-hint"
          @click="activate"
        ></button>
      </div>
    </div>
    <p id="deck-hint" class="object-hint" :lang="draftAlbum && language === 'id' ? 'id' : 'en'">
      <template v-if="draftAlbum && language === 'id'">
        Satu foto utama untuk setiap cerita.<br /><span
          >Geser atau ketuk untuk cerita berikutnya.</span
        >
      </template>
      <template v-else>
        {{ draftAlbum ? 'One main photograph for each story.' : 'A few moments worth keeping.' }}
        <br /><span>Drag either way or tap for the next photograph.</span>
      </template>
    </p>
  </div>
</template>
