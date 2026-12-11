<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import AppIcon from '@/components/icons/AppIcon.vue'
import type { IconName } from '@/components/icons/icon-names'
import { useDetectionStore } from '@/stores/detection'
import { caseList } from '@/data/cases'
import { knowledgeList } from '@/data/knowledge'
import { SCAM_TYPE_LIST } from '@/data/scam-types'
import type { RiskLevel, ScamType, VerifyResult } from '@/types/detection'
import type { ScamCase } from '@/types/case'
import type { KnowledgeArticle, KnowledgeCategory } from '@/types/knowledge'

const MAX_EVIDENCES = 5
const MAX_CASES = 2
const MAX_ARTICLES = 2

const router = useRouter()
const store = useDetectionStore()

interface RiskMeta {
  label: string
  icon: IconName
  desc: string
}

/** 四档等级文案：只描述风险特征与行动建议，不换算成概率或分数 */
const RISK_META: Record<RiskLevel, RiskMeta> = {
  high: {
    label: '高风险',
    icon: 'alert',
    desc: '文本中存在多个典型诈骗信号，建议立即停止沟通与转账，先通过官方渠道核实。',
  },
  medium: {
    label: '中风险',
    icon: 'alert',
    desc: '文本中出现了需要警惕的风险信号，建议先核实对方身份与信息来源，不要急于付款。',
  },
  low: {
    label: '低风险',
    icon: 'checklist',
    desc: '暂未发现明显诈骗特征，但仍需保持警惕，涉及转账、验证码时应谨慎处理。',
  },
  unknown: {
    label: '无法判断',
    icon: 'search',
    desc: '当前信息不足以给出风险等级，建议补充更多上下文重新检测，或通过官方渠道核实。',
  },
}

const ENGINE_LABELS = {
  ai: 'AI 智能分析',
  rule: '本地规则初步分析',
} as const

/** 诈骗类型 → 知识分类（用于关联阅读推荐） */
const CATEGORY_BY_TYPE: Record<ScamType, KnowledgeCategory> = {
  'brush-order': 'job',
  'fake-job': 'job',
  'fake-service': 'shopping',
  'fake-shopping': 'shopping',
  'fake-lottery': 'shopping',
  impersonation: 'privacy',
}

/** 类型关键词：仅在结果缺少 type 字段时，用于从检测文本中推断关联场景 */
const TYPE_KEYWORDS: Record<ScamType, string[]> = {
  'brush-order': ['刷单', '返利', '垫付', '做任务', '日赚', '佣金', '首单', '点赞'],
  'fake-job': ['兼职', '招聘', '入职', '押金', '培训费', '培训贷', '高薪', '月薪', '面试'],
  'fake-service': ['客服', '退款', '订单异常', '验证码', '屏幕共享', '解冻', '安全账户', '理赔'],
  'fake-shopping': ['低价', '私下交易', '先付款', '定金', '代购', '二手', '链接付款'],
  'fake-lottery': ['中奖', '领奖', '幸运用户', '保证金', '手续费', '税费', '运费', '抽奖'],
  impersonation: ['熟人', '领导', '老师', '同学', '借钱', '救急', '帮忙付款'],
}

const scamTypeLabels = new Map<ScamType, string>(
  SCAM_TYPE_LIST.map((item): [ScamType, string] => [item.value, item.label]),
)

const categoryLabels = new Map<KnowledgeCategory, string>([
  ['privacy', '个人信息保护'],
  ['job', '兼职与求职安全'],
  ['shopping', '网络购物安全'],
])

const result = computed(() => store.result)

const level = computed<RiskMeta>(() =>
  result.value ? RISK_META[result.value.riskLevel] : RISK_META.unknown,
)

const isDegraded = computed(() => {
  const current = result.value
  if (!current) return false
  return current.degraded || current.engine === 'rule'
})

const detectedAt = computed(() => formatDateTime(result.value?.createdAt))

const visibleEvidences = computed(() => {
  const current = result.value
  if (!current) return []
  return current.evidences.slice(0, MAX_EVIDENCES)
})

const primarySuggestion = computed(() => result.value?.suggestions[0] ?? '')

/** 识别结果中出现的诈骗类型：优先使用结构化字段，其次按关键词从检测文本推断 */
const matchedTypes = computed<ScamType[]>(() => {
  const current = result.value
  if (!current) return []

  const ordered: ScamType[] = []
  const push = (type?: ScamType) => {
    if (type && !ordered.includes(type)) ordered.push(type)
  }
  current.evidences.forEach((item) => push(item.type))
  current.reasons.forEach((item) => push(item.type))
  if (ordered.length > 0) return ordered

  const haystack = [
    ...current.evidences.map((item) => `${item.text} ${item.reason}`),
    ...current.reasons.map((item) => `${item.title} ${item.detail}`),
    current.summary,
  ].join('\n')

  return SCAM_TYPE_LIST.map((meta) => ({
    type: meta.value,
    score: TYPE_KEYWORDS[meta.value].filter((term) => haystack.includes(term)).length,
  }))
    .filter((item) => item.score > 0)
    .sort((left, right) => right.score - left.score)
    .map((item) => item.type)
})

const relatedCases = computed<ScamCase[]>(() => {
  const types = matchedTypes.value
  if (types.length === 0) return []

  const picked: ScamCase[] = []
  for (const type of types) {
    for (const item of caseList) {
      if (item.type !== type) continue
      if (picked.length >= MAX_CASES) break
      if (picked.some((existing) => existing.id === item.id)) continue
      picked.push(item)
    }
    if (picked.length >= MAX_CASES) break
  }
  return picked
})

const relatedArticles = computed<KnowledgeArticle[]>(() => {
  const types = matchedTypes.value
  if (types.length === 0) return []

  const current = result.value
  const haystack = current
    ? [
        ...current.evidences.map((item) => `${item.text} ${item.reason}`),
        ...current.reasons.map((item) => `${item.title} ${item.detail}`),
        current.summary,
      ].join('\n')
    : ''

  const categories: KnowledgeCategory[] = []
  types.forEach((type) => {
    const category = CATEGORY_BY_TYPE[type]
    if (!categories.includes(category)) categories.push(category)
  })

  const picked: KnowledgeArticle[] = []
  for (const category of categories) {
    if (picked.length >= MAX_ARTICLES) break
    const inCategory = knowledgeList.filter((item) => item.category === category)
    const keywordHit = inCategory.find((item) =>
      item.keywords.some((keyword) => haystack.includes(keyword)),
    )
    const chosen = keywordHit ?? inCategory[0]
    if (chosen && !picked.some((existing) => existing.id === chosen.id)) {
      picked.push(chosen)
    }
  }
  return picked
})

const hasRelated = computed(
  () => relatedCases.value.length > 0 || relatedArticles.value.length > 0,
)

/** 核验状态文案：matched 不宣称已确认诈骗；not_matched 不表达安全 */
const VERIFY_STATUS_META: Record<VerifyResult['status'], { label: string; note: string }> = {
  matched: { label: '命中本地风险特征', note: '本地特征提示，非官方核实。' },
  not_matched: { label: '本地特征库未命中', note: '本地特征提示，非官方核实。' },
  unavailable: { label: '暂无法完成本地核验', note: '本地特征提示，非官方核实。' },
}

/**
 * 本地核验结果：仅在存在有效条目、且非降级时展示。
 * - verifyResults 缺失 / 为空 / degraded=true 时隐藏整个区域。
 */
const verifyItems = computed<VerifyResult[]>(() => {
  const current = result.value
  if (!current || current.degraded) return []
  const items = current.verifyResults
  if (!Array.isArray(items)) return []
  return items.slice(0, 2)
})

const hasVerify = computed(() => verifyItems.value.length > 0)

/** 手机号掩码：13812345678 → 138****5678；非 11 位则只展示首尾各 2 位 */
function maskPhone(value: string): string {
  const trimmed = value.trim()
  if (/^\d{11}$/.test(trimmed)) return `${trimmed.slice(0, 3)}****${trimmed.slice(7)}`
  if (trimmed.length <= 4) return '****'
  return `${trimmed.slice(0, 2)}****${trimmed.slice(-2)}`
}

/** URL 展示：仅保留 hostname；解析失败时用脱敏占位，不回退完整原始值 */
function maskUrl(value: string): string {
  try {
    const parsed = new URL(value.trim())
    const host = parsed.hostname.toLowerCase()
    return host.length > 60 ? `${host.slice(0, 60)}…` : host
  } catch {
    return '链接暂无法识别'
  }
}

/** 展示用对象：按类型返回掩码后的展示文案 */
function verifyValueText(item: VerifyResult): string {
  return item.kind === 'phone' ? maskPhone(item.value) : maskUrl(item.value)
}

function verifyKindLabel(kind: VerifyResult['kind']): string {
  return kind === 'phone' ? '手机号' : '链接'
}

/* -------------------------------------------------------------------------- */
/* 多轮追问：仅调用 store.analyze()；history 由 Store 统一维护，组件不追加      */
/* -------------------------------------------------------------------------- */

const ASK_MIN_LENGTH = 10
const ASK_MAX_LENGTH = 2000
const ASK_NEAR_LIMIT = 1900

const askText = ref('')

const askTrimmedLength = computed(() => askText.value.trim().length)
const askIsOverLimit = computed(() => askTrimmedLength.value > ASK_MAX_LENGTH)
const askIsNearLimit = computed(
  () => askTrimmedLength.value > ASK_NEAR_LIMIT && !askIsOverLimit.value,
)
const canSubmitAsk = computed(
  () => askTrimmedLength.value >= ASK_MIN_LENGTH && askTrimmedLength.value <= ASK_MAX_LENGTH,
)

const askValidationMessage = computed(() => {
  if (askIsOverLimit.value) {
    return `已超出 2000 字上限 ${askTrimmedLength.value - ASK_MAX_LENGTH} 字，请精简后再提交。`
  }
  if (askTrimmedLength.value > 0 && askTrimmedLength.value < ASK_MIN_LENGTH) {
    return `还需输入 ${ASK_MIN_LENGTH - askTrimmedLength.value} 个字，至少 10 个字才能提交。`
  }
  return ''
})

const askValidationTone = computed(() => (askIsOverLimit.value ? 'is-error' : 'is-hint'))

/** 当前会话历史条数：>0 时提示本次报告已结合前序对话 */
const historyCount = computed(() => store.history.length)

async function submitAsk() {
  if (!canSubmitAsk.value || store.isAnalyzing) return
  // 仅当前追问成功且仍然有效时才清空输入；失败/取消/过期均保留用户输入
  const ok = await store.analyze(askText.value)
  if (ok) askText.value = ''
}

function typeLabel(type?: ScamType) {
  return type ? (scamTypeLabels.get(type) ?? '') : ''
}

function knowledgeCategoryLabel(category: KnowledgeCategory) {
  return categoryLabels.get(category) ?? ''
}

function formatDateTime(raw?: string): string {
  if (!raw) return ''
  const date = new Date(raw)
  if (Number.isNaN(date.getTime())) return ''
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function restart() {
  store.reset()
  void router.push('/detect')
}
</script>

<template>
  <div class="container report-page">
    <template v-if="store.hasResult && result">
      <header class="report-head">
        <span class="eyebrow">分析结果</span>
        <h1>风险分析报告</h1>
        <p class="report-meta">
          分析方式：{{ ENGINE_LABELS[result.engine] }}
          <template v-if="detectedAt">· 检测时间：{{ detectedAt }}</template>
        </p>
      </header>

      <p v-if="store.isMockResult" class="report-banner report-banner--mock" role="status">
        开发占位数据，非真实分析结果，不代表对输入内容的判断。
      </p>
      <p v-if="isDegraded" class="report-banner report-banner--degraded" role="status">
        当前结果由本地规则初步分析生成，未能完成 AI 深度分析，仅供参考。
      </p>
      <p v-if="result.summaryStatus === 'partial'" class="report-banner report-banner--partial" role="status">
        本地核验已完成，但 AI 未能完成综合整理。以下结论为初步分析，尚未结合核验结果。
      </p>

      <div class="report-body">
        <section
          class="overview-card"
          :data-level="result.riskLevel"
          aria-labelledby="overview-title"
        >
          <div class="overview-card__head">
            <span class="level-badge" :data-level="result.riskLevel">
              <AppIcon :name="level.icon" class="level-badge__icon" />
              {{ level.label }}
            </span>
            <span class="overview-card__engine">{{ ENGINE_LABELS[result.engine] }}</span>
          </div>
          <h2 id="overview-title" class="overview-card__title">
            当前风险等级：{{ level.label }}
          </h2>
          <p class="overview-card__desc">{{ level.desc }}</p>
          <div v-if="primarySuggestion" class="overview-card__primary">
            <span class="overview-card__primary-label">首要建议</span>
            <p>{{ primarySuggestion }}</p>
          </div>
        </section>

        <section class="report-section evidences" aria-labelledby="evidences-title">
          <header class="report-section__head">
            <h2 id="evidences-title">可疑语句</h2>
            <span class="report-section__count">
              共 {{ result.evidences.length }} 条
              <template v-if="result.evidences.length > MAX_EVIDENCES">
                · 展示前 {{ MAX_EVIDENCES }} 条
              </template>
            </span>
          </header>
          <ul v-if="visibleEvidences.length" class="evidence-list">
            <li
              v-for="(item, index) in visibleEvidences"
              :key="`${index}-${item.text}`"
              class="evidence-item"
            >
              <p class="evidence-item__text">「{{ item.text }}」</p>
              <p class="evidence-item__reason">{{ item.reason }}</p>
              <span v-if="item.type" class="evidence-item__tag">{{ typeLabel(item.type) }}</span>
            </li>
          </ul>
          <p v-else class="report-empty">
            本次分析没有提取到具体可疑语句。可以对照下方建议，逐项核对对方身份、付款要求与链接来源。
          </p>
        </section>

        <section
          v-if="hasVerify"
          class="report-section verify"
          aria-labelledby="verify-title"
        >
          <header class="report-section__head">
            <h2 id="verify-title">本地核验结果</h2>
            <span class="report-section__count">共 {{ verifyItems.length }} 条</span>
          </header>
          <ul class="evidence-list">
            <li
              v-for="(item, index) in verifyItems"
              :key="`verify-${index}-${item.kind}-${verifyValueText(item)}`"
              class="evidence-item"
            >
              <p class="evidence-item__text">{{ verifyValueText(item) }}</p>
              <p class="evidence-item__reason">{{ item.detail }}</p>
              <span class="verify-item__head">
                <span class="evidence-item__tag">{{ verifyKindLabel(item.kind) }}</span>
                <span
                  class="verify-item__status"
                  :data-status="item.status"
                >{{ VERIFY_STATUS_META[item.status].label }}</span>
                <span class="verify-item__note">{{ VERIFY_STATUS_META[item.status].note }}</span>
              </span>
            </li>
          </ul>
        </section>

        <section class="report-section reasons" aria-labelledby="reasons-title">
          <header class="report-section__head">
            <h2 id="reasons-title">风险原因</h2>
            <span class="report-section__count">共 {{ result.reasons.length }} 条</span>
          </header>
          <ul v-if="result.reasons.length" class="reason-list">
            <li
              v-for="(item, index) in result.reasons"
              :key="`${index}-${item.title}`"
              class="reason-item"
            >
              <h3>
                {{ item.title }}
                <span v-if="item.type" class="reason-item__tag">{{ typeLabel(item.type) }}</span>
              </h3>
              <p>{{ item.detail }}</p>
            </li>
          </ul>
          <p v-else class="report-empty">
            本次分析没有给出具体的风险原因。若仍有疑虑，建议补充更多上下文后重新检测。
          </p>
        </section>

        <section class="report-section analysis" aria-labelledby="analysis-title">
          <header class="report-section__head">
            <h2 id="analysis-title">综合分析</h2>
          </header>
          <p class="analysis-text">{{ result.summary }}</p>
          <div class="disclaimer">
            <p>以上结果由{{ ENGINE_LABELS[result.engine] }}生成，仅供风险参考，不构成事实认定或法律意见。</p>
            <p>
              分析可能存在误判或漏判；即使显示低风险，也不代表一定安全。无法确认时，请通过官方渠道核实；
              如已遭受损失，请及时拨打 110 或 96110 反诈专线，并保留聊天记录与转账凭证。
            </p>
          </div>
        </section>

        <section class="report-section suggestions" aria-labelledby="suggestions-title">
          <header class="report-section__head">
            <h2 id="suggestions-title">防范建议</h2>
            <span class="report-section__count">共 {{ result.suggestions.length }} 条</span>
          </header>
          <ol v-if="result.suggestions.length" class="suggestion-list">
            <li
              v-for="(item, index) in result.suggestions"
              :key="`${index}-${item}`"
              class="suggestion-item"
              :class="{ 'is-primary': index === 0 }"
            >
              <span class="suggestion-item__no">{{ index + 1 }}</span>
              <p>{{ item }}</p>
              <span v-if="index === 0" class="suggestion-item__flag">优先</span>
            </li>
          </ol>
          <p v-else class="report-empty">
            本次分析没有返回具体建议。请保持警惕，不要向陌生人转账，也不要提供验证码或密码。
          </p>
        </section>

        <section class="report-section ask" aria-labelledby="ask-title">
          <header class="report-section__head">
            <h2 id="ask-title">补充信息 / 继续追问</h2>
          </header>
          <p class="ask-note">
            如有新线索或疑问，可以补充后重新分析；本次会结合当前会话中已完成的结论继续处理。
            对话历史仅保存在当前页面运行期间的内存中，刷新页面或点击「重新检测」后即清空；
            补充文本过长时，超出后端限制的部分不会被完整记住。
          </p>
          <p v-if="historyCount > 0" class="ask-history-tip" role="status">
            当前会话已携带 {{ historyCount }} 条历史消息，本次分析将参考此前结论。
          </p>

          <label class="sr-only" for="ask-input">补充的线索或追问内容</label>
          <textarea
            id="ask-input"
            v-model="askText"
            class="ask__textarea"
            rows="4"
            placeholder="例如：对方还发了这些话 / 还想确认这个链接是否安全……"
            :aria-invalid="askIsOverLimit ? 'true' : undefined"
            :readonly="store.isAnalyzing"
          ></textarea>

          <div class="ask__meta">
            <span
              class="ask__counter"
              :class="{ 'is-warn': askIsNearLimit, 'is-error': askIsOverLimit }"
            >当前 {{ askTrimmedLength }} / {{ ASK_MAX_LENGTH }}</span>
          </div>

          <p
            v-if="askValidationMessage"
            class="ask__validation"
            :class="askValidationTone"
            role="status"
          >
            {{ askValidationMessage }}
          </p>

          <div class="ask__actions">
            <button
              type="button"
              class="ask__submit"
              :disabled="!canSubmitAsk || store.isAnalyzing"
              :aria-busy="store.isAnalyzing"
              @click="submitAsk"
            >
              {{ store.isAnalyzing ? '正在结合前序对话重新分析……' : '提交补充信息' }}
            </button>
          </div>

          <div v-if="store.status === 'error' && store.error" class="ask__error" role="alert">
            <p class="ask__error-title">未能完成分析</p>
            <p class="ask__error-text">{{ store.error.message }}</p>
          </div>
        </section>

        <section class="report-section related" aria-labelledby="related-title">
          <header class="report-section__head">
            <h2 id="related-title">关联推荐</h2>
          </header>

          <template v-if="hasRelated">
            <div v-if="relatedCases.length" class="related-group">
              <h3>相关案例</h3>
              <div class="related-list">
                <RouterLink
                  v-for="item in relatedCases"
                  :key="item.id"
                  class="related-item"
                  :to="{ path: '/cases', query: { type: item.type } }"
                >
                  <span class="related-item__head">
                    <span class="related-item__tag">{{ typeLabel(item.type) }}</span>
                    <AppIcon name="arrow" class="related-item__arrow" />
                  </span>
                  <span class="related-item__title">{{ item.title }}</span>
                  <span class="related-item__desc">{{ item.summary }}</span>
                </RouterLink>
              </div>
            </div>

            <div v-if="relatedArticles.length" class="related-group">
              <h3>相关知识</h3>
              <div class="related-list">
                <RouterLink
                  v-for="item in relatedArticles"
                  :key="item.id"
                  class="related-item"
                  :to="{ path: '/knowledge', query: { category: item.category } }"
                >
                  <span class="related-item__head">
                    <span class="related-item__tag">
                      {{ knowledgeCategoryLabel(item.category) }}
                    </span>
                    <span class="related-item__minutes">{{ item.readingMinutes }} 分钟阅读</span>
                  </span>
                  <span class="related-item__title">{{ item.title }}</span>
                  <span class="related-item__desc">{{ item.summary }}</span>
                </RouterLink>
              </div>
            </div>
          </template>

          <div v-else class="related-generic">
            <p>暂未识别到可对应的具体骗局类型，建议先浏览以下内容了解常见套路。</p>
            <div class="related-generic__links">
              <RouterLink to="/cases" class="related-generic__link">
                浏览全部诈骗案例
                <AppIcon name="arrow" class="related-item__arrow" />
              </RouterLink>
              <RouterLink to="/knowledge" class="related-generic__link">
                浏览网络安全知识
                <AppIcon name="arrow" class="related-item__arrow" />
              </RouterLink>
            </div>
          </div>
        </section>
      </div>

      <div class="report-actions">
        <button type="button" class="report-actions__primary" @click="restart">重新检测</button>
        <RouterLink to="/" class="report-actions__secondary">返回首页</RouterLink>
      </div>
    </template>

    <section v-else class="report-empty-state" aria-labelledby="report-empty-title">
      <h1 id="report-empty-title">风险分析报告</h1>
      <p>还没有可展示的检测结果。请先在检测页提交一段可疑信息。</p>
      <RouterLink to="/detect" class="report-empty__link">去检测</RouterLink>
    </section>
  </div>
</template>

<style scoped>
.report-page {
  padding-block: var(--space-4) var(--space-12);
  max-width: 1080px;
}

.report-head h1,
.report-empty-state h1 {
  margin-top: var(--space-3);
  font-size: 26px;
  line-height: 36px;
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

.report-meta {
  margin-top: var(--space-2);
  font-size: 13px;
  line-height: 21px;
  color: var(--color-text-secondary);
}

.report-banner {
  margin-top: var(--space-5);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  font-size: 13px;
  line-height: 21px;
}

.report-banner--mock {
  background-color: var(--risk-medium-bg);
  color: var(--risk-medium-text);
}

.report-banner--degraded {
  margin-top: var(--space-3);
  background-color: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.report-banner--partial {
  margin-top: var(--space-3);
  background-color: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.report-body {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-5);
  margin-top: var(--space-5);
}

/* 移动端顺序：等级 → 建议 → 可疑语句 → 原因 → 综合分析 → 关联推荐 */
.overview-card {
  order: 1;
}

.suggestions {
  order: 2;
}

.evidences {
  order: 3;
}

.verify {
  order: 4;
}

.reasons {
  order: 5;
}

.analysis {
  order: 6;
}

.ask {
  order: 7;
}

.related {
  order: 8;
}

.overview-card {
  min-width: 0;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-left: 3px solid var(--risk-unknown);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.overview-card[data-level='high'] {
  border-left-color: var(--risk-high);
}

.overview-card[data-level='medium'] {
  border-left-color: var(--risk-medium);
}

.overview-card[data-level='low'] {
  border-left-color: var(--risk-low);
}

.overview-card__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.level-badge {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  height: 32px;
  padding-inline: var(--space-3);
  border-radius: var(--radius-pill);
  background-color: var(--risk-unknown-bg);
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
  color: var(--risk-unknown-text);
}

.level-badge[data-level='high'] {
  background-color: var(--risk-high-bg);
  color: var(--risk-high-text);
}

.level-badge[data-level='medium'] {
  background-color: var(--risk-medium-bg);
  color: var(--risk-medium-text);
}

.level-badge[data-level='low'] {
  background-color: var(--risk-low-bg);
  color: var(--risk-low-text);
}

.level-badge__icon {
  width: 16px;
  height: 16px;
}

.overview-card__engine {
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.overview-card__title {
  margin-top: var(--space-4);
  font-size: 20px;
  line-height: 30px;
  color: var(--color-navy);
}

.overview-card__desc {
  margin-top: var(--space-2);
  font-size: 14px;
  line-height: 24px;
  color: var(--color-text-body-secondary);
}

.overview-card__primary {
  margin-top: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-muted);
}

.overview-card__primary-label {
  font-size: var(--font-size-caption);
  font-weight: 600;
  line-height: var(--line-height-caption);
  color: var(--color-primary-strong);
}

.overview-card__primary p {
  margin-top: var(--space-1);
  font-size: 14px;
  line-height: 24px;
  color: var(--color-text);
}

.report-section {
  min-width: 0;
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.report-section__head {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  justify-content: space-between;
  gap: var(--space-2) var(--space-3);
}

.report-section__head h2 {
  font-size: 18px;
  line-height: 28px;
  color: var(--color-navy);
}

.report-section__count {
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.report-empty {
  margin-top: var(--space-4);
  padding: var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-muted);
  font-size: 13px;
  line-height: 21px;
  color: var(--color-text-body-secondary);
}

.evidence-list,
.reason-list,
.suggestion-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-top: var(--space-4);
  padding: 0;
  list-style: none;
}

.evidence-item {
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
}

.evidence-item__text {
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  background-color: var(--color-surface-muted);
  font-size: 14px;
  line-height: 24px;
  color: var(--color-navy);
  overflow-wrap: anywhere;
}

.evidence-item__reason {
  margin-top: var(--space-2);
  font-size: 13px;
  line-height: 21px;
  color: var(--color-text-body-secondary);
}

.evidence-item__tag,
.reason-item__tag {
  display: inline-block;
  margin-top: var(--space-2);
  padding: 1px var(--space-2);
  border-radius: var(--radius-pill);
  background-color: var(--color-primary-soft);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  color: var(--color-primary-strong);
}

/* 本地核验结果：状态颜色为辅助，文字始终同步展示 */
.verify-item__head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-2);
}

.verify-item__status {
  display: inline-block;
  padding: 1px var(--space-2);
  border-radius: var(--radius-pill);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
}

.verify-item__status[data-status='matched'] {
  background-color: var(--risk-medium-bg);
  color: var(--risk-medium-text);
}

.verify-item__status[data-status='not_matched'] {
  background-color: var(--color-primary-soft);
  color: var(--color-primary-strong);
}

.verify-item__status[data-status='unavailable'] {
  background-color: var(--risk-unknown-bg);
  color: var(--risk-unknown-text);
}

.verify-item__note {
  font-size: 12px;
  line-height: 18px;
  color: var(--color-text-secondary);
}

.verify .evidence-item__text {
  overflow-wrap: anywhere;
}

.ask-note,
.ask-history-tip {
  margin-top: var(--space-3);
  font-size: 13px;
  line-height: 21px;
  color: var(--color-text-body-secondary);
}

.ask-history-tip {
  color: var(--color-primary-strong);
}

.ask__textarea {
  display: block;
  width: 100%;
  min-height: 120px;
  margin-top: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  font-family: inherit;
  font-size: 14px;
  line-height: 24px;
  color: var(--color-text);
  resize: vertical;
}

.ask__textarea:focus {
  border-color: var(--color-primary);
  outline: none;
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.ask__meta {
  margin-top: var(--space-2);
}

.ask__counter {
  font-size: var(--font-size-caption);
  font-variant-numeric: tabular-nums;
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.ask__counter.is-warn {
  color: var(--risk-medium-text);
}

.ask__counter.is-error {
  color: var(--risk-high-text);
}

.ask__validation {
  margin-top: var(--space-2);
  font-size: 13px;
  line-height: 21px;
}

.ask__validation.is-hint {
  color: var(--color-text-secondary);
}

.ask__validation.is-error {
  color: var(--risk-high-text);
}

.ask__actions {
  margin-top: var(--space-4);
}

.ask__submit {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 44px;
  border: none;
  border-radius: var(--radius-md);
  background-color: var(--color-primary-strong);
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-inverse);
  cursor: pointer;
  transition: background-color var(--transition-base);
}

.ask__submit:hover:not(:disabled) {
  background-color: var(--color-primary-hover);
}

.ask__submit:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.ask__error {
  margin-top: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--risk-high-bg);
}

.ask__error-title {
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
  color: var(--risk-high-text);
}

.ask__error-text {
  margin-top: 2px;
  font-size: 13px;
  line-height: 21px;
  color: var(--risk-high-text);
}

.reason-item {
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-muted);
}

.reason-item h3 {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
  color: var(--color-navy);
}

.reason-item h3 .reason-item__tag {
  margin-top: 0;
}

.reason-item p {
  margin-top: var(--space-1);
  font-size: 13px;
  line-height: 22px;
  color: var(--color-text-body-secondary);
}

.analysis-text {
  margin-top: var(--space-3);
  font-size: 15px;
  line-height: 26px;
  color: var(--color-text);
}

.disclaimer {
  margin-top: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.disclaimer p {
  font-size: var(--font-size-caption);
  line-height: 20px;
  color: var(--color-text-secondary);
}

.disclaimer p + p {
  margin-top: var(--space-2);
}

.suggestion-item {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-muted);
}

.suggestion-item.is-primary {
  background-color: var(--color-primary-soft);
}

.suggestion-item__no {
  display: grid;
  flex: none;
  place-items: center;
  width: 24px;
  height: 24px;
  border-radius: 50%;
  background-color: var(--color-surface);
  font-size: 12px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--color-primary-strong);
}

.suggestion-item p {
  flex: 1;
  font-size: 14px;
  line-height: 24px;
  color: var(--color-text);
}

.suggestion-item__flag {
  flex: none;
  align-self: center;
  padding: 0 var(--space-2);
  border: 1px solid var(--color-primary);
  border-radius: var(--radius-pill);
  font-size: 12px;
  line-height: 20px;
  color: var(--color-primary-strong);
}

.related-group {
  margin-top: var(--space-4);
}

.related-group h3 {
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
  color: var(--color-text);
}

.related-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-3);
  margin-top: var(--space-2);
}

.related-item {
  display: block;
  min-width: 0;
  padding: var(--space-3) var(--space-4);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  transition:
    border-color var(--transition-base),
    background-color var(--transition-base);
}

.related-item:hover {
  border-color: var(--color-border-strong);
  background-color: var(--color-primary-hover-soft);
}

.related-item:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.related-item__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
}

.related-item__tag {
  padding: 1px var(--space-2);
  border-radius: var(--radius-pill);
  background-color: var(--color-primary-soft);
  font-size: 12px;
  font-weight: 500;
  line-height: 18px;
  color: var(--color-primary-strong);
}

.related-item__minutes {
  font-size: 12px;
  line-height: 18px;
  color: var(--color-text-secondary);
}

.related-item__arrow {
  flex: none;
  width: 14px;
  height: 14px;
  color: var(--color-text-secondary);
}

.related-item__title {
  display: block;
  margin-top: var(--space-2);
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
  color: var(--color-text);
}

.related-item__desc {
  display: -webkit-box;
  margin-top: 2px;
  overflow: hidden;
  font-size: 13px;
  line-height: 21px;
  color: var(--color-text-body-secondary);
  -webkit-box-orient: vertical;
  -webkit-line-clamp: 2;
}

.related-generic p {
  margin-top: var(--space-3);
  font-size: 13px;
  line-height: 21px;
  color: var(--color-text-body-secondary);
}

.related-generic__links {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.related-generic__link {
  display: inline-flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  font-size: 13px;
  font-weight: 500;
  color: var(--color-primary-strong);
}

.related-generic__link:hover {
  border-color: var(--color-border-strong);
  background-color: var(--color-primary-hover-soft);
}

.report-actions {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-3);
  margin-top: var(--space-6);
}

.report-actions__primary,
.report-actions__secondary {
  display: inline-flex;
  flex: 1 1 180px;
  align-items: center;
  justify-content: center;
  height: 48px;
  border-radius: var(--radius-md);
  font-size: 15px;
  font-weight: 600;
}

.report-actions__primary {
  border: none;
  background-color: var(--color-primary-strong);
  color: var(--color-text-inverse);
  cursor: pointer;
  transition: background-color var(--transition-base);
}

.report-actions__primary:hover {
  background-color: var(--color-primary-hover);
}

.report-actions__primary:focus-visible,
.report-actions__secondary:focus-visible {
  outline: none;
  box-shadow: var(--focus-ring);
}

.report-actions__secondary {
  border: 1px solid var(--color-border-strong);
  background-color: var(--color-surface);
  color: var(--color-navy);
}

.report-actions__secondary:hover {
  background-color: var(--color-bg);
}

.report-empty-state {
  padding: var(--space-8);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  text-align: center;
}

.report-empty-state p {
  margin-top: var(--space-3);
  font-size: 15px;
  line-height: 26px;
  color: var(--color-text-body-secondary);
}

.report-empty__link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 44px;
  margin-top: var(--space-5);
  padding-inline: var(--space-6);
  border-radius: var(--radius-md);
  background-color: var(--color-primary-strong);
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-inverse);
}

.report-empty__link:hover {
  background-color: var(--color-primary-hover);
  color: var(--color-text-inverse);
}

@media (min-width: 768px) {
  .report-head h1,
  .report-empty-state h1 {
    font-size: var(--font-size-h1);
    line-height: var(--line-height-h1);
  }

  .overview-card,
  .report-section {
    padding: var(--space-6);
  }

  .overview-card__title {
    font-size: var(--font-size-h2);
    line-height: var(--line-height-h2);
  }

  .report-actions__primary,
  .report-actions__secondary {
    flex: 0 0 auto;
    min-width: 160px;
    padding-inline: var(--space-6);
  }
}

@media (min-width: 1024px) {
  .report-body {
    grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
    grid-template-areas:
      'overview overview'
      'evidences verify'
      'reasons suggestions'
      'analysis related'
      'ask ask';
    align-items: start;
  }

  .overview-card {
    grid-area: overview;
  }

  .evidences {
    grid-area: evidences;
  }

  .verify {
    grid-area: verify;
  }

  .reasons {
    grid-area: reasons;
  }

  .analysis {
    grid-area: analysis;
  }

  .ask {
    grid-area: ask;
  }

  .suggestions {
    position: sticky;
    top: calc(var(--header-height) + var(--space-4));
    grid-area: suggestions;
  }

  .related {
    grid-area: related;
  }
}
</style>
