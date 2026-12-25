<script setup lang="ts">
import DefaultTheme from 'vitepress/theme'
import TocTree from './TocTree.vue'

const { Layout } = DefaultTheme
</script>

<template>
  <Layout>
    <template #aside-outline-before>
      <TocTree />
    </template>
  </Layout>
</template>
