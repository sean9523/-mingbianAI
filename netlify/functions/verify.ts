/**
 * 本地核验工具：仅做格式识别与基础风险特征比对。
 *
 * 重要边界：
 * - 本模块不发起任何网络请求、不 DNS 查询、不跟随跳转、不 fetch 用户 URL。
 * - 不根据号段、运营商、域名后缀、非备案主体判定诈骗。
 * - 不编造风险号码或风险域名库。
 * - not_matched 不代表安全；本地核验不能证明号码或网站的真实身份。
 */

import type { VerifyResult } from '../../src/types/detection'

/** 待核验意图：与 analyze.ts 的 VerifyIntent 结构保持一致（白名单已在 analyze.ts 完成） */
export interface VerifyIntent {
  kind: 'phone' | 'url'
  value: string
}

/* -------------------------------------------------------------------------- */
/* 特征库：当前不内置任何风险号码 / 风险域名。                                   */
/* 仅保留占位常量，避免为展示功能而伪造数据。                                    */
/* -------------------------------------------------------------------------- */

/** 本地已知风险号码库：当前为空，不编造任何号码 */
const RISK_PHONES: ReadonlySet<string> = new Set()

/** 本地已知风险域名库：当前为空，不编造任何域名 */
const RISK_HOSTS: ReadonlySet<string> = new Set()

const PHONE_PATTERN = /^1[3-9]\d{9}$/
/** 数字边界提取：避免身份证号、订单号、长数字串被误判为手机号 */
const PHONE_EXTRACT_PATTERN = /(?<!\d)(1[3-9]\d{9})(?!\d)/

/* -------------------------------------------------------------------------- */
/* 手机号核验                                                                    */
/* -------------------------------------------------------------------------- */

function verifyPhone(intent: VerifyIntent): VerifyResult {
  const raw = intent.value.trim()

  // 1) 直接格式校验
  if (!PHONE_PATTERN.test(raw)) {
    // 2) 尝试用数字边界从文本中提取合法手机号，兼容模型附带其他字符的情况
    const extracted = raw.match(PHONE_EXTRACT_PATTERN)?.[1]
    if (!extracted) {
      return {
        kind: 'phone',
        value: intent.value,
        status: 'unavailable',
        detail: '本地规则核验：号码格式不合法，无法识别为中国大陆 11 位手机号。',
        source: 'local-rules',
        checkedAt: new Date().toISOString(),
      }
    }
    return buildPhoneResult(intent.value, extracted)
  }

  return buildPhoneResult(intent.value, raw)
}

function buildPhoneResult(originalValue: string, normalized: string): VerifyResult {
  // 3) 仅精确命中本地已知风险库才 matched；当前库为空，不产生虚假 matched
  if (RISK_PHONES.has(normalized)) {
    return {
      kind: 'phone',
      value: originalValue,
      status: 'matched',
      detail: '本地规则核验：该号码命中本地已知风险特征。该结论为本地特征提示，非外部事实核验。',
      source: 'local-rules',
      checkedAt: new Date().toISOString(),
    }
  }

  return {
    kind: 'phone',
    value: originalValue,
    status: 'not_matched',
    detail:
      '本地规则核验：号码格式合法，但未命中当前本地风险库。' +
      'not_matched 不代表安全，本地核验无法证明该号码真实身份，涉及转账请通过官方渠道核实。',
    source: 'local-rules',
    checkedAt: new Date().toISOString(),
  }
}

/* -------------------------------------------------------------------------- */
/* URL 核验                                                                     */
/* -------------------------------------------------------------------------- */

const SHORT_HOST_PATTERN = /^(t\.cn|dwz\.cn|url\.cn|bit\.ly|tinyurl\.com)$/i
const IPV4_PATTERN = /^(\d{1,3}\.){3}\d{1,3}$/

function verifyUrl(intent: VerifyIntent): VerifyResult {
  const raw = intent.value.trim()

  // 预清理：剥离 // 之后主机段末尾的点（如 a.com. / a.com:443.），便于标准解析器处理
  let normalizedRaw = raw
  normalizedRaw = normalizedRaw.replace(/(\/\/[A-Za-z0-9.\-]*?)(:\d+)?\.(?=\/|$)/i, (_m, host, port = '') => `${host}${port}`)

  let parsed: URL
  try {
    parsed = new URL(normalizedRaw)
  } catch {
    return {
      kind: 'url',
      value: intent.value,
      status: 'unavailable',
      detail: '本地规则核验：URL 解析失败，可能不是合法链接。',
      source: 'local-rules',
      checkedAt: new Date().toISOString(),
    }
  }

  // 1) 协议限制：仅 http/https
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return unavailable(intent.value, '本地规则核验：仅支持 http/https 链接。')
  }

  const host = parsed.hostname.toLowerCase()

  // 2) 非 ASCII 国际化域名：无法可靠处理
  if (/[^\x00-\x7F]/.test(host)) {
    return unavailable(intent.value, '本地规则核验：国际化域名暂无法可靠解析，无法完成核验。')
  }

  // 3) IP 直连：不支持 IP 风险库核验
  if (IPV4_PATTERN.test(host)) {
    return unavailable(intent.value, '本地规则核验：该链接为 IP 直连，当前本地库不支持 IP 核验。')
  }

  // 4) 短链接：不请求跳转，无法确认真实目标
  if (SHORT_HOST_PATTERN.test(host)) {
    return unavailable(intent.value, '本地规则核验：短链接无法在本地确认真实目标，存在跳转风险，请谨慎点击。')
  }

  // 5) 精确匹配本地风险域名库（对完整 hostname 精确匹配，不用 includes / 后缀推断）
  if (RISK_HOSTS.has(host)) {
    return {
      kind: 'url',
      value: intent.value,
      status: 'matched',
      detail: '本地规则核验：该域名命中本地已知风险特征。该结论为本地特征提示，非外部事实核验。',
      source: 'local-rules',
      checkedAt: new Date().toISOString(),
    }
  }

  // 6) 非默认端口仅在 detail 提示，不判风险
  const portNote = parsed.port && parsed.port !== '80' && parsed.port !== '443'
    ? `（注意：该链接使用非默认端口 ${parsed.port}）`
    : ''

  return {
    kind: 'url',
    value: intent.value,
    status: 'not_matched',
    detail:
      `本地规则核验：域名 ${host} 未命中当前本地风险库。not_matched 不代表安全，` +
      '本地核验无法证明该网站真实身份，涉及交易请通过官方渠道核实。' + portNote,
    source: 'local-rules',
    checkedAt: new Date().toISOString(),
  }
}

function unavailable(value: string, detail: string): VerifyResult {
  return {
    kind: 'url',
    value,
    status: 'unavailable',
    detail,
    source: 'local-rules',
    checkedAt: new Date().toISOString(),
  }
}

/* -------------------------------------------------------------------------- */
/* 对外接口                                                                     */
/* -------------------------------------------------------------------------- */

/** 对单条核验意图执行本地核验；任何异常都回退为 unavailable，不抛出 */
export function runLocalVerify(intent: VerifyIntent): VerifyResult {
  try {
    if (!intent || typeof intent.value !== 'string' || !intent.value.trim()) {
      return {
        kind: intent?.kind === 'url' ? 'url' : 'phone',
        value: intent?.value ?? '',
        status: 'unavailable',
        detail: '本地规则核验：输入为空或不合法，无法核验。',
        source: 'local-rules',
        checkedAt: new Date().toISOString(),
      }
    }
    if (intent.kind === 'phone') return verifyPhone(intent)
    if (intent.kind === 'url') return verifyUrl(intent)
    return unavailable(intent.value, '本地规则核验：不支持的核验类型。')
  } catch {
    return {
      kind: intent?.kind === 'url' ? 'url' : 'phone',
      value: intent?.value ?? '',
      status: 'unavailable',
      detail: '本地规则核验：核验过程出现异常，已安全降级。',
      source: 'local-rules',
      checkedAt: new Date().toISOString(),
    }
  }
}

/** 批量核验：最多 2 条，单条失败不影响其他；绝不发起网络请求 */
export function runVerifyBatch(intents: VerifyIntent[]): VerifyResult[] {
  if (!Array.isArray(intents)) return []
  return intents.slice(0, 2).map((intent) => runLocalVerify(intent))
}
