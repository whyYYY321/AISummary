<script setup lang="ts">
import { useData, withBase } from 'vitepress'

interface HomeContent {
  hero: {
    name: string
    text: string
    tagline?: string
    actions: { text: string; link: string }[]
  }
  features: { title: string; details: string; link: string }[]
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
      <h2 id="library-title">学习与项目</h2>
      <div class="library-grid">
        <a
          v-for="feature in frontmatter.features"
          :key="feature.link"
          class="library-entry"
          :href="withBase(feature.link)"
        >
          <div>
            <h3>{{ feature.title }}</h3>
            <p>{{ feature.details }}</p>
          </div>
          <span class="entry-arrow" aria-hidden="true">↗</span>
        </a>
      </div>
    </section>
  </main>
</template>

<style scoped>
.knowledge-home {
  width: min(100% - 64px, 1080px);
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

.library-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
}

.library-entry {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  min-height: 132px;
  padding: 24px 26px;
  border-radius: 12px;
  border: 1px solid var(--vp-c-divider);
  background: var(--vp-c-bg-elv);
  color: var(--vp-c-text-1);
  text-decoration: none;
  transition: background-color .18s ease, border-color .18s ease;
}

.library-entry:hover {
  background: var(--vp-c-bg-soft);
  border-color: var(--vp-c-border);
}

.library-entry h3 {
  margin: 0;
  font-size: 21px;
  font-weight: 650;
  line-height: 1.4;
}

.library-entry p {
  margin: 8px 0 0;
  font-size: 15px;
  line-height: 1.65;
  color: var(--vp-c-text-2);
}

.library-grid > .library-entry:last-child:nth-child(odd) {
  grid-column: 1 / -1;
}

.entry-arrow {
  flex: none;
  color: var(--vp-c-brand-1);
  font-size: 20px;
  line-height: 1.4;
}

.knowledge-home a:focus-visible {
  outline: 2px solid var(--vp-c-brand-1);
  outline-offset: 4px;
}

@media (max-width: 640px) {
  .knowledge-home {
    width: calc(100% - 40px);
    padding-top: 44px;
  }

  .library-grid {
    grid-template-columns: 1fr;
    gap: 12px;
  }

  .library-entry {
    min-height: 0;
    padding: 20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .library-entry {
    transition: none;
  }
}
</style>
