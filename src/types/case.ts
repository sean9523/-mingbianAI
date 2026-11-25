import type { ScamType } from './detection'

/**
 * 诈骗案例条目。
 * 字段与 docs/02-功能设计说明.md §6.1 保持一致，列表与详情共用同一份数据。
 */
export interface ScamCase {
  /** 全局唯一，kebab-case，如 brush-order-001 */
  id: string
  type: ScamType
  title: string
  summary: string
  /** 易受骗人群 */
  audience: string
  /** 套路步骤 */
  steps: string[]
  /** 可疑话术 / 特征 */
  signals: string[]
  /** 防范建议 */
  advice: string[]
  /** 关键词，最多 3 个 */
  tags: string[]
}
