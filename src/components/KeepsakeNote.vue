<script setup lang="ts">
import { ref, useId } from 'vue'
const turned = ref(false)
const faceId = useId()
</script>

<template>
  <div class="keepsake-scene">
    <span class="note-clip" aria-hidden="true"></span>
    <button
      class="keepsake-note"
      :class="{ 'is-turned': turned }"
      type="button"
      :aria-label="turned ? 'Return to the front of the note' : 'Turn the note over'"
      :aria-pressed="turned"
      :aria-describedby="faceId"
      @click="turned = !turned"
    >
      <span class="note-edition">A LITTLE PLACE <span aria-hidden="true">↗</span></span>
      <span :id="faceId" :key="String(turned)" class="note-face">
        <template v-if="turned">
          <span class="note-salutation">Take your time.</span>
          <span class="note-message">Nothing to answer.<br />Just a place to read.</span>
          <span class="note-signature">with gratitude, always.</span>
        </template>
        <template v-else>
          <span class="note-kicker">FOR THE LITTLE THINGS</span>
          <span class="note-title">a little<br /><em>thank you.</em></span>
          <span class="note-signature">Some things are worth keeping.</span>
        </template>
      </span>
      <span class="note-bottom"
        >{{ turned ? 'THE OTHER SIDE' : 'A NOTE, JUST FOR YOU'
        }}<span aria-hidden="true">↔</span></span
      >
    </button>
    <p class="object-hint">
      A little note. A lot of gratitude.<br /><span>Click or tap to turn it over.</span>
    </p>
  </div>
</template>
