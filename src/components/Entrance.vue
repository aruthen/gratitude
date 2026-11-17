<script setup lang="ts">
import { ref } from 'vue'
defineProps<{ busy: boolean; error: string; demo: boolean; recovery: boolean }>()
const emit = defineEmits<{ unlock: [password: string]; sample: []; reload: [] }>()
const password = ref('')
const visible = ref(false)
const input = ref<HTMLInputElement | null>(null)
function submit() {
  emit('unlock', password.value)
  password.value = ''
  visible.value = false
}
defineExpose({ focus: () => input.value?.focus() })
</script>

<template>
  <div class="entrance-page">
    <header class="masthead">
      <a href="#main" class="wordmark">A little place for you<span class="wordmark-dot">.</span></a
      ><span class="masthead-note">A small archive of gratitude</span>
    </header>
    <main id="main" class="entrance-main">
      <div class="entrance-copy">
        <span class="eyebrow"><span class="tiny-rule"></span> A LETTER, IN ITS OWN WAY</span>
        <h1>For your<br /><em>eyes only.</em></h1>
        <p class="entrance-description">
          A few words, a few little moments.<br />A place to keep them, with gratitude.
        </p>
        <form class="unlock-form" :aria-busy="busy" @submit.prevent="submit">
          <label for="passphrase">Your passphrase</label>
          <div class="password-wrap">
            <input
              id="passphrase"
              ref="input"
              v-model="password"
              :type="visible ? 'text' : 'password'"
              autocomplete="off"
              autocapitalize="off"
              :spellcheck="false"
              :disabled="busy"
              aria-describedby="unlock-error"
              :aria-invalid="!!error"
              placeholder="Enter the words shared with you"
            /><button
              type="button"
              class="visibility-button"
              :aria-label="visible ? 'Hide passphrase' : 'Show passphrase'"
              :aria-pressed="visible"
              :disabled="busy"
              @click="visible = !visible"
            >
              {{ visible ? 'Hide' : 'Show' }}
            </button>
          </div>
          <p id="unlock-error" class="form-error" role="alert">{{ error }}</p>
          <button v-if="recovery" type="button" class="text-button" @click="emit('reload')">
            Reload this page
          </button>
          <button class="primary-button" type="submit" :disabled="busy">
            <span>{{ busy ? 'Opening your letter…' : 'Open this little place' }}</span><span
              aria-hidden="true"
              >↗</span
            >
          </button>
        </form>
        <p class="entrance-footnote">Take your time. There is nothing you need to do.</p>
      </div>
      <div class="stationery-scene" aria-hidden="true">
        <div class="stationery-caption">For all the little things.</div>
        <div class="letter-peek">
          <span>A little note</span><i>with gratitude,</i><i>always.</i>
          <div class="paper-line"></div>
        </div>
        <div class="envelope">
          <div class="envelope-back"></div>
          <div class="envelope-left"></div>
          <div class="envelope-right"></div>
          <div class="envelope-bottom"></div>
          <div class="envelope-flap"></div>
          <div class="seal"><span>g</span></div>
        </div>
        <div class="scene-folio">SOME THINGS ARE WORTH KEEPING</div>
      </div>
    </main>
    <footer class="entrance-footer">
      <span>Made with care. Kept with gratitude.</span><span class="folio">01 / A BEGINNING</span>
    </footer>
    <aside v-if="demo" class="demo-bar" aria-label="Development preview">
      <span>Local development · Sample archive uses synthetic content</span
      ><button type="button" :disabled="busy" @click="emit('sample')">
        Open sample archive <span aria-hidden="true">↗</span>
      </button>
    </aside>
  </div>
</template>
