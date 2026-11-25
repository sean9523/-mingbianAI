import type { IconName } from '@/components/icons/icon-names'
import type { ScamType } from '@/types/detection'

export interface ScamTypeMeta {
  value: ScamType
  label: string
  icon: IconName
  desc: string
}

/**
 * 六类诈骗分类元数据。
 * 案例页分类、首页入口、详情抽屉的「相关类型」共用此单一来源。
 */
export const SCAM_TYPE_LIST: ScamTypeMeta[] = [
  {
    value: 'brush-order',
    label: '刷单返利',
    icon: 'repeat',
    desc: '以小额返利建立信任，再诱导大额垫付。',
  },
  {
    value: 'fake-job',
    label: '虚假兼职',
    icon: 'briefcase',
    desc: '以高薪轻松岗位为饵，收取押金或培训费。',
  },
  {
    value: 'fake-service',
    label: '冒充客服退款',
    icon: 'headset',
    desc: '谎称订单异常，诱导共享屏幕或转账。',
  },
  {
    value: 'fake-shopping',
    label: '网络购物诈骗',
    icon: 'bag',
    desc: '低价诱导脱离平台交易，收款后失联。',
  },
  {
    value: 'fake-lottery',
    label: '虚假中奖',
    icon: 'gift',
    desc: '以中奖需先缴税费或保证金为由骗取钱财。',
  },
  {
    value: 'impersonation',
    label: '冒充熟人借钱',
    icon: 'users',
    desc: '盗用头像昵称，编造急事要求转账。',
  },
]

const SCAM_TYPE_VALUES = SCAM_TYPE_LIST.map((item) => item.value)

export function isScamType(value: unknown): value is ScamType {
  return typeof value === 'string' && SCAM_TYPE_VALUES.includes(value as ScamType)
}
