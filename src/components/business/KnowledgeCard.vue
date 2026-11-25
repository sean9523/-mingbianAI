<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/icons/AppIcon.vue'
import { KNOWLEDGE_CATEGORY_LIST } from '@/data/knowledge-categories'
import type { KnowledgeArticle } from '@/types/knowledge'

const props = defineProps<{
  article: KnowledgeArticle
}>()

const emit = defineEmits<{
  open: [article: KnowledgeArticle]
}>()

const categoryMeta = computed(
  () => KNOWLEDGE_CATEGORY_LIST.find((meta) => meta.value === props.article.category) ?? null,
)
</script>

<template>
  <article class="knowledge-card">
    <span v-if="categoryMeta" class="knowledge-card__category">
      <AppIcon :name="categoryMeta.icon" />
      {{ categoryMeta.label }}
    </span>

    <h3 class="knowledge-card__title">{{ article.title }}</h3>
    <p class="knowledge-card__summary">{{ article.summary }}</p>
    <p class="knowledge-card__meta">{{ article.readingMinutes }} 分钟阅读</p>

    <div class="knowledge-card__foot">
      <button type="button" class="knowledge-card__action" @click="emit('open', article)">
        阅读文章
        <AppIcon name="arrow" />
      </button>
    </div>
  </article>
</template>

<style scoped>
.knowledge-card {
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: var(--space-5);
  background: var(--color-surface);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  transition:
    border-color var(--transition-base),
    box-shadow var(--transition-base);
}

.knowledge-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-hover);
}

.knowledge-card:focus-within {
  border-color: var(--color-primary);
}

.knowledge-card__category {
  align-self: flex-start;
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

.knowledge-card__category :deep(svg) {
  width: 14px;
  height: 14px;
}

.knowledge-card__title {
  display: -webkit-box;
  margin: var(--space-3) 0 0;
  min-height: calc(var(--line-height-h3) * 2);
  overflow: hidden;
  color: var(--color-navy);
  font-size: var(--font-size-h3);
  line-height: var(--line-height-h3);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.knowledge-card__summary {
  display: -webkit-box;
  margin: var(--space-2) 0 0;
  min-height: calc(var(--line-height-body-sm) * 2);
  overflow: hidden;
  color: var(--color-text-body-secondary);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.knowledge-card__meta {
  margin: var(--space-3) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
}

.knowledge-card__foot {
  margin-top: auto;
  padding-top: var(--space-4);
}

.knowledge-card__action {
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

.knowledge-card__action :deep(svg) {
  width: 16px;
  height: 16px;
  transition: transform var(--transition-base);
}

.knowledge-card__action:hover {
  color: var(--color-primary-hover);
}

.knowledge-card__action:hover :deep(svg) {
  transform: translateX(2px);
}

.knowledge-card__action:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

@media (prefers-reduced-motion: reduce) {
  .knowledge-card__action :deep(svg) {
    transition: none;
  }
}
</style>
