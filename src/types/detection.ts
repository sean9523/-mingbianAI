/**
 * 检测领域类型，字段口径见 docs/02-功能设计说明.md 第 6.1 节。
 * 第一版不返回 0–100 风险分数，仅使用四档风险等级。
 */

export type RiskLevel = 'high' | 'medium' | 'low' | 'unknown'

export type ScamType =
  | 'brush-order'
  | 'fake-job'
  | 'fake-service'
  | 'fake-shopping'
  | 'fake-lottery'
  | 'impersonation'

export type AnalysisEngine = 'ai' | 'rule'

export interface Evidence {
  /** 原文片段 */
  text: string
  /** 可疑原因 */
  reason: string
  /** 所属诈骗类型，通用信号为空 */
  type?: ScamType
}

export interface ReasonItem {
  /** 原因标题，如「要求先垫付」 */
  title: string
  /** 说明 */
  detail: string
  type?: ScamType
}

export interface DetectionResult {
  riskLevel: RiskLevel
  evidences: Evidence[]
  reasons: ReasonItem[]
  suggestions: string[]
  summary: string
  engine: AnalysisEngine
  /** AI 失败降级到本地规则时为 true */
  degraded: boolean
  /** ISO 字符串 */
  createdAt: string
}

export interface AnalyzeRequest {
  text: string
}

export type AnalyzeErrorCode =
  | 'INVALID_INPUT'
  | 'RATE_LIMITED'
  | 'AI_TIMEOUT'
  | 'AI_UNAVAILABLE'
  | 'AI_INVALID_RESPONSE'

export interface AnalyzeErrorBody {
  error: { code: AnalyzeErrorCode; message: string }
}

export type DetectionStatus = 'idle' | 'analyzing' | 'success' | 'error'

export interface DetectionError {
  code: AnalyzeErrorCode
  message: string
}
