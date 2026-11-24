<template>
  <header class="app-header">
    <div class="container">
      <span class="app-header__brand">明辨 AI</span>
    </div>
  </header>
</template>

<style scoped>
.app-header {
  height: var(--header-height-mobile);
  background-color: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.app-header .container {
  display: flex;
  align-items: center;
  height: 100%;
}

.app-header__brand {
  font-size: var(--font-size-h3);
  font-weight: 600;
  color: var(--color-navy);
}

@media (min-width: 768px) {
  .app-header {
    height: var(--header-height);
  }
}
</style>
