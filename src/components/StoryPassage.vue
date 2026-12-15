<script setup lang="ts">
import type { Passage } from '../../shared/content'
defineProps<{ passage: Passage }>()
</script>

<template>
  <p v-if="typeof passage === 'string'">{{ passage }}</p>
  <div v-else class="story-passage">
    <h3 v-if="passage.title" class="story-title">{{ passage.title }}</h3>
    <p v-if="passage.dateLabel" class="story-date">{{ passage.dateLabel }}</p>
    <p v-for="(paragraph, index) in passage.paragraphs" :key="index">{{ paragraph }}</p>
  </div>
</template>
