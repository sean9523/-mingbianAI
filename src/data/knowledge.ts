import type { KnowledgeArticle, KnowledgeCategory, KnowledgeSection } from '@/types/knowledge'
import rawKnowledge from './knowledge.json'
import { KNOWLEDGE_CATEGORY_LIST, isKnowledgeCategory } from './knowledge-categories'

/** 首版文章总数与每类数量（M6 方案 A：三类各 4 篇） */
const TOTAL_ARTICLES = 12
const ARTICLES_PER_CATEGORY = 4
const MAX_KEYWORDS = 3
const KEBAB_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0
}

function isNonEmptyStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.length > 0 && value.every(isNonEmptyString)
}

function isKeywordArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= MAX_KEYWORDS && value.every(isNonEmptyString)
}

function isKnowledgeSection(value: unknown): value is KnowledgeSection {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return false
  const record = value as Record<string, unknown>
  if (!isNonEmptyString(record.heading)) return false
  if (!isNonEmptyStringArray(record.paragraphs)) return false
  if (record.points !== undefined && !isNonEmptyStringArray(record.points)) return false
  return true
}

function isKnowledgeSectionArray(value: unknown): value is KnowledgeSection[] {
  return Array.isArray(value) && value.length > 0 && value.every(isKnowledgeSection)
}

interface ValidationOutcome {
  list: KnowledgeArticle[]
  issues: string[]
}

/**
 * 校验知识文章数据。
 * 问题描述只包含序号、id 和字段名，不包含文章正文，避免把内容写进日志。
 */
function validateKnowledge(input: unknown): ValidationOutcome {
  const issues: string[] = []
  if (!Array.isArray(input)) {
    return { list: [], issues: ['知识数据不是数组'] }
  }

  const list: KnowledgeArticle[] = []
  const seenIds = new Set<string>()

  input.forEach((item, index) => {
    const label = `#${index + 1}`
    if (typeof item !== 'object' || item === null || Array.isArray(item)) {
      issues.push(`${label} 不是对象`)
      return
    }
    const record = item as Record<string, unknown>
    const before = issues.length

    if (!isNonEmptyString(record.id) || !KEBAB_PATTERN.test(record.id)) {
      issues.push(`${label} id 缺失或不是 kebab-case`)
    } else if (seenIds.has(record.id)) {
      issues.push(`${label} id 重复：${record.id}`)
    } else {
      seenIds.add(record.id)
    }

    if (!isKnowledgeCategory(record.category)) {
      issues.push(`${label} category 不是合法知识分类`)
    }
    if (!isNonEmptyString(record.title)) issues.push(`${label} title 为空`)
    if (!isNonEmptyString(record.summary)) issues.push(`${label} summary 为空`)
    if (typeof record.readingMinutes !== 'number' || !Number.isInteger(record.readingMinutes) || record.readingMinutes <= 0) {
      issues.push(`${label} readingMinutes 必须是正整数`)
    }
    if (!isKeywordArray(record.keywords)) {
      issues.push(`${label} keywords 必须是字符串数组且不超过 ${MAX_KEYWORDS} 项`)
    }
    if (!isKnowledgeSectionArray(record.sections)) {
      issues.push(`${label} sections 至少需要一个 heading 与 paragraphs 完整的章节`)
    }
    if (!isNonEmptyStringArray(record.relatedIds)) {
      issues.push(`${label} relatedIds 必须是非空字符串数组`)
    }
    if (typeof record.featured !== 'boolean') {
      issues.push(`${label} featured 必须是布尔值`)
    }

    if (issues.length === before) {
      list.push(record as unknown as KnowledgeArticle)
    }
  })

  // 单条结构全部通过后，再校验关联关系与整体数量
  if (issues.length === 0) {
    const ids = new Set(list.map((item) => item.id))
    for (const item of list) {
      for (const relatedId of item.relatedIds) {
        if (!ids.has(relatedId)) {
          issues.push(`${item.id} 的 relatedIds 指向不存在的文章：${relatedId}`)
        }
        if (relatedId === item.id) {
          issues.push(`${item.id} 的 relatedIds 不能指向自己`)
        }
      }
    }

    if (list.length !== TOTAL_ARTICLES) {
      issues.push(`文章总数为 ${list.length}，应为 ${TOTAL_ARTICLES}`)
    }

    const counts = new Map<KnowledgeCategory, number>()
    for (const item of list) {
      counts.set(item.category, (counts.get(item.category) ?? 0) + 1)
    }
    for (const meta of KNOWLEDGE_CATEGORY_LIST) {
      const count = counts.get(meta.value) ?? 0
      if (count !== ARTICLES_PER_CATEGORY) {
        issues.push(`分类 ${meta.value} 的文章数量为 ${count}，应为 ${ARTICLES_PER_CATEGORY}`)
      }
    }

    const featuredCount = list.filter((item) => item.featured).length
    if (featuredCount !== 1) {
      issues.push(`featured 文章数量为 ${featuredCount}，应为 1`)
    }
  }

  return issues.length === 0 ? { list, issues } : { list: [], issues }
}

const validation = validateKnowledge(rawKnowledge)

if (import.meta.env.DEV && validation.issues.length > 0) {
  console.warn('[knowledge] 知识数据校验未通过，已降级为空数组：', validation.issues)
}

/** 校验通过的知识文章列表；数据异常时为空数组，页面不应因此崩溃 */
export const knowledgeList: KnowledgeArticle[] = validation.list

/** 各分类文章数量 */
export const knowledgeCountByCategory: Record<KnowledgeCategory, number> = KNOWLEDGE_CATEGORY_LIST.reduce(
  (counts, meta) => {
    counts[meta.value] = knowledgeList.filter((item) => item.category === meta.value).length
    return counts
  },
  {} as Record<KnowledgeCategory, number>,
)

export const totalKnowledgeCount = knowledgeList.length

/** 精选文章（校验保证恰好一篇；异常降级时为 null） */
export const featuredArticle: KnowledgeArticle | null =
  knowledgeList.find((item) => item.featured) ?? null
