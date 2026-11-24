import { defineStore } from 'pinia'
import { ref } from 'vue'

export type DetectionStatus = 'idle' | 'analyzing' | 'success' | 'error'

/**
 * 检测流程状态骨架，M3 起接入输入校验、请求与结果。
 * 第一版仅此一个 store，避免过度状态管理。
 */
export const useDetectionStore = defineStore('detection', () => {
  const status = ref<DetectionStatus>('idle')

  function reset() {
    status.value = 'idle'
  }

  return { status, reset }
})
