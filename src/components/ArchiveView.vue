<script setup lang="ts">
import { computed, nextTick, onMounted, onBeforeUnmount } from 'vue'
import type { ArchiveContent } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import MemoryGallery from './MemoryGallery.vue'
import KeepsakeNote from './KeepsakeNote.vue'
import ColorNote from './ColorNote.vue'
import StoryPassage from './StoryPassage.vue'
import MemoryVideos from './MemoryVideos.vue'
import PhotoCanvas from './PhotoCanvas.vue'
const props = defineProps<{ archive: ArchiveContent; session: ArchiveSession }>()
const remainingPhotos = computed(() => {
  const used = new Set(props.archive.memories.map((memory) => memory.photoId))
  used.add(props.archive.birthday?.photoId)
  return props.archive.photos.filter((photo) => !used.has(photo.id))
})
defineEmits<{ lock: []; back: [] }>()
const chapters = [
  ['thanks', 'Before anything else'],
  ['moments', 'Our little moments'],
  ['colors', 'The colors you brought'],
  ['growth', 'Growing in our own ways'],
  ['wishes', 'My wishes for you'],
  ['closing', 'A little note for you'],
] as const
function navigate(id: string, update = true) {
  const target = document.getElementById(id) ?? document.getElementById('thanks')
  if (update && location.hash !== `#${target?.id ?? 'thanks'}`)
    history.pushState(null, '', `#${target?.id ?? 'thanks'}`)
  target?.focus({ preventScroll: true })
  target?.scrollIntoView({
    behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
    block: 'start',
  })
}
function hashChanged() {
  navigate(location.hash.slice(1), false)
}
onMounted(() => {
  void nextTick(() => hashChanged())
  window.addEventListener('hashchange', hashChanged)
})
onBeforeUnmount(() => window.removeEventListener('hashchange', hashChanged))
</script>
<template>
  <div class="archive-page" :class="{ 'is-sample': archive.mode === 'demo' }">
    <div class="opening-envelope" aria-hidden="true"><span></span></div>
    <header class="masthead archive-header">
      <button class="text-button letter-back" type="button" @click="$emit('back')">
        ← <span>pilih surat lain</span>
      </button>
      <button class="lock-button" type="button" @click="$emit('lock')">
        <svg aria-hidden="true" viewBox="0 0 20 20">
          <rect x="5" y="9" width="10" height="8" rx="1" />
          <path d="M7 9V6a3 3 0 0 1 6 0v3" /></svg
        >Close this place
      </button>
    </header>
    <aside v-if="archive.mode === 'demo'" class="sample-notice">
      A sample archive · Bracketed text and illustrations are placeholders, not personal memories.
    </aside>
    <nav class="chapter-nav" aria-label="Chapters">
      <ol>
        <li v-for="([id, label], index) in chapters" :key="id">
          <a :href="`#${id}`" @click.prevent="navigate(id)"
            ><span>{{ String(index + 1).padStart(2, '0') }}</span
            >{{ label }}</a
          >
        </li>
      </ol>
    </nav>
    <main id="main">
      <section class="chapter opening-chapter" aria-labelledby="thanks">
        <div class="opening-layout">
          <div class="opening-letter">
            <p class="greeting" :lang="archive.language">{{ archive.greeting }}</p>
            <h1 id="thanks" tabindex="-1">Before anything else,<br /><em>thank you.</em></h1>
            <div class="prose" :lang="archive.language">
              <StoryPassage
                v-for="(paragraph, index) in archive.chapters.thanks"
                :key="index"
                :passage="paragraph"
              />
            </div>
            <a class="chapter-link" href="#moments" @click.prevent="navigate('moments')"
              >A few little moments <span aria-hidden="true">↓</span></a
            >
          </div>
          <KeepsakeNote />
        </div>
      </section>
      <section class="chapter moments-chapter" aria-labelledby="moments">
        <h2 id="moments" tabindex="-1">Our little <em>moments.</em></h2>
        <MemoryGallery :archive="archive" :session="session" />
        <MemoryVideos :videos="archive.videos ?? []" :session="session" />
      </section>
      <section class="chapter colors-chapter" aria-labelledby="colors">
        <div class="split-story">
          <h2 id="colors" tabindex="-1">The colors<br />you <em>brought.</em></h2>
          <div class="prose color-notes">
            <p class="color-notes-hint">
              Pull a note gently and let go. Tap to give it a little sway.
            </p>
            <ColorNote
              v-for="(paragraph, index) in archive.chapters.colors"
              :key="index"
              :text="paragraph"
              :index="index"
              :lang="archive.language"
            />
          </div>
        </div>
      </section>
      <section class="chapter growth-chapter" aria-labelledby="growth">
        <h2 id="growth" tabindex="-1">Growing in<br /><em>our own ways.</em></h2>
        <div class="prose" :lang="archive.language">
          <StoryPassage
            v-for="(paragraph, index) in archive.chapters.growth"
            :key="index"
            :passage="paragraph"
          />
        </div>
      </section>
      <section class="chapter wishes-chapter" aria-labelledby="wishes">
        <h2 id="wishes" tabindex="-1">My wishes <em>for you.</em></h2>
        <p v-if="archive.wishes.length" class="section-hint">
          A few notes to open in your own time.
        </p>
        <div v-if="archive.wishes.length" class="wish-list" :lang="archive.language">
          <details v-for="(wish, index) in archive.wishes" :key="wish.id">
            <summary>
              <span class="wish-index">{{ String(index + 1).padStart(2, '0') }}</span><span>{{
                wish.title
              }}</span
              ><span class="wish-plus" aria-hidden="true">+</span>
            </summary>
            <div class="wish-body prose">
              <p v-for="(paragraph, p) in wish.paragraphs" :key="p">{{ paragraph }}</p>
            </div>
          </details>
        </div>
        <p v-else class="empty-state">There are no small letters here yet.</p>
      </section>
      <section class="chapter closing-chapter" aria-labelledby="closing">
        <h2 id="closing" tabindex="-1">A little note<br /><em>for you.</em></h2>
        <div class="prose" :lang="archive.language">
          <StoryPassage
            v-for="(paragraph, index) in archive.chapters.closing"
            :key="index"
            :passage="paragraph"
          />
        </div>
        <a class="chapter-link" href="#thanks" @click.prevent="navigate('thanks')"
          >Read from the beginning <span aria-hidden="true">↑</span></a
        >
      </section>
      <PhotoCanvas
        v-if="remainingPhotos.length"
        :photos="remainingPhotos"
        :session="session"
        @lock="$emit('lock')"
      />
    </main>
    <footer class="archive-footer">
      <span>A little place for you.</span><span>Made with care. Kept with gratitude.</span>
    </footer>
  </div>
</template>
