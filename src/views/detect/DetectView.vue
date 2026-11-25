<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/icons/AppIcon.vue'
import type { IconName } from '@/components/icons/icon-names'
import { useDetectionStore } from '@/stores/detection'
import type { DetectionResult } from '@/types/detection'

const MAX_LENGTH = 2000
const MIN_LENGTH = 10

const router = useRouter()
const store = useDetectionStore()
const isDev = import.meta.env.DEV

const text = ref('')
const isConfirmOpen = ref(false)
const dialogRef = ref<HTMLElement | null>(null)
const detectButtonRef = ref<HTMLButtonElement | null>(null)
const confirmButtonRef = ref<HTMLButtonElement | null>(null)

const trimmedLength = computed(() => text.value.trim().length)
const isOverLimit = computed(() => trimmedLength.value > MAX_LENGTH)
const isNearLimit = computed(
  () => trimmedLength.value > MAX_LENGTH - 100 && !isOverLimit.value,
)
const isWhitespaceOnly = computed(
  () => text.value.length > 0 && trimmedLength.value === 0,
)
const canSubmit = computed(
  () =>
    trimmedLength.value >= MIN_LENGTH &&
    trimmedLength.value <= MAX_LENGTH &&
    !isWhitespaceOnly.value,
)

const validationMessage = computed(() => {
  if (isWhitespaceOnly.value) return '内容不能只包含空格或换行，请粘贴具体文本。'
  if (isOverLimit.value) {
    return `已超出 2000 字上限 ${trimmedLength.value - MAX_LENGTH} 字，请精简后再提交。`
  }
  if (trimmedLength.value > 0 && trimmedLength.value < MIN_LENGTH) {
    return `还需输入 ${MIN_LENGTH - trimmedLength.value} 个字，至少 10 个字才能开始检测。`
  }
  return ''
})

const validationTone = computed(() => {
  if (!validationMessage.value) return ''
  return isWhitespaceOnly.value || isOverLimit.value ? 'is-error' : 'is-hint'
})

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

function resetOutcome() {
  if (analysisTimer) {
    clearTimeout(analysisTimer)
    analysisTimer = null
  }
  if (store.status !== 'idle') store.reset()
}

function applySample(sample: SampleItem) {
  text.value = sample.content
  resetOutcome()
}

function clearText() {
  text.value = ''
  resetOutcome()
}

function handleInput() {
  resetOutcome()
}

function handleDetect() {
  if (!canSubmit.value || store.isAnalyzing) return
  isConfirmOpen.value = true
  nextTick(() => confirmButtonRef.value?.focus())
}

function closeConfirm() {
  if (!isConfirmOpen.value) return
  isConfirmOpen.value = false
  nextTick(() => detectButtonRef.value?.focus())
}

function confirmSubmit() {
  isConfirmOpen.value = false
  runPlaceholderAnalysis()
  nextTick(() => detectButtonRef.value?.focus())
}

let analysisTimer: ReturnType<typeof setTimeout> | null = null

/** 开发占位流程：只验证状态流转，不发送请求、不生成分析结果 */
function runPlaceholderAnalysis() {
  if (!canSubmit.value) return
  if (!store.startAnalysis()) return
  if (analysisTimer) clearTimeout(analysisTimer)
  analysisTimer = setTimeout(() => {
    analysisTimer = null
    store.failAnalysis({
      code: 'AI_UNAVAILABLE',
      message: 'AI 分析服务尚未接入，本次未进行真实分析，也未生成分析结果。',
    })
  }, 900)
}

function resetDevState() {
  if (analysisTimer) {
    clearTimeout(analysisTimer)
    analysisTimer = null
  }
  store.reset()
}

function createMockResult(): DetectionResult {
  return {
    riskLevel: 'unknown',
    evidences: [
      {
        text: '开发环境占位片段，未读取你的输入内容。',
        reason: '仅用于验证数据结构与页面衔接。',
      },
    ],
    reasons: [
      {
        title: '开发占位数据',
        detail: '本轮尚未接入 AI 分析，这是用于验证状态流转的示例数据。',
      },
    ],
    suggestions: [
      '接入真实分析后，这里将展示可执行的防范建议。',
      '遇到可疑信息时，请通过官方渠道核实。',
    ],
    summary: '本结果由开发环境占位入口生成，不代表对你输入的判断，也不构成任何风险结论。',
    engine: 'rule',
    degraded: true,
    createdAt: new Date().toISOString(),
  }
}

function simulateSuccess() {
  if (!canSubmit.value || store.isAnalyzing) return
  store.setResult(createMockResult(), { mock: true })
  router.push('/report')
}

function simulateFailure() {
  if (store.isAnalyzing) return
  store.failAnalysis({
    code: 'AI_TIMEOUT',
    message: '开发占位：模拟分析超时，未生成结果。',
  })
}

function onKeydown(event: KeyboardEvent) {
  if (!isConfirmOpen.value) return
  if (event.key === 'Escape') {
    event.preventDefault()
    closeConfirm()
    return
  }
  if (event.key !== 'Tab') return
  const focusable = dialogRef.value?.querySelectorAll<HTMLElement>('button')
  if (!focusable || focusable.length === 0) return
  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  const active = document.activeElement
  if (event.shiftKey && active === first) {
    event.preventDefault()
    last.focus()
  } else if (!event.shiftKey && active === last) {
    event.preventDefault()
    first.focus()
  }
}

watch(isConfirmOpen, (open) => {
  document.body.style.overflow = open ? 'hidden' : ''
  if (open) document.addEventListener('keydown', onKeydown)
  else document.removeEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  document.removeEventListener('keydown', onKeydown)
  document.body.style.overflow = ''
  if (analysisTimer) {
    clearTimeout(analysisTimer)
    analysisTimer = null
  }
})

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
            rows="8"
            placeholder="请粘贴聊天记录、招聘信息、购物通知或其他可疑文本……"
            aria-describedby="detect-counter detect-privacy detect-validation"
            :aria-invalid="isOverLimit || isWhitespaceOnly ? 'true' : undefined"
            :readonly="store.isAnalyzing"
            @input="handleInput"
          ></textarea>

          <div class="input-card__meta">
            <div class="samples">
              <span class="samples__label">示例</span>
              <button
                v-for="sample in samples"
                :key="sample.label"
                type="button"
                class="samples__chip"
                :disabled="store.isAnalyzing"
                @click="applySample(sample)"
              >
                {{ sample.label }}
              </button>
            </div>

            <div class="input-card__count">
              <button
                v-if="text"
                type="button"
                class="input-card__clear"
                :disabled="store.isAnalyzing"
                @click="clearText"
              >
                清空
              </button>
              <span
                id="detect-counter"
                class="input-card__counter"
                :class="{ 'is-warn': isNearLimit, 'is-error': isOverLimit }"
                aria-live="polite"
              >
                {{ trimmedLength }} / {{ MAX_LENGTH }}
              </span>
            </div>
          </div>

          <p
            v-if="validationMessage"
            id="detect-validation"
            class="input-card__validation"
            :class="validationTone"
            role="status"
          >
            {{ validationMessage }}
          </p>

          <div id="detect-privacy" class="privacy-note">
            <AppIcon name="lock" class="privacy-note__icon" />
            <p>
              提交检测后，文本将发送至第三方 AI 服务进行分析。系统不会默认保存原文，请勿提交身份证号、银行卡号、密码等敏感信息。
            </p>
          </div>

          <div class="input-card__actions">
            <button
              ref="detectButtonRef"
              type="button"
              class="detect-button"
              :disabled="!canSubmit || store.isAnalyzing"
              :aria-busy="store.isAnalyzing"
              aria-haspopup="dialog"
              @click="handleDetect"
            >
              {{ store.isAnalyzing ? '处理中…' : '开始检测' }}
            </button>
          </div>

          <p v-if="store.isAnalyzing" class="status-line" role="status">
            正在处理提交（当前版本不会发送任何请求）…
          </p>

          <div v-if="store.status === 'error' && store.error" class="error-card" role="alert">
            <AppIcon name="alert" class="error-card__icon" />
            <div class="error-card__body">
              <p class="error-card__title">未能完成分析</p>
              <p class="error-card__text">{{ store.error.message }}</p>
            </div>
            <button type="button" class="error-card__retry" @click="runPlaceholderAnalysis">
              重试
            </button>
          </div>

          <p v-if="store.status === 'success'" class="status-line" role="status">
            已生成开发占位结果。
            <RouterLink to="/report" class="status-line__link">查看报告</RouterLink>
          </p>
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

      <section v-if="isDev" class="dev-panel" aria-label="开发环境测试入口">
        <p class="dev-panel__label">开发环境测试入口 · 不会发送任何请求</p>
        <div class="dev-panel__actions">
          <button type="button" :disabled="store.isAnalyzing" @click="simulateSuccess">
            写入占位结果并查看报告
          </button>
          <button type="button" :disabled="store.isAnalyzing" @click="simulateFailure">
            模拟分析失败
          </button>
          <button type="button" @click="resetDevState">重置状态</button>
        </div>
        <p class="dev-panel__note">
          占位结果的风险等级固定为「无法判断」，engine 为本地规则，仅用于验证状态与页面衔接。
        </p>
      </section>
    </div>
  </div>

  <Teleport to="body">
    <div v-if="isConfirmOpen" class="confirm-overlay" @click.self="closeConfirm">
      <div
        ref="dialogRef"
        class="confirm-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="confirm-title"
        aria-describedby="confirm-desc"
      >
        <h2 id="confirm-title">提交前请确认</h2>
        <p id="confirm-desc" class="confirm-dialog__text">
          提交后，文本将发送至第三方 AI 服务进行分析。系统不会默认保存原文，请勿提交身份证号、银行卡号、密码等敏感信息。
        </p>
        <p class="confirm-dialog__note">当前版本尚未接入 AI 服务，本次操作不会发送任何请求。</p>
        <div class="confirm-dialog__actions">
          <button type="button" class="confirm-dialog__cancel" @click="closeConfirm">取消</button>
          <button
            ref="confirmButtonRef"
            type="button"
            class="confirm-dialog__confirm"
            @click="confirmSubmit"
          >
            确认提交
          </button>
        </div>
      </div>
    </div>
  </Teleport>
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

.samples__chip:disabled,
.input-card__clear:disabled {
  opacity: 0.5;
  cursor: not-allowed;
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

.input-card__counter.is-error {
  color: var(--risk-high-text);
}

.input-card__validation {
  margin-top: var(--space-2);
  font-size: 13px;
  line-height: 21px;
}

.input-card__validation.is-hint {
  color: var(--color-text-secondary);
}

.input-card__validation.is-error {
  color: var(--risk-high-text);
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

.status-line {
  margin-top: var(--space-3);
  font-size: 13px;
  line-height: 21px;
  color: var(--color-text-secondary);
}

.status-line__link {
  color: var(--color-primary-strong);
  text-decoration: underline;
  text-underline-offset: 2px;
}

.error-card {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  margin-top: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--risk-high-bg);
}

.error-card__icon {
  flex: none;
  width: 20px;
  height: 20px;
  margin-top: 1px;
  color: var(--risk-high);
}

.error-card__body {
  flex: 1;
}

.error-card__title {
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
  color: var(--risk-high-text);
}

.error-card__text {
  margin-top: 2px;
  font-size: 13px;
  line-height: 21px;
  color: var(--risk-high-text);
}

.error-card__retry {
  flex: none;
  height: 32px;
  padding-inline: var(--space-3);
  border: 1px solid var(--risk-high);
  border-radius: var(--radius-sm);
  background-color: transparent;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  color: var(--risk-high-text);
  cursor: pointer;
  transition: background-color var(--transition-base);
}

.error-card__retry:hover {
  background-color: var(--color-surface);
}

.dev-panel {
  margin-top: var(--space-6);
  padding: var(--space-4);
  border: 1px dashed var(--color-border-strong);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-muted);
}

.dev-panel__label {
  font-size: var(--font-size-caption);
  font-weight: 600;
  line-height: var(--line-height-caption);
  letter-spacing: 0.04em;
  color: var(--color-text-secondary);
}

.dev-panel__actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.dev-panel__actions button {
  height: 32px;
  padding-inline: var(--space-3);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background-color: var(--color-surface);
  font-family: inherit;
  font-size: 13px;
  color: var(--color-primary-strong);
  cursor: pointer;
  transition: background-color var(--transition-base);
}

.dev-panel__actions button:hover:not(:disabled) {
  background-color: var(--color-primary-soft);
}

.dev-panel__actions button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.dev-panel__note {
  margin-top: var(--space-2);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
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

.confirm-overlay {
  position: fixed;
  inset: 0;
  z-index: 300;
  display: grid;
  place-items: center;
  padding: var(--space-4);
  background-color: var(--color-overlay);
}

.confirm-dialog {
  width: min(480px, 100%);
  padding: var(--space-6);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-float);
}

.confirm-dialog h2 {
  font-size: var(--font-size-h3);
  line-height: var(--line-height-h3);
  color: var(--color-navy);
}

.confirm-dialog__text {
  margin-top: var(--space-3);
  font-size: 14px;
  line-height: 24px;
  color: var(--color-text-body-secondary);
}

.confirm-dialog__note {
  margin-top: var(--space-3);
  padding-top: var(--space-3);
  border-top: 1px solid var(--color-border);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.confirm-dialog__actions {
  display: flex;
  justify-content: flex-end;
  gap: var(--space-3);
  margin-top: var(--space-5);
}

.confirm-dialog__actions button {
  min-width: 96px;
  height: 40px;
  padding-inline: var(--space-5);
  border-radius: var(--radius-md);
  font-family: inherit;
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: background-color var(--transition-base);
}

.confirm-dialog__cancel {
  border: 1px solid var(--color-border-strong);
  background-color: var(--color-surface);
  color: var(--color-navy);
}

.confirm-dialog__cancel:hover {
  background-color: var(--color-bg);
}

.confirm-dialog__confirm {
  border: none;
  background-color: var(--color-primary-strong);
  color: var(--color-text-inverse);
}

.confirm-dialog__confirm:hover {
  background-color: var(--color-primary-hover);
}

.confirm-dialog__confirm:active {
  background-color: var(--color-primary-active);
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
