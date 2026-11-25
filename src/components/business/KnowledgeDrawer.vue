<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from '@/components/icons/AppIcon.vue'
import { KNOWLEDGE_CATEGORY_LIST } from '@/data/knowledge-categories'
import { knowledgeList } from '@/data/knowledge'
import type { KnowledgeArticle } from '@/types/knowledge'

const props = defineProps<{
  /** 当前阅读的文章；为 null 时抽屉关闭 */
  article: KnowledgeArticle | null
}>()

const emit = defineEmits<{
  close: []
  'select-article': [id: string]
}>()

const titleId = 'knowledge-drawer-title'
const summaryId = 'knowledge-drawer-summary'
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

const panelRef = ref<HTMLElement | null>(null)
const bodyRef = ref<HTMLElement | null>(null)
const closeButtonRef = ref<HTMLButtonElement | null>(null)

const categoryMeta = computed(() => {
  const article = props.article
  if (!article) return null
  return KNOWLEDGE_CATEGORY_LIST.find((meta) => meta.value === article.category) ?? null
})

/** 相关文章按 id 从 knowledgeList 查找，过滤失效 id 与自引用 */
const relatedArticles = computed(() => {
  const article = props.article
  if (!article) return []
  const seen = new Set<string>()
  const result: KnowledgeArticle[] = []
  for (const id of article.relatedIds) {
    if (id === article.id || seen.has(id)) continue
    const target = knowledgeList.find((item) => item.id === id)
    if (!target) continue
    seen.add(id)
    result.push(target)
  }
  return result
})

function categoryLabel(article: KnowledgeArticle): string {
  return KNOWLEDGE_CATEGORY_LIST.find((meta) => meta.value === article.category)?.label ?? ''
}

let lastFocused: HTMLElement | null = null
let scrollLocked = false
let previousOverflow = ''
let previousPaddingRight = ''

/** 锁定背景滚动，并补偿滚动条宽度避免页面横向跳动 */
function lockScroll() {
  if (scrollLocked) return
  const body = document.body
  const scrollbarWidth = window.innerWidth - document.documentElement.clientWidth
  previousOverflow = body.style.overflow
  previousPaddingRight = body.style.paddingRight
  body.style.overflow = 'hidden'
  if (scrollbarWidth > 0) body.style.paddingRight = `${scrollbarWidth}px`
  scrollLocked = true
}

function unlockScroll() {
  if (!scrollLocked) return
  const body = document.body
  body.style.overflow = previousOverflow
  body.style.paddingRight = previousPaddingRight
  scrollLocked = false
}

function getFocusableNodes(): HTMLElement[] {
  const panel = panelRef.value
  if (!panel) return []
  return [...panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
    (el) => el.tabIndex >= 0 && el.getClientRects().length > 0,
  )
}

function onKeydown(event: KeyboardEvent) {
  if (!props.article) return

  if (event.key === 'Escape') {
    event.preventDefault()
    emit('close')
    return
  }

  if (event.key !== 'Tab') return

  const nodes = getFocusableNodes()
  if (nodes.length === 0) {
    event.preventDefault()
    panelRef.value?.focus()
    return
  }

  const first = nodes[0]
  const last = nodes[nodes.length - 1]
  const active = document.activeElement

  if (!panelRef.value?.contains(active)) {
    event.preventDefault()
    first.focus()
    return
  }

  if (event.shiftKey && active === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(
  () => props.article,
  async (article, previous) => {
    if (article) {
      if (!previous) {
        const active = document.activeElement
        lastFocused = active instanceof HTMLElement && active !== document.body ? active : null
        lockScroll()
        document.addEventListener('keydown', onKeydown)
        await nextTick()
        closeButtonRef.value?.focus()
        return
      }

      // 抽屉内切换文章：不重新记录焦点，不重复锁定滚动，回到正文开头
      await nextTick()
      if (bodyRef.value) bodyRef.value.scrollTop = 0
      panelRef.value?.focus({ preventScroll: true })
      return
    }

    if (!previous) return

    document.removeEventListener('keydown', onKeydown)
    unlockScroll()
    const target = lastFocused
    lastFocused = null
    await nextTick()
    if (target?.isConnected) target.focus()
  },
  { immediate: true },
)

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  unlockScroll()
})
</script>

<template>
  <Teleport to="body">
    <Transition name="drawer">
      <div v-if="article" class="knowledge-drawer" @click.self="emit('close')">
        <section
          ref="panelRef"
          class="knowledge-drawer__panel"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          :aria-describedby="summaryId"
          tabindex="-1"
        >
          <header class="knowledge-drawer__head">
            <span v-if="categoryMeta" class="knowledge-drawer__category">
              <AppIcon :name="categoryMeta.icon" class="knowledge-drawer__category-icon" />
              {{ categoryMeta.label }}
            </span>
            <button
              ref="closeButtonRef"
              type="button"
              class="knowledge-drawer__close"
              aria-label="关闭文章"
              @click="emit('close')"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
                aria-hidden="true"
              >
                <path d="M6 6l12 12M18 6L6 18" />
              </svg>
            </button>
          </header>

          <div ref="bodyRef" class="knowledge-drawer__body">
            <h2 :id="titleId" class="knowledge-drawer__title">{{ article.title }}</h2>
            <p :id="summaryId" class="knowledge-drawer__summary">{{ article.summary }}</p>

            <div class="knowledge-drawer__meta">
              <span>{{ article.readingMinutes }} 分钟阅读</span>
              <ul v-if="article.keywords.length" class="knowledge-drawer__keywords">
                <li v-for="keyword in article.keywords" :key="keyword">{{ keyword }}</li>
              </ul>
            </div>

            <section
              v-for="(section, index) in article.sections"
              :key="index"
              class="drawer-section"
              :aria-labelledby="`knowledge-section-${index}`"
            >
              <h3 :id="`knowledge-section-${index}`">{{ section.heading }}</h3>
              <p v-for="(paragraph, pIndex) in section.paragraphs" :key="pIndex">
                {{ paragraph }}
              </p>
              <ul v-if="section.points?.length" class="drawer-points">
                <li v-for="(point, pointIndex) in section.points" :key="pointIndex">
                  {{ point }}
                </li>
              </ul>
            </section>

            <section
              v-if="relatedArticles.length"
              class="drawer-section drawer-related"
              aria-labelledby="drawer-related-title"
            >
              <h3 id="drawer-related-title">相关文章</h3>
              <ul class="drawer-related__list">
                <li v-for="item in relatedArticles" :key="item.id">
                  <button
                    type="button"
                    class="drawer-related__item"
                    @click="emit('select-article', item.id)"
                  >
                    <span class="drawer-related__category">{{ categoryLabel(item) }}</span>
                    <span class="drawer-related__title">{{ item.title }}</span>
                  </button>
                </li>
              </ul>
            </section>
          </div>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.knowledge-drawer {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: flex;
  justify-content: flex-end;
  background-color: var(--color-overlay);
}

.knowledge-drawer__panel {
  display: flex;
  flex-direction: column;
  width: 640px;
  max-width: 100%;
  height: 100%;
  padding-bottom: env(safe-area-inset-bottom);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-float);
  outline: none;
}

.knowledge-drawer__head {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-6);
  border-bottom: 1px solid var(--color-border);
}

.knowledge-drawer__category {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  padding: var(--space-1) var(--space-3);
  border-radius: var(--radius-pill);
  background-color: var(--color-primary-soft);
  color: var(--color-primary-strong);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  font-weight: 600;
}

.knowledge-drawer__category-icon {
  width: 14px;
  height: 14px;
}

.knowledge-drawer__close {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  margin-left: auto;
  padding: 0;
  border: none;
  border-radius: var(--radius-sm);
  background-color: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition:
    background-color var(--transition-base),
    color var(--transition-base);
}

.knowledge-drawer__close:hover {
  background-color: var(--color-surface-muted);
  color: var(--color-navy);
}

.knowledge-drawer__close:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.knowledge-drawer__close svg {
  width: 20px;
  height: 20px;
}

.knowledge-drawer__body {
  flex: 1;
  min-height: 0;
  padding: var(--space-6);
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
}

.knowledge-drawer__title,
.knowledge-drawer__summary,
.knowledge-drawer__meta,
.drawer-section,
.drawer-related {
  max-width: 720px;
}

.knowledge-drawer__title {
  color: var(--color-navy);
  font-size: 24px;
  line-height: 34px;
  font-weight: 600;
  overflow-wrap: anywhere;
}

.knowledge-drawer__summary {
  margin-top: var(--space-2);
  color: var(--color-text-body-secondary);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
}

.knowledge-drawer__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
}

.knowledge-drawer__keywords {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
}

.knowledge-drawer__keywords li {
  padding: 1px 10px;
  border-radius: var(--radius-pill);
  background-color: var(--color-surface-muted);
  color: var(--color-text-body-secondary);
}

.drawer-section {
  margin-top: var(--space-6);
}

.drawer-section h3 {
  color: var(--color-navy);
  font-size: var(--font-size-h3);
  line-height: var(--line-height-h3);
  font-weight: 600;
}

.drawer-section p {
  margin-top: var(--space-3);
  color: var(--color-text);
  font-size: var(--font-size-body);
  line-height: var(--line-height-body);
  overflow-wrap: anywhere;
}

.drawer-points {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--color-primary-soft);
}

.drawer-points li {
  position: relative;
  padding-left: var(--space-4);
  color: var(--color-text);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
}

.drawer-points li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 9px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--color-primary);
}

.drawer-related {
  margin-top: var(--space-8);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-border);
}

.drawer-related__list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.drawer-related__item {
  display: flex;
  flex-direction: column;
  gap: var(--space-1);
  width: 100%;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  text-align: left;
  cursor: pointer;
  transition:
    background-color var(--transition-base),
    border-color var(--transition-base);
}

.drawer-related__item:hover {
  border-color: var(--color-primary);
  background-color: var(--color-primary-hover-soft);
}

.drawer-related__item:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.drawer-related__category {
  color: var(--color-text-secondary);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
}

.drawer-related__title {
  color: var(--color-navy);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  font-weight: 500;
}

/* ===== 进出场动画：桌面右侧滑出 ===== */
.drawer-enter-active,
.drawer-leave-active {
  transition: opacity var(--transition-base);
}

.drawer-enter-active .knowledge-drawer__panel,
.drawer-leave-active .knowledge-drawer__panel {
  transition: transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}

.drawer-enter-from .knowledge-drawer__panel,
.drawer-leave-to .knowledge-drawer__panel {
  transform: translateX(100%);
}

/* ===== 移动端：全屏抽屉 ===== */
@media (max-width: 767px) {
  .knowledge-drawer__panel {
    width: 100%;
    max-width: 100vw;
    height: 100%;
    border-radius: 0;
  }

  .knowledge-drawer__head {
    padding: var(--space-3) var(--space-4);
  }

  .knowledge-drawer__body {
    padding: var(--space-4) var(--space-4) var(--space-6);
  }

  .knowledge-drawer__title {
    font-size: 20px;
    line-height: 30px;
  }

  .drawer-enter-from .knowledge-drawer__panel,
  .drawer-leave-to .knowledge-drawer__panel {
    transform: translateY(100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .drawer-enter-active,
  .drawer-leave-active,
  .drawer-enter-active .knowledge-drawer__panel,
  .drawer-leave-active .knowledge-drawer__panel {
    transition: none;
  }

  .drawer-enter-from .knowledge-drawer__panel,
  .drawer-leave-to .knowledge-drawer__panel {
    transform: none;
  }
}
</style>
