import { expect, it, vi } from 'vitest'
import { createPlayback } from '../src/composables/playback'
it('only the last player owns sound; stale pause events cannot release its replacement', () => {
  const playback = createPlayback(),
    music = {},
    video = {},
    second = {}
  const pauseMusic = vi.fn(() => playback.release(music)),
    pauseVideo = vi.fn(),
    pauseSecond = vi.fn()
  playback.claim(music, pauseMusic)
  playback.claim(video, pauseVideo)
  expect(pauseMusic).toHaveBeenCalledOnce()
  playback.release(music)
  playback.claim(second, pauseSecond)
  expect(pauseVideo).toHaveBeenCalledOnce()
  playback.claim(second, pauseSecond)
  expect(pauseSecond).not.toHaveBeenCalled()
  playback.release(second)
  playback.claim(music, pauseMusic)
  expect(pauseSecond).not.toHaveBeenCalled()
})
