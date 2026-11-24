import type { RouteRecordRaw } from 'vue-router'

export const routes: RouteRecordRaw[] = [
  {
    path: '/',
    name: 'home',
    component: () => import('@/views/home/HomeView.vue'),
    meta: { title: '首页' },
  },
  {
    path: '/detect',
    name: 'detect',
    component: () => import('@/views/detect/DetectView.vue'),
    meta: { title: '智能检测' },
  },
  {
    path: '/report',
    name: 'report',
    component: () => import('@/views/report/ReportView.vue'),
    meta: { title: '风险分析报告' },
  },
  {
    path: '/cases',
    name: 'cases',
    component: () => import('@/views/cases/CasesView.vue'),
    meta: { title: '诈骗案例库' },
  },
  {
    path: '/knowledge',
    name: 'knowledge',
    component: () => import('@/views/knowledge/KnowledgeView.vue'),
    meta: { title: '网络安全知识' },
  },
  {
    path: '/:pathMatch(.*)*',
    redirect: '/',
  },
]
