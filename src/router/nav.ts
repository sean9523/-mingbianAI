export interface NavItem {
  label: string
  to: string
}

/** 全站主导航，Header 与 Footer 共用（docs/02 第 2.2 节） */
export const navItems: NavItem[] = [
  { label: '首页', to: '/' },
  { label: '智能检测', to: '/detect' },
  { label: '诈骗案例', to: '/cases' },
  { label: '网络安全知识', to: '/knowledge' },
]
