<script setup lang="ts">
import RiskPreviewCard from '@/components/business/RiskPreviewCard.vue'

const trustItems = ['AI 智能分析', '原文不保存', '不记录日志']
</script>

<template>
  <section class="hero">
    <div class="container hero__inner">
      <div class="hero__content">
        <span class="hero__badge">
          <span class="hero__badge-dot" aria-hidden="true" />
          面向大学生的智能防诈骗助手
        </span>

        <h1 class="hero__title">
          识破网络骗局，<br />
          让每一次点击更安心。
        </h1>

        <p class="hero__lead">
          面对可疑兼职、陌生消息和购物客服，借助 AI 分析风险信号，了解可疑原因与防范方法。
        </p>

        <div class="hero__actions">
          <RouterLink to="/detect" class="hero__btn hero__btn--primary">立即检测</RouterLink>
          <RouterLink to="/cases" class="hero__btn hero__btn--secondary">了解常见骗局</RouterLink>
        </div>

        <ul class="hero__trust">
          <li v-for="item in trustItems" :key="item" class="hero__trust-item">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="7" fill="none" stroke="currentColor" stroke-width="1.2" />
              <path
                d="M5 8.2l2 2 4-4.2"
                fill="none"
                stroke="currentColor"
                stroke-width="1.4"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
            {{ item }}
          </li>
        </ul>
      </div>

      <div class="hero__preview">
        <RiskPreviewCard />
      </div>
    </div>
  </section>
</template>

<style scoped>
.hero {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  background: linear-gradient(180deg, var(--color-hero-start) 0%, var(--color-bg) 100%);
}

.hero::before {
  content: '';
  position: absolute;
  top: -180px;
  left: -140px;
  z-index: 0;
  width: 480px;
  height: 480px;
  border-radius: 50%;
  background: radial-gradient(circle, var(--color-hero-glow) 0%, transparent 70%);
  pointer-events: none;
}

.hero::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  background-image:
    linear-gradient(var(--color-hero-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--color-hero-grid) 1px, transparent 1px);
  background-size: 24px 24px;
  pointer-events: none;
}

.hero__inner {
  position: relative;
  z-index: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-10);
  padding-block: var(--space-10) var(--space-12);
}

.hero__badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  padding: var(--space-1) var(--space-3);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-pill);
  background-color: var(--color-surface);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-primary-strong);
}

.hero__badge-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--color-primary);
}

.hero__title {
  margin-top: var(--space-5);
  font-size: 32px;
  line-height: 42px;
  font-weight: 700;
  color: var(--color-navy);
}

.hero__lead {
  max-width: 560px;
  margin-top: var(--space-4);
  font-size: 15px;
  line-height: 26px;
  color: var(--color-text-body-secondary);
}

.hero__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-8);
}

.hero__btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 48px;
  padding-inline: var(--space-6);
  border-radius: var(--radius-md);
  font-size: 16px;
  font-weight: 600;
  line-height: var(--line-height-button);
  transition:
    background-color var(--transition-base),
    border-color var(--transition-base),
    color var(--transition-base);
}

.hero__btn--primary {
  background-color: var(--color-primary-strong);
  color: var(--color-text-inverse);
}

.hero__btn--primary:hover {
  background-color: var(--color-primary-hover);
  color: var(--color-text-inverse);
}

.hero__btn--primary:active {
  background-color: var(--color-primary-active);
}

.hero__btn--secondary {
  border: 1px solid var(--color-border-strong);
  background-color: var(--color-surface);
  color: var(--color-navy);
}

.hero__btn--secondary:hover {
  border-color: var(--color-primary);
  background-color: var(--color-primary-hover-soft);
  color: var(--color-primary-strong);
}

.hero__trust {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2) var(--space-5);
  margin-top: var(--space-6);
}

.hero__trust-item {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-secondary);
}

.hero__trust-item svg {
  width: 16px;
  height: 16px;
  flex: none;
  color: var(--color-primary);
}

.hero__preview {
  width: 100%;
  max-width: 440px;
  margin-inline: auto;
}

@media (min-width: 768px) {
  .hero__title {
    font-size: 40px;
    line-height: 50px;
  }

  .hero__lead {
    font-size: var(--font-size-body);
    line-height: var(--line-height-body);
  }
}

@media (min-width: 1024px) {
  .hero__inner {
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    gap: var(--space-12);
    align-items: center;
    padding-block: 72px 56px;
  }

  .hero__title {
    margin-top: var(--space-6);
    font-size: var(--font-size-display);
    line-height: var(--line-height-display);
  }

  .hero__preview {
    margin-inline: 0;
    justify-self: end;
  }
}
</style>
