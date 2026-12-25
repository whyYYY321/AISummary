<script setup lang="ts">
import { onBeforeUnmount, onMounted, reactive, ref } from 'vue'
import { onContentUpdated } from 'vitepress'
import TocItem from './TocItem.vue'
import type { TocNode } from './toc'

const roots = ref<TocNode[]>([])
const rootEl = ref<HTMLElement | null>(null)

const state = reactive({
  activeId: '',
  collapsed: new Set<string>()
})

let ordered: { id: string; el: HTMLElement }[] = []
const parentOf = new Map<string, string | null>()
let rafId = 0

function headingText(el: HTMLElement): string {
  let text = ''
  for (const node of Array.from(el.childNodes)) {
    if (node.nodeType === Node.ELEMENT_NODE) {
      const child = node as HTMLElement
      if (
        child.classList.contains('header-anchor') ||
        child.classList.contains('VPBadge') ||
        child.classList.contains('ignore-header')
      ) {
        continue
      }
      text += child.textContent ?? ''
    } else if (node.nodeType === Node.TEXT_NODE) {
      text += node.textContent ?? ''
    }
  }
  return text.trim()
}

function buildTree() {
  const elements = Array.from(
    document.querySelectorAll<HTMLElement>('.vp-doc :where(h1,h2,h3,h4,h5,h6)')
  ).filter((el) => el.id && el.hasChildNodes())

  const tree: TocNode[] = []
  const stack: TocNode[] = []
  ordered = []
  parentOf.clear()

  for (const el of elements) {
    const node: TocNode = {
      id: el.id,
      text: headingText(el),
      level: Number(el.tagName[1]),
      children: []
    }
    if (!node.text) continue

    while (stack.length && stack[stack.length - 1].level >= node.level) {
      stack.pop()
    }
    const parent = stack[stack.length - 1] ?? null
    if (parent) parent.children.push(node)
    else tree.push(node)
    parentOf.set(node.id, parent ? parent.id : null)
    stack.push(node)
    ordered.push({ id: node.id, el })
  }

  roots.value = tree
}

function toggle(id: string) {
  if (state.collapsed.has(id)) state.collapsed.delete(id)
  else state.collapsed.add(id)
}

function expandAncestors(id: string) {
  let parent = parentOf.get(id) ?? null
  while (parent) {
    state.collapsed.delete(parent)
    parent = parentOf.get(parent) ?? null
  }
}

function keepActiveVisible(id: string) {
  const nav = rootEl.value
  if (!nav) return
  const container = nav.closest<HTMLElement>('.aside-container')
  if (!container) return
  const link = Array.from(nav.querySelectorAll<HTMLElement>('.toc-link')).find(
    (el) => el.dataset.id === id
  )
  if (!link) return
  const linkRect = link.getBoundingClientRect()
  const boxRect = container.getBoundingClientRect()
  const topLimit = boxRect.top + 56
  const bottomLimit = boxRect.bottom - 48
  if (linkRect.top < topLimit) {
    container.scrollTop += linkRect.top - topLimit - 8
  } else if (linkRect.bottom > bottomLimit) {
    container.scrollTop += linkRect.bottom - bottomLimit + 8
  }
}

function updateActive() {
  if (!ordered.length) return

  let activeId = ordered[0].id
  const offset = 96
  for (const item of ordered) {
    if (item.el.getBoundingClientRect().top - offset <= 0) activeId = item.id
    else break
  }

  const doc = document.documentElement
  if (window.innerHeight + window.scrollY >= doc.scrollHeight - 2) {
    activeId = ordered[ordered.length - 1].id
  }

  if (state.activeId !== activeId) {
    state.activeId = activeId
    expandAncestors(activeId)
    requestAnimationFrame(() => keepActiveVisible(activeId))
  }
}

function onScroll() {
  if (rafId) return
  rafId = requestAnimationFrame(() => {
    rafId = 0
    updateActive()
  })
}

function refresh() {
  buildTree()
  state.activeId = ''
  updateActive()
}

onMounted(() => {
  refresh()
  window.addEventListener('scroll', onScroll, { passive: true })
  window.addEventListener('resize', onScroll, { passive: true })
})

onContentUpdated(() => {
  refresh()
})

onBeforeUnmount(() => {
  window.removeEventListener('scroll', onScroll)
  window.removeEventListener('resize', onScroll)
  if (rafId) cancelAnimationFrame(rafId)
})
</script>

<template>
  <nav v-if="roots.length" ref="rootEl" class="toc-tree" aria-label="本页目录">
    <div class="toc-title">本页目录</div>
    <ul class="toc-root">
      <TocItem
        v-for="node in roots"
        :key="node.id"
        :node="node"
        :depth="0"
        :state="state"
        :toggle="toggle"
      />
    </ul>
  </nav>
</template>

<style scoped>
.toc-tree {
  width: 100%;
}

.toc-title {
  margin-bottom: 6px;
  font-size: 14px;
  font-weight: 600;
  line-height: 32px;
  letter-spacing: 0.04em;
}

.toc-root {
  margin: 0;
  padding: 0;
  list-style: none;
}
</style>
