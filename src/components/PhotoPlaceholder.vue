<script setup lang="ts">
defineProps<{ kind: 'main' | 'detail'; language?: string }>()
</script>

<template>
  <div class="photo-placeholder" :lang="language === 'id' ? 'id' : 'en'">
    <span class="placeholder-kind">{{
      language === 'id'
        ? kind === 'main'
          ? 'Foto utama'
          : 'Foto detail'
        : kind === 'main'
          ? 'Main photograph'
          : 'Detail photograph'
    }}</span>
    <span>{{ language === 'id' ? 'Foto belum dipilih' : 'Photograph not yet chosen' }}</span>
  </div>
</template>
