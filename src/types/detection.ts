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

export type EvidenceSource = 'text' | 'rule' | 'verify'

export interface Evidence {
  /** 原文片段 */
  text: string
  /** 可疑原因 */
  reason: string
  /** 所属诈骗类型，通用信号为空 */
  type?: ScamType
  /** 证据来源：原始文本 / 本地规则 / 本地核验，缺省按 'text' 处理 */
  source?: EvidenceSource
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
  /** 本地核验结果，可选；不混同于可疑语句 */
  verifyResults?: VerifyResult[]
  /** 模型判断信息不足、建议用户补充时为 true */
  needMoreInfo?: boolean
  /** needMoreInfo 为 true 时的追问文案 */
  followUpQuestion?: string
  /**
   * 综合报告状态（两轮 Agent）。
   * - 'completed'：第一轮单轮，或有核验结果且第二轮 AI 已完成整合；
   * - 'partial'：已执行核验，但第二轮 AI 总结失败，当前报告仍为第一轮初步分析、未结合核验结果。
   * 规则降级路径不设置该字段（undefined），与降级 banner 分离。
   */
  summaryStatus?: 'completed' | 'partial'
}

/** 检测请求：text 必填；history 可选，用于多轮上下文，缺省即单次检测 */
export interface AnalyzeRequest {
  text: string
  history?: ChatTurn[]
}

/** 多轮对话中的一轮消息：前端将最近若干轮随请求上送，服务端拼入 messages */
export interface ChatTurn {
  role: 'user' | 'assistant'
  content: string
}

/** 模型产出的核验意图：仅用于内部核验编排，不代表前端可任意传入 */
export interface VerifyRequest {
  kind: 'phone' | 'url'
  value: string
}

/** 本地核验结果：明确基于本地特征库，而非外部事实 */
export interface VerifyResult {
  kind: 'phone' | 'url'
  value: string
  /** matched=命中风险特征；not_matched=未命中；unavailable=输入非法或未执行 */
  status: 'matched' | 'not_matched' | 'unavailable'
  detail: string
  source: 'local-rules'
  /** ISO 字符串，可选 */
  checkedAt?: string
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
