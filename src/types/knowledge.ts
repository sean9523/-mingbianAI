/** 知识库分类值（M6 方案 A，docs 分类口径调整留到 M6-5） */
export type KnowledgeCategory = 'privacy' | 'job' | 'shopping'

/** 知识文章正文分节：段落 + 可选要点列表 */
export interface KnowledgeSection {
  heading: string
  paragraphs: string[]
  points?: string[]
}

/** 网络安全知识文章 */
export interface KnowledgeArticle {
  id: string
  category: KnowledgeCategory
  title: string
  summary: string
  readingMinutes: number
  keywords: string[]
  sections: KnowledgeSection[]
  relatedIds: string[]
  featured: boolean
}
