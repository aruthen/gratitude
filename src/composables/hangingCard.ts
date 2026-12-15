import { computed, onBeforeUnmount, onMounted, ref, shallowRef, type Ref } from 'vue'
import { atRest, restingMotion, stepMotion, type HangingMotion } from './hangingMotion'

type Point = { x: number; y: number }
type Gesture = {
  id: number
  start: Point
  local: Point
  initial: HangingMotion
  touch: boolean
  updated: number
}
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))
const radians = (degrees: number) => (degrees * Math.PI) / 180
const rotate = (point: Point, angle: number): Point => ({
  x: point.x * Math.cos(radians(angle)) - point.y * Math.sin(radians(angle)),
  y: point.x * Math.sin(radians(angle)) + point.y * Math.cos(radians(angle)),
})

export function useHangingCard(card: Ref<HTMLElement | null>, scene: Ref<HTMLElement | null>) {
  const state = shallowRef(restingMotion())
  const pulling = ref(false)
  const swinging = ref(false)
  const geometry = shallowRef({
    width: 340,
    height: 405,
    left: 0,
    top: 35,
    viewportWidth: 1440,
    viewportHeight: 900,
  })
  let gesture: Gesture | null = null
  let frame = 0
  let lastFrame = 0
  let suppressClick = false
  let media: MediaQueryList | null = null
  let observer: ResizeObserver | null = null

  const style = computed(() => ({
    '--pull-x': `${state.value.x}px`,
    '--pull-y': `${state.value.y}px`,
    '--pull-angle': `${state.value.angle}deg`,
  }))
  const anchorX = computed(() => geometry.value.width / 2)
  const ropePath = computed(() => {
    const endpoint = rotate({ x: 0, y: 37 }, state.value.angle)
    const x = anchorX.value + state.value.x + endpoint.x
    const y = 35 + state.value.y + endpoint.y
    const slack = Math.max(0, 64 - Math.hypot(x - anchorX.value, y - 8))
    // Both ends remain attached; slack bends downward instead of detaching or scaling the anchor.
    return `M ${anchorX.value} 8 C ${anchorX.value} ${24 + slack}, ${x} ${y - 18 + slack}, ${x} ${y}`
  })

  function measure() {
    if (!card.value || !scene.value) return
    const bounds = scene.value.getBoundingClientRect()
    geometry.value = {
      width: card.value.offsetWidth,
      height: card.value.offsetHeight,
      left: bounds.left + card.value.offsetLeft,
      top: bounds.top + card.value.offsetTop,
      viewportWidth: document.documentElement.clientWidth,
      viewportHeight: innerHeight,
    }
  }
  function fit(next: HangingMotion) {
    const { width, height, left, top, viewportWidth, viewportHeight } = geometry.value
    let angle = clamp(next.angle, -30, 30)
    const available = viewportWidth - 16
    let low = 0,
      high = Math.abs(angle)
    for (let i = 0; i < 12; i++) {
      const middle = (low + high) / 2
      if (width * Math.cos(radians(middle)) + height * Math.sin(radians(middle)) > available)
        high = middle
      else low = middle
    }
    if (width * Math.cos(radians(angle)) + height * Math.abs(Math.sin(radians(angle))) > available)
      angle = Math.sign(angle) * low
    const corners = [
      { x: -width / 2, y: 0 },
      { x: width / 2, y: 0 },
      { x: -width / 2, y: height },
      { x: width / 2, y: height },
    ].map((point) => rotate(point, angle))
    const x = clamp(
      next.x,
      8 - left - width / 2 - Math.min(...corners.map((p) => p.x)),
      viewportWidth - 8 - left - width / 2 - Math.max(...corners.map((p) => p.x)),
    )
    const y = clamp(
      next.y,
      Math.min(0, 48 - top - Math.max(...corners.map((p) => p.y))),
      Math.max(0, viewportHeight - 48 - top - Math.min(...corners.map((p) => p.y))),
    )
    return { ...next, x, y, angle, vx: x === next.x ? next.vx : 0, vy: y === next.y ? next.vy : 0 }
  }
  function stop() {
    cancelAnimationFrame(frame)
    frame = 0
    swinging.value = false
  }
  function releaseCapture() {
    const previous = gesture
    gesture = null
    pulling.value = false
    if (previous && card.value?.hasPointerCapture(previous.id))
      card.value.releasePointerCapture(previous.id)
  }
  function reset() {
    if (gesture) suppressClick = true
    releaseCapture()
    stop()
    state.value = restingMotion()
  }
  function tick(now: number) {
    state.value = fit(stepMotion(state.value, (now - lastFrame) / 1000))
    lastFrame = now
    if (atRest(state.value)) {
      reset()
      return
    }
    frame = requestAnimationFrame(tick)
  }
  function settle() {
    stop()
    if (media?.matches || document.hidden || atRest(state.value)) {
      reset()
      return
    }
    measure()
    swinging.value = true
    lastFrame = performance.now()
    frame = requestAnimationFrame(tick)
  }
  function start(event: PointerEvent) {
    if (!event.isPrimary) {
      cancel()
      return
    }
    if (event.button !== 0 || !card.value || media?.matches) return
    measure()
    stop()
    releaseCapture()
    const current = state.value
    const { left, top, width } = geometry.value
    gesture = {
      id: event.pointerId,
      start: { x: event.clientX, y: event.clientY },
      local: rotate(
        { x: event.clientX - left - width / 2 - current.x, y: event.clientY - top - current.y },
        -current.angle,
      ),
      initial: { ...current },
      touch: event.pointerType === 'touch',
      updated: performance.now(),
    }
    suppressClick = false
    card.value.setPointerCapture(event.pointerId)
  }
  function move(event: PointerEvent) {
    if (!gesture || gesture.id !== event.pointerId) return
    const dx = event.clientX - gesture.start.x,
      dy = event.clientY - gesture.start.y
    const distance = Math.hypot(dx, dy)
    if (!pulling.value && distance < 7) return
    if (!pulling.value && gesture.touch && Math.abs(dy) > Math.abs(dx)) {
      cancel()
      return
    }
    measure()
    pulling.value = true
    suppressClick = true
    const resistance =
      distance > 160 ? (160 + 160 * Math.log1p((distance - 160) / 160)) / distance : 1
    const angle = clamp(gesture.initial.angle - dx * 0.075 + dy * gesture.local.x * 0.0004, -30, 30)
    const initialGrab = rotate(gesture.local, gesture.initial.angle)
    let next = fit({ ...state.value, angle })
    const currentGrab = rotate(gesture.local, next.angle)
    next = fit({
      ...next,
      x: gesture.initial.x + dx * resistance + initialGrab.x - currentGrab.x,
      y: gesture.initial.y + dy * resistance + initialGrab.y - currentGrab.y,
    })
    const now = performance.now(),
      elapsed = Math.max(1 / 120, (now - gesture.updated) / 1000)
    const previous = state.value
    state.value = {
      ...next,
      vx: clamp((next.x - previous.x) / elapsed, -1800, 1800),
      vy: clamp((next.y - previous.y) / elapsed, -1800, 1800),
      angularVelocity: clamp((next.angle - previous.angle) / elapsed, -180, 180),
    }
    gesture.updated = now
  }
  function end(event: PointerEvent) {
    if (gesture?.id !== event.pointerId) return
    const moved = pulling.value
    const decay = Math.exp(-(performance.now() - gesture.updated) / 60)
    state.value = {
      ...state.value,
      vx: state.value.vx * decay,
      vy: state.value.vy * decay,
      angularVelocity: state.value.angularVelocity * decay,
    }
    releaseCapture()
    // A click supplies its own impulse; a drag retains its measured release velocity.
    if (moved) settle()
  }
  function cancel() {
    suppressClick = true
    releaseCapture()
    state.value = { ...state.value, vx: 0, vy: 0, angularVelocity: 0 }
    settle()
  }
  function lostCapture(event: PointerEvent) {
    if (gesture?.id === event.pointerId) cancel()
  }
  function nudge(event: MouseEvent) {
    if (event.detail > 0 && suppressClick) return
    releaseCapture()
    suppressClick = false
    if (media?.matches) return
    state.value = {
      ...state.value,
      vx: state.value.vx + 90,
      angularVelocity: state.value.angularVelocity + 35,
    }
    settle()
  }
  function resized() {
    reset()
    measure()
  }
  function visibilityChanged() {
    if (document.hidden) reset()
  }
  onMounted(() => {
    media = matchMedia('(prefers-reduced-motion: reduce)')
    media.addEventListener('change', reset)
    observer = new ResizeObserver(resized)
    if (card.value) observer.observe(card.value)
    measure()
    window.addEventListener('resize', resized)
    window.addEventListener('scroll', measure, { passive: true })
    document.addEventListener('visibilitychange', visibilityChanged)
  })
  onBeforeUnmount(() => {
    reset()
    observer?.disconnect()
    media?.removeEventListener('change', reset)
    window.removeEventListener('resize', resized)
    window.removeEventListener('scroll', measure)
    document.removeEventListener('visibilitychange', visibilityChanged)
  })
  return {
    style,
    anchorX,
    ropePath,
    pulling,
    swinging,
    start,
    move,
    end,
    cancel,
    reset,
    lostCapture,
    nudge,
  }
}
