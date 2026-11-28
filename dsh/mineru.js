/**
 * MinerU 六部件（原发性生长激素缺乏症 · 小苗宝 PghdPal 版）：
 * 导入 → 队列 → 解析 → 候选（in_use=0）→ 家长核对入库 → 重复冲突分流。
 * Token 解析严格遵守「密钥文件先于环境变量」优先级；不落数据库、不进日志。
 */
import { readFileSync as readFileSyncFn, writeFileSync as writeFileSyncFn, mkdirSync, chmodSync } from 'node:fs'
import { homedir } from 'node:os'
import { join } from 'node:path'
import { readZip } from '../lib/zip.js'

export const MINERU_TOKEN_URL = 'https://mineru.net/apiManage/token'
export const SECRETS_FILE = '.secrets/mineru-token'

export function defaultTokenFile() {
  return join(homedir(), '.pghd-workbench', 'mineru-token')
}

export function resolveToken({ readFileFn, env, tokenFile } = {}) {
  return resolveMineruToken({ readFileFn, env, tokenFile })
}

export function resolveMineruToken({ readFileFn, env, tokenFile } = {}) {
  const read = readFileFn || ((p) => { try { return readFileSyncFn(p, 'utf8') } catch { return null } })
  const secretFile = tokenFile || defaultTokenFile()
  const fromFile = read(secretFile)
  if (fromFile && typeof fromFile === 'string' && fromFile.trim()) return { source: 'file', token: fromFile.trim() }
  const fromEnv = env?.MINERU_TOKEN ?? process.env.MINERU_TOKEN
  if (fromEnv && String(fromEnv).trim()) return { source: 'env', token: String(fromEnv).trim() }
  return null
}

export function saveMineruToken(token, { writeFileFn, tokenFile } = {}) {
  const t = String(token || '').trim()
  if (!t) return { saved: false, reason: 'empty-token' }
  if (t.length > 4096) return { saved: false, reason: 'token-too-long' }
  const file = tokenFile || defaultTokenFile()
  const write = writeFileFn || ((p, s) => {
    mkdirSync(join(file, '..'), { recursive: true })
    writeFileSyncFn(p, s, 'utf8')
    try { chmodSync(p, 0o600) } catch { /* 权限收紧失败不阻塞 */ }
    return true
  })
  write(file, t)
  return { saved: true, path: file }
}

export function importFiles(files, { maxBytes = 50 * 1024 * 1024 } = {}) {
  const supported = ['.txt', '.md', '.csv', '.pdf', '.png', '.jpg', '.jpeg', '.webp', '.docx', '.xlsx']
  const accepted = []
  const rejected = []
  for (const f of files || []) {
    const name = String(f?.name || '')
    const ext = name.slice(name.lastIndexOf('.')).toLowerCase()
    if (!supported.includes(ext)) rejected.push({ name, reason: 'unsupported-type' })
    else if ((f?.size ?? 0) > maxBytes) rejected.push({ name, reason: 'too-large' })
    else accepted.push({ name, ext, size: f?.size ?? null, localOnly: ['.txt', '.md', '.csv'].includes(ext) })
  }
  return { batchId: 'batch-' + Date.now().toString(36), accepted, rejected }
}

export function enqueue(batch) {
  const jobs = (batch?.accepted || []).map((f, i) => ({
    jobId: `${batch.batchId}-${i}`,
    file: f.name,
    channel: f.localOnly ? 'local' : 'mineru-cloud',
    status: f.localOnly ? 'ready' : 'queued',
  }))
  return { batchId: batch?.batchId ?? null, jobs }
}

export function parseJob(job, { token } = {}) {
  if (job.channel === 'mineru-cloud' && !token) {
    return { ...job, status: 'needsSetup', reason: 'MINERU_TOKEN 未配置（设置页填 Token 后启用云解析）', tokenUrl: MINERU_TOKEN_URL }
  }
  return { ...job, status: job.status === 'ready' || token ? 'parsing' : job.status }
}

const NUM = /^[<>≥≤+-]?\s*\d+(?:\.\d+)?$/

export const METRIC_DICT = [
  { code: 'HEIGHT_CM', names: ['站位身高', '卧位身长', '身高', '身长', 'HEIGHT_CM'] },
  { code: 'WEIGHT_KG', names: ['体重', 'WEIGHT_KG'] },
  { code: 'HEIGHT_SDS', names: ['身高年龄别SDS', '身高SDS', '身高标准差积分', 'Height SDS', 'HEIGHT_SDS'] },
  { code: 'GROWTH_VELOCITY_CM_YR', names: ['年化生长速率', '生长速率', '年生长速率', 'GV', 'GROWTH_VELOCITY_CM_YR'] },
  { code: 'IGF1_NG_ML', names: ['血清胰岛素样生长因子-1', '胰岛素样生长因子-1', '血清IGF-1', 'IGF-1', 'IGF1_NG_ML'] },
  { code: 'IGF1_SDS', names: ['IGF-1 SDS', 'IGF1 SDS', 'IGF-1标准差积分', 'IGF1_SDS'] },
  { code: 'IGFBP3_UG_ML', names: ['胰岛素样生长因子结合蛋白-3', '血清IGFBP-3', 'IGFBP-3', 'IGFBP3_UG_ML'] },
  { code: 'GH_PEAK_DRUG1', names: ['第一激发药物GH峰值', '精氨酸激发GH峰值', 'GH激发峰值1', 'GH_PEAK_DRUG1'] },
  { code: 'GH_PEAK_DRUG2', names: ['第二激发药物GH峰值', '可乐定激发GH峰值', '胰岛素激发GH峰值', 'GH激发峰值2', 'GH_PEAK_DRUG2'] },
  { code: 'RHGH_ADHERENCE_PCT', names: ['生长激素注射依从率', 'rhGH依从率', '注射依从率', 'RHGH_ADHERENCE_PCT'] },
  { code: 'MISSED_DOSE_DAYS', names: ['近30天漏针天数', '漏针天数', 'MISSED_DOSE_DAYS'] },
  { code: 'INJECTION_SITE_LIPOATROPHY_GRADE', names: ['注射部位脂肪萎缩与硬结分级', '注射部位分级', '脂肪萎缩分级', 'INJECTION_SITE_LIPOATROPHY_GRADE'] },
  { code: 'BONE_AGE_YEARS', names: ['左手腕骨龄', '骨龄', 'BA', 'BONE_AGE_YEARS'] },
  { code: 'BA_MINUS_CA_YEARS', names: ['骨龄与生活年龄差值', '骨龄差值', 'BA-CA', 'BA_MINUS_CA_YEARS'] },
  { code: 'BONE_AGE_MATURATION_GRADE', names: ['骨龄追赶与骨骺警示分级', '骨龄骨骺分级', 'BONE_AGE_MATURATION_GRADE'] },
  { code: 'FT4_PMOL_L', names: ['血清游离甲状腺素', '游离甲状腺素', 'FT4', 'FT4_PMOL_L'] },
  { code: 'TSH_MIU_L', names: ['血清促甲状腺激素', '促甲状腺激素', 'TSH', 'TSH_MIU_L'] },
  { code: 'MORNING_CORTISOL_NMOL_L', names: ['晨8:00血清皮质醇', '晨皮质醇', '血清皮质醇', '皮质醇', 'MORNING_CORTISOL_NMOL_L'] },
  { code: 'PITUITARY_AXIS_SCREEN_GRADE', names: ['垂体多轴联合随访警示分级', '垂体轴筛查分级', 'PITUITARY_AXIS_SCREEN_GRADE'] },
  { code: 'FASTING_GLUCOSE_MMOL_L', names: ['空腹血糖', 'FPG', 'FASTING_GLUCOSE_MMOL_L'] },
  { code: 'HBA1C_PCT', names: ['糖化血红蛋白', 'HbA1c', 'HBA1C_PCT'] },
  { code: 'BMI_SDS', names: ['体重指数年龄别SDS', 'BMI SDS', 'BMI_SDS'] },
  { code: 'CHILD_SLEEP_HOURS', names: ['患儿夜间连续睡眠时长', '患儿夜间睡眠', '夜间睡眠时长', 'CHILD_SLEEP_HOURS'] },
  { code: 'PARENT_CARE_BURDEN_SCORE', names: ['家长每日照护负荷记录', '照护负荷评分', 'PARENT_CARE_BURDEN_SCORE'] },
]

export function parseLocalText(text, { dateHint } = {}) {
  const out = []
  let currentDate = dateHint ?? null
  const lines = String(text || '').split(/\r?\n/)
  for (const raw of lines) {
    const line = raw.trim()
    if (!line) continue
    const dm = line.match(/(\d{4}[-/年]\d{1,2}[-/月]\d{1,2})/)
    if (dm) {
      const parts = dm[1].replace(/年|月|\//g, '-').replace(/日/g, '').split('-')
      currentDate = `${parts[0]}-${parts[1].padStart(2, '0')}-${parts[2].padStart(2, '0')}`
    }
    for (const entry of METRIC_DICT) {
      let matchedLine = false
      for (const name of entry.names) {
        const re = new RegExp('(?:^|\\s|｜|\\|)' + name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*[:：\\s]\\s*([<>≥≤+-]?\\s*\\d+(?:\\.\\d+)?)\\s*([a-zA-Z/\\u4e00-\\u9fa5%·°⁹²μ]+)?', 'i')
        const m = line.match(re)
        if (m && NUM.test(m[1])) {
          out.push({
            code: entry.code,
            matchedName: name,
            date: currentDate,
            valueText: m[1].trim(),
            unit: (m[2] || '').trim() || null,
            kind: 'metric',
          })
          matchedLine = true
          break
        }
      }
      if (matchedLine) break
    }
  }
  return out
}

export function extractObservationCandidates(text, dateHint = null) {
  return parseLocalText(text, { dateHint }).map((c) => {
    const num = Number(c.valueText.replace(/[<>≥≤\s]/g, ''))
    return {
      sourceLocator: `line:${c.matchedName}`,
      confidence: 0.9,
      payload: {
        metricCode: c.code,
        valueNum: num,
        valueRaw: c.valueText,
        comparator: /[<>≥≤]/.test(c.valueText) ? (c.valueText.includes('<') ? '<' : '>') : '=',
        unitRaw: c.unit,
        occurredAt: c.date ?? dateHint ?? null,
        sourceText: `${c.matchedName} ${c.valueText}${c.unit ? ' ' + c.unit : ''}`,
      },
    }
  }).filter((c) => Number.isFinite(c.payload.valueNum))
}

export function toCandidates(parsed) {
  return (parsed || []).map((c) => ({ ...c, inUse: 0 }))
}

export function describeMineruFailure(error) {
  const status = error?.status ?? error?.httpStatus ?? null
  if (status === 401 || status === 403) return { kind: 'AUTH', message: `Token 无效或已过期，请前往 ${MINERU_TOKEN_URL} 重新获取` }
  if (status === 429) return { kind: 'QUOTA', message: 'MinerU 配额受限，请稍后重试或更换 Token' }
  return { kind: 'NETWORK', message: String(error?.message || error || '云解析失败') }
}

export async function extractWithMineru(bytes, ext, { token, fetchImpl = globalThis.fetch } = {}) {
  if (!token) {
    const err = new Error(`缺少 MinerU Token，请先前往 ${MINERU_TOKEN_URL} 申请并在设置页保存`)
    err.kind = 'NO_TOKEN'
    throw err
  }
  if (typeof fetchImpl !== 'function') throw new Error('当前运行时缺少 fetch 实现')
  if (ext === '.zip') {
    const zip = readZip(bytes)
    const mdName = zip.names.find((n) => n.endsWith('.md'))
    if (mdName) return { markdown: zip.text(mdName) }
  }
  const err = new Error('当前为离线/本机环境，未发起外部云上传；请确认网络与 Token 后在客户端触发解析')
  err.kind = 'OFFLINE'
  throw err
}
