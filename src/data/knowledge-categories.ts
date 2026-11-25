import type { IconName } from '@/components/icons/icon-names'
import type { KnowledgeCategory } from '@/types/knowledge'

export interface KnowledgeCategoryMeta {
  value: KnowledgeCategory
  label: string
  icon: IconName
  desc: string
}

/**
 * 三类网络安全知识元数据。
 * 知识页分类栏、首页知识入口、阅读抽屉的分类名称与图标共用此单一来源。
 */
export const KNOWLEDGE_CATEGORY_LIST: KnowledgeCategoryMeta[] = [
  {
    value: 'privacy',
    label: '个人信息保护',
    icon: 'lock',
    desc: '账号、密码与个人资料的日常防护。',
  },
  {
    value: 'job',
    label: '兼职与求职安全',
    icon: 'briefcase',
    desc: '识别虚假招聘、收费与培训贷陷阱。',
  },
  {
    value: 'shopping',
    label: '网络购物安全',
    icon: 'bag',
    desc: '识别钓鱼链接，守住支付与退款环节。',
  },
]

const KNOWLEDGE_CATEGORY_VALUES = KNOWLEDGE_CATEGORY_LIST.map((item) => item.value)

export function isKnowledgeCategory(value: unknown): value is KnowledgeCategory {
  return typeof value === 'string' && KNOWLEDGE_CATEGORY_VALUES.includes(value as KnowledgeCategory)
}
