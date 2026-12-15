<script setup lang="ts">
import type { Video } from '../../shared/content'
import type { ArchiveSession } from '../composables/session'
import PrivateVideo from './PrivateVideo.vue'
defineProps<{ videos: Video[]; session: ArchiveSession }>()
</script>
<template>
  <div v-if="videos.length" class="memory-videos" lang="id">
    <PrivateVideo v-for="video in videos" :key="video.id" :video="video" :session="session" />
  </div>
</template>
