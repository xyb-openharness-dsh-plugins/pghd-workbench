import test from 'node:test'
import assert from 'node:assert/strict'
import { openStore, closeStore, seedDemoData, readBootstrap, createSubject, deleteSubject, addRecord, saveHospital } from '../lib/db.mjs'

test('SQLite 演示播种（林小苗/张小树）、建档、新增 PGHD 记录与删档闭环', () => {
  const db = openStore(':memory:')
  try {
    const seeded = seedDemoData(db)
    assert.equal(seeded.skipped, false)
    assert.equal(seeded.profiles, 2)

    const boot = readBootstrap(db)
    assert.equal(boot.METRIC_GROUPS.length, 9)
    assert.ok(boot.METRIC_DEFS.length >= 22)
    assert.equal(boot.profiles[0].id, 'profile-a')
    assert.equal(boot.profiles[0].name, '林小苗')
    assert.equal(boot.profiles[1].name, '张小树')
    assert.ok(boot.profiles[0].pghdRecord.geneSymbolText.includes('GH1'))
    assert.ok(boot.profiles[1].pghdRecord.geneSymbolText.includes('PROP1'))

    const created = createSubject(db, { name: '陈小芽', ageYears: 5, tag: '5岁 · GH1 变异 · 妈妈代记', geneSymbolText: 'GH1', variantVerbatimText: 'c.291+1G>A' })
    assert.equal(created.ok, true)

    const r1 = addRecord(db, { kind: 'lab', profileKey: created.profileKey, payload: { metricKey: 'IGF1_SDS', value: 0.75, unit: 'SD' } })
    assert.equal(r1.ok, true)
    const r2 = addRecord(db, { kind: 'treatment', profileKey: created.profileKey, payload: { courseKind: 'daily_rhgh_aqueous', title: '重组人生长激素注射液', startDate: '2026-11-20' } })
    assert.equal(r2.ok, true)
    const r3 = addRecord(db, { kind: 'gh_provocation', profileKey: created.profileKey, payload: { drug1Name: '精氨酸激发', drug1PeakGhUgL: 2.8, drug2Name: '可乐定激发', drug2PeakGhUgL: 3.4 } })
    assert.equal(r3.ok, true)
    const r4 = saveHospital(db, { profileKey: created.profileKey, name: '国家儿童医学中心', dept: '儿科内分泌科' })
    assert.equal(r4.ok, true)

    const del = deleteSubject(db, created.profileKey)
    assert.equal(del.ok, true)
  } finally {
    closeStore(db)
  }
})
