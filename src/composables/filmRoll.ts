import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

type Pull = {
  id: number
  x: number
  previousX: number
  y: number
  target: HTMLElement
  axis: 'horizontal' | 'vertical' | null
}

export function useFilmRoll(root: Ref<HTMLElement | null>, count: Readonly<Ref<number>>) {
  const pull = ref(0)
  const step = ref(208)
  const pulling = ref(false)
  const motionless = ref(false)
  const frame = computed(() => Math.ceil(pull.value / step.value))
  const style = computed(() => ({
    '--film-pull': `${pull.value}px`,
    '--film-length': `${count.value * step.value}px`,
  }))
  let gesture: Pull | null = null
  let suppressClick = false
  let observer: ResizeObserver | undefined
  let motion: MediaQueryList | undefined
  const bounded = (value: number) => Math.max(0, Math.min(count.value * step.value, value))

  function release() {
    const previous = gesture
    gesture = null
    pulling.value = false
    if (previous?.target.hasPointerCapture(previous.id))
      previous.target.releasePointerCapture(previous.id)
  }
  function cancel() {
    if (gesture) suppressClick = true
    release()
  }
  function setFrame(index: number) {
    cancel()
    pull.value = bounded(index * step.value)
  }
  function focusFrame(index: number) {
    // Pointer focus must not move the strip underneath an in-progress grab.
    if (!gesture) setFrame(index + 1)
  }
  function acceptsClick(event: MouseEvent) {
    return event.detail === 0 || !suppressClick
  }
  function advance(event: MouseEvent) {
    if (acceptsClick(event)) {
      setFrame(frame.value + 1)
      root.value?.focus({ preventScroll: true })
    }
  }
  function keydown(event: KeyboardEvent) {
    const destination = {
      ArrowRight: frame.value + 1,
      ArrowLeft: frame.value - 1,
      Home: 0,
      End: count.value,
    }[event.key]
    if (destination !== undefined) {
      event.preventDefault()
      setFrame(destination)
      root.value?.focus({ preventScroll: true })
    } else if (event.key === 'Escape') cancel()
  }
  function start(event: PointerEvent) {
    if (!event.isPrimary) return cancel()
    if (event.button !== 0) return
    const element = event.target as HTMLElement
    if (!element.closest('.film-strip')) return
    cancel()
    suppressClick = false
    const target = element.closest<HTMLElement>('button') ?? root.value!
    gesture = {
      id: event.pointerId,
      x: event.clientX,
      previousX: event.clientX,
      y: event.clientY,
      target,
      axis: event.pointerType === 'touch' ? null : 'horizontal',
    }
    target.setPointerCapture(event.pointerId)
  }
  function move(event: PointerEvent) {
    if (gesture?.id !== event.pointerId) return
    const dx = event.clientX - gesture.x
    const dy = event.clientY - gesture.y
    if (!gesture.axis && Math.max(Math.abs(dx), Math.abs(dy)) > 5) {
      gesture.axis = Math.abs(dy) > Math.abs(dx) * 1.35 ? 'vertical' : 'horizontal'
      suppressClick = true
    }
    if (gesture.axis === 'vertical') return cancel()
    if (gesture.axis !== 'horizontal') return
    const delta = event.clientX - gesture.previousX
    if (delta !== 0 || Math.max(Math.abs(dx), Math.abs(dy)) > 3) suppressClick = true
    if (!suppressClick) return
    pulling.value = true
    pull.value = bounded(pull.value + delta)
    gesture.previousX = event.clientX
  }
  function end(event: PointerEvent) {
    if (gesture?.id !== event.pointerId) return
    release()
  }
  function lostCapture(event: PointerEvent) {
    if (gesture?.id === event.pointerId) cancel()
  }
  function resize() {
    if (!root.value) return
    const next = parseFloat(getComputedStyle(root.value).getPropertyValue('--film-step'))
    if (next > 0 && next !== step.value) {
      cancel()
      const extension = pull.value / step.value
      step.value = next
      pull.value = bounded(extension * next)
    }
  }
  function environmentChanged() {
    motionless.value = !!motion?.matches || document.hidden
    cancel()
    if (motionless.value)
      root.value?.getAnimations({ subtree: true }).forEach((animation) => animation.cancel())
  }
  onMounted(() => {
    motion = matchMedia('(prefers-reduced-motion: reduce)')
    motion.addEventListener('change', environmentChanged)
    document.addEventListener('visibilitychange', environmentChanged)
    observer = new ResizeObserver(resize)
    if (root.value) observer.observe(root.value)
    resize()
    environmentChanged()
  })
  onBeforeUnmount(() => {
    cancel()
    observer?.disconnect()
    motion?.removeEventListener('change', environmentChanged)
    document.removeEventListener('visibilitychange', environmentChanged)
  })
  return {
    frame,
    style,
    pulling,
    motionless,
    start,
    move,
    end,
    cancel,
    lostCapture,
    keydown,
    focusFrame,
    acceptsClick,
    advance,
  }
}
