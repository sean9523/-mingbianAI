import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type {
  AnalyzeErrorCode,
  DetectionError,
  DetectionResult,
  DetectionStatus,
} from '@/types/detection'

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

  const isAnalyzing = computed(() => status.value === 'analyzing')
  const hasResult = computed(() => status.value === 'success' && result.value !== null)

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
    result.value = null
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
        body: JSON.stringify({ text }),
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

      setResult(body)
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
    isAnalyzing,
    hasResult,
    startAnalysis,
    setResult,
    failAnalysis,
    reset,
    analyze,
  }
})
