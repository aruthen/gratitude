import { inject, onBeforeUnmount, ref, type Ref } from 'vue'
import type { ArchiveSession } from './session'
import { playbackKey } from './playback'

export function usePrivateMedia(
  element: Ref<HTMLMediaElement | null>,
  media: { file: string; mime: string },
  session: ArchiveSession,
) {
  const loading = ref(false),
    failed = ref(false),
    playing = ref(false)
  const coordinator = inject(playbackKey)
  const owner = {}
  let disposed = false,
    url = ''
  async function play() {
    if (disposed || loading.value) return
    failed.value = false
    if (!url) {
      loading.value = true
      try {
        const next = await session.media(media.file, media.mime)
        if (disposed) {
          session.release(next)
          return
        }
        url = next
        element.value!.src = next
      } catch {
        if (!disposed) failed.value = true
        return
      } finally {
        loading.value = false
      }
    }
    try {
      await element.value?.play()
    } catch {
      playing.value = false
    }
  }
  function pause() {
    element.value?.pause()
    playing.value = false
  }
  function started() {
    playing.value = true
    coordinator?.claim(owner, pause)
  }
  function stopped() {
    playing.value = false
    coordinator?.release(owner)
  }
  onBeforeUnmount(() => {
    disposed = true
    pause()
    coordinator?.release(owner)
    if (element.value) {
      element.value.removeAttribute('src')
      element.value.load()
    }
    if (url) session.release(url)
    url = ''
  })
  return { loading, failed, playing, play, pause, started, stopped }
}
