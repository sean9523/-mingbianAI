<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppIcon from '@/components/icons/AppIcon.vue'
import type { IconName } from '@/components/icons/icon-names'
import CaseCard from '@/components/business/CaseCard.vue'
import CaseDrawer from '@/components/business/CaseDrawer.vue'
import { SCAM_TYPE_LIST, isScamType } from '@/data/scam-types'
import { caseList, totalCaseCount } from '@/data/cases'
import type { ScamCase } from '@/types/case'
import type { ScamType } from '@/types/detection'

interface FilterTab {
  value: ScamType | null
  label: string
  icon?: IconName
}

const route = useRoute()
const router = useRouter()

const tabs: FilterTab[] = [
  { value: null, label: '全部' },
  ...SCAM_TYPE_LIST.map((item) => ({
    value: item.value,
    label: item.label,
    icon: item.icon,
  })),
]

/** 当前分类；非法或重复的 query 视为「全部」 */
const activeType = computed<ScamType | null>(() => {
  const raw = route.query.type
  if (Array.isArray(raw)) return null
  return isScamType(raw) ? raw : null
})

const filteredCases = computed(() =>
  activeType.value === null
    ? caseList
    : caseList.filter((item) => item.type === activeType.value),
)

function selectType(type: ScamType | null) {
  if (type === activeType.value) return Promise.resolve()
  const query = { ...route.query }
  if (type === null) delete query.type
  else query.type = type
  return router.replace({ query }).then(() => undefined)
}

/** 当前打开详情的案例；为 null 表示抽屉关闭 */
const selectedCase = ref<ScamCase | null>(null)

function openCase(item: ScamCase) {
  selectedCase.value = item
}

function closeCase() {
  selectedCase.value = null
}

/** 抽屉内的相关类型入口：关闭抽屉后切换到对应分类 */
async function handleSelectType(type: ScamType) {
  if (!isScamType(type)) return
  selectedCase.value = null
  await selectType(type)
  await nextTick()
  document.querySelector<HTMLElement>('.filter-bar__item.is-active')?.focus()
}

// 非法 type 回退到全部，并清除非法 query
watch(
  () => route.query.type,
  (raw) => {
    if (raw === undefined) return
    const value = Array.isArray(raw) ? undefined : raw
    if (isScamType(value)) return
    const query = { ...route.query }
    delete query.type
    void router.replace({ query })
  },
  { immediate: true },
)
</script>

<template>
  <div class="cases-page container">
    <header class="cases-head">
      <h1>诈骗案例库</h1>
      <p class="cases-head__lead">帮助大学生识别常见诈骗套路，了解风险信号和防范方法。</p>
      <p class="cases-head__count">共 {{ totalCaseCount }} 条案例</p>
    </header>

    <div class="filter-bar" role="group" aria-label="案例分类">
      <button
        v-for="tab in tabs"
        :key="tab.value ?? 'all'"
        type="button"
        class="filter-bar__item"
        :class="{ 'is-active': activeType === tab.value }"
        :aria-pressed="activeType === tab.value"
        @click="selectType(tab.value)"
      >
        <AppIcon v-if="tab.icon" :name="tab.icon" class="filter-bar__icon" />
        {{ tab.label }}
      </button>
    </div>

    <ul v-if="filteredCases.length" class="case-grid">
      <li v-for="item in filteredCases" :key="item.id" class="case-grid__item">
        <CaseCard :case-item="item" @open="openCase" />
      </li>
    </ul>

    <div v-else class="cases-empty" role="status">
      <AppIcon name="search" class="cases-empty__icon" />
      <p>该分类内容正在补充</p>
    </div>

    <CaseDrawer
      :case-item="selectedCase"
      @close="closeCase"
      @select-type="handleSelectType"
    />
  </div>
</template>

<style scoped>
.cases-page {
  padding-block: var(--space-4) var(--space-12);
}

.cases-head h1 {
  font-size: 26px;
  line-height: 36px;
  color: var(--color-navy);
}

.cases-head__lead {
  margin-top: var(--space-2);
  font-size: var(--font-size-body);
  line-height: var(--line-height-body);
  color: var(--color-text-body-secondary);
}

.cases-head__count {
  margin-top: var(--space-1);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.filter-bar {
  display: flex;
  gap: var(--space-2);
  max-width: 100%;
  margin-top: var(--space-5);
  padding-bottom: var(--space-1);
  overflow-x: auto;
  scrollbar-width: none;
}

.filter-bar::-webkit-scrollbar {
  display: none;
}

.filter-bar__item {
  display: inline-flex;
  flex: 0 0 auto;
  align-items: center;
  gap: var(--space-1);
  height: 38px;
  padding-inline: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background-color: var(--color-surface);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  font-weight: 500;
  color: var(--color-text-body-secondary);
  white-space: nowrap;
  cursor: pointer;
  transition:
    background-color var(--transition-base),
    border-color var(--transition-base),
    color var(--transition-base);
}

.filter-bar__item:hover {
  border-color: var(--color-border-strong);
  color: var(--color-primary-strong);
}

.filter-bar__item:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.filter-bar__item.is-active {
  border-color: var(--color-primary);
  background-color: var(--color-primary-soft);
  font-weight: 600;
  color: var(--color-primary-strong);
}

.filter-bar__icon {
  width: 16px;
  height: 16px;
}

.case-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
  margin: var(--space-6) 0 0;
  padding: 0;
  list-style: none;
}

.case-grid__item {
  display: flex;
  min-width: 0;
}

.case-grid__item > :deep(.case-card) {
  width: 100%;
}

.cases-empty {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-6);
  padding: var(--space-10) var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  text-align: center;
}

.cases-empty__icon {
  width: 32px;
  height: 32px;
  color: var(--color-text-secondary);
}

.cases-empty p {
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

@media (min-width: 768px) {
  .cases-head h1 {
    font-size: var(--font-size-h1);
    line-height: var(--line-height-h1);
  }

  .case-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-6);
  }
}

@media (min-width: 1200px) {
  .case-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}
</style>
