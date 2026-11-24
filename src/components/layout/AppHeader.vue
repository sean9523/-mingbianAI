<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { navItems } from '@/router/nav'

const route = useRoute()

const isMenuOpen = ref(false)
const isScrolled = ref(false)
const menuButton = ref<HTMLButtonElement | null>(null)
const drawer = ref<HTMLElement | null>(null)

function isActive(to: string) {
  return to === '/' ? route.path === '/' : route.path.startsWith(to)
}

function getFocusableItems() {
  if (!drawer.value) return []
  return Array.from(
    drawer.value.querySelectorAll<HTMLElement>('a[href], button:not([disabled])'),
  )
}

function openMenu() {
  isMenuOpen.value = true
  nextTick(() => getFocusableItems()[0]?.focus())
}

function closeMenu(restoreFocus = true) {
  if (!isMenuOpen.value) return
  isMenuOpen.value = false
  if (restoreFocus) menuButton.value?.focus()
}

function onKeydown(event: KeyboardEvent) {
  if (!isMenuOpen.value) return

  if (event.key === 'Escape') {
    closeMenu()
    return
  }

  if (event.key !== 'Tab') return

  const items = getFocusableItems()
  if (!items.length) return

  const first = items[0]
  const last = items[items.length - 1]
  const activeElement = document.activeElement as HTMLElement | null
  const focusInside = activeElement ? drawer.value?.contains(activeElement) : false

  if (event.shiftKey && (!focusInside || activeElement === first)) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && (!focusInside || activeElement === last)) {
    event.preventDefault()
    first.focus()
  }
}

function onResize() {
  if (isMenuOpen.value && window.innerWidth >= 768) closeMenu(false)
}

function onScroll() {
  isScrolled.value = window.scrollY > 8
}

watch(
  () => route.fullPath,
  () => closeMenu(false),
)

watch(isMenuOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
})

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
  window.addEventListener('resize', onResize)
  window.addEventListener('scroll', onScroll, { passive: true })
  onScroll()
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
  window.removeEventListener('resize', onResize)
  window.removeEventListener('scroll', onScroll)
  document.body.style.overflow = ''
})
</script>

<template>
  <header class="app-header" :class="{ 'app-header--scrolled': isScrolled }">
    <div class="container app-header__inner">
      <RouterLink to="/" class="app-header__brand" aria-label="明辨 AI 首页">
        <svg class="app-header__mark" viewBox="0 0 28 28" aria-hidden="true">
          <rect width="28" height="28" rx="8" />
          <path
            d="M8.5 14.3l3.4 3.4 7.6-7.7"
            fill="none"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
        </svg>
        <span>明辨 AI</span>
      </RouterLink>

      <nav class="app-header__nav" aria-label="主导航">
        <RouterLink
          v-for="item in navItems"
          :key="item.to"
          :to="item.to"
          class="app-header__link"
          :class="{ 'is-active': isActive(item.to) }"
          :aria-current="isActive(item.to) ? 'page' : undefined"
        >
          {{ item.label }}
        </RouterLink>
      </nav>

      <div class="app-header__actions">
        <RouterLink to="/detect" class="app-header__cta">开始检测</RouterLink>
        <button
          ref="menuButton"
          type="button"
          class="app-header__menu-button"
          :aria-label="isMenuOpen ? '关闭导航菜单' : '打开导航菜单'"
          :aria-expanded="isMenuOpen"
          aria-controls="mobile-nav-drawer"
          @click="isMenuOpen ? closeMenu() : openMenu()"
        >
          <svg viewBox="0 0 20 20" aria-hidden="true">
            <path
              d="M3 5.5h14M3 10h14M3 14.5h14"
              fill="none"
              stroke="currentColor"
              stroke-width="1.8"
              stroke-linecap="round"
            />
          </svg>
        </button>
      </div>
    </div>

    <Teleport to="body">
      <Transition name="overlay">
        <div v-if="isMenuOpen" class="app-header__overlay" @click="closeMenu()" />
      </Transition>

    <Transition name="drawer">
      <div
        v-if="isMenuOpen"
        id="mobile-nav-drawer"
        ref="drawer"
        class="app-header__drawer"
        role="dialog"
        aria-modal="true"
        aria-label="站点导航"
      >
        <div class="app-header__drawer-head">
          <span class="app-header__drawer-title">导航</span>
          <button
            type="button"
            class="app-header__close"
            aria-label="关闭导航菜单"
            @click="closeMenu()"
          >
            <svg viewBox="0 0 20 20" aria-hidden="true">
              <path
                d="M5 5l10 10M15 5L5 15"
                fill="none"
                stroke="currentColor"
                stroke-width="1.8"
                stroke-linecap="round"
              />
            </svg>
          </button>
        </div>

        <nav class="app-header__drawer-nav" aria-label="移动端主导航">
          <RouterLink
            v-for="item in navItems"
            :key="item.to"
            :to="item.to"
            class="app-header__drawer-link"
            :class="{ 'is-active': isActive(item.to) }"
            :aria-current="isActive(item.to) ? 'page' : undefined"
            @click="closeMenu(false)"
          >
            {{ item.label }}
          </RouterLink>
        </nav>

        <RouterLink to="/detect" class="app-header__drawer-cta" @click="closeMenu(false)">
          开始检测
        </RouterLink>
      </div>
      </Transition>
    </Teleport>
  </header>
</template>

<style scoped>
.app-header {
  position: sticky;
  top: 0;
  z-index: 100;
  height: var(--header-height-mobile);
  background-color: var(--color-header-bg);
  backdrop-filter: blur(12px);
  border-bottom: 1px solid var(--color-border);
  transition: box-shadow var(--transition-base);
}

.app-header--scrolled {
  box-shadow: var(--shadow-card);
}

.app-header__inner {
  display: flex;
  align-items: center;
  height: 100%;
  gap: var(--space-4);
}

.app-header__brand {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-h3);
  font-weight: 600;
  line-height: 1;
  color: var(--color-navy);
  white-space: nowrap;
}

.app-header__brand:hover {
  color: var(--color-navy);
}

.app-header__mark {
  width: 28px;
  height: 28px;
  flex: none;
}

.app-header__mark rect {
  fill: var(--color-primary-strong);
}

.app-header__mark path {
  stroke: var(--color-text-inverse);
}

.app-header__nav {
  display: none;
  align-items: center;
  gap: var(--space-1);
  margin-inline: auto;
}

.app-header__link {
  position: relative;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  font-size: var(--font-size-button);
  font-weight: 500;
  line-height: var(--line-height-button);
  color: var(--color-text);
  transition:
    background-color var(--transition-base),
    color var(--transition-base);
}

.app-header__link:hover {
  background-color: var(--color-primary-hover-soft);
  color: var(--color-primary-strong);
}

.app-header__link.is-active {
  background-color: var(--color-primary-soft);
  color: var(--color-primary-strong);
  font-weight: 600;
}

.app-header__link.is-active::after {
  content: '';
  position: absolute;
  left: var(--space-3);
  right: var(--space-3);
  bottom: 2px;
  height: 2px;
  border-radius: var(--radius-pill);
  background-color: var(--color-primary-strong);
}

.app-header__actions {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  margin-left: auto;
}

.app-header__cta {
  display: none;
  align-items: center;
  justify-content: center;
  height: 40px;
  padding-inline: var(--space-5);
  border-radius: 10px;
  background-color: var(--color-accent);
  color: var(--color-accent-text);
  font-size: var(--font-size-button);
  font-weight: 600;
  line-height: var(--line-height-button);
  transition: background-color var(--transition-base);
}

.app-header__cta:hover {
  background-color: var(--color-accent-hover);
  color: var(--color-accent-text);
}

.app-header__cta:active {
  background-color: var(--color-accent-active);
}

.app-header__menu-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: none;
  border-radius: var(--radius-sm);
  background-color: transparent;
  color: var(--color-navy);
  transition: background-color var(--transition-base);
}

.app-header__menu-button:hover {
  background-color: var(--color-surface-muted);
}

.app-header__menu-button svg {
  width: 20px;
  height: 20px;
}

.app-header__overlay {
  position: fixed;
  inset: var(--header-height-mobile) 0 0;
  z-index: 80;
  background-color: var(--color-overlay);
}

.app-header__drawer {
  position: fixed;
  top: var(--header-height-mobile);
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 90;
  display: flex;
  flex-direction: column;
  padding: var(--space-4) var(--layout-gutter-mobile) var(--space-6);
  overflow-y: auto;
  background-color: var(--color-surface);
}

.app-header__drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: var(--space-2);
}

.app-header__drawer-title {
  font-size: var(--font-size-caption);
  color: var(--color-text-secondary);
}

.app-header__close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  padding: 0;
  border: none;
  border-radius: var(--radius-sm);
  background-color: transparent;
  color: var(--color-text-body-secondary);
}

.app-header__close:hover {
  background-color: var(--color-surface-muted);
}

.app-header__close svg {
  width: 20px;
  height: 20px;
}

.app-header__drawer-nav {
  display: flex;
  flex-direction: column;
}

.app-header__drawer-link {
  display: flex;
  align-items: center;
  min-height: 52px;
  padding-inline: var(--space-4);
  border-bottom: 1px solid var(--color-border);
  font-size: 16px;
  font-weight: 500;
  color: var(--color-text);
}

.app-header__drawer-link:hover {
  color: var(--color-primary-strong);
}

.app-header__drawer-link.is-active {
  color: var(--color-primary-strong);
  font-weight: 600;
  box-shadow: inset 3px 0 0 var(--color-primary-strong);
  background-color: var(--color-primary-soft);
}

.app-header__drawer-cta {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 48px;
  margin-top: var(--space-6);
  border-radius: var(--radius-md);
  background-color: var(--color-accent);
  color: var(--color-accent-text);
  font-size: 16px;
  font-weight: 600;
}

.app-header__drawer-cta:hover {
  background-color: var(--color-accent-hover);
  color: var(--color-accent-text);
}

.overlay-enter-active,
.overlay-leave-active {
  transition: opacity var(--transition-base);
}

.overlay-enter-from,
.overlay-leave-to {
  opacity: 0;
}

.drawer-enter-active,
.drawer-leave-active {
  transition:
    opacity var(--transition-base),
    transform var(--transition-base);
}

.drawer-enter-from,
.drawer-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}

@media (min-width: 768px) {
  .app-header {
    height: var(--header-height);
  }

  .app-header__nav {
    display: flex;
  }

  .app-header__cta {
    display: inline-flex;
  }

  .app-header__menu-button {
    display: none;
  }

  .app-header__overlay,
  .app-header__drawer {
    display: none;
  }
}
</style>
