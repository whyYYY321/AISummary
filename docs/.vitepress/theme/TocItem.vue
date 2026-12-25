<script setup lang="ts">
import { computed } from 'vue'
import type { TocNode } from './toc'

const props = defineProps<{
  node: TocNode
  depth: number
  state: { activeId: string; collapsed: Set<string> }
  toggle: (id: string) => void
}>()

const hasChildren = computed(() => props.node.children.length > 0)
const collapsible = computed(() => hasChildren.value && props.depth > 0)
const collapsed = computed(() => props.state.collapsed.has(props.node.id))
const active = computed(() => props.state.activeId === props.node.id)
</script>

<template>
  <li class="toc-item">
    <div class="toc-row" :class="{ active }">
      <button
        v-if="collapsible"
        type="button"
        class="toc-toggle"
        :aria-expanded="!collapsed"
        :aria-label="collapsed ? '展开' : '折叠'"
        @click.stop="toggle(node.id)"
      >
        <svg viewBox="0 0 12 12" width="12" height="12" aria-hidden="true">
          <path
            d="M4.2 2.4 7.8 6 4.2 9.6"
            fill="none"
            stroke="currentColor"
            stroke-width="1.6"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
      </button>
      <span v-else class="toc-toggle leaf" aria-hidden="true" />
      <a
        class="toc-link"
        :href="'#' + node.id"
        :data-id="node.id"
        :title="node.text"
        :aria-current="active ? 'location' : undefined"
      >{{ node.text }}</a>
    </div>
    <ul
      v-if="hasChildren && !(collapsible && collapsed)"
      class="toc-children"
      :class="{ root: depth === 0 }"
    >
      <TocItem
        v-for="child in node.children"
        :key="child.id"
        :node="child"
        :depth="depth + 1"
        :state="state"
        :toggle="toggle"
      />
    </ul>
  </li>
</template>

<style scoped>
.toc-item {
  list-style: none;
}

.toc-row {
  display: flex;
  align-items: center;
  min-height: 28px;
  padding-right: 6px;
  border-radius: 6px;
  transition: background-color 0.15s ease;
}

.toc-row:hover,
.toc-row.active {
  background-color: var(--vp-c-bg-soft);
}

.toc-toggle {
  flex: 0 0 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 16px;
  height: 20px;
  padding: 0;
  border: none;
  background: transparent;
  color: var(--vp-c-text-3);
  cursor: pointer;
}

.toc-toggle svg {
  transform: rotate(90deg);
  transition: transform 0.18s ease;
}

.toc-toggle[aria-expanded='false'] svg {
  transform: rotate(0deg);
}

.toc-toggle:not(.leaf):hover {
  color: var(--vp-c-text-1);
}

.toc-toggle.leaf {
  pointer-events: none;
}

.toc-link {
  flex: 1 1 auto;
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  font-size: 13px;
  line-height: 28px;
  color: var(--vp-c-text-2);
  text-decoration: none;
  transition: color 0.15s ease;
}

.toc-row:hover .toc-link,
.toc-row.active .toc-link {
  color: var(--vp-c-text-1);
}

.toc-row.active .toc-link {
  font-weight: 500;
}

.toc-children {
  margin: 0 0 0 8px;
  padding: 0 0 0 8px;
  border-left: 1px solid var(--vp-c-divider);
}

.toc-children.root {
  margin-left: 0;
  padding-left: 0;
  border-left: none;
}
</style>
