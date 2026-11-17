<script setup lang="ts">
import { nextTick, onMounted, onBeforeUnmount } from 'vue'
import type { ArchiveContent } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import MemoryGallery from './MemoryGallery.vue'
import KeepsakeNote from './KeepsakeNote.vue'
defineProps<{ archive: ArchiveContent; session: ArchiveSession }>()
defineEmits<{ lock: [] }>()
const chapters = [
  ['thanks', 'Before anything else'],
  ['moments', 'Our little moments'],
  ['colors', 'The colors you brought'],
  ['growth', 'Growing in our own ways'],
  ['wishes', 'My wishes for you'],
  ['closing', 'With gratitude, always'],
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
      <a class="wordmark" href="#thanks" @click.prevent="navigate('thanks')"
        >A little place for you<span class="wordmark-dot">.</span></a
      ><button class="lock-button" type="button" @click="$emit('lock')">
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
      <span class="eyebrow">INSIDE THIS LETTER</span>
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
        <span class="chapter-marker">01 <span></span> BEFORE ANYTHING ELSE</span>
        <div class="opening-layout">
          <div class="opening-letter">
            <p class="greeting">{{ archive.greeting }}</p>
            <h1 id="thanks" tabindex="-1">Before anything else,<br /><em>thank you.</em></h1>
            <div class="prose">
              <p v-for="(paragraph, index) in archive.chapters.thanks" :key="index">
                {{ paragraph }}
              </p>
            </div>
            <a class="chapter-link" href="#moments" @click.prevent="navigate('moments')"
              >A few little moments <span aria-hidden="true">↓</span></a
            >
          </div>
          <KeepsakeNote />
        </div>
      </section>
      <section class="chapter moments-chapter" aria-labelledby="moments">
        <span class="chapter-marker">02 <span></span> THE THINGS WE KEEP</span>
        <h2 id="moments" tabindex="-1">Our little <em>moments.</em></h2>
        <MemoryGallery :archive="archive" :session="session" />
      </section>
      <section class="chapter colors-chapter" aria-labelledby="colors">
        <span class="chapter-marker">03 <span></span> A LITTLE MORE COLOR</span>
        <div class="split-story">
          <h2 id="colors" tabindex="-1">The colors<br />you <em>brought.</em></h2>
          <div class="prose color-notes">
            <p v-for="(paragraph, index) in archive.chapters.colors" :key="index">
              <span class="color-note-number" aria-hidden="true">{{
                String(index + 1).padStart(2, '0')
              }}</span>{{ paragraph }}
            </p>
          </div>
        </div>
      </section>
      <section class="chapter growth-chapter" aria-labelledby="growth">
        <span class="chapter-marker">04 <span></span> ROOM TO GROW</span>
        <h2 id="growth" tabindex="-1">Growing in<br /><em>our own ways.</em></h2>
        <div class="prose">
          <p v-for="(paragraph, index) in archive.chapters.growth" :key="index">{{ paragraph }}</p>
        </div>
      </section>
      <section class="chapter wishes-chapter" aria-labelledby="wishes">
        <span class="chapter-marker">05 <span></span> A FEW SMALL LETTERS</span>
        <h2 id="wishes" tabindex="-1">My wishes <em>for you.</em></h2>
        <p v-if="archive.wishes.length" class="section-hint">
          A few notes to open in your own time.
        </p>
        <div v-if="archive.wishes.length" class="wish-list">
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
        <span class="chapter-marker">06 <span></span> NOTHING ASKED, ONLY GIVEN</span>
        <h2 id="closing" tabindex="-1">With gratitude,<br /><em>always.</em></h2>
        <div class="prose">
          <p v-for="(paragraph, index) in archive.chapters.closing" :key="index">{{ paragraph }}</p>
        </div>
        <a class="chapter-link" href="#thanks" @click.prevent="navigate('thanks')"
          >Read from the beginning <span aria-hidden="true">↑</span></a
        >
      </section>
    </main>
    <footer class="archive-footer">
      <span>A little place for you.</span><span>Made with care. Kept with gratitude.</span>
    </footer>
  </div>
</template>
