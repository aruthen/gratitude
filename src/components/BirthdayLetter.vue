<script setup lang="ts">
import { computed } from 'vue'
import type { Birthday, Photo } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import PrivateImage from './PrivateImage.vue'

const props = defineProps<{
  birthday: Birthday
  photos: Photo[]
  session: ArchiveSession
  language?: string
  demo: boolean
}>()
defineEmits<{ back: []; lock: [] }>()
const portrait = computed(() => props.photos.find((photo) => photo.id === props.birthday.photoId))
</script>

<template>
  <div class="archive-page birthday-letter">
    <header class="masthead archive-header">
      <button class="text-button letter-back" type="button" @click="$emit('back')">
        ← <span>pilih surat lain</span>
      </button>
      <button class="lock-button" type="button" @click="$emit('lock')">Close this place</button>
    </header>
    <aside v-if="demo" class="sample-notice">A sample archive · Synthetic content only.</aside>
    <main id="main" class="birthday-main letter-arrival" :lang="language">
      <section class="birthday-opening" aria-labelledby="birthday-title">
        <div>
          <h1 id="birthday-title" tabindex="-1">{{ birthday.title }}</h1>
          <div class="prose">
            <p v-for="(paragraph, index) in birthday.opening" :key="index">{{ paragraph }}</p>
          </div>
        </div>
        <figure v-if="portrait" class="birthday-portrait">
          <PrivateImage :photo="portrait" :session="session" />
        </figure>
      </section>
      <div class="birthday-prose prose">
        <p v-for="(paragraph, index) in birthday.appreciation" :key="index">{{ paragraph }}</p>
      </div>
      <section
        v-for="(writing, index) in birthday.writing"
        :key="index"
        class="birthday-writing"
        :aria-label="`Writing ${index + 1}`"
      >
        <blockquote>
          <p :lang="writing.language">{{ writing.quote }}</p>
          <footer>
            <a :href="writing.sourceUrl" target="_blank" rel="noopener noreferrer"
              >{{ writing.author }} <span aria-hidden="true">↗</span></a
            >
          </footer>
        </blockquote>
        <div class="prose">
          <p v-for="(paragraph, responseIndex) in writing.response" :key="responseIndex">
            {{ paragraph }}
          </p>
        </div>
      </section>
      <div class="birthday-prose prose">
        <p v-for="(paragraph, index) in birthday.encouragement" :key="index">{{ paragraph }}</p>
      </div>
      <div class="birthday-closing prose">
        <p v-for="(paragraph, index) in birthday.closing" :key="index">{{ paragraph }}</p>
      </div>
    </main>
    <footer class="archive-footer">
      <span>A little place for you.</span><span>Made with care. Kept with gratitude.</span>
    </footer>
  </div>
</template>
