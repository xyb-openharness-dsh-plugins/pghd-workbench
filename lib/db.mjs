/**
 * 小苗宝 PghdPal · 真实 SQLite 持久化层（对应 schema/schema.sql & 0001_initial.sql）
 *
 * 硬约束：
 *  1. 迁移只增不改（schema/00*.sql 按编号执行并记录 sha256 账本）；
 *  2. 裸 SELECT 一律 ORDER BY rowid 保证读序确定；
 *  3. 演示种子直接同源读取 public/demo-data.js（开发态回退 prototypes/v0.1/demo-data.js），杜绝两套数据漂移；
 *  4. 三出口私密隔离走 lib/privacy.mjs 的 filterPublicRecords / stripPrivateFromBootstrap；
 *  5. 全部事实写入支持版本字段 ver，新建真实档案写 is_demo = 0 与 A/B 演示档案并存。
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
  'lab_results', 'mld_genetics', 'mri_loes_assessments', 'treatment_courses',
  'motor_spasticity_logs', 'nerve_gallbladder_logs', 'engraftment_safety_logs',
  'rehab_nutrition_logs', 'feelings_logs', 'visit_prep_items', 'trials_matches',
  'viewpoints', 'reports', 'hospitals', 'documents', 'meds', 'profile_facts',
  'section_titles', 'metric_group_titles',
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
    const insGenetics = db.prepare(`INSERT INTO mld_genetics
      (profile_key, report_date, gene_symbol, variant_text, zygosity_text,
       pseudodeficiency_note, clinical_subtype_text, baseline_arsa_text, baseline_sulfatide_text,
       testing_org, report_ref, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insMri = db.prepare(`INSERT INTO mri_loes_assessments
      (profile_key, assessed_on, timepoint_label, loes_score_val, wm_regions_text, tigroid_pattern_text,
       gmfc_at_scan, mri_note_verbatim, scan_org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insTreat = db.prepare(`INSERT INTO treatment_courses
      (profile_key, course_kind, title, regimen_text, start_date, end_date, session_count,
       cycle_count, cumulative_note, status_text, org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,0,1,?)`)
    const insLab = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, value_text, unit, ref_low, ref_high, method, org, report_id, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insMotor = db.prepare(`INSERT INTO motor_spasticity_logs
      (profile_key, logged_on, symptom_level, gmfc_level_val, spasticity_detail,
       swallow_aspiration, seizure_alert_flag, med_adherence_note, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
    const insNerveGb = db.prepare(`INSERT INTO nerve_gallbladder_logs
      (profile_key, assessed_on, median_mcv_ms, peroneal_mcv_ms, gb_wall_polyp_mm,
       gb_ultrasound_text, abdominal_pain_flag, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
    const insEngraft = db.prepare(`INSERT INTO engraftment_safety_logs
      (profile_key, assessed_on, therapy_modality_text, chimerism_pct, vcn_per_genome,
       arsa_activity_val, gvhd_infection_flag, clinical_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
    const insRehab = db.prepare(`INSERT INTO rehab_nutrition_logs
      (profile_key, logged_on, pt_ot_note, speech_swallow_note, nutrition_weight_note,
       sleep_comfort_note, caregiver_note, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,1)`)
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
      VALUES (?,?,?,?,1,?)`)
    const insTrial = db.prepare(`INSERT OR IGNORE INTO trials_matches
      (profile_key, nct_id, record_id, snapshot_date, tier_label, matched_count, checked_count, unknown_count, status_note, is_saved, saved_on)
      VALUES (?,?,?,?,?,?,?,?,?,1,?)`)

    const today = seed.TODAY || '2026-11-25'
    for (const p of seed.profiles || []) {
      insSubject.run(
        p.id, p.name, p.ageYears ?? null, p.tag ?? null, p.headline ?? null,
        p.anchorDate ?? null, p.anchorLabel ?? null, p.actionPlan ?? null,
        JSON.stringify(p.dashKeys || []), today, 1,
      )
      if (p.genetics) {
        const g = p.genetics
        insGenetics.run(
          p.id, g.reportDate ?? null, g.geneSymbol || 'ARSA', g.variantText || '',
          g.zygosityText ?? null, g.pseudodeficiencyNote ?? null, g.clinicalSubtypeText ?? null,
          g.baselineArsaText ?? null, g.baselineSulfatideText ?? null,
          g.testingOrg ?? null, g.reportRef ?? null, today,
        )
      }
      for (const m of p.mriLoesAssessments || []) {
        insMri.run(
          p.id, m.assessedOn, m.timepointLabel || 'followup', m.loesScoreVal ?? null,
          m.wmRegionsText ?? null, m.tigroidPatternText ?? null, m.gmfcAtScan ?? null,
          m.mriNoteVerbatim ?? null, m.scanOrg ?? null, m.note ?? null, today,
        )
      }
      for (const t of p.treatments || []) {
        insTreat.run(
          p.id, t.courseKind || 'other', t.title, t.regimenText ?? null,
          t.startDate, t.endDate ?? null, t.sessionCount ?? null, t.cycleCount ?? null,
          t.cumulativeNote ?? null, t.statusText ?? '已完成', t.org ?? null, t.note ?? null, today,
        )
      }
      for (const l of p.labs || []) {
        insLab.run(
          p.id, l.metricKey, l.date ?? null, l.carePhase ?? null,
          l.value ?? null, l.valueText ?? null, l.unit ?? null,
          l.refLow ?? null, l.refHigh ?? null, l.method ?? null, l.org ?? null,
          l.reportId ?? null, l.private ? 1 : 0, l.note ?? null,
        )
      }
      for (const s of p.motorSpasticityLogs || []) {
        insMotor.run(
          p.id, s.loggedOn, s.symptomLevel ?? null, s.gmfcLevelVal ?? null,
          s.spasticityDetail ?? null, s.swallowAspiration ?? null,
          s.seizureAlertFlag ? 1 : 0, s.medAdherenceNote ?? null,
          s.note ?? null, s.private ? 1 : 0,
        )
      }
      for (const n of p.nerveGallbladderLogs || []) {
        insNerveGb.run(
          p.id, n.assessedOn, n.medianMcvMs ?? null, n.peronealMcvMs ?? null,
          n.gbWallPolypMm ?? null, n.gbUltrasoundText ?? null,
          n.abdominalPainFlag ? 1 : 0, n.org ?? null, n.note ?? null, n.private ? 1 : 0,
        )
      }
      for (const e of p.engraftmentSafetyLogs || []) {
        insEngraft.run(
          p.id, e.assessedOn, e.therapyModalityText ?? null, e.chimerismPct ?? null,
          e.vcnPerGenome ?? null, e.arsaActivityVal ?? null,
          e.gvhdInfectionFlag ? 1 : 0, e.clinicalNote ?? null, e.org ?? null,
          e.note ?? null, e.private ? 1 : 0,
        )
      }
      for (const r of p.rehabNutritionLogs || []) {
        insRehab.run(
          p.id, r.loggedOn, r.ptOtNote ?? null, r.speechSwallowNote ?? null,
          r.nutritionWeightNote ?? null, r.sleepComfortNote ?? null,
          r.caregiverNote ?? null, r.note ?? null, r.private ? 1 : 0,
        )
      }
      for (const m of p.meds || []) {
        insMed.run(p.id, m.name, m.scheduleText ?? null, m.sinceOn ?? null, m.note ?? null, m.private ? 1 : 0)
      }
      for (const v of p.visitPrep || []) {
        insVisit.run(
          p.id, v.itemKind || 'question', v.content, v.sourceRef ?? null,
          v.selectedForExport === false ? 0 : 1, v.addedOn ?? today, v.answeredOn ?? null, v.private ? 1 : 0,
        )
      }
      for (const f of p.feelings || []) {
        insFeel.run(
          p.id, f.kind || 'feel', f.notedOn ?? today, f.topic ?? null, f.body,
          f.author ?? '家长', f.private === false ? 0 : 1,
        )
      }
      for (const r of p.reports || []) {
        insReport.run(
          p.id, r.reportKey ?? null, r.title, r.kind ?? null, r.reportedOn ?? null,
          r.sourceState ?? '原件已登记', r.keyFinding ?? null, r.private ? 1 : 0, today,
        )
      }
      for (const d of p.docs || []) {
        insDoc.run(
          p.id, d.name, d.docType ?? null, d.docDate ?? null, d.state ?? '已登记',
          d.filePath ?? null, d.private ? 1 : 0, today,
        )
      }
      for (const h of p.hospitals || []) {
        insHosp.run(p.id, h.name, h.dept ?? null, h.contact ?? null, today)
      }
      for (const nct of p.savedTrials || []) {
        insTrial.run(p.id, nct, `CTGOV:${nct}`, today, '部分对得上', 3, 4, 1, '登记状态，未核实', today)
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
  return db.prepare('SELECT * FROM metric_defs ORDER BY ord, rowid').all().map((m) => ({
    key: m.key,
    title: m.title,
    category: m.category,
    unit: m.unit,
    decimals: m.decimals ?? 1,
    chartMode: m.chart_mode || 'curve',
    changeMode: m.change_mode || 'pct',
    color: m.color || '#2b6e46',
    ctcaeTerm: m.ctcae_term ?? null,
    note: m.note ?? null,
  }))
}

export function readSubject(db, pr) {
  const key = pr.profile_key
  const gRow = db.prepare('SELECT * FROM mld_genetics WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid DESC LIMIT 1').get(key)
  const genetics = gRow ? {
    id: `gen-${gRow.id}`,
    reportDate: gRow.report_date ?? null,
    geneSymbol: gRow.gene_symbol,
    variantText: gRow.variant_text,
    zygosityText: gRow.zygosity_text ?? '',
    pseudodeficiencyNote: gRow.pseudodeficiency_note ?? '',
    clinicalSubtypeText: gRow.clinical_subtype_text ?? '',
    baselineArsaText: gRow.baseline_arsa_text ?? '',
    baselineSulfatideText: gRow.baseline_sulfatide_text ?? '',
    testingOrg: gRow.testing_org ?? '',
    reportRef: gRow.report_ref ?? '',
  } : null

  const mriLoesAssessments = db.prepare('SELECT * FROM mri_loes_assessments WHERE profile_key = ? AND superseded_by IS NULL ORDER BY assessed_on, rowid').all(key).map((m) => ({
    id: `mri-${m.id}`,
    assessedOn: m.assessed_on,
    timepointLabel: m.timepoint_label,
    loesScoreVal: m.loes_score_val ?? null,
    wmRegionsText: m.wm_regions_text ?? '',
    tigroidPatternText: m.tigroid_pattern_text ?? '',
    gmfcAtScan: m.gmfc_at_scan ?? null,
    mriNoteVerbatim: m.mri_note_verbatim ?? '',
    scanOrg: m.scan_org ?? '',
    note: m.note ?? '',
    private: !!m.is_private,
  }))

  const treatments = db.prepare('SELECT * FROM treatment_courses WHERE profile_key = ? AND superseded_by IS NULL ORDER BY start_date, rowid').all(key).map((t) => ({
    id: `tr-${t.id}`,
    courseKind: t.course_kind,
    title: t.title,
    regimenText: t.regimen_text ?? '',
    startDate: t.start_date,
    endDate: t.end_date ?? null,
    sessionCount: t.session_count ?? null,
    cycleCount: t.cycle_count ?? null,
    cumulativeNote: t.cumulative_note ?? '',
    statusText: t.status_text ?? '',
    org: t.org ?? '',
    note: t.note ?? '',
    private: !!t.is_private,
  }))

  const labs = db.prepare('SELECT * FROM lab_results WHERE profile_key = ? AND superseded_by IS NULL ORDER BY measured_on, rowid').all(key).map((l) => ({
    id: `lab-${l.id}`,
    metricKey: l.metric_key,
    date: l.measured_on ?? null,
    carePhase: l.care_phase ?? '',
    value: l.value ?? null,
    valueText: l.value_text ?? null,
    unit: l.unit ?? '',
    refLow: l.ref_low ?? null,
    refHigh: l.ref_high ?? null,
    method: l.method ?? '',
    org: l.org ?? '',
    reportId: l.report_id ?? null,
    note: l.note ?? '',
    private: !!l.is_private,
  }))

  const motorSpasticityLogs = db.prepare('SELECT * FROM motor_spasticity_logs WHERE profile_key = ? AND superseded_by IS NULL ORDER BY logged_on DESC, rowid DESC').all(key).map((s) => ({
    id: `ms-${s.id}`,
    loggedOn: s.logged_on,
    symptomLevel: s.symptom_level ?? null,
    gmfcLevelVal: s.gmfc_level_val ?? null,
    spasticityDetail: s.spasticity_detail ?? '',
    swallowAspiration: s.swallow_aspiration ?? '',
    seizureAlertFlag: !!s.seizure_alert_flag,
    medAdherenceNote: s.med_adherence_note ?? '',
    note: s.note ?? '',
    private: !!s.is_private,
  }))

  const nerveGallbladderLogs = db.prepare('SELECT * FROM nerve_gallbladder_logs WHERE profile_key = ? AND superseded_by IS NULL ORDER BY assessed_on DESC, rowid DESC').all(key).map((n) => ({
    id: `ng-${n.id}`,
    assessedOn: n.assessed_on,
    medianMcvMs: n.median_mcv_ms ?? null,
    peronealMcvMs: n.peroneal_mcv_ms ?? null,
    gbWallPolypMm: n.gb_wall_polyp_mm ?? null,
    gbUltrasoundText: n.gb_ultrasound_text ?? '',
    abdominalPainFlag: !!n.abdominal_pain_flag,
    org: n.org ?? '',
    note: n.note ?? '',
    private: !!n.is_private,
  }))

  const engraftmentSafetyLogs = db.prepare('SELECT * FROM engraftment_safety_logs WHERE profile_key = ? AND superseded_by IS NULL ORDER BY assessed_on DESC, rowid DESC').all(key).map((e) => ({
    id: `eg-${e.id}`,
    assessedOn: e.assessed_on,
    therapyModalityText: e.therapy_modality_text ?? '',
    chimerismPct: e.chimerism_pct ?? null,
    vcnPerGenome: e.vcn_per_genome ?? null,
    arsaActivityVal: e.arsa_activity_val ?? null,
    gvhdInfectionFlag: !!e.gvhd_infection_flag,
    clinicalNote: e.clinical_note ?? '',
    org: e.org ?? '',
    note: e.note ?? '',
    private: !!e.is_private,
  }))

  const rehabNutritionLogs = db.prepare('SELECT * FROM rehab_nutrition_logs WHERE profile_key = ? AND superseded_by IS NULL ORDER BY logged_on DESC, rowid DESC').all(key).map((r) => ({
    id: `rn-${r.id}`,
    loggedOn: r.logged_on,
    ptOtNote: r.pt_ot_note ?? '',
    speechSwallowNote: r.speech_swallow_note ?? '',
    nutritionWeightNote: r.nutrition_weight_note ?? '',
    sleepComfortNote: r.sleep_comfort_note ?? '',
    caregiverNote: r.caregiver_note ?? '',
    note: r.note ?? '',
    private: !!r.is_private,
  }))

  const meds = db.prepare('SELECT * FROM meds WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((m) => ({
    id: `med-${m.id}`,
    name: m.name,
    scheduleText: m.schedule_text ?? '',
    sinceOn: m.since_on ?? '',
    note: m.note ?? '',
    private: !!m.is_private,
  }))

  const visitPrep = db.prepare('SELECT * FROM visit_prep_items WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((v) => ({
    id: `vp-${v.id}`,
    itemKind: v.item_kind,
    content: v.content,
    sourceRef: v.source_ref ?? '',
    selectedForExport: !!v.selected_for_export,
    addedOn: v.added_on ?? '',
    answeredOn: v.answered_on ?? null,
    private: !!v.is_private,
  }))

  const feelings = db.prepare('SELECT * FROM feelings_logs WHERE profile_key = ? AND superseded_by IS NULL ORDER BY noted_on DESC, rowid DESC').all(key).map((f) => ({
    id: `fl-${f.id}`,
    kind: f.kind,
    notedOn: f.noted_on,
    topic: f.topic ?? '',
    body: f.body,
    author: f.author ?? '',
    private: !!f.is_private,
  }))

  const reports = db.prepare('SELECT * FROM reports WHERE profile_key = ? AND superseded_by IS NULL ORDER BY reported_on DESC, rowid DESC').all(key).map((r) => ({
    id: `rp-${r.id}`,
    reportKey: r.report_key ?? null,
    title: r.title,
    kind: r.kind ?? '',
    reportedOn: r.reported_on ?? '',
    sourceState: r.source_state ?? '',
    keyFinding: r.key_finding ?? '',
    private: !!r.is_private,
  }))

  const docs = db.prepare('SELECT * FROM documents WHERE profile_key = ? ORDER BY doc_date DESC, rowid DESC').all(key).map((d) => ({
    id: `doc-${d.id}`,
    name: d.name,
    docType: d.doc_type ?? '',
    docDate: d.doc_date ?? '',
    state: d.state ?? '',
    filePath: d.file_path ?? '',
    private: !!d.is_private,
  }))

  const hospitals = db.prepare('SELECT * FROM hospitals WHERE profile_key = ? AND superseded_by IS NULL ORDER BY rowid').all(key).map((h) => ({
    id: `h-${h.id}`,
    name: h.name,
    dept: h.dept ?? '',
    contact: h.contact ?? '',
    ver: h.ver || 1,
  }))

  const savedTrials = db.prepare('SELECT nct_id FROM trials_matches WHERE profile_key = ? AND is_saved = 1 ORDER BY rowid').all(key).map((r) => r.nct_id)

  return {
    id: key,
    name: pr.name || '',
    ageYears: pr.age_years ?? null,
    tag: pr.meta || '',
    headline: pr.headline || '',
    anchorDate: pr.anchor_date ?? null,
    anchorLabel: pr.anchor_label ?? null,
    actionPlan: pr.action_plan ?? null,
    isDemo: !!pr.is_demo,
    genetics,
    mriLoesAssessments,
    treatments,
    labs,
    motorSpasticityLogs,
    nerveGallbladderLogs,
    engraftmentSafetyLogs,
    rehabNutritionLogs,
    meds,
    visitPrep,
    feelings,
    reports,
    docs,
    hospitals,
    savedTrials,
  }
}

export function readBootstrap(db) {
  const seed = loadDemoSeed()
  const rows = db.prepare('SELECT * FROM subjects ORDER BY rowid').all()
  const today = new Date()
  const todayText = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
  return {
    TODAY: todayText,
    METRIC_GROUPS: seed.METRIC_GROUPS,
    METRIC_DEFS: readMetricDefs(db),
    TRIAL_SNAPSHOT_META: seed.TRIAL_SNAPSHOT_META,
    TRIAL_SAMPLES: seed.TRIAL_SAMPLES,
    profiles: rows.map((pr) => readSubject(db, pr)),
  }
}

export function bootstrapForExit(db, exit = 'full') {
  const full = readBootstrap(db)
  if (exit === 'dashboard' || exit === 'export' || exit === 'ai') {
    return stripPrivateFromBootstrap(full)
  }
  return full
}

export function readDerivedStatus(db, profileKey, today = '2026-11-25') {
  const pr = db.prepare('SELECT * FROM subjects WHERE profile_key = ?').get(profileKey)
  if (!pr) return null
  const subj = readSubject(db, pr)
  const dayGap = (a, b) => (a && b ? Math.round((Date.parse(`${b}T00:00:00`) - Date.parse(`${a}T00:00:00`)) / 86400000) : null)
  const publicLabs = filterPublicRecords(subj.labs)
  const latestOf = (k) => publicLabs.filter((l) => l.metricKey === k).sort((a, b) => String(a.date).localeCompare(String(b.date))).pop()
  return {
    profileKey,
    anchorDays: dayGap(subj.anchorDate, today),
    anchorLabel: subj.anchorLabel || null,
    latestArsa: latestOf('ARSA_ENZYME_ACTIVITY')?.value ?? null,
    latestSulfatide: latestOf('URINE_SULFATIDE_RATIO')?.value ?? null,
    latestLoes: latestOf('MRI_LOES_SCORE')?.value ?? null,
    latestGmfc: latestOf('GMFC_MLD_LEVEL')?.value ?? null,
    privateCount: countPrivateRecords(subj),
  }
}

export function listSubjects(db) {
  return db.prepare('SELECT profile_key, name, age_years, meta, is_demo, created_on FROM subjects ORDER BY rowid DESC').all()
    .map((r) => ({
      profileKey: r.profile_key,
      name: r.name,
      ageYears: r.age_years ?? null,
      meta: r.meta ?? null,
      isDemo: !!r.is_demo,
      createdOn: r.created_on ?? null,
    }))
}

export function createSubject(db, { name, meta, ageYears } = {}) {
  const clean = String(name || '').trim()
  if (!clean) throw new Error('请填写档案名（可以是昵称）')
  if (clean.length > 40) throw new Error('档案名太长（≤40 字）')
  const key = 'local-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 5)
  const today = new Date().toISOString().slice(0, 10)
  db.prepare('INSERT INTO subjects (profile_key, name, age_years, meta, headline, created_on, is_demo) VALUES (?,?,?,?,?,?,0)')
    .run(key, clean, ageYears != null ? Number(ageYears) : null, String(meta || '').trim() || null, '个人随访档案', today)
  return { profileKey: key, name: clean, isDemo: false, records: listSubjects(db) }
}

export function deleteSubject(db, profileKey) {
  const key = String(profileKey || '')
  const sub = db.prepare('SELECT is_demo FROM subjects WHERE profile_key = ?').get(key)
  if (!sub || sub.is_demo) {
    return { deleted: null, reason: '不存在或演示档案不可删除', records: listSubjects(db) }
  }
  db.exec('BEGIN')
  try {
    for (const t of CHILD_TABLES) db.prepare(`DELETE FROM ${t} WHERE profile_key = ?`).run(key)
    db.prepare('DELETE FROM subjects WHERE profile_key = ? AND is_demo = 0').run(key)
    db.exec('COMMIT')
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
  return { deleted: key, records: listSubjects(db) }
}

export function saveHospital(db, { profileKey, name, dept, contact, ver } = {}) {
  const key = String(profileKey || '').trim()
  if (!key) throw new Error('缺少 profileKey')
  const n = String(name || '').trim()
  if (!n) throw new Error('医院名称为必填')
  const today = new Date().toISOString().slice(0, 10)
  const info = db.prepare('INSERT INTO hospitals (profile_key, name, dept, contact, ver, created_on) VALUES (?,?,?,?,?,?)')
    .run(key, n, String(dept || ''), String(contact || ''), Math.max(1, Number(ver) || 1), today)
  return { ok: true, id: Number(info.lastInsertRowid), records: listSubjects(db) }
}

export function addRecord(db, { kind, profileKey, payload = {}, private: isPrivate } = {}) {
  const cleanKey = String(profileKey || '').trim()
  if (!cleanKey) throw new Error('缺少 profileKey')
  const sub = db.prepare('SELECT profile_key FROM subjects WHERE profile_key = ?').get(cleanKey)
  if (!sub) throw new Error('档案不存在：' + cleanKey)
  const P = payload || {}
  const priv = isPrivate ? 1 : 0
  const today = new Date().toISOString().slice(0, 10)
  let info

  if (kind === 'lab') {
    if (!P.date || P.value == null) throw new Error('评估/化验日期与数值为必填项')
    let mKey = P.metricKey
    if (!mKey && P.metric) {
      const mdef = db.prepare('SELECT key FROM metric_defs WHERE key = ? OR title = ?').get(String(P.metric), String(P.metric))
      if (!mdef) throw new Error('未知指标：' + P.metric)
      mKey = mdef.key
    }
    if (!mKey) throw new Error('缺少 metricKey 或 metric')
    info = db.prepare(`INSERT INTO lab_results
      (profile_key, metric_key, measured_on, care_phase, value, unit, ref_low, ref_high, method, org, is_private, note, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(cleanKey, mKey, P.date, P.carePhase ?? null, Number(P.value), P.unit ?? null, P.refLow ?? null, P.refHigh ?? null, P.method ?? null, P.org ?? null, priv, P.note ?? null)
  } else if (kind === 'motor_spasticity') {
    if (!P.loggedOn) throw new Error('运动与痉挛吞咽日志日期为必填项')
    info = db.prepare(`INSERT INTO motor_spasticity_logs
      (profile_key, logged_on, symptom_level, gmfc_level_val, spasticity_detail, swallow_aspiration, seizure_alert_flag, med_adherence_note, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
      .run(cleanKey, P.loggedOn, P.symptomLevel ?? null, P.gmfcLevelVal ?? null, P.spasticityDetail ?? null, P.swallowAspiration ?? null, P.seizureAlertFlag ? 1 : 0, P.medAdherenceNote ?? null, P.note ?? null, priv)
  } else if (kind === 'nerve_gallbladder') {
    if (!P.assessedOn) throw new Error('周围神经与胆囊监测日期为必填项')
    info = db.prepare(`INSERT INTO nerve_gallbladder_logs
      (profile_key, assessed_on, median_mcv_ms, peroneal_mcv_ms, gb_wall_polyp_mm, gb_ultrasound_text, abdominal_pain_flag, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,1)`)
      .run(cleanKey, P.assessedOn, P.medianMcvMs ?? null, P.peronealMcvMs ?? null, P.gbWallPolypMm ?? null, P.gbUltrasoundText ?? null, P.abdominalPainFlag ? 1 : 0, P.org ?? null, P.note ?? null, priv)
  } else if (kind === 'engraftment_safety') {
    if (!P.assessedOn) throw new Error('嵌合与基因治疗安全随访日期为必填项')
    info = db.prepare(`INSERT INTO engraftment_safety_logs
      (profile_key, assessed_on, therapy_modality_text, chimerism_pct, vcn_per_genome, arsa_activity_val, gvhd_infection_flag, clinical_note, org, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1)`)
      .run(cleanKey, P.assessedOn, P.therapyModalityText ?? null, P.chimerismPct ?? null, P.vcnPerGenome ?? null, P.arsaActivityVal ?? null, P.gvhdInfectionFlag ? 1 : 0, P.clinicalNote ?? null, P.org ?? null, P.note ?? null, priv)
  } else if (kind === 'rehab_nutrition') {
    if (!P.loggedOn) throw new Error('康复与营养照护日期为必填项')
    info = db.prepare(`INSERT INTO rehab_nutrition_logs
      (profile_key, logged_on, pt_ot_note, speech_swallow_note, nutrition_weight_note, sleep_comfort_note, caregiver_note, note, is_private, ver)
      VALUES (?,?,?,?,?,?,?,?,?,1)`)
      .run(cleanKey, P.loggedOn, P.ptOtNote ?? null, P.speechSwallowNote ?? null, P.nutritionWeightNote ?? null, P.sleepComfortNote ?? null, P.caregiverNote ?? null, P.note ?? null, priv)
  } else if (kind === 'mri_loes') {
    if (!P.assessedOn || !P.timepointLabel) throw new Error('MRI Loes 评估日期及时间点为必填项')
    info = db.prepare(`INSERT INTO mri_loes_assessments
      (profile_key, assessed_on, timepoint_label, loes_score_val, wm_regions_text, tigroid_pattern_text, gmfc_at_scan, mri_note_verbatim, scan_org, note, is_private, ver, created_on)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,1,?)`)
      .run(cleanKey, P.assessedOn, P.timepointLabel, P.loesScoreVal ?? null, P.wmRegionsText ?? null, P.tigroidPatternText ?? null, P.gmfcAtScan ?? null, P.mriNoteVerbatim ?? null, P.scanOrg ?? null, P.note ?? null, priv, today)
  } else if (kind === 'meds') {
    if (!P.name) throw new Error('药名为必填项')
    info = db.prepare('INSERT INTO meds (profile_key, name, schedule_text, since_on, note, is_private, ver) VALUES (?,?,?,?,?,?,1)')
      .run(cleanKey, P.name, P.scheduleText ?? null, P.sinceOn ?? null, P.note ?? null, priv)
  } else if (kind === 'visit_prep' || kind === 'q') {
    if (!P.content && !P.question) throw new Error('问题内容为必填项')
    info = db.prepare('INSERT INTO visit_prep_items (profile_key, item_kind, content, source_ref, selected_for_export, added_on, is_private, ver) VALUES (?,?,?,?,1,?,?,1)')
      .run(cleanKey, P.itemKind || 'question', P.content || P.question, P.sourceRef ?? null, P.addedOn ?? today, priv)
  } else if (kind === 'report') {
    if (!P.title) throw new Error('报告标题为必填项')
    info = db.prepare('INSERT INTO reports (profile_key, title, kind, reported_on, source_state, key_finding, is_private, ver, created_on) VALUES (?,?,?,?,?,?,?,1,?)')
      .run(cleanKey, P.title, P.kind ?? '医疗报告', P.reportedOn ?? today, P.sourceState ?? '原件已登记', P.keyFinding ?? null, priv, today)
  } else if (kind === 'feelings' || kind === 'feel' || kind === 'family') {
    if (!P.body) throw new Error('感受内容为必填项')
    const feelPriv = isPrivate === false ? 0 : 1
    info = db.prepare('INSERT INTO feelings_logs (profile_key, kind, noted_on, topic, body, author, is_private, ver) VALUES (?,?,?,?,?,?,?,1)')
      .run(cleanKey, P.kind || (kind === 'family' ? 'family' : 'feel'), P.notedOn ?? today, P.topic ?? null, P.body, P.author ?? '家长', feelPriv)
  } else if (kind === 'treatment' || kind === 'treat') {
    if (!P.startDate || !P.title) throw new Error('治疗日期与名称为必填项')
    info = db.prepare('INSERT INTO treatment_courses (profile_key, course_kind, title, regimen_text, start_date, end_date, session_count, cycle_count, cumulative_note, status_text, org, note, is_private, ver, created_on) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,1,?)')
      .run(cleanKey, P.courseKind || 'hsc_gene_therapy', P.title, P.regimenText ?? null, P.startDate, P.endDate ?? null, P.sessionCount ?? null, P.cycleCount ?? null, P.cumulativeNote ?? null, P.statusText ?? '进行中', P.org ?? null, P.note ?? null, priv, today)
  } else {
    throw new Error('不支持的记录类型：' + kind)
  }
  return { ok: true, id: Number(info.lastInsertRowid), kind }
}

export { filterPublicRecords, stripPrivateFromBootstrap, countPrivateRecords }
