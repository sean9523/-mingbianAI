import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type {
  AnalyzeErrorCode,
  ChatTurn,
  DetectionError,
  DetectionResult,
  DetectionStatus,
  VerifyResult,
} from '@/types/detection'

const MAX_VERIFY_VALUE_LENGTH = 200
const MAX_VERIFY_DETAIL_LENGTH = 500
/** 多轮对话历史保留条数上限（与后端 6 条上限对齐） */
const MAX_HISTORY_TURNS = 6
/** assistant 摘要长度上限，避免历史消息过长 */
const MAX_ASSISTANT_SUMMARY_LENGTH = 300

const ANALYZE_ENDPOINT = '/api/analyze'
const CLIENT_TIMEOUT_MS = 25000
const MAX_TEXT_LENGTH = 2000

/** 错误提示统一使用固定中文文案，不透传服务端或上游原始响应 */
const ERROR_MESSAGES: Record<AnalyzeErrorCode, string> = {
  INVALID_INPUT: '输入内容不符合要求，请检查后重试。',
  RATE_LIMITED: '请求过于频繁，请稍后再试。',
  AI_TIMEOUT: '分析超时，请稍后重试。',
  AI_UNAVAILABLE: '分析服务暂时不可用，请稍后重试。',
  AI_INVALID_RESPONSE: '分析结果格式异常，请稍后重试。',
}

const ERROR_CODES: AnalyzeErrorCode[] = [
  'INVALID_INPUT',
  'RATE_LIMITED',
  'AI_TIMEOUT',
  'AI_UNAVAILABLE',
  'AI_INVALID_RESPONSE',
]

/**
 * 检测流程状态：idle → analyzing → success / error。
 * 第一版仅此一个 store；结果仅存于内存，不写入 localStorage / sessionStorage。
 */
export const useDetectionStore = defineStore('detection', () => {
  const status = ref<DetectionStatus>('idle')
  const result = ref<DetectionResult | null>(null)
  const error = ref<DetectionError | null>(null)
  /** 开发环境占位数据标记，用于报告页明确提示非真实结果 */
  const isMockResult = ref(false)
  /** 多轮对话历史：仅 Pinia 内存，刷新即清空；成功轮次后追加 user/assistant 各一条 */
  const history = ref<ChatTurn[]>([])

  const isAnalyzing = computed(() => status.value === 'analyzing')
  // 只要存在可展示的报告即为 true：追问失败（status=error）时仍保留上一轮 result，
  // 不能因 status 变化把已有报告隐藏掉。
  const hasResult = computed(() => result.value !== null)

  /** 请求序号：reset 或新请求后，旧响应不得覆盖当前状态 */
  let requestSeq = 0
  let activeSeq = 0
  let controller: AbortController | null = null

  /** 开始检测；已在分析中时返回 false，避免重复启动 */
  function startAnalysis(): boolean {
    if (status.value === 'analyzing') return false
    error.value = null
    status.value = 'analyzing'
    return true
  }

  function setResult(next: DetectionResult, options: { mock?: boolean } = {}) {
    result.value = next
    error.value = null
    isMockResult.value = options.mock === true
    status.value = 'success'
  }

  function failAnalysis(next: DetectionError) {
    // 已有旧报告时保留 result（追问失败不冲掉上一轮报告）；
    // 无旧报告（首次检测失败）时保持 null，避免显示虚假结果。
    error.value = next
    isMockResult.value = false
    status.value = 'error'
  }

  /** 中止进行中的请求，并让在途响应失效 */
  function cancelActive() {
    activeSeq = 0
    if (controller) {
      controller.abort()
      controller = null
    }
  }

  function reset() {
    cancelActive()
    status.value = 'idle'
    result.value = null
    error.value = null
    isMockResult.value = false
    history.value = []
  }

  function failWith(code: AnalyzeErrorCode) {
    failAnalysis({ code, message: ERROR_MESSAGES[code] })
  }

  function isRiskLevel(value: unknown): value is DetectionResult['riskLevel'] {
    return value === 'high' || value === 'medium' || value === 'low' || value === 'unknown'
  }

  /** 校验成功响应，避免把不完整的数据渲染到报告页 */
  function isDetectionResult(value: unknown): value is DetectionResult {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
    const body = value as Record<string, unknown>
    const isStringArray = (input: unknown) =>
      Array.isArray(input) && input.every((item) => typeof item === 'string')
    const isEvidenceArray = (input: unknown) =>
      Array.isArray(input) &&
      input.every((item) => {
        if (typeof item !== 'object' || item === null) return false
        const evidence = item as Record<string, unknown>
        return typeof evidence.text === 'string' && typeof evidence.reason === 'string'
      })
    const isReasonArray = (input: unknown) =>
      Array.isArray(input) &&
      input.every((item) => {
        if (typeof item !== 'object' || item === null) return false
        const reason = item as Record<string, unknown>
        return typeof reason.title === 'string' && typeof reason.detail === 'string'
      })

    return (
      isRiskLevel(body.riskLevel) &&
      isEvidenceArray(body.evidences) &&
      isReasonArray(body.reasons) &&
      isStringArray(body.suggestions) &&
      typeof body.summary === 'string' &&
      body.summary.trim().length > 0 &&
      (body.engine === 'ai' || body.engine === 'rule') &&
      typeof body.degraded === 'boolean' &&
      typeof body.createdAt === 'string'
    )
  }

  /**
   * 运行时校验并清洗 verifyResults。
   * - 非数组 / 空数组 / 字段畸形：返回 undefined，不影响主体结果。
   * - 非法条目直接丢弃，最多保留两条有效结果。
   * - 不改变其它字段的校验逻辑。
   */
  function sanitizeVerifyResults(value: unknown): VerifyResult[] | undefined {
    if (!Array.isArray(value)) return undefined
    const valid: VerifyResult[] = []
    for (const item of value) {
      if (valid.length >= 2) break
      if (typeof item !== 'object' || item === null) continue
      const entry = item as Record<string, unknown>
      if (entry.kind !== 'phone' && entry.kind !== 'url') continue
      if (typeof entry.value !== 'string' || entry.value.trim().length === 0) continue
      if (entry.value.length > MAX_VERIFY_VALUE_LENGTH) continue
      if (entry.status !== 'matched' && entry.status !== 'not_matched' && entry.status !== 'unavailable') continue
      if (typeof entry.detail !== 'string' || entry.detail.length === 0) continue
      if (entry.detail.length > MAX_VERIFY_DETAIL_LENGTH) continue
      if (entry.source !== 'local-rules') continue
      let checkedAt: string | undefined
      if (entry.checkedAt !== undefined) {
        if (typeof entry.checkedAt !== 'string') continue
        const time = Date.parse(entry.checkedAt)
        if (Number.isNaN(time)) continue
        checkedAt = entry.checkedAt
      }
      valid.push({
        kind: entry.kind,
        value: entry.value,
        status: entry.status,
        detail: entry.detail,
        source: 'local-rules',
        checkedAt,
      })
    }
    return valid.length > 0 ? valid : undefined
  }

  function statusToErrorCode(statusCode: number): AnalyzeErrorCode {
    if (statusCode === 400) return 'INVALID_INPUT'
    // 413：请求体超过服务端字节上限，按输入问题提示，避免显示成服务不可用
    if (statusCode === 413) return 'INVALID_INPUT'
    if (statusCode === 429) return 'RATE_LIMITED'
    return 'AI_UNAVAILABLE'
  }

  function readErrorCode(value: unknown): AnalyzeErrorCode | null {
    if (typeof value !== 'object' || value === null) return null
    const body = value as Record<string, unknown>
    if (typeof body.error !== 'object' || body.error === null) return null
    const code = (body.error as Record<string, unknown>).code
    return typeof code === 'string' && ERROR_CODES.includes(code as AnalyzeErrorCode)
      ? (code as AnalyzeErrorCode)
      : null
  }

  /**
   * 追加本轮对话历史：仅在 analyze() 成功且当前请求有效时调用。
   * - user 消息为当前原始文本（后端会再次裁剪长度）。
   * - assistant 消息为受控摘要：仅风险等级 + summary，不含 verifyResults/核验细节/内部字段。
   * - 降级结果明确标注为本地规则，避免被误当作 AI 结论。
   */
  function appendHistoryTurns(userText: string, next: DetectionResult) {
    const levelLabel: Record<DetectionResult['riskLevel'], string> = {
      high: '高风险',
      medium: '中风险',
      low: '低风险',
      unknown: '无法判断',
    }
    const prefix = next.degraded
      ? '上一轮本地规则分析结论，非 AI 分析'
      : '上一轮 AI 分析结论'
    const digest = `${prefix}：风险等级${levelLabel[next.riskLevel]}。${next.summary}`
    history.value = [
      ...history.value,
      { role: 'user' as const, content: userText },
      { role: 'assistant' as const, content: digest.slice(0, MAX_ASSISTANT_SUMMARY_LENGTH) },
    ].slice(-MAX_HISTORY_TURNS)
  }

  /**
   * 发起真实分析。原文只作为本次请求的局部参数，不写入 state 与任何存储。
   * 规则兜底（200 + degraded）会正常进入 success，不作为错误处理。
   */
  async function analyze(text: string): Promise<boolean> {
    const seq = ++requestSeq
    if (!startAnalysis()) return false
    if (text.trim().length === 0 || text.trim().length > MAX_TEXT_LENGTH) {
      failWith('INVALID_INPUT')
      return false
    }
    activeSeq = seq

    const current = new AbortController()
    controller = current
    let timedOut = false
    const timer = setTimeout(() => {
      timedOut = true
      current.abort()
    }, CLIENT_TIMEOUT_MS)

    try {
      const response = await fetch(ANALYZE_ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, history: history.value.slice(-MAX_HISTORY_TURNS) }),
        signal: current.signal,
      })

      if (seq !== activeSeq) return false

      if (!response.ok) {
        // 只读取安全错误码；任何解析失败都回退到状态码映射
        const body: unknown = await response.json().catch(() => null)
        if (seq !== activeSeq) return false
        failWith(readErrorCode(body) ?? statusToErrorCode(response.status))
        return false
      }

      const body: unknown = await response.json().catch(() => null)
      if (seq !== activeSeq) return false
      if (!isDetectionResult(body)) {
        failWith('AI_INVALID_RESPONSE')
        return false
      }

      const next: DetectionResult = {
        ...body,
        verifyResults: sanitizeVerifyResults(body.verifyResults),
      }
      setResult(next)
      // 仅成功且当前请求有效时，追加本轮 user + 受控 assistant 摘要；失败/取消/过期均不追加
      appendHistoryTurns(text, next)
      return true
    } catch (caught) {
      if (seq !== activeSeq) return false
      const aborted = caught instanceof Error && caught.name === 'AbortError'
      if (aborted && !timedOut) return false
      failWith(timedOut ? 'AI_TIMEOUT' : 'AI_UNAVAILABLE')
      return false
    } finally {
      clearTimeout(timer)
      if (controller === current) controller = null
    }
  }

  return {
    status,
    result,
    error,
    isMockResult,
    history,
    isAnalyzing,
    hasResult,
    startAnalysis,
    setResult,
    failAnalysis,
    reset,
    analyze,
  }
})
