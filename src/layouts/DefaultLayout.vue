<script setup lang="ts">
import AppHeader from '@/components/layout/AppHeader.vue'
import AppFooter from '@/components/layout/AppFooter.vue'
</script>

<template>
  <div class="layout">
    <a class="layout__skip-link" href="#main-content">跳到主要内容</a>
    <AppHeader />
    <main id="main-content" class="layout__main" tabindex="-1">
      <RouterView />
    </main>
    <AppFooter />
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  background-color: var(--color-bg);
}

.layout__skip-link {
  position: absolute;
  top: -100px;
  left: var(--layout-gutter);
  z-index: 200;
  padding: var(--space-2) var(--space-4);
  border-radius: var(--radius-sm);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-float);
  font-size: var(--font-size-body-sm);
  color: var(--color-primary-strong);
}

.layout__skip-link:focus {
  top: var(--space-2);
}

.layout__main {
  flex: 1 1 auto;
  padding-block: var(--space-8);
}

.layout__main:focus {
  outline: none;
}

@media (min-width: 768px) {
  .layout__main {
    padding-block: var(--space-12);
  }
}
</style>
