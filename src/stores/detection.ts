import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { DetectionError, DetectionResult, DetectionStatus } from '@/types/detection'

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

  function reset() {
    status.value = 'idle'
    result.value = null
    error.value = null
    isMockResult.value = false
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
  }
})
