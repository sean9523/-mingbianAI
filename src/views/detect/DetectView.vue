<script setup lang="ts">
import { computed, ref } from 'vue'
import AppIcon from '@/components/icons/AppIcon.vue'
import type { IconName } from '@/components/icons/icon-names'

const MAX_LENGTH = 2000
const MIN_LENGTH = 10

const text = ref('')
const notice = ref('')

const trimmedLength = computed(() => text.value.trim().length)
const canSubmit = computed(
  () => trimmedLength.value >= MIN_LENGTH && trimmedLength.value <= MAX_LENGTH,
)
const isNearLimit = computed(() => text.value.length > MAX_LENGTH - 100)

interface SampleItem {
  label: string
  content: string
}

const samples: SampleItem[] = [
  {
    label: '刷单返利',
    content:
      '您好，我们在招募线上兼职，动动手指日赚 300 元。先垫付 98 元完成首单，立即可返现 128 元，名额有限，请尽快添加客服微信报名。',
  },
  {
    label: '冒充客服',
    content:
      '您好，我是商城客服。您的订单因系统故障被重复扣款，请点击退款链接填写银行卡信息办理退款，逾期将无法处理。',
  },
  {
    label: '虚假中奖',
    content:
      '恭喜您被抽中幸运用户，获得最新款手机一部。领奖前需先支付 29 元运费与税费，请在 24 小时内完成支付，否则视为放弃。',
  },
]

function applySample(sample: SampleItem) {
  text.value = sample.content
  notice.value = ''
}

function clearText() {
  text.value = ''
  notice.value = ''
}

function handleDetect() {
  if (!canSubmit.value) return
  notice.value = '智能分析功能将在后续版本接入，当前页面仅完成结构与基础交互。'
}

interface Tip {
  icon: IconName
  title: string
  desc: string
}

const tips: Tip[] = [
  { icon: 'alert', title: '不要点击陌生链接', desc: '短信、私信中的短链接可能指向钓鱼页面。' },
  { icon: 'bag', title: '不要向陌生人转账', desc: '任何先付款、垫付的要求都需要警惕。' },
  { icon: 'lock', title: '不要泄露验证码和密码', desc: '客服与官方机构不会索要验证码。' },
]

const resultItems = [
  '风险等级：高 / 中 / 低 / 无法判断',
  '值得警惕的可疑语句',
  '风险原因与防范建议',
  '一段综合分析，仅供参考',
]
</script>

<template>
  <div class="detect-page">
    <div class="container">
      <header class="detect-head">
        <span class="eyebrow">文本风险检测</span>
        <h1>智能风险检测</h1>
        <p class="detect-head__lead">粘贴你收到的可疑信息，帮助你识别潜在诈骗风险。</p>
      </header>

      <div class="detect-layout">
        <section class="input-card" aria-labelledby="detect-input-title">
          <div class="input-card__head">
            <h2 id="detect-input-title">粘贴可疑信息</h2>
            <p class="input-card__hint">10–2000 字，支持聊天记录、招聘信息等文本</p>
          </div>

          <label class="sr-only" for="detect-input">可疑文本</label>
          <textarea
            id="detect-input"
            v-model="text"
            class="input-card__textarea"
            :maxlength="MAX_LENGTH"
            rows="8"
            placeholder="请粘贴聊天记录、招聘信息、购物通知或其他可疑文本……"
            aria-describedby="detect-counter detect-privacy"
            @input="notice = ''"
          ></textarea>

          <div class="input-card__meta">
            <div class="samples">
              <span class="samples__label">示例</span>
              <button
                v-for="sample in samples"
                :key="sample.label"
                type="button"
                class="samples__chip"
                @click="applySample(sample)"
              >
                {{ sample.label }}
              </button>
            </div>

            <div class="input-card__count">
              <button v-if="text" type="button" class="input-card__clear" @click="clearText">
                清空
              </button>
              <span
                id="detect-counter"
                class="input-card__counter"
                :class="{ 'is-warn': isNearLimit }"
                aria-live="polite"
              >
                {{ trimmedLength }} / {{ MAX_LENGTH }}
              </span>
            </div>
          </div>

          <div id="detect-privacy" class="privacy-note">
            <AppIcon name="lock" class="privacy-note__icon" />
            <p>
              提交检测后，文本将发送至第三方 AI 服务进行分析。系统不会默认保存原文，请勿提交身份证号、银行卡号、密码等敏感信息。
            </p>
          </div>

          <div class="input-card__actions">
            <button type="button" class="detect-button" :disabled="!canSubmit" @click="handleDetect">
              开始检测
            </button>
          </div>

          <p v-if="notice" class="input-card__notice" role="status">{{ notice }}</p>
        </section>

        <aside class="detect-side">
          <section class="side-card" aria-labelledby="tips-title">
            <h2 id="tips-title">使用提示</h2>
            <ul class="tip-list">
              <li v-for="tip in tips" :key="tip.title" class="tip-item">
                <span class="tip-item__icon">
                  <AppIcon :name="tip.icon" />
                </span>
                <div>
                  <h3>{{ tip.title }}</h3>
                  <p>{{ tip.desc }}</p>
                </div>
              </li>
            </ul>
          </section>

          <section class="side-card" aria-labelledby="result-title">
            <h2 id="result-title">检测后你会看到</h2>
            <ul class="result-list">
              <li v-for="item in resultItems" :key="item">
                <AppIcon name="checklist" class="result-list__icon" />
                <span>{{ item }}</span>
              </li>
            </ul>
            <p class="side-card__note">分析结果仅供参考，不能替代人工判断。</p>
          </section>
        </aside>
      </div>
    </div>
  </div>
</template>

<style scoped>
.detect-page {
  padding-block: var(--space-4) var(--space-12);
}

.detect-head {
  max-width: 640px;
  margin-bottom: var(--space-8);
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

.detect-head h1 {
  margin-top: var(--space-3);
  font-size: 26px;
  line-height: 36px;
  color: var(--color-navy);
}

.detect-head__lead {
  margin-top: var(--space-2);
  font-size: 15px;
  line-height: 26px;
  color: var(--color-text-body-secondary);
  text-wrap: balance;
}

.detect-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-6);
  align-items: start;
}

.input-card {
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.input-card__head {
  margin-bottom: var(--space-4);
}

.input-card__head h2 {
  font-size: var(--font-size-h3);
  line-height: var(--line-height-h3);
  color: var(--color-navy);
}

.input-card__hint {
  margin-top: var(--space-1);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.input-card__textarea {
  display: block;
  width: 100%;
  min-height: 180px;
  padding: var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  font-family: inherit;
  font-size: 15px;
  line-height: 26px;
  color: var(--color-text);
  resize: vertical;
  transition:
    border-color var(--transition-base),
    box-shadow var(--transition-base);
}

.input-card__textarea::placeholder {
  color: var(--color-text-secondary);
}

.input-card__textarea:focus {
  border-color: var(--color-primary);
  outline: none;
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.input-card__meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  margin-top: var(--space-3);
}

.samples {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
}

.samples__label {
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.samples__chip {
  height: 32px;
  padding-inline: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background-color: var(--color-surface);
  font-family: inherit;
  font-size: 13px;
  color: var(--color-primary-strong);
  cursor: pointer;
  transition:
    background-color var(--transition-base),
    border-color var(--transition-base);
}

.samples__chip:hover {
  border-color: var(--color-border-strong);
  background-color: var(--color-primary-soft);
}

.input-card__count {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-left: auto;
}

.input-card__clear {
  padding: 0;
  border: none;
  background: none;
  font-family: inherit;
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-primary-strong);
  cursor: pointer;
}

.input-card__clear:hover {
  color: var(--color-primary-hover);
}

.input-card__counter {
  font-size: var(--font-size-caption);
  font-variant-numeric: tabular-nums;
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.input-card__counter.is-warn {
  color: var(--risk-medium-text);
}

.privacy-note {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  margin-top: var(--space-5);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--color-primary-soft);
}

.privacy-note__icon {
  flex: none;
  width: 20px;
  height: 20px;
  margin-top: 1px;
  color: var(--color-primary-strong);
}

.privacy-note p {
  font-size: 13px;
  line-height: 22px;
  color: var(--color-text-body-secondary);
}

.input-card__actions {
  display: flex;
  justify-content: flex-end;
  margin-top: var(--space-4);
}

.detect-button {
  width: 100%;
  height: 48px;
  padding-inline: var(--space-6);
  border: none;
  border-radius: var(--radius-md);
  background-color: var(--color-accent);
  font-family: inherit;
  font-size: 16px;
  font-weight: 600;
  color: var(--color-accent-text);
  cursor: pointer;
  transition:
    background-color var(--transition-base),
    opacity var(--transition-base);
}

.detect-button:hover:not(:disabled) {
  background-color: var(--color-accent-hover);
}

.detect-button:active:not(:disabled) {
  background-color: var(--color-accent-active);
}

.detect-button:disabled {
  opacity: 0.45;
  cursor: not-allowed;
}

.input-card__notice {
  margin-top: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-muted);
  font-size: 13px;
  line-height: 22px;
  color: var(--color-text-body-secondary);
}

.detect-side {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
}

.side-card {
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
}

.side-card h2 {
  font-size: 16px;
  line-height: 24px;
  color: var(--color-navy);
}

.tip-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-4);
  margin-top: var(--space-4);
}

.tip-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
}

.tip-item__icon {
  display: grid;
  place-items: center;
  flex: none;
  width: 32px;
  height: 32px;
  border-radius: var(--radius-sm);
  background-color: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.tip-item__icon :deep(svg) {
  width: 18px;
  height: 18px;
}

.tip-item h3 {
  font-size: 14px;
  line-height: 22px;
  font-weight: 600;
  color: var(--color-text);
}

.tip-item p {
  margin-top: 2px;
  font-size: 13px;
  line-height: 21px;
  color: var(--color-text-body-secondary);
}

.result-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-4);
}

.result-list li {
  display: flex;
  align-items: flex-start;
  gap: var(--space-2);
  font-size: 13px;
  line-height: 22px;
  color: var(--color-text-body-secondary);
}

.result-list__icon {
  flex: none;
  width: 16px;
  height: 16px;
  margin-top: 3px;
  color: var(--color-primary);
}

.side-card__note {
  margin-top: var(--space-4);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

@media (min-width: 768px) {
  .detect-head {
    margin-bottom: var(--space-10);
  }

  .detect-head h1 {
    font-size: var(--font-size-h1);
    line-height: var(--line-height-h1);
  }

  .detect-head__lead {
    font-size: var(--font-size-body);
    line-height: var(--line-height-body);
  }

  .input-card {
    padding: var(--space-6);
  }

  .input-card__textarea {
    min-height: 200px;
  }

  .detect-button {
    width: 200px;
  }
}

@media (min-width: 1024px) {
  .detect-layout {
    grid-template-columns: minmax(0, 1fr) 340px;
    gap: var(--space-6);
  }

  .detect-side {
    position: sticky;
    top: 88px;
  }
}
</style>
