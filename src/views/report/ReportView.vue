<script setup lang="ts">
import { computed } from 'vue'
import { useDetectionStore } from '@/stores/detection'
import type { AnalysisEngine, RiskLevel } from '@/types/detection'

const store = useDetectionStore()

const riskLabels: Record<RiskLevel, string> = {
  high: '高风险',
  medium: '中风险',
  low: '低风险',
  unknown: '无法判断',
}

const engineLabels: Record<AnalysisEngine, string> = {
  ai: 'AI 智能分析',
  rule: '本地规则初步判断',
}

const result = computed(() => store.result)
</script>

<template>
  <div class="container report-page">
    <template v-if="store.hasResult && result">
      <header class="report-head">
        <span class="eyebrow">分析结果</span>
        <h1>风险分析报告</h1>
        <p class="report-meta">
          分析方式：{{ engineLabels[result.engine] }}
          <span v-if="result.degraded">（已降级）</span>
        </p>
      </header>

      <p v-if="store.isMockResult" class="report-banner" role="status">
        开发占位数据，非真实分析结果，不代表对输入内容的判断。
      </p>

      <section class="report-card" aria-label="检测结果概览">
        <p class="report-level" :data-level="result.riskLevel">
          {{ riskLabels[result.riskLevel] }}
        </p>
        <p class="report-summary">{{ result.summary }}</p>

        <dl class="report-stats">
          <div>
            <dt>可疑语句</dt>
            <dd>{{ result.evidences.length }} 条</dd>
          </div>
          <div>
            <dt>风险原因</dt>
            <dd>{{ result.reasons.length }} 条</dd>
          </div>
          <div>
            <dt>防范建议</dt>
            <dd>{{ result.suggestions.length }} 条</dd>
          </div>
        </dl>
      </section>

      <p class="report-note">完整报告页面将在后续版本提供。分析结果仅供参考，不能替代人工判断。</p>
      <RouterLink to="/detect" class="report-back">重新检测</RouterLink>
    </template>

    <section v-else class="report-empty" aria-labelledby="report-empty-title">
      <h1 id="report-empty-title">风险分析报告</h1>
      <p>还没有可展示的检测结果。请先在检测页提交一段可疑信息。</p>
      <RouterLink to="/detect" class="report-empty__link">去检测</RouterLink>
    </section>
  </div>
</template>

<style scoped>
.report-page {
  padding-block: var(--space-4) var(--space-12);
  max-width: 880px;
}

.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--font-size-caption);
  font-weight: 600;
  line-height: var(--line-height-caption);
  letter-spacing: 0.08em;
  color: var(--color-primary-strong);
}

.eyebrow::before {
  content: '';
  width: 20px;
  height: 2px;
  border-radius: var(--radius-pill);
  background-color: var(--color-primary);
}

.report-head h1,
.report-empty h1 {
  margin-top: var(--space-3);
  font-size: 26px;
  line-height: 36px;
  color: var(--color-navy);
}

.report-meta {
  margin-top: var(--space-2);
  font-size: 13px;
  line-height: 21px;
  color: var(--color-text-secondary);
}

.report-banner {
  margin-top: var(--space-5);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--risk-medium-bg);
  font-size: 13px;
  line-height: 21px;
  color: var(--risk-medium-text);
}

.report-card {
  margin-top: var(--space-5);
  padding: var(--space-5);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-card);
}

.report-level {
  display: inline-flex;
  align-items: center;
  height: 32px;
  padding-inline: var(--space-3);
  border-radius: var(--radius-pill);
  font-size: 14px;
  font-weight: 600;
  line-height: 22px;
}

.report-level[data-level='high'] {
  background-color: var(--risk-high-bg);
  color: var(--risk-high-text);
}

.report-level[data-level='medium'] {
  background-color: var(--risk-medium-bg);
  color: var(--risk-medium-text);
}

.report-level[data-level='low'] {
  background-color: var(--risk-low-bg);
  color: var(--risk-low-text);
}

.report-level[data-level='unknown'] {
  background-color: var(--risk-unknown-bg);
  color: var(--risk-unknown-text);
}

.report-summary {
  margin-top: var(--space-3);
  font-size: 15px;
  line-height: 26px;
  color: var(--color-text);
}

.report-stats {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-6);
  margin-top: var(--space-5);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.report-stats dt {
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.report-stats dd {
  margin-top: var(--space-1);
  font-size: 16px;
  font-weight: 600;
  color: var(--color-navy);
}

.report-note {
  margin-top: var(--space-4);
  font-size: 13px;
  line-height: 21px;
  color: var(--color-text-secondary);
}

.report-back {
  display: inline-flex;
  align-items: center;
  height: 40px;
  margin-top: var(--space-5);
  padding-inline: var(--space-5);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background-color: var(--color-surface);
  font-size: 15px;
  font-weight: 600;
  color: var(--color-navy);
}

.report-back:hover {
  background-color: var(--color-bg);
}

.report-empty {
  padding: var(--space-8);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  background-color: var(--color-surface);
  text-align: center;
}

.report-empty p {
  margin-top: var(--space-3);
  font-size: 15px;
  line-height: 26px;
  color: var(--color-text-body-secondary);
}

.report-empty__link {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 44px;
  margin-top: var(--space-5);
  padding-inline: var(--space-6);
  border-radius: var(--radius-md);
  background-color: var(--color-primary-strong);
  font-size: 15px;
  font-weight: 600;
  color: var(--color-text-inverse);
}

.report-empty__link:hover {
  background-color: var(--color-primary-hover);
  color: var(--color-text-inverse);
}

@media (min-width: 768px) {
  .report-head h1,
  .report-empty h1 {
    font-size: var(--font-size-h1);
    line-height: var(--line-height-h1);
  }
}
</style>
