<script setup lang="ts">
import {
  defineAsyncComponent,
  defineComponent,
  h,
  nextTick,
  onBeforeUnmount,
  onErrorCaptured,
  onMounted,
  ref,
} from 'vue'
import { createSession, readEnvelope } from './composables/session'
import Entrance from './components/Entrance.vue'

const session = createSession({ readEnvelope })
const entrance = ref<InstanceType<typeof Entrance> | null>(null)
const { status, archive, error } = session
const isDev = import.meta.env.DEV
const viewError = ref(false)
const LetterCollection = defineAsyncComponent({
  loader: () => import('./components/LetterCollection.vue'),
  loadingComponent: defineComponent({
    setup: () => () =>
      h('main', { id: 'main', class: 'loading-view' }, [
        h('p', { role: 'status' }, 'Opening this little place…'),
        h('button', { class: 'text-button', onClick: lock }, 'Close this place'),
      ]),
  }),
  delay: 0,
  timeout: 15000,
  onError: (_cause, _retry, fail) => {
    recoverView()
    fail()
  },
})
function recoverView() {
  lock()
  error.value = 'This page could not finish opening. Reload and try again.'
  viewError.value = true
}
onErrorCaptured(() => {
  recoverView()
  return false
})
function reload() {
  window.location.reload()
}
function lock() {
  viewError.value = false
  session.lock()
  void nextTick(() => entrance.value?.focus())
}
function hide() {
  session.lock()
}
onMounted(() => {
  window.addEventListener('pagehide', hide)
  window.addEventListener('pageshow', restore)
})
function restore(event: PageTransitionEvent) {
  if (event.persisted) lock()
}
onBeforeUnmount(() => {
  window.removeEventListener('pagehide', hide)
  window.removeEventListener('pageshow', restore)
  session.lock()
})
async function sample() {
  if (!isDev) return
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}__demo/session`, { cache: 'no-store' })
    if (!response.ok) throw new Error()
    const result = (await response.json()) as { password: string }
    try {
      await session.unlock(result.password)
    } finally {
      result.password = ''
    }
  } catch {
    error.value = 'The sample archive is unavailable.'
  }
}
</script>

<template>
  <a class="skip-link" href="#main">Skip to content</a>
  <Entrance
    v-if="!archive"
    ref="entrance"
    :busy="status === 'loading'"
    :error="error"
    :demo="isDev"
    :recovery="viewError"
    @unlock="session.unlock"
    @sample="sample"
    @reload="reload"
  />
  <LetterCollection v-else :archive="archive" :session="session" @lock="lock" />
</template>
