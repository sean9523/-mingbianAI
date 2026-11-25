<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/icons/AppIcon.vue'
import KnowledgeCard from '@/components/business/KnowledgeCard.vue'
import KnowledgeDrawer from '@/components/business/KnowledgeDrawer.vue'
import type { IconName } from '@/components/icons/icon-names'
import { KNOWLEDGE_CATEGORY_LIST, isKnowledgeCategory } from '@/data/knowledge-categories'
import { featuredArticle, knowledgeList, totalKnowledgeCount } from '@/data/knowledge'
import type { KnowledgeArticle, KnowledgeCategory } from '@/types/knowledge'

interface FilterTab {
  value: KnowledgeCategory | null
  label: string
  icon?: IconName
}

const tabs: FilterTab[] = [
  { value: null, label: '全部' },
  ...KNOWLEDGE_CATEGORY_LIST.map((meta) => ({
    value: meta.value,
    label: meta.label,
    icon: meta.icon,
  })),
]

const route = useRoute()
const router = useRouter()

const activeCategory = computed<KnowledgeCategory | null>(() => {
  const raw = route.query.category
  return typeof raw === 'string' && isKnowledgeCategory(raw) ? raw : null
})

const featuredView = computed(() => {
  const article = featuredArticle
  if (!article) return null
  return {
    article,
    meta: KNOWLEDGE_CATEGORY_LIST.find((meta) => meta.value === article.category) ?? null,
  }
})

const visibleArticles = computed(() => {
  if (activeCategory.value) {
    return knowledgeList.filter((article) => article.category === activeCategory.value)
  }
  const featured = featuredArticle
  return featured ? knowledgeList.filter((article) => article.id !== featured.id) : knowledgeList
})

/** 当前阅读的文章；null 表示抽屉关闭。切换分类不会清空，保持阅读上下文 */
const selectedArticle = ref<KnowledgeArticle | null>(null)

function openArticle(article: KnowledgeArticle) {
  selectedArticle.value = article
}

function closeArticle() {
  selectedArticle.value = null
}

/** 相关文章在当前抽屉内切换，不改变 URL 与分类 */
function selectRelatedArticle(id: string) {
  const article = knowledgeList.find((item) => item.id === id)
  if (article) selectedArticle.value = article
}

function selectCategory(value: KnowledgeCategory | null) {
  const query = { ...route.query }
  if (value) {
    query.category = value
  } else {
    delete query.category
  }
  void router.replace({ query })
}

watch(
  () => route.query.category,
  (value) => {
    if (value === undefined) return
    if (typeof value === 'string' && isKnowledgeCategory(value)) return
    const query = { ...route.query }
    delete query.category
    void router.replace({ query })
  },
  { immediate: true },
)
</script>

<template>
  <section class="knowledge-page container">
    <header class="knowledge-head">
      <h1>网络安全知识</h1>
      <p class="knowledge-head__lead">
        用几分钟掌握可复用的安全习惯，遇到可疑情况时知道先做什么。
      </p>
      <p class="knowledge-head__count">共 {{ totalKnowledgeCount }} 篇文章</p>
    </header>

    <section v-if="!activeCategory && featuredView" class="knowledge-featured">
      <span class="knowledge-featured__tag">
        <AppIcon name="spark" />
        精选 · {{ featuredView.meta?.label }}
      </span>
      <h2 class="knowledge-featured__title">{{ featuredView.article.title }}</h2>
      <p class="knowledge-featured__summary">{{ featuredView.article.summary }}</p>
      <div class="knowledge-featured__foot">
        <span class="knowledge-featured__meta">
          {{ featuredView.article.readingMinutes }} 分钟阅读
        </span>
        <button
          type="button"
          class="knowledge-featured__action"
          @click="openArticle(featuredView.article)"
        >
          阅读文章
          <AppIcon name="arrow" />
        </button>
      </div>
    </section>

    <div class="filter-bar" role="group" aria-label="知识分类筛选">
      <button
        v-for="tab in tabs"
        :key="tab.value ?? 'all'"
        type="button"
        class="filter-bar__item"
        :class="{ 'is-active': activeCategory === tab.value }"
        :aria-pressed="activeCategory === tab.value"
        @click="selectCategory(tab.value)"
      >
        <AppIcon v-if="tab.icon" :name="tab.icon" />
        {{ tab.label }}
      </button>
    </div>

    <ul v-if="visibleArticles.length" class="knowledge-grid">
      <li v-for="article in visibleArticles" :key="article.id" class="knowledge-grid__item">
        <KnowledgeCard :article="article" @open="openArticle" />
      </li>
    </ul>
    <p v-else class="knowledge-empty">知识内容正在补充</p>

    <KnowledgeDrawer
      :article="selectedArticle"
      @close="closeArticle"
      @select-article="selectRelatedArticle"
    />
  </section>
</template>

<style scoped>
.knowledge-page {
  padding-top: var(--space-10);
  padding-bottom: var(--space-12);
}

.knowledge-head h1 {
  margin: 0;
  color: var(--color-navy);
  font-size: 26px;
  line-height: 36px;
  font-weight: 600;
}

.knowledge-head__lead {
  max-width: 640px;
  margin: var(--space-3) 0 0;
  color: var(--color-text-body-secondary);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
}

.knowledge-head__count {
  margin: var(--space-2) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
}

.knowledge-featured {
  margin-top: var(--space-8);
  padding: var(--space-6);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-left: 4px solid var(--color-accent);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
}

.knowledge-featured__tag {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: 2px 10px;
  border-radius: var(--radius-pill);
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
}

.knowledge-featured__tag :deep(svg) {
  width: 14px;
  height: 14px;
}

.knowledge-featured__title {
  margin: var(--space-3) 0 0;
  color: var(--color-navy);
  font-size: var(--font-size-h2);
  line-height: var(--line-height-h2);
}

.knowledge-featured__summary {
  max-width: 760px;
  margin: var(--space-2) 0 0;
  color: var(--color-text-body-secondary);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
}

.knowledge-featured__foot {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-4);
  margin-top: var(--space-4);
}

.knowledge-featured__meta {
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
}

.knowledge-featured__action {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 40px;
  padding: 0;
  border: 0;
  border-radius: var(--radius-sm);
  background: none;
  color: var(--color-primary-strong);
  font-size: var(--font-size-button);
  font-weight: 600;
  cursor: pointer;
}

.knowledge-featured__action :deep(svg) {
  width: 16px;
  height: 16px;
  transition: transform var(--transition-base);
}

.knowledge-featured__action:hover {
  color: var(--color-primary-hover);
}

.knowledge-featured__action:hover :deep(svg) {
  transform: translateX(2px);
}

.knowledge-featured__action:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.filter-bar {
  display: flex;
  gap: var(--space-2);
  max-width: 100%;
  margin-top: var(--space-8);
  padding-bottom: var(--space-1);
  overflow-x: auto;
  scrollbar-width: none;
}

.filter-bar::-webkit-scrollbar {
  display: none;
}

.filter-bar__item {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 38px;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-surface);
  color: var(--color-text-body-secondary);
  font-size: var(--font-size-body-sm);
  cursor: pointer;
  transition:
    border-color var(--transition-base),
    background var(--transition-base),
    color var(--transition-base);
}

.filter-bar__item :deep(svg) {
  width: 16px;
  height: 16px;
}

.filter-bar__item:hover {
  border-color: var(--color-border-strong);
  color: var(--color-primary-strong);
}

.filter-bar__item.is-active {
  border-color: var(--color-primary);
  background: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.filter-bar__item:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.knowledge-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
  margin: var(--space-6) 0 0;
  padding: 0;
  list-style: none;
}

.knowledge-grid__item {
  display: flex;
  min-width: 0;
}

.knowledge-empty {
  margin: var(--space-6) 0 0;
  padding: var(--space-10) var(--space-6);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  color: var(--color-text-secondary);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  text-align: center;
}

@media (min-width: 768px) {
  .knowledge-head h1 {
    font-size: var(--font-size-h1);
    line-height: var(--line-height-h1);
  }

  .knowledge-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-6);
  }
}

@media (min-width: 1200px) {
  .knowledge-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (prefers-reduced-motion: reduce) {
  .knowledge-featured__action :deep(svg) {
    transition: none;
  }
}
</style>
