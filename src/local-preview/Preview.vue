<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref } from 'vue'
import { createSession, readEnvelope } from '../composables/session'
import LetterCollection from '../components/LetterCollection.vue'
const session = createSession({ readEnvelope })
const { archive, status, error } = session
const opening = ref(false)
const reopen = ref<HTMLButtonElement | null>(null)
let generation = 0
let controller = new AbortController()
async function open() {
  if (opening.value) return
  const attempt = ++generation
  opening.value = true
  controller = new AbortController()
  try {
    const response = await fetch('/__preview/session', {
      cache: 'no-store',
      signal: controller.signal,
    })
    if (!response.ok) throw new Error()
    const data: unknown = await response.json()
    if (
      !data ||
      typeof data !== 'object' ||
      !('password' in data) ||
      typeof data.password !== 'string'
    )
      throw new Error()
    try {
      if (attempt !== generation) return
      await session.unlock(data.password)
    } finally {
      data.password = ''
    }
  } catch {
    if (attempt === generation) error.value = 'preview belum bisa dibuka. coba sekali lagi yaa.'
  } finally {
    if (attempt === generation) opening.value = false
  }
}
function lock() {
  generation++
  controller.abort()
  opening.value = false
  session.lock()
  void nextTick(() => reopen.value?.focus())
}
onMounted(() => {
  window.addEventListener('pagehide', lock)
  void open()
})
onBeforeUnmount(() => {
  window.removeEventListener('pagehide', lock)
  generation++
  controller.abort()
  session.lock()
})
</script>
<template>
  <aside class="sample-notice" aria-label="Preview lokal">preview lokal · untuk ditinjau</aside>
  <LetterCollection v-if="archive" :archive="archive" :session="session" @lock="lock" />
  <main v-else class="loading-view">
    <p role="status">
      {{ opening || status === 'loading' ? 'membuka preview…' : 'preview ditutup.' }}
    </p>
    <p v-if="error" role="alert">{{ error }}</p>
    <button
      ref="reopen"
      class="text-button"
      type="button"
      :disabled="opening || status === 'loading'"
      @click="open"
    >
      buka preview
    </button>
  </main>
</template>
