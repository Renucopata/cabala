<script setup lang="ts">
// Phase 0: no home page yet. Open the first article of the current issue.
const { data } = await useIssueArticles(108)
const first = data.value?.[0]
await navigateTo(first ? `/articulos/${first.slug}` : '/404', { redirectCode: 302 })
</script>

<template>
  <div />
</template>
