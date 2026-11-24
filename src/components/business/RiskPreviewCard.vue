<template>
  <article class="risk-preview" aria-label="风险分析报告示例">
    <header class="risk-preview__head">
      <span class="risk-preview__label">风险分析报告</span>
      <span class="risk-preview__engine">AI 分析</span>
    </header>

    <p class="risk-preview__snippet">
      「兼职招聘：足不出户日结 300 元，先垫付小额本金，完成任务后连本带利返还……」
    </p>

    <div class="risk-preview__summary">
      <span class="risk-preview__badge">中风险</span>
      <span class="risk-preview__count">检测到 2 条可疑信号</span>
    </div>

    <ul class="risk-preview__reasons">
      <li>要求先垫付资金</li>
      <li>承诺高额返利</li>
    </ul>

    <p class="risk-preview__advice">
      建议：不要向陌生账户转账，先通过官方渠道核实招聘信息。
    </p>

    <p class="risk-preview__foot">结果仅供参考 · 示例数据</p>
  </article>
</template>

<style scoped>
.risk-preview {
  padding: var(--space-6);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-xl);
  background-color: var(--color-surface);
  box-shadow: var(--shadow-hover);
}

.risk-preview__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
}

.risk-preview__label {
  font-size: var(--font-size-body-sm);
  font-weight: 600;
  line-height: var(--line-height-body-sm);
  color: var(--color-navy);
}

.risk-preview__engine {
  padding: 2px var(--space-2);
  border-radius: var(--radius-pill);
  background-color: var(--color-primary-soft);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-primary-strong);
}

.risk-preview__snippet {
  margin-top: var(--space-4);
  padding: var(--space-3) var(--space-4);
  border-radius: var(--radius-md);
  background-color: var(--color-surface-muted);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.risk-preview__summary {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  margin-top: var(--space-4);
}

.risk-preview__badge {
  padding: 2px var(--space-3);
  border-radius: var(--radius-pill);
  background-color: var(--risk-medium-bg);
  font-size: var(--font-size-body-sm);
  font-weight: 600;
  line-height: var(--line-height-body-sm);
  color: var(--risk-medium-text);
}

.risk-preview__count {
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}

.risk-preview__reasons {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.risk-preview__reasons li {
  position: relative;
  padding-left: var(--space-4);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text);
}

.risk-preview__reasons li::before {
  content: '';
  position: absolute;
  top: 9px;
  left: 2px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background-color: var(--risk-medium);
}

.risk-preview__advice {
  margin-top: var(--space-4);
  padding-top: var(--space-4);
  border-top: 1px dashed var(--color-border);
  font-size: var(--font-size-body-sm);
  line-height: var(--line-height-body-sm);
  color: var(--color-text-body-secondary);
}

.risk-preview__foot {
  margin-top: var(--space-3);
  font-size: var(--font-size-caption);
  line-height: var(--line-height-caption);
  color: var(--color-text-secondary);
}
</style>
