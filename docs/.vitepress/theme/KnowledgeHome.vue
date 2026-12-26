<script setup lang="ts">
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

const { frontmatter } = useData<HomeContent>()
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
            <span class="group-icon" aria-hidden="true">{{ group.icon }}</span>
            <span class="group-heading">
              <span class="group-title-row">
                <span class="group-title">{{ group.title }}</span>
                <span v-if="group.meta" class="group-meta">{{ group.meta }}</span>
              </span>
              <span class="group-details">{{ group.details }}</span>
            </span>
            <span v-if="group.link" class="group-arrow" aria-hidden="true">↗</span>
          </component>

          <ul v-if="group.items && group.items.length" class="group-list">
            <li v-for="item in group.items" :key="item.link">
              <a class="group-item" :href="withBase(item.link)">
                <span>{{ item.title }}</span>
                <span class="item-arrow" aria-hidden="true">→</span>
              </a>
            </li>
          </ul>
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
  gap: 18px;
}

.group-card {
  --accent: var(--vp-c-brand-1);
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 16px;
  padding: 22px 24px 20px;
  border-radius: 16px;
  border: 1px solid color-mix(in srgb, var(--accent) 28%, var(--vp-c-divider));
  background:
    linear-gradient(180deg, color-mix(in srgb, var(--accent) 9%, var(--vp-c-bg-elv)) 0%, var(--vp-c-bg-elv) 58%);
  overflow: hidden;
  transition: transform .2s ease, border-color .2s ease, box-shadow .2s ease;
}

.group-card::before {
  content: '';
  position: absolute;
  inset: 0 0 auto 0;
  height: 3px;
  background: linear-gradient(90deg, var(--accent), color-mix(in srgb, var(--accent) 15%, transparent));
}

.group-card:hover {
  transform: translateY(-3px);
  border-color: color-mix(in srgb, var(--accent) 55%, var(--vp-c-divider));
  box-shadow: 0 14px 30px -16px color-mix(in srgb, var(--accent) 55%, transparent);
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
  border-radius: 12px;
  border: 1px solid color-mix(in srgb, var(--accent) 32%, transparent);
  background: color-mix(in srgb, var(--accent) 13%, var(--vp-c-bg-elv));
  font-size: 24px;
  line-height: 1;
}

.group-heading {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 6px;
}

.group-title-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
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
  padding: 2px 9px;
  border-radius: 999px;
  border: 1px solid color-mix(in srgb, var(--accent) 28%, transparent);
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  color: color-mix(in srgb, var(--accent) 82%, var(--vp-c-text-1));
  font-size: 12px;
  font-weight: 500;
  line-height: 1.6;
  white-space: nowrap;
}

.group-details {
  font-size: 14.5px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

.group-arrow {
  flex: none;
  margin-top: 2px;
  color: color-mix(in srgb, var(--accent) 80%, var(--vp-c-text-1));
  font-size: 20px;
  line-height: 1.2;
  transition: transform .2s ease;
}

a.group-head:hover .group-arrow {
  transform: translate(2px, -2px);
}

.group-list {
  --list-rows: 3;
  --item-h: 40px;
  --item-gap: 8px;
  list-style: none;
  margin: 0;
  padding: 14px 6px 0 0;
  border-top: 1px dashed color-mix(in srgb, var(--accent) 26%, var(--vp-c-divider));
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--item-gap);
  max-height: calc(var(--list-rows) * var(--item-h) + (var(--list-rows) - 1) * var(--item-gap));
  overflow-y: auto;
  overscroll-behavior: contain;
  scrollbar-width: thin;
  scrollbar-color: color-mix(in srgb, var(--accent) 34%, transparent) transparent;
}

.group-list::-webkit-scrollbar {
  width: 6px;
}

.group-list::-webkit-scrollbar-track {
  background: transparent;
}

.group-list::-webkit-scrollbar-thumb {
  border-radius: 999px;
  background: color-mix(in srgb, var(--accent) 30%, transparent);
}

.group-list:hover::-webkit-scrollbar-thumb {
  background: color-mix(in srgb, var(--accent) 52%, transparent);
}

.group-card.is-wide .group-list {
  --list-rows: 2;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  column-gap: 14px;
}

.group-list li {
  margin: 0;
  min-width: 0;
}

.group-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  box-sizing: border-box;
  min-height: var(--item-h);
  padding: 8px 12px;
  border-radius: 10px;
  border: 1px solid transparent;
  background: color-mix(in srgb, var(--vp-c-bg) 55%, transparent);
  color: var(--vp-c-text-1);
  font-size: 14.5px;
  line-height: 1.5;
  text-decoration: none;
  transition: background-color .18s ease, border-color .18s ease, color .18s ease;
}

.group-item:hover {
  background: color-mix(in srgb, var(--accent) 12%, var(--vp-c-bg-elv));
  border-color: color-mix(in srgb, var(--accent) 34%, transparent);
  color: color-mix(in srgb, var(--accent) 78%, var(--vp-c-text-1));
}

.item-arrow {
  flex: none;
  font-size: 14px;
  color: color-mix(in srgb, var(--accent) 70%, var(--vp-c-text-2));
  transition: transform .18s ease;
}

.group-item:hover .item-arrow {
  transform: translateX(3px);
}

.knowledge-home a:focus-visible {
  outline: 2px solid var(--accent, var(--vp-c-brand-1));
  outline-offset: 3px;
  border-radius: 10px;
}

@media (max-width: 860px) {
  .group-card.is-wide .group-list {
    --list-rows: 3;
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
    padding: 20px 18px 18px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .group-card,
  .group-item,
  .group-arrow,
  .item-arrow {
    transition: none;
  }
}

.dark .group-card {
  background: linear-gradient(180deg, color-mix(in srgb, var(--accent) 16%, var(--vp-c-bg-elv)) 0%, var(--vp-c-bg-elv) 58%);
}

.dark .group-card.is-pending {
  background: var(--vp-c-bg-elv);
}
</style>
