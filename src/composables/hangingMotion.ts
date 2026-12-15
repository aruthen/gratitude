export type HangingMotion = {
  x: number
  y: number
  angle: number
  vx: number
  vy: number
  angularVelocity: number
}

export const restingMotion = (): HangingMotion => ({
  x: 0,
  y: 0,
  angle: 0,
  vx: 0,
  vy: 0,
  angularVelocity: 0,
})

export function atRest(state: HangingMotion) {
  return (
    Math.hypot(state.x, state.y) < 0.2 &&
    Math.hypot(state.vx, state.vy) < 2 &&
    Math.abs(state.angle) < 0.1 &&
    Math.abs(state.angularVelocity) < 0.5
  )
}

export function stepMotion(state: HangingMotion, elapsed: number): HangingMotion {
  const next = { ...state }
  const translation = 2 * Math.PI * 1.8
  const rotation = 2 * Math.PI * 2.2
  // Fixed small steps keep the spring stable across display rates and delayed frames.
  let remaining = Math.min(Math.max(0, elapsed), 0.05)
  while (remaining > 1e-9) {
    const dt = Math.min(remaining, 1 / 120)
    next.vx += (-(translation ** 2) * next.x - 2 * 0.42 * translation * next.vx) * dt
    next.vy += (-(translation ** 2) * next.y - 2 * 0.42 * translation * next.vy) * dt
    next.angularVelocity +=
      (-(rotation ** 2) * next.angle - 2 * 0.5 * rotation * next.angularVelocity) * dt
    next.x += next.vx * dt
    next.y += next.vy * dt
    next.angle += next.angularVelocity * dt
    remaining -= dt
  }
  return next
}
