<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import AppIcon from '@/components/icons/AppIcon.vue'
import { SCAM_TYPE_LIST } from '@/data/scam-types'
import type { ScamCase } from '@/types/case'
import type { ScamType } from '@/types/detection'

const props = defineProps<{
  /** 当前选中的案例；为 null 时抽屉关闭 */
  caseItem: ScamCase | null
}>()

const emit = defineEmits<{
  close: []
  'select-type': [type: ScamType]
}>()

const titleId = 'case-drawer-title'
const summaryId = 'case-drawer-summary'
const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

const panelRef = ref<HTMLElement | null>(null)
const closeButtonRef = ref<HTMLButtonElement | null>(null)

const typeMeta = computed(() => {
  const item = props.caseItem
  if (!item) return null
  return SCAM_TYPE_LIST.find((meta) => meta.value === item.type) ?? null
})

/** 相关类型：除当前类型外的其他分类，全部来自 scam-types 单一数据源 */
const relatedTypes = computed(() =>
  SCAM_TYPE_LIST.filter((meta) => meta.value !== props.caseItem?.type),
)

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

/** 切换到其他分类时案例列表会重建，不再把焦点还给即将被移除的「查看详情」，由页面接管焦点 */
function handleRelatedClick(type: ScamType) {
  lastFocused = null
  emit('select-type', type)
}

function onKeydown(event: KeyboardEvent) {
  if (!props.caseItem) return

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
  () => props.caseItem,
  async (item) => {
    if (item) {
      const active = document.activeElement
      lastFocused = active instanceof HTMLElement && active !== document.body ? active : null
      lockScroll()
      document.addEventListener('keydown', onKeydown)
      await nextTick()
      closeButtonRef.value?.focus()
      return
    }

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
      <div v-if="caseItem" class="case-drawer" @click.self="emit('close')">
        <section
          ref="panelRef"
          class="case-drawer__panel"
          role="dialog"
          aria-modal="true"
          :aria-labelledby="titleId"
          :aria-describedby="summaryId"
          tabindex="-1"
        >
          <header class="case-drawer__head">
            <span v-if="typeMeta" class="case-drawer__type">
              <AppIcon :name="typeMeta.icon" class="case-drawer__type-icon" />
              {{ typeMeta.label }}
            </span>
            <button
              ref="closeButtonRef"
              type="button"
              class="case-drawer__close"
              aria-label="关闭案例详情"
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

          <div class="case-drawer__body">
            <h2 :id="titleId" class="case-drawer__title">{{ caseItem.title }}</h2>
            <p :id="summaryId" class="case-drawer__summary">{{ caseItem.summary }}</p>

            <section class="drawer-section" aria-labelledby="drawer-audience">
              <h3 id="drawer-audience">易受骗人群</h3>
              <p class="drawer-audience">{{ caseItem.audience }}</p>
            </section>

            <section class="drawer-section" aria-labelledby="drawer-steps">
              <h3 id="drawer-steps">诈骗套路</h3>
              <ol class="drawer-steps">
                <li v-for="(step, index) in caseItem.steps" :key="index">
                  <span class="drawer-steps__index" aria-hidden="true">{{ index + 1 }}</span>
                  <p>{{ step }}</p>
                </li>
              </ol>
            </section>

            <section class="drawer-section" aria-labelledby="drawer-signals">
              <h3 id="drawer-signals">
                <AppIcon name="alert" class="drawer-section__icon is-warn" />
                可疑话术
              </h3>
              <ul class="drawer-signals">
                <li v-for="(signal, index) in caseItem.signals" :key="index">
                  {{ signal }}
                </li>
              </ul>
            </section>

            <section class="drawer-section" aria-labelledby="drawer-advice">
              <h3 id="drawer-advice">
                <AppIcon name="checklist" class="drawer-section__icon" />
                防范建议
              </h3>
              <ul class="drawer-advice">
                <li v-for="(advice, index) in caseItem.advice" :key="index">
                  {{ advice }}
                </li>
              </ul>
            </section>

            <section v-if="relatedTypes.length" class="drawer-section drawer-related" aria-labelledby="drawer-related">
              <h3 id="drawer-related">相关类型</h3>
              <p class="drawer-related__hint">查看其他分类的诈骗案例</p>
              <ul class="drawer-related__list">
                <li v-for="meta in relatedTypes" :key="meta.value">
                  <button
                    type="button"
                    class="drawer-related__item"
                    @click="handleRelatedClick(meta.value)"
                  >
                    <AppIcon :name="meta.icon" class="drawer-related__icon" />
                    {{ meta.label }}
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
.case-drawer {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: flex;
  justify-content: flex-end;
  background-color: var(--color-overlay);
}

.case-drawer__panel {
  display: flex;
  flex-direction: column;
  width: 480px;
  max-width: 100%;
  height: 100%;
  padding-bottom: env(safe-area-inset-bottom);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-float);
  outline: none;
}

.case-drawer__head {
  display: flex;
  flex: none;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  padding: var(--space-4) var(--space-5);
  border-bottom: 1px solid var(--color-border);
}

.case-drawer__type {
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

.case-drawer__type-icon {
  width: 14px;
  height: 14px;
}

.case-drawer__close {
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
  transition:
    background-color var(--transition-base),
    color var(--transition-base);
}

.case-drawer__close:hover {
  background-color: var(--color-surface-muted);
  color: var(--color-navy);
}

.case-drawer__close svg {
  width: 20px;
  height: 20px;
}

.case-drawer__body {
  flex: 1;
  min-height: 0;
  padding: var(--space-5);
  overflow-y: auto;
  overscroll-behavior: contain;
}

.case-drawer__title {
  font-size: 20px;
  line-height: 30px;
  color: var(--color-navy);
}

.case-drawer__summary {
  margin-top: var(--space-2);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.drawer-section {
  margin-top: var(--space-6);
}

.drawer-section h3 {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  font-size: 15px;
  line-height: 24px;
  font-weight: 600;
  color: var(--color-navy);
}

.drawer-section__icon {
  width: 16px;
  height: 16px;
  color: var(--color-primary);
}

.drawer-section__icon.is-warn {
  color: var(--risk-medium);
}

.drawer-audience {
  margin-top: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--color-primary-soft);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.drawer-steps {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-top: var(--space-3);
}

.drawer-steps li {
  display: grid;
  grid-template-columns: 24px minmax(0, 1fr);
  gap: var(--space-3);
  align-items: start;
}

.drawer-steps__index {
  display: grid;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: var(--radius-pill);
  background-color: var(--color-primary-soft);
  font-size: var(--font-size-caption);
  line-height: 1;
  font-weight: 600;
  color: var(--color-primary-strong);
}

.drawer-steps p {
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.drawer-signals {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-3);
  padding: var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--risk-medium-bg);
}

.drawer-signals li {
  position: relative;
  padding-left: var(--space-4);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text);
}

.drawer-signals li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 9px;
  width: 3px;
  height: 6px;
  border-radius: var(--radius-pill);
  background-color: var(--risk-medium);
}

.drawer-advice {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.drawer-advice li {
  position: relative;
  padding-left: var(--space-4);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.drawer-advice li::before {
  content: '';
  position: absolute;
  left: 2px;
  top: 9px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--color-success);
}

.drawer-related {
  margin-top: var(--space-8);
  padding-top: var(--space-5);
  border-top: 1px solid var(--color-border);
}

.drawer-related__hint {
  margin-top: var(--space-1);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.drawer-related__list {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.drawer-related__item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 36px;
  padding-inline: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background-color: var(--color-surface);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  font-weight: 500;
  color: var(--color-text-body-secondary);
  transition:
    background-color var(--transition-base),
    border-color var(--transition-base),
    color var(--transition-base);
}

.drawer-related__item:hover {
  border-color: var(--color-primary);
  background-color: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.drawer-related__icon {
  width: 16px;
  height: 16px;
}

/* ===== 进出场动画：桌面右侧滑出 ===== */
.drawer-enter-active,
.drawer-leave-active {
  transition: opacity var(--transition-base);
}

.drawer-enter-active .case-drawer__panel,
.drawer-leave-active .case-drawer__panel {
  transition: transform 260ms cubic-bezier(0.2, 0.8, 0.2, 1);
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
}

.drawer-enter-from .case-drawer__panel,
.drawer-leave-to .case-drawer__panel {
  transform: translateX(100%);
}

/* ===== 移动端：底部弹出 ===== */
@media (max-width: 767px) {
  .case-drawer {
    align-items: flex-end;
  }

  .case-drawer__panel {
    width: 100%;
    max-width: 100vw;
    height: 85vh;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
  }

  .case-drawer__head {
    padding: var(--space-3) var(--space-4);
  }

  .case-drawer__body {
    padding: var(--space-4) var(--space-4) var(--space-6);
  }

  .drawer-enter-from .case-drawer__panel,
  .drawer-leave-to .case-drawer__panel {
    transform: translateY(100%);
  }
}

@media (prefers-reduced-motion: reduce) {
  .drawer-enter-active,
  .drawer-leave-active,
  .drawer-enter-active .case-drawer__panel,
  .drawer-leave-active .case-drawer__panel {
    transition: none;
  }

  .drawer-enter-from .case-drawer__panel,
  .drawer-leave-to .case-drawer__panel {
    transform: none;
  }
}
</style>
