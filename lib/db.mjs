/**
 * 小苗宝 PghdPal · 真实 SQLite 持久化层（对应 schema/schema.sql & 0001_initial.sql）
 *
 * 硬约束：
 *  1. 迁移只增不改（schema/00*.sql 按编号执行并记录 sha256 账本）；
 *  2. 裸 SELECT 一律 ORDER BY rowid 保证读序确定；
 *  3. 演示种子直接同源读取 public/demo-data.js（开发态回退 prototypes/v0.1/demo-data.js），杜绝两套数据漂移；
 *  4. 三出口私密隔离走 lib/privacy.mjs 的 filterPublicRecords / stripPrivateFromBootstrap；
 *  5. 全部事实写入支持版本字段 ver，新建真实档案写 is_demo = 0 与林小苗/张小树演示档案并存。
 */
import { DatabaseSync } from 'node:sqlite'
import { readFileSync, readdirSync, existsSync, mkdirSync } from 'node:fs'
import { createHash } from 'node:crypto'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { runInNewContext } from 'node:vm'
import { filterPublicRecords, stripPrivateFromBootstrap, countPrivateRecords } from './privacy.mjs'

const HERE = dirname(fileURLToPath(import.meta.url))
export const ROOT_DIR = join(HERE, '..')
export const SCHEMA_DIR = join(ROOT_DIR, 'schema')

export function migrationFiles(dir = SCHEMA_DIR) {
  if (!existsSync(dir)) return []
  return readdirSync(dir).filter((f) => /^\d{4}_.*\.sql$/.test(f)).sort()
}

export function sha256(text) {
  return createHash('sha256').update(text).digest('hex')
}

export function openStore(file) {
  if (file !== ':memory:') mkdirSync(dirname(file), { recursive: true })
  const db = new DatabaseSync(file)
  db.exec('PRAGMA foreign_keys = ON;')
  db.exec('PRAGMA journal_mode = WAL;')
  migrate(db)
  return db
}

export function migrate(db, dir = SCHEMA_DIR) {
  db.exec(`CREATE TABLE IF NOT EXISTS schema_migrations (
    migration TEXT PRIMARY KEY,
    sha256 TEXT NOT NULL,
    applied_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`)
  const applied = new Set(
    db.prepare('SELECT migration FROM schema_migrations ORDER BY rowid').all().map((r) => r.migration),
  )
  const files = migrationFiles(dir)
  let ran = 0
  for (const f of files) {
    if (applied.has(f)) continue
    const sql = readFileSync(join(dir, f), 'utf8')
    db.exec('BEGIN')
    try {
      db.exec(sql)
      db.prepare('INSERT INTO schema_migrations (migration, sha256) VALUES (?,?)').run(f, sha256(sql))
      db.exec('COMMIT')
      ran += 1
    } catch (error) {
      db.exec('ROLLBACK')
      throw new Error(`迁移 ${f} 失败：${error.message}`)
    }
  }
  return { ran, total: files.length }
}

export function closeStore(db) {
  try { db?.close?.() } catch { /* 已关闭 */ }
}

export function tableNames(db) {
  return db.prepare(`SELECT name FROM sqlite_master WHERE type='table'
    AND name NOT LIKE 'sqlite_%' AND name <> 'schema_migrations' ORDER BY name`).all().map((r) => r.name)
}

let _cachedSeed = null
export function loadDemoSeed() {
  if (_cachedSeed) return _cachedSeed
  const cands = [
    join(ROOT_DIR, 'public', 'demo-data.js'),
    join(ROOT_DIR, 'prototypes', 'v0.1', 'demo-data.js'),
  ]
  const file = cands.find((p) => existsSync(p))
  if (!file) throw new Error('找不到 demo-data.js（既无 public/ 也无 prototypes/v0.1/）')
  const code = readFileSync(file, 'utf8')
  const sandbox = { window: {} }
  sandbox.globalThis = sandbox.window
  runInNewContext(code, sandbox, { filename: file })
  if (!sandbox.window.DEMO_DATA) throw new Error('demo-data.js 未导出 DEMO_DATA')
  _cachedSeed = sandbox.window.DEMO_DATA
  return _cachedSeed
}

export function hasDemoData(db) {
  const row = db.prepare('SELECT COUNT(*) AS n FROM subjects WHERE is_demo = 1').get()
  return Number(row?.n || 0) > 0
}

const CHILD_TABLES = [
  'lab_results', 'pghd_genetic_mri_profiles', 'gh_provocation_tests', 'rhgh_injection_logs',
  'growth_anthropometry_logs', 'bone_age_ortho_screens', 'pituitary_axis_screens',
  'adverse_event_logs', 'feelings_logs', 'visit_prep_items', 'trials_matches',
  'viewpoints', 'reports', 'hospitals', 'documents', 'meds', 'profile_facts',
  'section_titles', 'metric_group_titles',
]

export const DEFAULT_METRIC_GROUPS = [
  { key: 'growth_velocity_sds', title: '1. 身高体重与年化生长速率' },
  { key: 'igf1_safety_window', title: '2. 血清 IGF-1 SDS 与 IGFBP-3 安全靶窗' },
  { key: 'gh_provocation_baseline', title: '3. 双药物 GH 激发试验基线' },
  { key: 'rhgh_adherence_site', title: '4. rhGH/PEG-rhGH 注射依从性与轮换' },
  { key: 'bone_age_epiphysis', title: '5. 左手腕骨龄（BA-CA）与骨骺随访' },
  { key: 'thyroid_adrenal_axis', title: '6. 甲状腺与肾上腺皮质多轴随访' },
  { key: 'glucose_metabolic_safety', title: '7. 糖代谢与胰岛素抵抗安全监测' },
  { key: 'bmi_body_composition', title: '8. 体重指数与营养体格' },
  { key: 'sleep_qol_caregiver', title: '9. 夜间睡眠与家长照护负担' },
]

export function seedDemoData(db, { force = false } = {}) {
  if (!force && hasDemoData(db)) {
    const n = db.prepare('SELECT COUNT(*) AS n FROM subjects').get().n
    return { skipped: true, profiles: Number(n) }
  }
  const seed = loadDemoSeed()
  db.exec('BEGIN')
  try {
    if (force) {
      const demoKeys = db.prepare('SELECT profile_key FROM subjects WHERE is_demo = 1 ORDER BY rowid').all().map((r) => r.profile_key)
      for (const k of demoKeys) {
        for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(k)
        db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(k)
      }
    }

    const insMetric = db.prepare(`INSERT OR REPLACE INTO metric_defs
      (key, title, category, unit, decimals, chart_mode, change_mode, color, ctcae_term, note, ord)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    ;(seed.METRIC_DEFS || []).forEach((m, idx) => {
      insMetric.run(
        m.key, m.title, m.category, m.unit, m.decimals ?? 1,
        m.chartMode || 'curve', m.changeMode || 'pct',
        m.color || '#2b6e46', m.ctcaeTerm ?? null, m.note ?? null, idx,
      )
    })

    const insSubject = db.prepare(`INSERT OR REPLACE INTO subjects
      (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)`)
    const insGroupTitle = db.prepare(`INSERT OR REPLACE INTO metric_group_titles
      (profile_key, category, title, ord) VALUES (?,?,?,?)`)
    const insGenetic = db.prepare(`INSERT INTO pghd_genetic_mri_profiles
      (profile_key, specimen_date, gene_symbol_text, variant_verbatim_text, inheritance_origin_text,
       pituitary_mri_text, mid_parental_height_text, caregiver_proxy_text,
       report_org, report_ref, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insProvocation = db.prepare(`INSERT INTO gh_provocation_tests
      (profile_key, tested_on, timepoint_label, drug1_name, drug1_peak_gh_ug_l, drug1_peak_min,
       drug2_name, drug2_peak_gh_ug_l, drug2_peak_min, nadir_glucose_mmol_l, provocation_note,
       recorder_org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insRhgh = db.prepare(`INSERT INTO rhgh_injection_logs
      (profile_key, course_kind, title, regimen_text, start_date, end_date, adherence_pct,
       missed_dose_days, injection_site_lipoatrophy_grade, site_rotation_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insLab = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insGrowth = db.prepare(`INSERT INTO growth_anthropometry_logs
      (profile_key, measured_on, height_mode, height_cm, weight_kg, height_sds, bmi_sds,
       growth_velocity_cm_yr, igf1_paired_sds, measurement_posture_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insBoneAge = db.prepare(`INSERT INTO bone_age_ortho_screens
      (profile_key, screened_on, eval_method, bone_age_years, chronological_age_years, ba_minus_ca_years,
       bone_age_maturation_grade, hip_knee_scfe_note, next_due_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insAxis = db.prepare(`INSERT INTO pituitary_axis_screens
      (profile_key, screened_on, ft4_pmol_l, tsh_miu_l, morning_cortisol_nmol_l, fasting_glucose_mmol_l,
       hba1c_pct, pituitary_axis_screen_grade, axis_replacement_note, next_due_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insAdverse = db.prepare(`INSERT INTO adverse_event_logs
      (profile_key, logged_on, event_category, igf1_ng_ml, igf1_sds, igfbp3_ug_ml,
       iih_headache_flag, scfe_hip_pain_flag, event_verbatim_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insMed = db.prepare(`INSERT INTO meds
      (profile_key, name, schedule_text, since_on, note, is_private, ver)
      VALUES (?,?,?,?,?,?,1)`)
    const insVisit = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,1)`)
    const insFeel = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
    const insReport = db.prepare(`INSERT INTO reports
      (profile_key, report_key, title, kind, reported_on, source_state, key_finding, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,1,?)`)
    const insDoc = db.prepare(`INSERT INTO documents
      (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on)
      VALUES (?,?,?,?,?,?,?,?)`)
    const insHosp = db.prepare(`INSERT INTO hospitals
      (profile_key, name, dept, contact, ver, created_on)
      VALUES (?,?,?,?,?,?)`)
    const insTrial = db.prepare(`INSERT OR REPLACE INTO trials_matches
      (profile_key, nct_id, record_id, snapshot_date, tier_label, matched_count, checked_count, unknown_count,
       evidence_json, status_note, is_saved, user_track_state, saved_on, note)
      VALUES (?,?,?,?,?,?,?,?,?,?,1,'准备问',?,NULL)`)
    const insFact = db.prepare(`INSERT OR REPLACE INTO profile_facts
      (profile_key, fact_key, fact_value, fact_date, is_private, ver)
      VALUES (?,?,?,?,0,1)`)

    const groups = Array.isArray(seed.METRIC_GROUPS) && seed.METRIC_GROUPS.length ? seed.METRIC_GROUPS : DEFAULT_METRIC_GROUPS

    for (const p of seed.profiles || []) {
      const dashKeys = Array.isArray(p.dashKeys) && p.dashKeys.length
        ? p.dashKeys
        : ['HEIGHT_SDS', 'GROWTH_VELOCITY_CM_YR', 'IGF1_SDS', 'INJECTION_SITE_LIPOATROPHY_GRADE']
      insSubject.run(
        p.id, p.name, p.ageYears ?? null, p.tag ?? null, p.headline ?? null,
        p.anchorDate ?? null, p.anchorLabel ?? null, p.actionPlan ?? null,
        JSON.stringify(dashKeys), seed.TODAY, p.isDemo ? 1 : 0,
      )
      groups.forEach((g, idx) => insGroupTitle.run(p.id, g.key, g.title, idx))

      if (p.pghdRecord && p.pghdRecord.geneSymbolText) {
        const gp = p.pghdRecord
        insGenetic.run(
          p.id, gp.specimenDate ?? null, gp.geneSymbolText || '', gp.variantVerbatimText || '',
          gp.inheritanceOriginText ?? null, gp.pituitaryMriText ?? null, gp.midParentalHeightText ?? null,
          gp.caregiverProxyText ?? null, gp.reportOrg ?? null, gp.reportRef ?? null, seed.TODAY,
        )
        if (gp.subtypeLabel) insFact.run(p.id, 'pghd_subtype_label', gp.subtypeLabel, seed.TODAY)
      }
      for (const pv of p.ghProvocationTests || []) {
        insProvocation.run(
          p.id, pv.testedOn, pv.timepointLabel || 'baseline_confirm', pv.drug1Name ?? null,
          pv.drug1PeakGhUgL ?? null, pv.drug1PeakMin ?? null, pv.drug2Name ?? null,
          pv.drug2PeakGhUgL ?? null, pv.drug2PeakMin ?? null, pv.nadirGlucoseMmolL ?? null,
          pv.provocationNote ?? null, pv.recorderOrg ?? null, pv.note ?? null, seed.TODAY,
        )
      }
      for (const t of p.treatments || []) {
        insRhgh.run(
          p.id, t.courseKind, t.title, t.regimenText ?? null, t.startDate, t.endDate ?? null,
          t.adherencePct ?? null, t.missedDoseDays ?? null, t.injectionSiteLipoatrophyGrade ?? null,
          t.siteRotationNote ?? null, t.statusText ?? null, t.org ?? null, t.note ?? null, seed.TODAY,
        )
      }
      for (const l of p.labs || []) {
        insLab.run(
          p.id, l.metricKey, l.date ?? null, l.carePhase ?? null, l.value ?? null, l.valueText ?? null,
          l.unit ?? null, l.refLow ?? null, l.refHigh ?? null, l.method ?? null,
          l.org ?? null, l.reportId ?? null, l.private ? 1 : 0, l.note ?? null,
        )
      }
      for (const ga of p.growthAnthropometryLogs || []) {
        insGrowth.run(
          p.id, ga.measuredOn, ga.heightMode || '站位身高（2岁后独立可比组）', ga.heightCm ?? null,
          ga.weightKg ?? null, ga.heightSds ?? null, ga.bmiSds ?? null,
          ga.growthVelocityCmYr ?? null, ga.igf1PairedSds ?? null, ga.measurementPostureNote ?? null,
          ga.org ?? null, ga.note ?? null, ga.private ? 1 : 0,
        )
      }
      for (const ba of p.boneAgeOrthoScreens || []) {
        insBoneAge.run(
          p.id, ba.screenedOn, ba.evalMethod || 'GP图谱法', ba.boneAgeYears ?? null,
          ba.chronologicalAgeYears ?? null, ba.baMinusCaYears ?? null,
          ba.boneAgeMaturationGrade ?? null, ba.hipKneeScfeNote ?? null,
          ba.nextDueNote ?? null, ba.org ?? null, ba.note ?? null, ba.private ? 1 : 0,
        )
      }
      for (const pa of p.pituitaryAxisScreens || []) {
        insAxis.run(
          p.id, pa.screenedOn, pa.ft4PmolL ?? null, pa.tshMiuL ?? null,
          pa.morningCortisolNmolL ?? null, pa.fastingGlucoseMmolL ?? null, pa.hba1cPct ?? null,
          pa.pituitaryAxisScreenGrade ?? null, pa.axisReplacementNote ?? null,
          pa.nextDueNote ?? null, pa.org ?? null, pa.note ?? null, pa.private ? 1 : 0,
        )
      }
      for (const ae of p.adverseEventLogs || []) {
        insAdverse.run(
          p.id, ae.loggedOn, ae.eventCategory || 'site_reaction', ae.igf1NgMl ?? null,
          ae.igf1Sds ?? null, ae.igfbp3UgMl ?? null, ae.iihHeadacheFlag ? 1 : 0,
          ae.scfeHipPainFlag ? 1 : 0, ae.eventVerbatimNote ?? null, ae.org ?? null, ae.note ?? null, ae.private ? 1 : 0,
        )
      }
      for (const m of p.meds || []) {
        insMed.run(p.id, m.name, m.schedule ?? null, m.since ?? null, m.note ?? null, m.private ? 1 : 0)
      }
      for (const v of p.visitPrep || []) {
        insVisit.run(
          p.id, v.kind || 'question', v.content, v.sourceRef ?? null,
          v.selectedForExport === false ? 0 : 1, v.addedOn ?? seed.TODAY, v.answeredOn ?? null, v.private ? 1 : 0,
        )
      }
      for (const f of p.feelings || []) {
        insFeel.run(p.id, f.kind || 'feel', f.notedOn, f.topic ?? null, f.body, f.author ?? '代记家长', f.private === false ? 0 : 1)
      }
      for (const r of p.reports || []) {
        insReport.run(p.id, r.reportKey ?? null, r.title, r.kind ?? null, r.reportedOn ?? null, r.sourceState ?? '原件已登记', r.keyFinding ?? null, r.private ? 1 : 0, seed.TODAY)
      }
      for (const d of p.docs || []) {
        insDoc.run(p.id, d.name, d.docType ?? null, d.docDate ?? null, d.state ?? '已登记', d.filePath ?? null, d.private ? 1 : 0, seed.TODAY)
      }
      for (const h of p.hospitals || []) {
        insHosp.run(p.id, h.name, h.dept ?? null, h.contact ?? null, 1, seed.TODAY)
      }
      for (const tr of p.savedTrials || []) {
        insTrial.run(
          p.id, tr.nctId, tr.recordId || `CTGOV:${tr.nctId}`, seed.TODAY,
          tr.tierLabel || '字段都对得上', tr.matchedCount ?? 3, tr.checkedCount ?? 3, tr.unknownCount ?? 1,
          JSON.stringify(tr.evidence || []), tr.statusNote || '登记状态，未核实', seed.TODAY,
        )
      }
    }

    db.exec('COMMIT')
    return { skipped: false, profiles: (seed.profiles || []).length }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function readMetricDefs(db) {
  return db.prepare('SELECT * FROM metric_defs ORDER BY ord, rowid').all().map((r) => ({
    key: r.key,
    title: r.title,
    category: r.category,
    unit: r.unit,
    decimals: r.decimals,
    chartMode: r.chart_mode,
    discrete: r.chart_mode === 'dots' || r.chart_mode === 'discrete_node',
    changeMode: r.change_mode,
    color: r.color,
    ctcaeTerm: r.ctcae_term,
    note: r.note,
  }))
}

export function readMetricGroups(db) {
  const rows = db.prepare('SELECT DISTINCT category, title, ord FROM metric_group_titles ORDER BY ord, rowid').all()
  if (!rows.length) return DEFAULT_METRIC_GROUPS
  const seen = new Set()
  const out = []
  for (const r of rows) {
    if (seen.has(r.category)) continue
    seen.add(r.category)
    out.push({ key: r.category, title: r.title })
  }
  return out
}

export function readSubject(db, profileKey) {
  const s = db.prepare('SELECT * FROM subjects WHERE profile_key = ?').get(profileKey)
  if (!s) return null
  const parseJson = (str, fallback) => { try { return str ? JSON.parse(str) : fallback } catch { return fallback } }
  const genRow = db.prepare('SELECT * FROM pghd_genetic_mri_profiles WHERE profile_key = ? ORDER BY rowid DESC LIMIT 1').get(profileKey)
  const subtypeFact = db.prepare("SELECT fact_value FROM profile_facts WHERE profile_key = ? AND fact_key = 'pghd_subtype_label' ORDER BY ver DESC LIMIT 1").get(profileKey)
  const pghdRecord = genRow ? {
    specimenDate: genRow.specimen_date,
    geneSymbolText: genRow.gene_symbol_text,
    variantVerbatimText: genRow.variant_verbatim_text,
    inheritanceOriginText: genRow.inheritance_origin_text,
    pituitaryMriText: genRow.pituitary_mri_text,
    midParentalHeightText: genRow.mid_parental_height_text,
    caregiverProxyText: genRow.caregiver_proxy_text,
    reportOrg: genRow.report_org,
    reportRef: genRow.report_ref,
    subtypeLabel: subtypeFact?.fact_value || genRow.gene_symbol_text || '',
  } : null

  const ghProvocationTests = db.prepare('SELECT * FROM gh_provocation_tests WHERE profile_key = ? ORDER BY tested_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    testedOn: r.tested_on,
    timepointLabel: r.timepoint_label,
    drug1Name: r.drug1_name,
    drug1PeakGhUgL: r.drug1_peak_gh_ug_l,
    drug1PeakMin: r.drug1_peak_min,
    drug2Name: r.drug2_name,
    drug2PeakGhUgL: r.drug2_peak_gh_ug_l,
    drug2PeakMin: r.drug2_peak_min,
    nadirGlucoseMmolL: r.nadir_glucose_mmol_l,
    provocationNote: r.provocation_note,
    recorderOrg: r.recorder_org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const treatments = db.prepare('SELECT * FROM rhgh_injection_logs WHERE profile_key = ? ORDER BY start_date, rowid').all(profileKey).map((r) => ({
    id: r.id,
    courseKind: r.course_kind,
    title: r.title,
    regimenText: r.regimen_text,
    startDate: r.start_date,
    endDate: r.end_date,
    adherencePct: r.adherence_pct,
    missedDoseDays: r.missed_dose_days,
    injectionSiteLipoatrophyGrade: r.injection_site_lipoatrophy_grade,
    siteRotationNote: r.site_rotation_note,
    statusText: r.status_text,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const labs = db.prepare('SELECT * FROM lab_results WHERE profile_key = ? ORDER BY measured_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    metricKey: r.metric_key,
    date: r.measured_on,
    carePhase: r.care_phase,
    value: r.value,
    valueText: r.value_text,
    unit: r.unit,
    refLow: r.ref_low,
    refHigh: r.ref_high,
    method: r.method,
    org: r.org,
    reportId: r.report_id,
    private: Boolean(r.is_private),
    note: r.note,
  }))

  const growthAnthropometryLogs = db.prepare('SELECT * FROM growth_anthropometry_logs WHERE profile_key = ? ORDER BY measured_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    measuredOn: r.measured_on,
    heightMode: r.height_mode,
    heightCm: r.height_cm,
    weightKg: r.weight_kg,
    heightSds: r.height_sds,
    bmiSds: r.bmi_sds,
    growthVelocityCmYr: r.growth_velocity_cm_yr,
    igf1PairedSds: r.igf1_paired_sds,
    measurementPostureNote: r.measurement_posture_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const boneAgeOrthoScreens = db.prepare('SELECT * FROM bone_age_ortho_screens WHERE profile_key = ? ORDER BY screened_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    screenedOn: r.screened_on,
    evalMethod: r.eval_method,
    boneAgeYears: r.bone_age_years,
    chronologicalAgeYears: r.chronological_age_years,
    baMinusCaYears: r.ba_minus_ca_years,
    boneAgeMaturationGrade: r.bone_age_maturation_grade,
    hipKneeScfeNote: r.hip_knee_scfe_note,
    nextDueNote: r.next_due_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const pituitaryAxisScreens = db.prepare('SELECT * FROM pituitary_axis_screens WHERE profile_key = ? ORDER BY screened_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    screenedOn: r.screened_on,
    ft4PmolL: r.ft4_pmol_l,
    tshMiuL: r.tsh_miu_l,
    morningCortisolNmolL: r.morning_cortisol_nmol_l,
    fastingGlucoseMmolL: r.fasting_glucose_mmol_l,
    hba1cPct: r.hba1c_pct,
    pituitaryAxisScreenGrade: r.pituitary_axis_screen_grade,
    axisReplacementNote: r.axis_replacement_note,
    nextDueNote: r.next_due_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const adverseEventLogs = db.prepare('SELECT * FROM adverse_event_logs WHERE profile_key = ? ORDER BY logged_on, rowid').all(profileKey).map((r) => ({
    id: r.id,
    loggedOn: r.logged_on,
    eventCategory: r.event_category,
    igf1NgMl: r.igf1_ng_ml,
    igf1Sds: r.igf1_sds,
    igfbp3UgMl: r.igfbp3_ug_ml,
    iihHeadacheFlag: Boolean(r.iih_headache_flag),
    scfeHipPainFlag: Boolean(r.scfe_hip_pain_flag),
    eventVerbatimNote: r.event_verbatim_note,
    org: r.org,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const meds = db.prepare('SELECT * FROM meds WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    schedule: r.schedule_text,
    since: r.since_on,
    note: r.note,
    private: Boolean(r.is_private),
  }))

  const visitPrep = db.prepare('SELECT * FROM visit_prep_items WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    kind: r.item_kind,
    content: r.content,
    sourceRef: r.source_ref,
    selectedForExport: Boolean(r.selected_for_export),
    addedOn: r.added_on,
    answeredOn: r.answered_on,
    private: Boolean(r.is_private),
  }))

  const feelings = db.prepare('SELECT * FROM feelings_logs WHERE profile_key = ? ORDER BY noted_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    kind: r.kind,
    notedOn: r.noted_on,
    topic: r.topic,
    body: r.body,
    author: r.author,
    private: Boolean(r.is_private),
  }))

  const reports = db.prepare('SELECT * FROM reports WHERE profile_key = ? ORDER BY reported_on DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    reportKey: r.report_key,
    title: r.title,
    kind: r.kind,
    reportedOn: r.reported_on,
    sourceState: r.source_state,
    keyFinding: r.key_finding,
    private: Boolean(r.is_private),
  }))

  const docs = db.prepare('SELECT * FROM documents WHERE profile_key = ? ORDER BY doc_date DESC, rowid DESC').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    docType: r.doc_type,
    docDate: r.doc_date,
    state: r.state,
    filePath: r.file_path,
    private: Boolean(r.is_private),
  }))

  const hospitals = db.prepare('SELECT * FROM hospitals WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    id: r.id,
    name: r.name,
    dept: r.dept,
    contact: r.contact,
  }))

  const savedTrials = db.prepare('SELECT * FROM trials_matches WHERE profile_key = ? ORDER BY rowid').all(profileKey).map((r) => ({
    nctId: r.nct_id,
    recordId: r.record_id,
    snapshotDate: r.snapshot_date,
    tierLabel: r.tier_label,
    matchedCount: r.matched_count,
    checkedCount: r.checked_count,
    unknownCount: r.unknown_count,
    evidence: parseJson(r.evidence_json, []),
    statusNote: r.status_note,
    userTrackState: r.user_track_state,
    savedOn: r.saved_on,
  }))

  const profile = {
    id: s.profile_key,
    name: s.name,
    ageYears: s.age_years,
    tag: s.meta || '',
    headline: s.headline || '',
    anchorDate: s.anchor_date,
    anchorLabel: s.anchor_label || '',
    actionPlan: s.action_plan,
    dashKeys: parseJson(s.dash_keys, ['HEIGHT_SDS', 'GROWTH_VELOCITY_CM_YR', 'IGF1_SDS', 'INJECTION_SITE_LIPOATROPHY_GRADE']),
    isDemo: Boolean(s.is_demo),
    pghdRecord,
    ghProvocationTests,
    treatments,
    labs,
    growthAnthropometryLogs,
    boneAgeOrthoScreens,
    pituitaryAxisScreens,
    adverseEventLogs,
    meds,
    visitPrep,
    feelings,
    reports,
    docs,
    hospitals,
    savedTrials,
  }
  profile.privateCount = countPrivateRecords(profile)
  return profile
}

export function readBootstrap(db) {
  const keys = db.prepare('SELECT profile_key FROM subjects ORDER BY is_demo DESC, rowid ASC').all().map((r) => r.profile_key)
  const profiles = keys.map((k) => readSubject(db, k)).filter(Boolean)
  const seed = (() => { try { return loadDemoSeed() } catch { return { TODAY: '2026-11-28' } } })()
  return {
    TODAY: seed.TODAY || '2026-11-28',
    METRIC_DEFS: readMetricDefs(db),
    METRIC_GROUPS: readMetricGroups(db),
    profiles,
  }
}

export function bootstrapForExit(db, exit = 'export') {
  const raw = readBootstrap(db)
  if (exit === 'raw') return raw
  return stripPrivateFromBootstrap(raw)
}

export function readDerivedStatus(db, profileKey, today = '2026-11-28') {
  const p = readSubject(db, profileKey)
  if (!p) return null
  const publicLabs = filterPublicRecords(p.labs)
  const latestByKey = {}
  for (const l of publicLabs) latestByKey[l.metricKey] = l
  const anchorDays = p.anchorDate ? Math.round((Date.parse(today + 'T00:00:00') - Date.parse(p.anchorDate + 'T00:00:00')) / 86400000) : null
  return {
    profileKey: p.id,
    name: p.name,
    anchorDate: p.anchorDate,
    anchorDays,
    privateCount: countPrivateRecords(p),
    latest: latestByKey,
  }
}

export function listSubjects(db) {
  return db.prepare('SELECT profile_key, name, age_years, meta, is_demo, created_on FROM subjects ORDER BY is_demo DESC, rowid ASC').all()
}

export function createSubject(db, input = {}) {
  const name = String(input.name || '').trim()
  if (!name) throw new Error('患儿姓名/称呼不能为空')
  const key = String(input.profileKey || ('pghd-' + Date.now().toString(36))).replace(/[^a-zA-Z0-9_-]/g, '')
  const today = new Date().toISOString().slice(0, 10)
  const ageYears = input.ageYears != null && input.ageYears !== '' ? Number(input.ageYears) : null
  const meta = String(input.meta || input.tag || '新建原发性生长激素缺乏症（PGHD）家长代记随访档案').trim()
  const headline = String(input.headline || `${name} 的本机家长代记随访档案，可在各模块陆续登记 GH1/PROP1 基因与垂体 MRI 原文、双药物 GH 激发试验峰值基线、每日 rhGH/每周 PEG-rhGH 注射轮换及身高 SDS/IGF-1 SDS/骨龄随访。`).trim()
  const anchorDate = input.anchorDate ? String(input.anchorDate).trim() : today
  const anchorLabel = String(input.anchorLabel || '首次建档随访起点').trim()

  db.prepare(`INSERT INTO subjects
    (profile_key, name, age_years, meta, headline, anchor_date, anchor_label, action_plan, dash_keys, created_on, is_demo)
    VALUES (?,?,?,?,?,?,?,NULL,?,?,0)`)
    .run(key, name, Number.isFinite(ageYears) ? ageYears : null, meta, headline, anchorDate, anchorLabel, JSON.stringify(['HEIGHT_SDS', 'GROWTH_VELOCITY_CM_YR', 'IGF1_SDS', 'INJECTION_SITE_LIPOATROPHY_GRADE']), today)

  const insGroupTitle = db.prepare('INSERT OR REPLACE INTO metric_group_titles (profile_key, category, title, ord) VALUES (?,?,?,?)')
  DEFAULT_METRIC_GROUPS.forEach((g, idx) => insGroupTitle.run(key, g.key, g.title, idx))

  if (input.geneSymbolText || input.variantVerbatimText || input.caregiverProxyText) {
    db.prepare(`INSERT INTO pghd_genetic_mri_profiles
      (profile_key, specimen_date, gene_symbol_text, variant_verbatim_text, inheritance_origin_text, caregiver_proxy_text, created_on)
      VALUES (?,?,?,?,?,?,?)`)
      .run(key, anchorDate, String(input.geneSymbolText || 'GH1 / GHRHR / PROP1 / POU1F1 待补充'), String(input.variantVerbatimText || '待补充基因或垂体 MRI 报告原文'), input.inheritanceOriginText ?? null, input.caregiverProxyText ?? null, today)
  }
  return { ok: true, profileKey: key, profile: readSubject(db, key) }
}

export function deleteSubject(db, profileKey) {
  const key = String(profileKey || '').trim()
  if (!key) throw new Error('缺少 profileKey')
  const row = db.prepare('SELECT is_demo FROM subjects WHERE profile_key = ?').get(key)
  if (!row) throw new Error('档案不存在：' + key)
  db.exec('BEGIN')
  try {
    for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(key)
    const batches = db.prepare('SELECT id FROM import_batches WHERE profile_key = ?').all(key).map((b) => b.id)
    for (const bid of batches) {
      db.prepare('DELETE FROM import_conflicts WHERE batch_id = ?').run(bid)
      db.prepare('DELETE FROM import_candidates WHERE batch_id = ?').run(bid)
    }
    db.prepare('DELETE FROM import_batches WHERE profile_key = ?').run(key)
    db.prepare('DELETE FROM subjects WHERE profile_key = ?').run(key)
    db.exec('COMMIT')
    return { ok: true, deleted: key }
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}

export function saveHospital(db, input = {}) {
  const key = String(input.profileKey || '').trim()
  const name = String(input.name || '').trim()
  if (!key || !name) throw new Error('缺少 profileKey 或医院名称')
  const today = new Date().toISOString().slice(0, 10)
  const info = db.prepare('INSERT INTO hospitals (profile_key, name, dept, contact, ver, created_on) VALUES (?,?,?,?,1,?)')
    .run(key, name, input.dept ? String(input.dept).trim() : null, input.contact ? String(input.contact).trim() : null, today)
  return { ok: true, id: Number(info.lastInsertRowid) }
}

export function addRecord(db, input = {}) {
  const kind = String(input.kind || '').trim()
  const key = String(input.profileKey || '').trim()
  const p = input.payload || {}
  if (!key) throw new Error('缺少 profileKey')
  if (!db.prepare('SELECT 1 FROM subjects WHERE profile_key = ?').get(key)) throw new Error('档案不存在：' + key)
  const today = new Date().toISOString().slice(0, 10)

  if (kind === 'lab') {
    const metricKey = String(p.metricKey || '').trim()
    if (!metricKey) throw new Error('缺少指标代码 metricKey')
    const val = p.value !== undefined && p.value !== null && p.value !== '' ? Number(p.value) : null
    const info = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, metricKey, p.date || today, p.carePhase || '随访期',
        Number.isFinite(val) ? val : null, p.valueText ?? null, p.unit ?? null,
        p.refLow != null ? Number(p.refLow) : null, p.refHigh != null ? Number(p.refHigh) : null,
        p.method || '手工登记', p.org || '家长代记', p.reportId ?? null, p.private ? 1 : 0, p.note ?? null,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'treatment' || kind === 'rhgh_injection') {
    const title = String(p.title || '').trim()
    if (!title) throw new Error('rhGH/PEG-rhGH 或垂体轴替代方案名称不能为空')
    const info = db.prepare(`INSERT INTO rhgh_injection_logs
      (profile_key, course_kind, title, regimen_text, start_date, end_date, adherence_pct, missed_dose_days, injection_site_lipoatrophy_grade, site_rotation_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(
        key, p.courseKind || 'daily_rhgh_aqueous', title, p.regimenText ?? null, p.startDate || today,
        p.endDate || null, p.adherencePct != null && p.adherencePct !== '' ? Number(p.adherencePct) : null,
        p.missedDoseDays != null && p.missedDoseDays !== '' ? Number(p.missedDoseDays) : null,
        p.injectionSiteLipoatrophyGrade != null && p.injectionSiteLipoatrophyGrade !== '' ? Number(p.injectionSiteLipoatrophyGrade) : null,
        p.siteRotationNote ?? null, p.statusText || '在用中', p.org ?? null, p.note ?? null, p.private ? 1 : 0, today,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'gh_provocation') {
    const info = db.prepare(`INSERT INTO gh_provocation_tests
      (profile_key, tested_on, timepoint_label, drug1_name, drug1_peak_gh_ug_l, drug1_peak_min, drug2_name, drug2_peak_gh_ug_l, drug2_peak_min, nadir_glucose_mmol_l, provocation_note, recorder_org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(
        key, p.testedOn || today, p.timepointLabel || '双药物 GH 激发基线',
        p.drug1Name || '精氨酸激发',
        p.drug1PeakGhUgL != null && p.drug1PeakGhUgL !== '' ? Number(p.drug1PeakGhUgL) : null,
        p.drug1PeakMin != null && p.drug1PeakMin !== '' ? Number(p.drug1PeakMin) : 60,
        p.drug2Name || '可乐定/胰岛素激发',
        p.drug2PeakGhUgL != null && p.drug2PeakGhUgL !== '' ? Number(p.drug2PeakGhUgL) : null,
        p.drug2PeakMin != null && p.drug2PeakMin !== '' ? Number(p.drug2PeakMin) : 90,
        p.nadirGlucoseMmolL != null && p.nadirGlucoseMmolL !== '' ? Number(p.nadirGlucoseMmolL) : null,
        p.provocationNote ?? null, p.recorderOrg || '家长代记', p.note ?? null, p.private ? 1 : 0, today,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'growth_anthropometry') {
    const info = db.prepare(`INSERT INTO growth_anthropometry_logs
      (profile_key, measured_on, height_mode, height_cm, weight_kg, height_sds, bmi_sds, growth_velocity_cm_yr, igf1_paired_sds, measurement_posture_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.measuredOn || today, p.heightMode || '站位身高（2岁后独立可比组）',
        p.heightCm != null && p.heightCm !== '' ? Number(p.heightCm) : null,
        p.weightKg != null && p.weightKg !== '' ? Number(p.weightKg) : null,
        p.heightSds != null && p.heightSds !== '' ? Number(p.heightSds) : null,
        p.bmiSds != null && p.bmiSds !== '' ? Number(p.bmiSds) : null,
        p.growthVelocityCmYr != null && p.growthVelocityCmYr !== '' ? Number(p.growthVelocityCmYr) : null,
        p.igf1PairedSds != null && p.igf1PairedSds !== '' ? Number(p.igf1PairedSds) : null,
        p.measurementPostureNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'bone_age_ortho') {
    const info = db.prepare(`INSERT INTO bone_age_ortho_screens
      (profile_key, screened_on, eval_method, bone_age_years, chronological_age_years, ba_minus_ca_years, bone_age_maturation_grade, hip_knee_scfe_note, next_due_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.screenedOn || today, p.evalMethod || 'GP图谱法',
        p.boneAgeYears != null && p.boneAgeYears !== '' ? Number(p.boneAgeYears) : null,
        p.chronologicalAgeYears != null && p.chronologicalAgeYears !== '' ? Number(p.chronologicalAgeYears) : null,
        p.baMinusCaYears != null && p.baMinusCaYears !== '' ? Number(p.baMinusCaYears) : null,
        p.boneAgeMaturationGrade != null && p.boneAgeMaturationGrade !== '' ? Number(p.boneAgeMaturationGrade) : null,
        p.hipKneeScfeNote ?? null, p.nextDueNote ?? null,
        p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'pituitary_axis') {
    const info = db.prepare(`INSERT INTO pituitary_axis_screens
      (profile_key, screened_on, ft4_pmol_l, tsh_miu_l, morning_cortisol_nmol_l, fasting_glucose_mmol_l, hba1c_pct, pituitary_axis_screen_grade, axis_replacement_note, next_due_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.screenedOn || today,
        p.ft4PmolL != null && p.ft4PmolL !== '' ? Number(p.ft4PmolL) : null,
        p.tshMiuL != null && p.tshMiuL !== '' ? Number(p.tshMiuL) : null,
        p.morningCortisolNmolL != null && p.morningCortisolNmolL !== '' ? Number(p.morningCortisolNmolL) : null,
        p.fastingGlucoseMmolL != null && p.fastingGlucoseMmolL !== '' ? Number(p.fastingGlucoseMmolL) : null,
        p.hba1cPct != null && p.hba1cPct !== '' ? Number(p.hba1cPct) : null,
        p.pituitaryAxisScreenGrade != null && p.pituitaryAxisScreenGrade !== '' ? Number(p.pituitaryAxisScreenGrade) : null,
        p.axisReplacementNote ?? null, p.nextDueNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'adverse_event') {
    const info = db.prepare(`INSERT INTO adverse_event_logs
      (profile_key, logged_on, event_category, igf1_ng_ml, igf1_sds, igfbp3_ug_ml, iih_headache_flag, scfe_hip_pain_flag, event_verbatim_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(
        key, p.loggedOn || today, p.eventCategory || 'site_reaction',
        p.igf1NgMl != null && p.igf1NgMl !== '' ? Number(p.igf1NgMl) : null,
        p.igf1Sds != null && p.igf1Sds !== '' ? Number(p.igf1Sds) : null,
        p.igfbp3UgMl != null && p.igfbp3UgMl !== '' ? Number(p.igfbp3UgMl) : null,
        p.iihHeadacheFlag ? 1 : 0, p.scfeHipPainFlag ? 1 : 0,
        p.eventVerbatimNote ?? null, p.org ?? null, p.note ?? null, p.private ? 1 : 0,
      )
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'visit_prep') {
    const content = String(p.content || '').trim()
    if (!content) throw new Error('复诊问题内容不能为空')
    const info = db.prepare(`INSERT INTO visit_prep_items
      (profile_key, item_kind, content, source_ref, selected_for_export, added_on, answered_on, is_private, ver)
      VALUES (?,?,?,?,1,?,NULL,?,1)`)
      .run(key, p.kind || 'question', content, p.sourceRef ?? '家长整理', p.addedOn || today, p.private ? 1 : 0)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'feeling') {
    const body = String(p.body || '').trim()
    if (!body) throw new Error('私密感受内容不能为空')
    const info = db.prepare(`INSERT INTO feelings_logs
      (profile_key, kind, noted_on, topic, body, author, is_private, ver)
      VALUES (?,?,?,?,?,?,?,1)`)
      .run(key, p.kind || 'feel', p.notedOn || today, p.topic ?? null, body, p.author || '代记家长', p.private === false ? 0 : 1)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'med') {
    const name = String(p.name || '').trim()
    if (!name) throw new Error('药物名称不能为空')
    const info = db.prepare('INSERT INTO meds (profile_key, name, schedule_text, since_on, note, is_private, ver) VALUES (?,?,?,?,?,?,1)')
      .run(key, name, p.schedule ?? null, p.since || today, p.note ?? null, p.private ? 1 : 0)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  if (kind === 'doc') {
    const name = String(p.name || '').trim()
    if (!name) throw new Error('资料名称不能为空')
    const info = db.prepare('INSERT INTO documents (profile_key, name, doc_type, doc_date, state, file_path, is_private, created_on) VALUES (?,?,?,?,?,?,?,?)')
      .run(key, name, p.docType || '报告原件', p.docDate || today, p.state || '已登记', p.filePath ?? null, p.private ? 1 : 0, today)
    return { ok: true, kind, id: Number(info.lastInsertRowid) }
  }

  throw new Error('未知记录类型：' + kind)
}
