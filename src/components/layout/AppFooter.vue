<script setup lang="ts">
import { navItems } from '@/router/nav'
</script>

<template>
  <footer class="app-footer">
    <div class="container app-footer__grid">
      <div class="app-footer__brand">
        <RouterLink to="/" class="app-footer__logo">明辨 AI</RouterLink>
        <p class="app-footer__intro">
          面向校园场景的智能防诈骗助手，帮助用户识别可疑信息、了解常见骗局并掌握防范要点。
        </p>
      </div>

      <nav class="app-footer__nav" aria-label="页脚导航">
        <h2 class="app-footer__heading">快速入口</h2>
        <ul class="app-footer__links">
          <li v-for="item in navItems" :key="item.to">
            <RouterLink :to="item.to" class="app-footer__link">{{ item.label }}</RouterLink>
          </li>
        </ul>
      </nav>

      <div class="app-footer__legal">
        <h2 class="app-footer__heading">免责声明</h2>
        <p class="app-footer__disclaimer">
          本平台的检测结果仅供参考，不能替代人工判断。遇到资金转账、账号安全等问题，请通过官方渠道核实。
        </p>
        <p class="app-footer__help">紧急情况请拨打 110，反诈专线 96110。</p>
      </div>
    </div>
  </footer>
</template>

<style scoped>
.app-footer {
  padding-block: var(--space-10);
  background-color: var(--color-surface);
  border-top: 1px solid var(--color-border);
}

.app-footer__grid {
  display: grid;
  grid-template-columns: 1fr;
  gap: var(--space-8);
}

.app-footer__logo {
  display: inline-block;
  font-size: var(--font-size-h3);
  font-weight: 600;
  line-height: var(--line-height-h3);
  color: var(--color-navy);
}

.app-footer__logo:hover {
  color: var(--color-navy);
}

.app-footer__intro {
  margin-top: var(--space-3);
  max-width: 340px;
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.app-footer__heading {
  font-size: var(--font-size-h4);
  line-height: var(--line-height-h4);
  font-weight: 600;
  color: var(--color-navy);
}

.app-footer__links {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.app-footer__link {
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.app-footer__link:hover {
  color: var(--color-primary-strong);
}

.app-footer__disclaimer {
  margin-top: var(--space-3);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.app-footer__help {
  margin-top: var(--space-2);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

@media (min-width: 768px) {
  .app-footer__grid {
    grid-template-columns: 4fr 3fr 5fr;
    gap: var(--space-10);
  }
}
</style>
