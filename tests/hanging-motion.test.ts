import { describe, expect, it } from 'vitest'
import { atRest, stepMotion, type HangingMotion } from '../src/composables/hangingMotion'

const state = (vx = 0): HangingMotion => ({
  x: 160,
  y: -120,
  angle: 24,
  vx,
  vy: 300,
  angularVelocity: -80,
})

describe('hanging card physics', () => {
  it('preserves release momentum and then crosses rest with decreasing energy', () => {
    let moving = state(900)
    const initial = moving.x
    moving = stepMotion(moving, 1 / 120)
    expect(moving.x).toBeGreaterThan(initial)
    let crossed = false
    for (let frame = 0; frame < 480; frame++) {
      moving = stepMotion(moving, 1 / 120)
      crossed ||= moving.x < 0
    }
    expect(crossed).toBe(true)
    expect(atRest(moving)).toBe(true)
  })

  it('settles extreme supported displacements within four seconds', () => {
    let moving = { ...state(1800), x: 1200, y: -1200, vy: -1800 }
    for (let frame = 0; frame < 480; frame++) moving = stepMotion(moving, 1 / 120)
    expect(atRest(moving)).toBe(true)
  })

  it('is consistent at 60 and 120 Hz and bounds stalled-frame catchup', () => {
    let slow = state(),
      fast = state()
    for (let frame = 0; frame < 60; frame++) slow = stepMotion(slow, 1 / 60)
    for (let frame = 0; frame < 120; frame++) fast = stepMotion(fast, 1 / 120)
    expect(slow.x).toBeCloseTo(fast.x, 6)
    expect(slow.angle).toBeCloseTo(fast.angle, 6)
    expect(stepMotion(state(), 30)).toEqual(stepMotion(state(), 0.05))
  })

  it('does not introduce motion when the card has returned slowly to rest', () => {
    const still = { x: 0, y: 0, angle: 0, vx: 0, vy: 0, angularVelocity: 0 }
    expect(stepMotion(still, 1 / 60)).toEqual(still)
    expect(atRest(still)).toBe(true)
  })
})
