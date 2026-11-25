import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'

const code = readFileSync(new URL('../public/trial-match.js', import.meta.url), 'utf8')
const box = { window: {} }
box.globalThis = box.window
runInNewContext(code, box)
const M = box.window.MldTrialMatch

test('trial-match: MLD 基因治疗匹配与健康人群/预防性疫苗硬性排除 pct=0', () => {
  const mldTrial = {
    nctId: 'NCT07046338',
    title: 'Lentiviral Hematopoietic Stem Cell Gene Therapy for MLD',
    conditions: ['Metachromatic Leukodystrophy (MLD)'],
    interventions: ['Lentiviral TYF-ARSA'],
    rawStudyType: 'INTERVENTIONAL',
    overallStatus: 'NOT_YET_RECRUITING',
    hasChinaSite: true,
    healthyVolunteers: false,
    isMldSpecific: true,
  }
  const items = M.items(mldTrial, { type: 'interventional', region: 'china', subtype: 'mld_gene_therapy' })
  const sc = M.score(items)
  assert.equal(sc.pct, 100)
  assert.equal(sc.tier, '字段都对得上')

  const healthyTrial = {
    nctId: 'NCT99999999',
    title: 'Phase 1 Healthy Volunteers Prophylactic Vaccine Immunogenicity Study for MLD',
    conditions: ['Metachromatic Leukodystrophy'],
    rawStudyType: 'INTERVENTIONAL',
    healthyVolunteers: true,
    isMldSpecific: true,
  }
  const hSc = M.score(M.items(healthyTrial, { type: 'interventional' }))
  assert.equal(hSc.pct, 0)
  assert.equal(hSc.tier, '硬性条件不满足')

  const unrelated = {
    nctId: 'NCT88888888',
    title: 'Hypertension Blood Pressure Study',
    conditions: ['Essential Hypertension'],
    rawStudyType: 'INTERVENTIONAL',
    healthyVolunteers: false,
    isMldSpecific: false,
  }
  const uSc = M.score(M.items(unrelated, { type: 'interventional' }))
  assert.equal(uSc.pct, 0)
  assert.equal(uSc.tier, '硬性条件不满足')
})
