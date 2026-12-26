<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, reactive } from 'vue'
import { useData, withBase } from 'vitepress'

interface HomeLink {
  title: string
  link: string
}

interface HomeGroup {
  key: string
  icon: string
  color: string
  title: string
  meta?: string
  details: string
  link?: string
  wide?: boolean
  pending?: boolean
  items?: HomeLink[]
}

interface HomeContent {
  hero: {
    name: string
    text: string
    tagline?: string
    actions: { text: string; link: string }[]
  }
  groups: HomeGroup[]
}

interface ListState {
  scrollable: boolean
  atEnd: boolean
}

const { frontmatter } = useData<HomeContent>()

// 每个卡片子列表的滚动状态：是否有更多内容、是否已滚到底部
const listState = reactive<Record<string, ListState>>({})

function syncList(el: HTMLElement) {
  const key = el.dataset.key
  if (!key) return
  const scrollable = el.scrollHeight > el.clientHeight + 2
  const atEnd = !scrollable || el.scrollTop + el.clientHeight >= el.scrollHeight - 2
  const prev = listState[key]
  if (!prev || prev.scrollable !== scrollable || prev.atEnd !== atEnd) {
    listState[key] = { scrollable, atEnd }
  }
}

function onListScroll(event: Event) {
  syncList(event.currentTarget as HTMLElement)
}

function refreshLists() {
  document
    .querySelectorAll<HTMLElement>('.knowledge-home .group-list')
    .forEach((el) => syncList(el))
}

let resizeFrame = 0
function onResize() {
  if (resizeFrame) cancelAnimationFrame(resizeFrame)
  resizeFrame = requestAnimationFrame(() => {
    resizeFrame = 0
    refreshLists()
  })
}

onMounted(async () => {
  await nextTick()
  refreshLists()
  window.addEventListener('resize', onResize, { passive: true })
})

onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  if (resizeFrame) cancelAnimationFrame(resizeFrame)
})
</script>

<template>
  <main class="knowledge-home">
    <section class="home-intro" aria-labelledby="home-title">
      <h1 id="home-title">{{ frontmatter.hero.name }}</h1>
      <p class="intro-subtitle">{{ frontmatter.hero.text }}</p>
      <p v-if="frontmatter.hero.tagline" class="intro-description">{{ frontmatter.hero.tagline }}</p>
      <a
        v-for="action in frontmatter.hero.actions"
        :key="action.link"
        class="intro-action"
        :href="withBase(action.link)"
      >
        {{ action.text }} <span aria-hidden="true">→</span>
      </a>
    </section>

    <section class="home-library" aria-labelledby="library-title">
      <h2 id="library-title">笔记入口</h2>
      <div class="group-grid">
        <article
          v-for="group in frontmatter.groups"
          :key="group.key"
          class="group-card"
          :class="{ 'is-wide': group.wide, 'is-pending': group.pending }"
          :style="{ '--accent': group.color }"
        >
          <component
            :is="group.link ? 'a' : 'div'"
            class="group-head"
            :href="group.link ? withBase(group.link) : undefined"
          >
            <span class="group-icon" aria-hidden="true">
              <span class="group-icon-glyph">{{ group.icon }}</span>
            </span>
            <span class="group-heading">
              <span class="group-title-row">
                <span class="group-title">{{ group.title }}</span>
                <span v-if="group.meta" class="group-meta">{{ group.meta }}</span>
              </span>
              <span class="group-details">{{ group.details }}</span>
            </span>
            <span v-if="group.link" class="group-arrow" aria-hidden="true">↗</span>
          </component>

          <div
            v-if="group.items && group.items.length"
            class="group-list-wrap"
            :class="{
              'is-scrollable': listState[group.key]?.scrollable,
              'is-at-end': listState[group.key]?.atEnd
            }"
          >
            <ul class="group-list" :data-key="group.key" @scroll.passive="onListScroll">
              <li v-for="item in group.items" :key="item.link">
                <a class="group-item" :href="withBase(item.link)">
                  <span class="item-label">{{ item.title }}</span>
                  <span class="item-arrow" aria-hidden="true">→</span>
                </a>
              </li>
            </ul>
          </div>
        </article>
      </div>
    </section>
  </main>
</template>

<style scoped>
.knowledge-home {
  width: min(100% - 64px, 1120px);
  margin: 0 auto;
  padding: clamp(48px, 7vw, 104px) 0 clamp(56px, 7vw, 100px);
}

.home-intro {
  padding: 0 0 clamp(44px, 6vw, 80px);
}

.home-intro h1 {
  margin: 0;
  font-size: clamp(42px, 6vw, 76px);
  font-family: var(--reading-serif);
  font-weight: 500;
  line-height: 1.14;
  letter-spacing: -.045em;
  color: var(--vp-c-text-1);
}

.intro-subtitle {
  margin: 16px 0 0;
  font-size: clamp(22px, 3vw, 36px);
  font-family: var(--reading-serif);
  font-weight: 500;
  line-height: 1.35;
  color: var(--vp-c-text-1);
}

.intro-description {
  max-width: 640px;
  margin: 14px 0 0;
  font-size: 17px;
  line-height: 1.75;
  color: var(--vp-c-text-2);
}

.intro-action {
  display: inline-flex;
  align-items: center;
  gap: 18px;
  margin-top: 26px;
  padding: 11px 20px;
  border-radius: 10px;
  background: var(--vp-button-brand-bg);
  color: #fff;
  font-size: 15px;
  font-weight: 600;
  line-height: 24px;
  text-decoration: none;
}

.intro-action:hover {
  background: var(--vp-button-brand-hover-bg);
}

.home-library h2 {
  margin: 0 0 22px;
  font-size: clamp(24px, 3vw, 32px);
  font-family: var(--reading-serif);
  font-weight: 600;
  line-height: 1.3;
  color: var(--vp-c-text-1);
}

.group-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}

.group-card {
  --accent: var(--vp-c-brand-1);
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 18px;
  padding: 22px 24px;
  border-radius: 18px;
  border: 1px solid color-mix(in srgb, var(--accent) 24%, var(--vp-c-divider));
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--accent) 8%, var(--vp-c-bg-elv)) 0%, var(--vp-c-bg-elv) 58%);
  overflow: hidden;
  transition: transform .22s ease, border-color .22s ease, box-shadow .22s ease;
}

.group-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background: linear-gradient(90deg, var(--accent), color-mix(in srgb, var(--accent) 12%, transparent));
  opacity: .9;
  transition: opacity .22s ease;
}

.group-card:hover {
  transform: translateY(-3px);
  border-color: color-mix(in srgb, var(--accent) 48%, var(--vp-c-divider));
  box-shadow: 0 18px 34px -20px color-mix(in srgb, var(--accent) 52%, transparent);
}

.group-card:hover::before {
  opacity: 1;
}

.group-card.is-wide {
  grid-column: 1 / -1;
}

.group-card.is-pending {
  border-style: dashed;
  background: var(--vp-c-bg-elv);
}

.group-card.is-pending::before {
  opacity: .45;
}

.group-head {
  display: flex;
  align-items: flex-start;
  gap: 14px;
  color: inherit;
  text-decoration: none;
}

div.group-head {
  cursor: default;
}

.group-icon {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 13px;
  border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
  background:
    linear-gradient(150deg, color-mix(in srgb, var(--accent) 22%, var(--vp-c-bg-elv)), color-mix(in srgb, var(--accent) 8%, var(--vp-c-bg-elv)));
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .55);
}

.group-icon-glyph {
  font-size: 23px;
  line-height: 1;
  filter: drop-shadow(0 1px 1px rgba(0, 0, 0, .08));
}

.group-heading {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding-top: 1px;
}

.group-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  min-height: 28px;
}

.group-title {
  font-size: 21px;
  font-weight: 650;
  line-height: 1.35;
  color: var(--vp-c-text-1);
  transition: color .18s ease;
}

a.group-head:hover .group-title {
  color: var(--accent);
}

.group-meta {
  padding: 2px 10px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--accent) 24%, transparent);
  background: color-mix(in srgb, var(--accent) 10%, transparent);
  color: color-mix(in srgb, var(--accent) 80%, var(--vp-c-text-1));
  font-size: 12px;
  font-weight: 600;
  line-height: 1.55;
  white-space: nowrap;
}

.group-details {
  display: block;
  font-size: 14.5px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

a.group-head:hover .group-arrow {
  background: var(--accent);
  border-color: var(--accent);
  color: #fff;
  transform: translate(2px, -2px);
}

.group-arrow {
  flex: none;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 30px;
  height: 30px;
  margin-top: -1px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--accent) 26%, transparent);
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  color: color-mix(in srgb, var(--accent) 78%, var(--vp-c-text-1));
  font-size: 16px;
  line-height: 1;
  transition: background-color .2s ease, border-color .2s ease, color .2s ease, transform .2s ease;
}

.group-list-wrap {
  position: relative;
  /* 同排卡片等高时，让列表统一贴底排列，标题与分隔线自动对齐 */
  margin-top: auto;
  padding-top: 14px;
  border-top: 1px solid color-mix(in srgb, var(--accent) 20%, var(--vp-c-divider));
}

/* 还有未显示的条目时，在列表底部做渐隐提示 */
.group-list-wrap::after {
  content: '';
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 24px;
  border-radius: 0 0 10px 10px;
  background: linear-gradient(to bottom, transparent, var(--vp-c-bg-elv) 90%);
  opacity: 0;
  pointer-events: none;
  transition: opacity .2s ease;
}

.group-list-wrap.is-scrollable:not(.is-at-end)::after {
  opacity: 1;
}

.group-list {
  --list-rows: 3;
  --item-h: 42px;
  --item-gap: 8px;
  list-style: none;
  margin: 0;
  padding: 0 6px 0 0;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--item-gap);
  max-height: calc(var(--list-rows) * var(--item-h) + (var(--list-rows) - 1) * var(--item-gap));
  overflow-y: auto;
  overscroll-behavior: contain;
  /* Firefox：原生细滚动条 */
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--accent) 30%, transparent) transparent;
}

/* Chromium / Safari：自绘 5px 细滚动条，去掉上下箭头按钮 */
@supports selector(::-webkit-scrollbar) {
  .group-list {
    scrollbar-width: auto;
    scrollbar-color: auto;
  }

  .group-list::-webkit-scrollbar {
    width: 5px;
    height: 5px;
  }

  .group-list::-webkit-scrollbar-button {
    display: none;
    width: 0;
    height: 0;
  }

  .group-list::-webkit-scrollbar-track {
    background: transparent;
  }

  .group-list::-webkit-scrollbar-thumb {
    border-radius: 999px;
    background: color-mix(in srgb, var(--accent) 28%, transparent);
  }

  .group-list:hover::-webkit-scrollbar-thumb {
    background: color-mix(in srgb, var(--accent) 50%, transparent);
  }
}

/* 宽卡片直接展示全部条目，不再出现内部滚动与裁切 */
.group-card.is-wide .group-list {
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 12px;
  max-height: none;
  overflow: visible;
  padding-right: 0;
}

.group-card.is-wide .group-list-wrap::after {
  display: none;
}

.group-list li {
  margin: 0;
  min-width: 0;
  height: var(--item-h);
}

.group-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  box-sizing: border-box;
  height: var(--item-h);
  padding: 0 12px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: color-mix(in srgb, var(--vp-c-bg) 48%, transparent);
  color: var(--vp-c-text-1);
  font-size: 14.5px;
  line-height: 1.5;
  text-decoration: none;
  transition: background-color .18s ease, border-color .18s ease, color .18s ease;
}

.group-item:hover {
  background: color-mix(in srgb, var(--accent) 12%, var(--vp-c-bg-elv));
  border-color: color-mix(in srgb, var(--accent) 32%, transparent);
  color: color-mix(in srgb, var(--accent) 78%, var(--vp-c-text-1));
}

.item-label {
  min-width: 0;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.item-arrow {
  flex: none;
  font-size: 13px;
  color: color-mix(in srgb, var(--accent) 70%, var(--vp-c-text-2));
  opacity: .5;
  transform: translateX(-2px);
  transition: transform .18s ease, opacity .18s ease;
}

.group-item:hover .item-arrow,
.group-item:focus-visible .item-arrow {
  opacity: 1;
  transform: translateX(0);
}

.knowledge-home a:focus-visible {
  outline: 2px solid var(--accent, var(--vp-c-brand-1));
  outline-offset: 3px;
  border-radius: 10px;
}

@media (max-width: 860px) {
  .group-card.is-wide .group-list {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 640px) {
  .knowledge-home {
    width: calc(100% - 40px);
    padding-top: 44px;
  }

  .group-grid {
    grid-template-columns: 1fr;
    gap: 14px;
  }

  .group-card {
    padding: 20px 18px;
    gap: 16px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .group-card,
  .group-item,
  .group-arrow,
  .item-arrow,
  .group-list-wrap::after {
    transition: none;
  }
}

.dark .group-card {
  background: linear-gradient(180deg, color-mix(in srgb, var(--accent) 15%, var(--vp-c-bg-elv)) 0%, var(--vp-c-bg-elv) 58%);
}

.dark .group-card.is-pending {
  background: var(--vp-c-bg-elv);
}

.dark .group-icon {
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, .08);
}
</style>
