import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

type Position = { x: number; y: number; angle: number }
type Gesture = Position & {
  id: number
  startX: number
  startY: number
  touch: boolean
  travel: number
  tilt: number
}

export function useSwingCard(card: Ref<HTMLElement | null>) {
  const pulling = ref(false)
  const swinging = ref(false)
  const position = ref<Position>({ x: 0, y: 0, angle: 0 })
  const style = computed(() => ({
    '--pull-x': `${position.value.x}px`,
    '--pull-y': `${position.value.y}px`,
    '--pull-angle': `${position.value.angle}deg`,
  }))
  let gesture: Gesture | null = null
  let animation: Animation | null = null
  let motion: MediaQueryList | null = null
  let suppressClick = false

  function stopAnimation() {
    if (animation) {
      animation.onfinish = null
      animation.cancel()
      animation = null
    }
    swinging.value = false
  }
  function release() {
    const previous = gesture
    gesture = null
    pulling.value = false
    if (previous && card.value?.hasPointerCapture(previous.id))
      card.value.releasePointerCapture(previous.id)
  }
  function cancel() {
    if (gesture) suppressClick = true
    release()
    stopAnimation()
    position.value = { x: 0, y: 0, angle: 0 }
  }
  function limits(element: HTMLElement) {
    const rect = element.getBoundingClientRect()
    const space = Math.max(0, Math.min(100, rect.left - 8, innerWidth - rect.right - 8))
    return {
      travel: Math.min(44, space * 0.45),
      // Long notes need a smaller angle to keep their lower corners inside the viewport.
      tilt: Math.min(7, (Math.atan2(space * 0.45, element.offsetHeight) * 180) / Math.PI),
    }
  }
  function swing(from: Position) {
    stopAnimation()
    position.value = { x: 0, y: 0, angle: 0 }
    if (!card.value || motion?.matches) return
    const factors = [1, -0.42, 0.18, -0.06, 0]
    animation = card.value.animate(
      factors.map((factor, index) => ({
        transform: `translate(${from.x * factor}px, ${from.y * Math.abs(factor)}px) rotate(${from.angle * factor}deg)`,
        offset: [0, 0.34, 0.61, 0.82, 1][index],
        easing: 'ease-in-out',
      })),
      { duration: 900 },
    )
    swinging.value = true
    animation.onfinish = () => {
      animation = null
      swinging.value = false
    }
  }
  function start(event: PointerEvent) {
    if (!event.isPrimary) return cancel()
    if (event.button !== 0 || !card.value) return
    const matrix = new DOMMatrix(getComputedStyle(card.value).transform)
    const current = {
      x: matrix.m41,
      y: matrix.m42,
      angle: (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI,
    }
    stopAnimation()
    release()
    position.value = current
    suppressClick = false
    gesture = {
      ...current,
      ...limits(card.value),
      id: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      touch: event.pointerType === 'touch',
    }
    card.value.setPointerCapture(event.pointerId)
  }
  function move(event: PointerEvent) {
    if (!gesture || gesture.id !== event.pointerId) return
    const dx = event.clientX - gesture.startX
    const dy = event.clientY - gesture.startY
    if (!pulling.value && Math.hypot(dx, dy) < 7) return
    if (!pulling.value && gesture.touch && Math.abs(dy) > Math.abs(dx)) return cancel()
    pulling.value = true
    suppressClick = true
    const clamp = (value: number, limit: number) => Math.max(-limit, Math.min(limit, value))
    position.value = {
      x: clamp(gesture.x + gesture.travel * Math.tanh(dx / 90), gesture.travel),
      y: clamp(gesture.y + 24 * Math.tanh(dy / 90), 24),
      angle: clamp(gesture.angle - gesture.tilt * Math.tanh(dx / 90), gesture.tilt),
    }
  }
  function end(event: PointerEvent) {
    if (gesture?.id !== event.pointerId) return
    const from = position.value
    const moved = pulling.value
    release()
    if (moved) swing(from)
    else position.value = { x: 0, y: 0, angle: 0 }
  }
  function lostCapture(event: PointerEvent) {
    if (gesture?.id === event.pointerId) cancel()
  }
  function nudge(event: MouseEvent) {
    if (event.detail > 0 && suppressClick) return
    release()
    suppressClick = false
    if (card.value) swing({ x: 0, y: 0, angle: Math.min(4, limits(card.value).tilt) })
  }
  onMounted(() => {
    motion = matchMedia('(prefers-reduced-motion: reduce)')
    motion.addEventListener('change', cancel)
  })
  onBeforeUnmount(() => {
    cancel()
    motion?.removeEventListener('change', cancel)
  })
  return { pulling, swinging, style, start, move, end, cancel, lostCapture, nudge }
}
