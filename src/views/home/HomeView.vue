<script setup lang="ts">
import RiskPreviewCard from '@/components/business/RiskPreviewCard.vue'
import AppIcon from '@/components/icons/AppIcon.vue'
import type { IconName } from '@/components/icons/icon-names'
import type { ScamType } from '@/types/detection'
import type { KnowledgeCategory } from '@/types/knowledge'

const trustItems = ['AI 智能分析', '原文不保存', '不记录日志']

interface Highlight {
  icon: IconName
  title: string
  desc: string
}

const highlights: Highlight[] = [
  { icon: 'spark', title: 'AI 辅助分析', desc: '识别可疑信息中的风险信号，结论仅供参考。' },
  { icon: 'chat', title: '可疑原因解释', desc: '指出值得警惕的语句，说明风险所在。' },
  { icon: 'lock', title: '隐私保护', desc: '不默认保存原文，不记录完整检测内容。' },
]

interface Capability {
  no: string
  icon: IconName
  title: string
  desc: string
}

const capabilities: Capability[] = [
  {
    no: '01',
    icon: 'search',
    title: '可疑信息识别',
    desc: '分析消息中的异常要求、诱导行为和风险信号。',
  },
  {
    no: '02',
    icon: 'chat',
    title: '风险原因解释',
    desc: '指出值得警惕的语句，解释可疑原因。',
  },
  {
    no: '03',
    icon: 'checklist',
    title: '防范建议',
    desc: '提供具体、可执行的核实与保护建议。',
  },
]

interface FraudType {
  name: string
  desc: string
  icon: IconName
  /** 与 src/data/scam-types.ts 的 ScamType 保持一致 */
  type: ScamType
}

const fraudTypes: FraudType[] = [
  { name: '刷单返利', desc: '以小额返利建立信任，再诱导大额垫付。', icon: 'repeat', type: 'brush-order' },
  { name: '虚假兼职', desc: '以高薪轻松岗位为饵，收取押金或培训费。', icon: 'briefcase', type: 'fake-job' },
  { name: '冒充客服退款', desc: '谎称订单异常，诱导共享屏幕或转账。', icon: 'headset', type: 'fake-service' },
  { name: '网络购物诈骗', desc: '低价诱导脱离平台交易，收款后失联。', icon: 'bag', type: 'fake-shopping' },
  { name: '虚假中奖', desc: '以中奖需先缴税费或保证金为由骗取钱财。', icon: 'gift', type: 'fake-lottery' },
  { name: '冒充熟人借钱', desc: '盗用头像昵称，编造急事要求转账。', icon: 'users', type: 'impersonation' },
]

interface Step {
  no: string
  title: string
  desc: string
}

const steps: Step[] = [
  { no: '01', title: '提交可疑信息', desc: '粘贴陌生消息或可疑招聘内容。' },
  { no: '02', title: 'AI 分析风险', desc: '分析异常要求、可疑语句和风险信号。' },
  { no: '03', title: '查看分析报告', desc: '了解风险等级、原因和防范建议。' },
]

interface KnowledgeItem {
  title: string
  desc: string
  icon: IconName
  category: KnowledgeCategory
}

const knowledgeItems: KnowledgeItem[] = [
  {
    title: '个人信息保护',
    desc: '日常如何保护账号、密码和个人资料。',
    icon: 'lock',
    category: 'privacy',
  },
  {
    title: '兼职防骗指南',
    desc: '识别虚假兼职与刷单返利陷阱。',
    icon: 'briefcase',
    category: 'job',
  },
  {
    title: '网络购物安全',
    desc: '警惕虚假客服、退款链接和异常付款要求。',
    icon: 'bag',
    category: 'shopping',
  },
]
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

  <section class="trust-band" aria-labelledby="trust-band-title">
    <h2 id="trust-band-title" class="sr-only">产品特点</h2>
    <div class="container trust-band__grid">
      <div v-for="item in highlights" :key="item.title" class="trust-item">
        <span class="trust-item__icon">
          <AppIcon :name="item.icon" />
        </span>
        <div>
          <h3>{{ item.title }}</h3>
          <p>{{ item.desc }}</p>
        </div>
      </div>
    </div>
  </section>

  <section class="section" aria-labelledby="capability-title">
    <div class="container capabilities-layout">
      <div class="section__head">
        <span class="eyebrow">核心能力</span>
        <h2 id="capability-title">从判断到行动，<br />给出可理解的分析</h2>
        <p class="section__lead">
          不只告诉你有风险，还说明哪里可疑、为什么可疑，以及下一步可以怎么做。
        </p>
      </div>

      <ol class="capabilities">
        <li v-for="item in capabilities" :key="item.no" class="capability">
          <span class="capability__no">{{ item.no }}</span>
          <span class="capability__icon">
            <AppIcon :name="item.icon" />
          </span>
          <div>
            <h3>{{ item.title }}</h3>
            <p>{{ item.desc }}</p>
          </div>
        </li>
      </ol>
    </div>
  </section>

  <section class="section section--surface" aria-labelledby="fraud-title">
    <div class="container">
      <div class="section__head-row">
        <div class="section__head">
          <span class="eyebrow">常见骗局</span>
          <h2 id="fraud-title">六类高发诈骗，先认清再判断</h2>
          <p class="section__lead">了解常见套路，遇到相似情形时更容易保持警惕。</p>
        </div>
        <RouterLink to="/cases" class="section__link">
          查看全部案例
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M4 12h15M13.5 6.5L20 12l-6.5 5.5"
              fill="none"
              stroke="currentColor"
              stroke-width="1.6"
              stroke-linecap="round"
              stroke-linejoin="round"
            />
          </svg>
        </RouterLink>
      </div>

      <div class="fraud-grid">
        <RouterLink
          v-for="item in fraudTypes"
          :key="item.name"
          :to="{ path: '/cases', query: { type: item.type } }"
          class="fraud-card"
        >
          <span class="fraud-card__top">
            <span class="fraud-card__icon">
              <AppIcon :name="item.icon" />
            </span>
            <svg class="fraud-card__arrow" viewBox="0 0 24 24" aria-hidden="true">
              <path
                d="M4 12h15M13.5 6.5L20 12l-6.5 5.5"
                fill="none"
                stroke="currentColor"
                stroke-width="1.6"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </span>
          <h3>{{ item.name }}</h3>
          <p>{{ item.desc }}</p>
        </RouterLink>
      </div>
    </div>
  </section>

  <section class="section section--tint" aria-labelledby="step-title">
    <div class="container">
      <div class="section__head">
        <span class="eyebrow">使用流程</span>
        <h2 id="step-title">三步完成一次风险分析</h2>
        <p class="section__lead">无需注册，粘贴文本即可开始。</p>
      </div>

      <ol class="steps">
        <li v-for="item in steps" :key="item.no" class="step">
          <span class="step__no">{{ item.no }}</span>
          <h3>{{ item.title }}</h3>
          <p>{{ item.desc }}</p>
        </li>
      </ol>

      <p class="steps__note">以上为产品功能示意，检测能力正在开发中。</p>
    </div>
  </section>

  <section class="section section--surface" aria-labelledby="knowledge-title">
    <div class="container">
      <div class="section__head-row">
        <div class="section__head">
          <span class="eyebrow">知识推荐</span>
          <h2 id="knowledge-title">多一分了解，少一分风险</h2>
          <p class="section__lead">从账号保护到购物安全，补齐常见场景的防范常识。</p>
        </div>
        <p class="knowledge-note">知识推荐示例</p>
      </div>

      <div class="knowledge-list">
        <RouterLink
          v-for="(item, index) in knowledgeItems"
          :key="item.title"
          :to="{ path: '/knowledge', query: { category: item.category } }"
          class="knowledge-item"
        >
          <span class="knowledge-item__index">0{{ index + 1 }}</span>
          <span class="knowledge-item__icon">
            <AppIcon :name="item.icon" />
          </span>
          <span class="knowledge-item__body">
            <h3>{{ item.title }}</h3>
            <p>{{ item.desc }}</p>
          </span>
          <AppIcon name="arrow" class="knowledge-item__arrow" />
        </RouterLink>
      </div>
    </div>
  </section>

  <section class="cta" aria-labelledby="cta-title">
    <div class="container cta__inner">
      <span class="cta__eyebrow">开始检测</span>
      <h2 id="cta-title">遇到可疑信息？<br />先分析，再行动。</h2>
      <p class="cta__lead">粘贴一段可疑消息，了解其中的风险信号与可执行的防范建议。</p>
      <RouterLink to="/detect" class="cta__button">立即检测</RouterLink>
      <p class="cta__note">无需注册 · 不默认保存原文</p>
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

.trust-band {
  border-block: 1px solid var(--color-border);
  background-color: var(--color-surface);
}

.trust-band__grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
  padding-block: var(--space-8);
}

.trust-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.trust-item__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  background-color: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.trust-item__icon :deep(svg) {
  width: 22px;
  height: 22px;
}

.trust-item h3 {
  font-size: var(--font-size-h4);
  line-height: var(--line-height-h4);
  font-weight: 600;
  color: var(--color-navy);
}

.trust-item p {
  margin-top: var(--space-1);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.section {
  padding-block: var(--space-12);
}

.section--surface {
  background-color: var(--color-surface);
}

.section--tint {
  background: linear-gradient(180deg, var(--color-surface-muted) 0%, var(--color-bg) 100%);
}

.section__head {
  max-width: 620px;
}

.section__head h2 {
  margin-top: var(--space-3);
  font-size: var(--font-size-h2);
  line-height: var(--line-height-h2);
  color: var(--color-navy);
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-caption);
  font-weight: 600;
  line-height: var(--line-height-caption);
  letter-spacing: 0.08em;
  color: var(--color-primary-strong);
}

.eyebrow::before {
  content: '';
  width: 20px;
  height: 2px;
  border-radius: var(--radius-pill);
  background-color: var(--color-primary);
}

.section__lead {
  margin-top: var(--space-3);
  font-size: 15px;
  line-height: 26px;
  color: var(--color-text-body-secondary);
}

.section__head-row {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-end;
  justify-content: space-between;
  gap: var(--space-4);
}

.section__link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  font-size: var(--font-size-body-sm);
  font-weight: 600;
  line-height: var(--line-height-body-sm);
  color: var(--color-primary-strong);
}

.section__link svg {
  width: 18px;
  height: 18px;
  transition: transform var(--transition-base);
}

.section__link:hover {
  color: var(--color-primary-hover);
}

.section__link:hover svg {
  transform: translateX(3px);
}

.capabilities-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
}

.capabilities {
  display: flex;
  flex-direction: column;
}

.capability {
  display: grid;
  grid-template-columns: 24px 44px minmax(0, 1fr);
  align-items: start;
  gap: var(--space-4);
  padding-block: var(--space-6);
  border-top: 1px solid var(--color-border);
}

.capability:last-child {
  border-bottom: 1px solid var(--color-border);
}

.capability__no {
  padding-top: 2px;
  font-size: var(--font-size-caption);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.capability__icon {
  display: grid;
  place-items: center;
  width: 44px;
  height: 44px;
  border-radius: var(--radius-md);
  background-color: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.capability__icon :deep(svg) {
  width: 24px;
  height: 24px;
}

.capability h3 {
  font-size: var(--font-size-h3);
  line-height: var(--line-height-h3);
  color: var(--color-navy);
}

.capability p {
  max-width: 460px;
  margin-top: var(--space-1);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.fraud-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-4);
  margin-top: var(--space-8);
}

.fraud-card {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-bg);
  transition:
    transform var(--transition-base),
    background-color var(--transition-base),
    border-color var(--transition-base),
    box-shadow var(--transition-base);
}

.fraud-card:hover {
  transform: translateY(-2px);
  border-color: var(--color-border-strong);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.fraud-card__top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: var(--space-2);
}

.fraud-card__icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  color: var(--color-primary-strong);
}

.fraud-card__icon :deep(svg) {
  width: 22px;
  height: 22px;
}

.fraud-card__arrow {
  width: 20px;
  height: 20px;
  color: var(--color-text-secondary);
  transition:
    transform var(--transition-base),
    color var(--transition-base);
}

.fraud-card:hover .fraud-card__arrow {
  transform: translateX(3px);
  color: var(--color-primary-strong);
}

.fraud-card h3 {
  font-size: 17px;
  line-height: 26px;
  font-weight: 600;
  color: var(--color-navy);
}

.fraud-card p {
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.steps {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-8);
  margin-top: var(--space-8);
}

.step {
  position: relative;
  padding-top: var(--space-5);
  border-top: 2px solid var(--color-border-strong);
}

.step::before {
  content: '';
  position: absolute;
  top: -5px;
  left: 0;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background-color: var(--color-primary);
}

.step__no {
  font-size: 40px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  line-height: 1;
  color: var(--color-primary);
}

.step h3 {
  margin-top: var(--space-4);
  font-size: var(--font-size-h3);
  line-height: var(--line-height-h3);
  color: var(--color-navy);
}

.step p {
  max-width: 300px;
  margin-top: var(--space-2);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.steps__note {
  margin-top: var(--space-6);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

@media (min-width: 768px) {
  .trust-band__grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 0;
    padding-block: var(--space-10);
  }

  .trust-item {
    padding-inline: var(--space-8);
  }

  .trust-item:first-child {
    padding-left: 0;
  }

  .trust-item:last-child {
    padding-right: 0;
  }

  .trust-item + .trust-item {
    border-left: 1px solid var(--color-border);
  }

  .section {
    padding-block: var(--space-20);
  }

  .section__lead {
    font-size: var(--font-size-body);
    line-height: var(--line-height-body);
  }

  .fraud-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: var(--space-5);
    margin-top: var(--space-10);
  }

  .steps {
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: var(--space-10);
    margin-top: var(--space-10);
  }
}

@media (min-width: 1024px) {
  .capabilities-layout {
    grid-template-columns: 4fr 8fr;
    gap: var(--space-20);
    margin-top: var(--space-12);
    align-items: start;
  }

  .capabilities-layout .section__head {
    position: sticky;
    top: 96px;
  }

  .fraud-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

.knowledge-note {
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.knowledge-list {
  margin-top: var(--space-8);
  border-top: 1px solid var(--color-border);
}

.knowledge-item {
  display: grid;
  grid-template-columns: 20px 40px minmax(0, 1fr) 20px;
  align-items: center;
  gap: var(--space-3);
  padding-block: var(--space-4);
  border-bottom: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  transition: background-color var(--transition-base);
}

.knowledge-item:last-child {
  border-bottom: 0;
}

.knowledge-item:hover {
  background-color: var(--color-bg);
}

.knowledge-item__index {
  font-size: var(--font-size-caption);
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.knowledge-item__icon {
  display: grid;
  place-items: center;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-md);
  background-color: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.knowledge-item__icon :deep(svg) {
  width: 22px;
  height: 22px;
}

.knowledge-item__body h3 {
  font-size: 17px;
  line-height: 26px;
  font-weight: 600;
  color: var(--color-navy);
}

.knowledge-item__body p {
  margin-top: 2px;
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.knowledge-item__arrow {
  width: 20px;
  height: 20px;
  color: var(--color-text-secondary);
  transition:
    transform var(--transition-base),
    color var(--transition-base);
}

.knowledge-item:hover .knowledge-item__arrow {
  transform: translateX(3px);
  color: var(--color-primary-strong);
}

.cta {
  position: relative;
  isolation: isolate;
  overflow: hidden;
  margin-bottom: calc(-1 * var(--space-8));
  padding-block: var(--space-12);
  background: linear-gradient(135deg, var(--color-cta-start) 0%, var(--color-cta-end) 100%);
}

.cta::before {
  content: '';
  position: absolute;
  top: -200px;
  right: -120px;
  z-index: 0;
  width: 520px;
  height: 520px;
  border-radius: 50%;
  background: radial-gradient(circle, var(--color-cta-glow) 0%, transparent 70%);
  pointer-events: none;
}

.cta::after {
  content: '';
  position: absolute;
  inset: 0;
  z-index: 0;
  background-image:
    linear-gradient(var(--color-cta-grid) 1px, transparent 1px),
    linear-gradient(90deg, var(--color-cta-grid) 1px, transparent 1px);
  background-size: 28px 28px;
  pointer-events: none;
}

.cta__inner {
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.cta__eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-caption);
  font-weight: 600;
  line-height: var(--line-height-caption);
  letter-spacing: 0.08em;
  color: var(--color-text-inverse);
  opacity: 0.8;
}

.cta__eyebrow::before {
  content: '';
  width: 20px;
  height: 2px;
  background-color: var(--color-primary);
}

.cta h2 {
  margin-top: var(--space-3);
  font-size: 28px;
  line-height: 38px;
  color: var(--color-text-inverse);
}

.cta__lead {
  max-width: 560px;
  margin-top: var(--space-3);
  font-size: 15px;
  line-height: 26px;
  color: var(--color-cta-text);
}

.cta__button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 48px;
  margin-top: var(--space-8);
  padding-inline: var(--space-8);
  border-radius: var(--radius-md);
  background-color: var(--color-accent);
  font-size: 16px;
  font-weight: 600;
  color: var(--color-accent-text);
  transition: background-color var(--transition-base);
}

.cta__button:hover {
  background-color: var(--color-accent-hover);
  color: var(--color-accent-text);
}

.cta__button:active {
  background-color: var(--color-accent-active);
}

.cta__note {
  margin-top: var(--space-3);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-cta-text);
  opacity: 0.8;
}

@media (min-width: 768px) {
  .knowledge-list {
    margin-top: var(--space-10);
  }

  .knowledge-item {
    margin-inline: calc(-1 * var(--space-4));
    padding-inline: var(--space-4);
  }

  .cta {
    margin-bottom: calc(-1 * var(--space-12));
    padding-block: var(--space-20);
  }

  .cta__lead {
    font-size: var(--font-size-body);
    line-height: var(--line-height-body);
  }
}

@media (min-width: 1024px) {
  .knowledge-item {
    grid-template-columns: 24px 44px minmax(0, 1fr) 20px;
    gap: var(--space-5);
    padding-block: var(--space-5);
  }

  .knowledge-item__icon {
    width: 44px;
    height: 44px;
  }

  .cta h2 {
    font-size: 40px;
    line-height: 52px;
  }
}
</style>
