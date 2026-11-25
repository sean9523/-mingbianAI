import type { ScamCase } from '@/types/case'
import type { ScamType } from '@/types/detection'
import rawCases from './cases.json'
import { SCAM_TYPE_LIST, isScamType } from './scam-types'

/** 每类案例目标数量，与 docs/02-功能设计说明.md §6.2 一致 */
const CASES_PER_TYPE = 3
const KEBAB_CASE_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isNonEmptyStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.every(isNonEmptyString)
}

function isTagArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= 3 && value.every(isNonEmptyString)
}

interface ValidationOutcome {
  list: ScamCase[]
  issues: string[]
}

/**
 * 校验案例数据。
 * 问题描述只包含序号、id 和字段名，不包含案例正文，避免把内容写进日志。
 */
function validateCases(input: unknown): ValidationOutcome {
  const issues: string[] = []
  if (!Array.isArray(input)) {
    return { list: [], issues: ['案例数据不是数组'] }
  }

  const list: ScamCase[] = []
  const seenIds = new Set<string>()

  input.forEach((item, index) => {
    const label = `#${index + 1}`
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      issues.push(`${label} 不是对象`)
      return
    }
    const record = item as Record<string, unknown>

    if (!isNonEmptyString(record.id) || !KEBAB_CASE_PATTERN.test(record.id)) {
      issues.push(`${label} id 缺失或不是 kebab-case`)
    } else if (seenIds.has(record.id)) {
      issues.push(`${label} id 重复：${record.id}`)
    } else {
      seenIds.add(record.id)
    }

    if (!isScamType(record.type)) {
      issues.push(`${label} type 不是合法诈骗类型`)
    }
    if (!isNonEmptyString(record.title)) issues.push(`${label} title 为空`)
    if (!isNonEmptyString(record.summary)) issues.push(`${label} summary 为空`)
    if (!isNonEmptyString(record.audience)) issues.push(`${label} audience 为空`)
    if (!isNonEmptyStringArray(record.steps)) issues.push(`${label} steps 不是非空字符串数组`)
    if (!isNonEmptyStringArray(record.signals)) {
      issues.push(`${label} signals 不是非空字符串数组`)
    }
    if (!isNonEmptyStringArray(record.advice)) issues.push(`${label} advice 不是非空字符串数组`)
    if (!isTagArray(record.tags)) issues.push(`${label} tags 必须是字符串数组且不超过 3 项`)

    if (issues.length === 0) {
      list.push(record as unknown as ScamCase)
    }
  })

  // 只有当所有单条校验都通过时，才继续检查每类数量
  if (issues.length === 0) {
    const counts = new Map<ScamType, number>()
    for (const item of list) {
      counts.set(item.type, (counts.get(item.type) ?? 0) + 1)
    }
    for (const meta of SCAM_TYPE_LIST) {
      const count = counts.get(meta.value) ?? 0
      if (count !== CASES_PER_TYPE) {
        issues.push(`类型 ${meta.value} 的案例数量为 ${count}，应为 ${CASES_PER_TYPE}`)
      }
    }
  }

  return issues.length === 0 ? { list, issues } : { list: [], issues }
}

const validation = validateCases(rawCases)

if (import.meta.env.DEV && validation.issues.length > 0) {
  console.warn('[cases] 案例数据校验未通过，已降级为空数组：', validation.issues)
}

/** 校验通过的案例列表；数据异常时为空数组，页面不应因此崩溃 */
export const caseList: ScamCase[] = validation.list

/** 各分类案例数量 */
export const caseCountByType: Record<ScamType, number> = SCAM_TYPE_LIST.reduce(
  (counts, meta) => {
    counts[meta.value] = caseList.filter((item) => item.type === meta.value).length
    return counts
  },
  {} as Record<ScamType, number>,
)

export const totalCaseCount = caseList.length
