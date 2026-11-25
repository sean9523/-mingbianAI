<script setup lang="ts">
import { computed } from 'vue'
import AppIcon from '@/components/icons/AppIcon.vue'
import { SCAM_TYPE_LIST } from '@/data/scam-types'
import type { ScamCase } from '@/types/case'

const props = defineProps<{
  caseItem: ScamCase
}>()

/** 预留给后续详情抽屉，本轮不处理 */
const emit = defineEmits<{
  open: [item: ScamCase]
}>()

const typeMeta = computed(() => SCAM_TYPE_LIST.find((item) => item.value === props.caseItem.type))
</script>

<template>
  <article class="case-card">
    <div class="case-card__head">
      <span class="case-card__type">
        <AppIcon v-if="typeMeta" :name="typeMeta.icon" class="case-card__type-icon" />
        {{ typeMeta?.label ?? caseItem.type }}
      </span>
      <h3 class="case-card__title">{{ caseItem.title }}</h3>
    </div>

    <p class="case-card__summary">{{ caseItem.summary }}</p>

    <ul v-if="caseItem.tags.length" class="case-card__tags">
      <li v-for="tag in caseItem.tags" :key="tag" class="case-card__tag">{{ tag }}</li>
    </ul>

    <div class="case-card__foot">
      <button type="button" class="case-card__action" @click="emit('open', caseItem)">
        查看详情
        <AppIcon name="arrow" class="case-card__arrow" />
      </button>
    </div>
  </article>
</template>

<style scoped>
.case-card {
  display: flex;
  flex-direction: column;
  height: 100%;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-card);
  transition:
    box-shadow var(--transition-base),
    border-color var(--transition-base);
}

.case-card:hover {
  border-color: var(--color-border-strong);
  box-shadow: var(--shadow-hover);
}

.case-card:focus-within {
  border-color: var(--color-primary);
}

.case-card__head {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--space-3);
}

.case-card__type {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-pill);
  background-color: var(--color-primary-soft);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  font-weight: 600;
  color: var(--color-primary-strong);
}

.case-card__type-icon {
  width: 14px;
  height: 14px;
}

.case-card__title {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  min-height: calc(var(--line-height-h3) * 2);
  margin: 0;
  font-size: var(--font-size-h3);
  line-height: var(--line-height-h3);
  font-weight: 600;
  color: var(--color-navy);
}

.case-card__summary {
  display: -webkit-box;
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
  overflow: hidden;
  min-height: calc(var(--line-height-body-sm) * 2);
  margin-top: var(--space-2);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.case-card__tags {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  min-height: 26px;
  margin: var(--space-3) 0 0;
  padding: 0;
  list-style: none;
}

.case-card__tag {
  display: inline-flex;
  align-items: center;
  height: 26px;
  padding-inline: var(--space-2);
  border-radius: var(--radius-sm);
  background-color: var(--color-surface-muted);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.case-card__foot {
  margin-top: auto;
  padding-top: var(--space-4);
}

.case-card__action {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 40px;
  padding: 0;
  border: none;
  background: none;
  font-size: var(--font-size-button);
  line-height: var(--line-height-button);
  font-weight: 600;
  color: var(--color-primary-strong);
  cursor: pointer;
}

.case-card__action:hover {
  color: var(--color-primary-hover);
}

.case-card__action:focus-visible {
  outline: none;
  border-radius: var(--radius-sm);
  box-shadow: var(--focus-ring);
}

.case-card__arrow {
  width: 16px;
  height: 16px;
  transition: transform var(--transition-base);
}

.case-card__action:hover .case-card__arrow {
  transform: translateX(2px);
}
</style>
