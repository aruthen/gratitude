import { computed, onBeforeUnmount, onMounted, ref, type Ref } from 'vue'

export type PhotoPosition = { x: number; y: number; angle: number }
export function photoPositions(count: number): PhotoPosition[] {
  const columns = Math.max(1, Math.ceil(Math.sqrt(count * 1.2)))
  return Array.from({ length: count }, (_, index) => ({
    x: (index % columns) * 250 + ((index * 37) % 65),
    y: Math.floor(index / columns) * 310 + (index % 2) * 80 + ((index * 23) % 55),
    angle: ((index * 7) % 23) - 11,
  }))
}
export function zoomAround(
  view: { x: number; y: number; scale: number },
  scale: number,
  anchor: { x: number; y: number },
) {
  const next = Math.max(0.1, Math.min(2, scale))
  return {
    x: anchor.x - ((anchor.x - view.x) * next) / view.scale,
    y: anchor.y - ((anchor.y - view.y) * next) / view.scale,
    scale: next,
  }
}
export function usePhotoCanvas(root: Ref<HTMLElement | null>, count: number) {
  const positions = ref(photoPositions(count))
  const view = ref({ x: 28, y: 28, scale: 0.8 })
  const active = ref(false)
  const lifted = ref<number | null>(null)
  const width = ref(1),
    height = ref(1)
  const worldStyle = computed(() => ({
    transform: `translate(${view.value.x}px, ${view.value.y}px) scale(${view.value.scale})`,
  }))
  const points = new Map<number, { x: number; y: number; target: HTMLElement }>()
  let gesture: {
    id: number
    index: number | null
    x: number
    y: number
    initial: { x: number; y: number }
    touch: boolean
  } | null = null
  let pinch: { distance: number; x: number; y: number; view: typeof view.value } | null = null
  let suppressed = false
  let observer: ResizeObserver | undefined
  const bounds = () => ({
    left: Math.min(...positions.value.map((p) => p.x), 0) - 20,
    top: Math.min(...positions.value.map((p) => p.y), 0) - 20,
    right: Math.max(...positions.value.map((p) => p.x + 190), 190) + 20,
    bottom: Math.max(...positions.value.map((p) => p.y + 242), 242) + 20,
  })
  function constrain() {
    const b = bounds(),
      scale = view.value.scale
    view.value.x = Math.max(
      48 - b.right * scale,
      Math.min(width.value - 48 - b.left * scale, view.value.x),
    )
    view.value.y = Math.max(
      48 - b.bottom * scale,
      Math.min(height.value - 48 - b.top * scale, view.value.y),
    )
  }
  function zoom(factor: number) {
    view.value = zoomAround(view.value, view.value.scale * factor, {
      x: width.value / 2,
      y: height.value / 2,
    })
    constrain()
  }
  function fit() {
    const b = bounds(),
      scale = Math.max(
        0.1,
        Math.min(
          1,
          (width.value - 40) / (b.right - b.left),
          (height.value - 40) / (b.bottom - b.top),
        ),
      )
    view.value = {
      x: (width.value - (b.right + b.left) * scale) / 2,
      y: (height.value - (b.bottom + b.top) * scale) / 2,
      scale,
    }
  }
  function cancel() {
    const captures = [...points.entries()]
    points.clear()
    gesture = null
    pinch = null
    active.value = false
    for (const [id, point] of captures)
      if (point.target.hasPointerCapture(id)) point.target.releasePointerCapture(id)
  }
  function reset() {
    cancel()
    positions.value = photoPositions(count)
    lifted.value = null
    view.value = { x: 28, y: 28, scale: 0.8 }
    suppressed = false
  }
  function start(event: PointerEvent) {
    if (event.button !== 0 || (event.target as HTMLElement).closest('.canvas-toolbar')) return
    const card = (event.target as HTMLElement).closest<HTMLElement>('[data-canvas-index]')
    const target = card ?? root.value!
    points.set(event.pointerId, { x: event.clientX, y: event.clientY, target })
    target.setPointerCapture(event.pointerId)
    if (points.size === 2) {
      const [a, b] = [...points.values()]
      if (!a || !b) return
      const rect = root.value!.getBoundingClientRect()
      pinch = {
        distance: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
        x: (a.x + b.x) / 2 - rect.left,
        y: (a.y + b.y) / 2 - rect.top,
        view: { ...view.value },
      }
      suppressed = true
      gesture = null
      active.value = true
      return
    }
    if (points.size > 2) return cancel()
    const index = card ? Number(card.dataset.canvasIndex) : null
    lifted.value = index
    gesture = {
      id: event.pointerId,
      index,
      x: event.clientX,
      y: event.clientY,
      initial: { ...(index === null ? view.value : positions.value[index]!) },
      touch: event.pointerType === 'touch',
    }
    suppressed = false
  }
  function move(event: PointerEvent) {
    const point = points.get(event.pointerId)
    if (!point) return
    point.x = event.clientX
    point.y = event.clientY
    if (pinch && points.size === 2) {
      const [a, b] = [...points.values()]
      if (!a || !b) return
      const rect = root.value!.getBoundingClientRect()
      const next = zoomAround(
        pinch.view,
        (pinch.view.scale * Math.hypot(a.x - b.x, a.y - b.y)) / pinch.distance,
        pinch,
      )
      next.x += (a.x + b.x) / 2 - rect.left - pinch.x
      next.y += (a.y + b.y) / 2 - rect.top - pinch.y
      view.value = next
      constrain()
      return
    }
    if (!gesture || gesture.id !== event.pointerId) return
    const dx = event.clientX - gesture.x,
      dy = event.clientY - gesture.y
    if (Math.hypot(dx, dy) < 6 && !active.value) return
    if (gesture.touch && gesture.index === null && Math.abs(dy) > Math.abs(dx) * 1.2) return
    active.value = true
    suppressed = true
    if (gesture.index === null) {
      view.value.x = gesture.initial.x + dx
      view.value.y = gesture.initial.y + dy
      constrain()
    } else {
      const position = positions.value[gesture.index]!
      position.x = gesture.initial.x + dx / view.value.scale
      position.y = gesture.initial.y + dy / view.value.scale
    }
  }
  function end(event: PointerEvent) {
    const point = points.get(event.pointerId)
    points.delete(event.pointerId)
    gesture = null
    pinch = null
    active.value = false
    if (point?.target.hasPointerCapture(event.pointerId))
      point.target.releasePointerCapture(event.pointerId)
  }
  function key(event: KeyboardEvent, index?: number) {
    const step = event.shiftKey ? 40 : 12
    const delta: Record<string, [number, number]> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const move = delta[event.key]
    if (move) {
      event.preventDefault()
      event.stopPropagation()
      if (index === undefined) {
        view.value.x -= move[0]
        view.value.y -= move[1]
        constrain()
      } else {
        positions.value[index]!.x += move[0] / view.value.scale
        positions.value[index]!.y += move[1] / view.value.scale
      }
    } else if (index === undefined && ['+', '=', '-', '0', 'Home'].includes(event.key)) {
      event.preventDefault()
      if (event.key === '-') zoom(1 / 1.25)
      else if (event.key === '+' || event.key === '=') zoom(1.25)
      else fit()
    } else if (event.key === 'Escape') cancel()
  }
  function reveal(index: number) {
    lifted.value = index
    const position = positions.value[index]!,
      scale = view.value.scale
    const left = view.value.x + position.x * scale,
      top = view.value.y + position.y * scale
    if (
      left < 15 ||
      left + 190 * scale > width.value - 15 ||
      top < 15 ||
      top + 242 * scale > height.value - 15
    )
      view.value = {
        x: width.value / 2 - (position.x + 95) * scale,
        y: height.value / 2 - (position.y + 121) * scale,
        scale,
      }
  }
  onMounted(() => {
    observer = new ResizeObserver(([entry]) => {
      if (!entry) return
      width.value = entry.contentRect.width
      height.value = entry.contentRect.height
      cancel()
      constrain()
    })
    if (root.value) observer.observe(root.value)
  })
  onBeforeUnmount(() => {
    cancel()
    observer?.disconnect()
  })
  return {
    positions,
    view,
    active,
    lifted,
    worldStyle,
    start,
    move,
    end,
    cancel,
    reset,
    zoom,
    fit,
    key,
    reveal,
    canOpen: (event: MouseEvent) => event.detail === 0 || !suppressed,
  }
}
