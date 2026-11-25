import test from 'node:test'
import assert from 'node:assert/strict'
import { PANEL, AGENT_PANE, assertPanelConfig } from '../lib/layout.js'
import { PLUGIN_ID, API_PREFIX, HOME_DIR, DB_FILE } from '../lib/identity.js'
import { version, displayVersion } from '../lib/version.js'

test('version & layout & identity 契约', () => {
  assert.equal(assertPanelConfig(PANEL), true)
  assert.equal(PANEL.businessWidth + AGENT_PANE.default, 1)
  assert.equal(PLUGIN_ID, 'mld-main')
  assert.equal(API_PREFIX, 'mld')
  assert.equal(HOME_DIR, 'mld')
  assert.equal(DB_FILE, 'mld_workbench.sqlite')
  assert.match(version, /^\d+\.\d+\.\d+/)
  assert.ok(displayVersion.includes(version))
})
