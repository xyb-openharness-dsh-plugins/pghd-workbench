import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, tableNames, migrationFiles } from '../lib/db.mjs'

test('schema: 内存 SQLite 建表与迁移账本完整', () => {
  const files = migrationFiles()
  assert.ok(files.includes('0001_initial.sql'))
  const db = openStore(':memory:')
  try {
    const tables = tableNames(db)
    for (const t of ['subjects', 'metric_defs', 'lab_results', 'mld_genetics', 'mri_loes_assessments', 'treatment_courses', 'motor_spasticity_logs', 'nerve_gallbladder_logs', 'engraftment_safety_logs', 'rehab_nutrition_logs', 'feelings_logs', 'visit_prep_items', 'trials_matches']) {
      assert.ok(tables.includes(t), `缺少表 ${t}`)
    }
  } finally {
    closeStore(db)
  }
})
