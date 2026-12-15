import type { InjectionKey } from 'vue'
export function createPlayback() {
  let active: { owner: object; pause: () => void } | null = null
  return {
    claim(owner: object, pause: () => void) {
      if (active?.owner !== owner) active?.pause()
      active = { owner, pause }
    },
    release(owner: object) {
      if (active?.owner === owner) active = null
    },
  }
}
export const playbackKey: InjectionKey<ReturnType<typeof createPlayback>> =
  Symbol('letter playback')
