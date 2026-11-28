/* 小苗宝 PghdPal · 原发性生长激素缺乏症（Primary Growth Hormone Deficiency，PGHD · 罕见病 R3 #64）家长代记工作台前端核心
 * 严格遵守：
 *  1. 仅使用 style.css / primer.css / page-view.css 已定义类（未定义 CSS 类 = 0）；
 *  2. 9 大随访指标分组（24 项指标）+ 3D 翻转卡 + 5 刻度一图秀（padR=168 右侧非重叠末端标签 + 3 泳道 + 离散散点 chartMode:'dots' 不连线）；
 *  3. 家长代记追赶生长面（身高 SDS / 年化生长速率 GV / 注射部位轮换与漏针）与内分泌安全面（IGF-1 SDS 安全靶窗 / 左手腕骨龄 BA-CA / 甲状腺与皮质醇多轴）两列并置，零因果推断、零调量建议；
 *  4. 顶部与底部 add-treatment 按钮 + <dialog> 落库 SQLite；
 *  5. 临床试验走 window.TRIAL_MATCH；私密记录走三出口隔离。
 */
;(function () {
  'use strict'

  var APP_INFO = { version: '__VERSION_DISPLAY__', build: '__BUILD_DATE__' }
  var THEMES = ['healing-paper', 'clinical-sage', 'dawn-clarity', 'night-paper']

  var NAV_ITEMS = [
    { key: 'dashboard', label: '看板', sub: '生长追赶与安全靶窗并置', subs: [{ key: 'overview', label: '全景并置总览' }, { key: 'alerts', label: '多轴安全红旗与复诊提醒' }] },
    { key: 'metrics', label: '指标', sub: '9大分组与3D翻转卡', subs: [{ key: 'cards', label: '9组指标卡（点击翻转）' }, { key: 'table', label: '全部测量明细' }] },
    { key: 'timeline', label: '一图秀', sub: '多指标趋势与离散散点', subs: [{ key: 'chart', label: '多指标一图秀' }, { key: 'discrete', label: '离散分级轨（注射部位/骨龄/垂体轴）' }] },
    { key: 'treatment', label: '基因/激发与注射', sub: '双药激发与rhGH轮换', subs: [{ key: 'regimen_plan', label: 'rhGH/PEG-rhGH注射轮换与替代历程' }, { key: 'genetic_profile', label: 'GH1/PROP1基因与垂体MRI原话' }, { key: 'gh_provocation', label: '双药物GH激发试验（<10 μg/L基线）台账' }] },
    { key: 'care', label: '生长/骨龄与垂体轴', sub: 'GV/BA-CA与多轴安全', subs: [{ key: 'growth_anthropometry', label: '身高SDS与年化生长速率GV（卧位/站位拆组）' }, { key: 'bone_age_ortho', label: '左手腕骨龄（BA-CA）与骨骺滑脱SCFE筛查' }, { key: 'pituitary_axis', label: '甲状腺（FT4/TSH）/皮质醇/血糖多轴随访' }, { key: 'adverse_event', label: 'IGF-1靶窗与良性颅高压/关节痛安全记录' }] },
    { key: 'trials', label: '临床研究', sub: 'PGHD 精准粗筛', subs: [{ key: 'match', label: '临床研究粗筛对照' }, { key: 'saved', label: '已收藏待问' }] },
    { key: 'records', label: '资料与报告', sub: '激发/MRI/骨龄/解析', subs: [{ key: 'docs', label: '报告与原件' }, { key: 'meds', label: '照处方抄录药物' }, { key: 'hospitals', label: '就诊医院与MDT' }, { key: 'import', label: '本机文本抽取' }] },
    { key: 'visits', label: '复诊与私密', sub: '家长问题清单与私密区', subs: [{ key: 'prep', label: '复诊准备与问题清单' }, { key: 'feelings', label: '家长私密感受（三出口隔离）' }] }
  ]

  var state = {
    profileId: 'profile-a',
    page: 'dashboard',
    sub: {
      dashboard: 'overview',
      metrics: 'cards',
      timeline: 'chart',
      treatment: 'regimen_plan',
      care: 'growth_anthropometry',
      trials: 'match',
      records: 'docs',
      visits: 'prep'
    },
    sel: ['HEIGHT_SDS', 'GROWTH_VELOCITY_CM_YR', 'IGF1_SDS', 'INJECTION_SITE_LIPOATROPHY_GRADE'],
    range: 'all',
    showEpisodes: true,
    pinnedPoint: null,
    flipped: {},
    themeIdx: 0,
    largeFont: false,
    trialPrefs: { type: 'all', region: 'all', subtype: 'all', keyword: '' },
    trialRecords: null,
    trialSnapshotTotal: 6,
    lastImportCandidates: []
  }

  function $(sel, root) { return (root || document).querySelector(sel) }
  function $$(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)) }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;')
  }

  function data() { return window.DEMO_DATA || { TODAY: '2026-11-28', METRIC_DEFS: [], METRIC_GROUPS: [], TRIAL_SAMPLES: [], profiles: [] } }

  function currentProfile() {
    var ps = data().profiles || []
    for (var i = 0; i < ps.length; i++) if (ps[i].id === state.profileId) return ps[i]
    return ps[0] || { id: 'empty', name: '未建档', labs: [], treatments: [] }
  }

  function metricDefs() { return data().METRIC_DEFS || [] }
  function metricGroups() { return data().METRIC_GROUPS || [] }
  function defOf(key) {
    var ds = metricDefs()
    for (var i = 0; i < ds.length; i++) if (ds[i].key === key) return ds[i]
    return null
  }

  function filterPublicRecords(rows) {
    return (Array.isArray(rows) ? rows : []).filter(function (r) { return r && !r.private && !r.is_private })
  }

  function countPrivateRecords(prof) {
    if (!prof) return 0
    var buckets = [prof.feelings, prof.labs, prof.ghProvocationTests, prof.growthAnthropometryLogs, prof.boneAgeOrthoScreens, prof.pituitaryAxisScreens, prof.adverseEventLogs, prof.visitPrep, prof.reports, prof.docs, prof.meds]
    var n = 0
    for (var i = 0; i < buckets.length; i++) {
      var arr = buckets[i] || []
      for (var j = 0; j < arr.length; j++) if (arr[j] && (arr[j].private || arr[j].is_private)) n++
    }
    return n
  }

  function dayDiff(fromIso, toIso) {
    if (!fromIso || !toIso) return null
    var a = Date.parse(fromIso + 'T00:00:00'), b = Date.parse(toIso + 'T00:00:00')
    if (!isFinite(a) || !isFinite(b)) return null
    return Math.round((b - a) / 86400000)
  }

  function fmtNum(v, dec) {
    if (v == null || !isFinite(Number(v))) return '—'
    var n = Number(v)
    return dec != null ? n.toFixed(dec) : String(n)
  }

  function isDiscrete(def) {
    return Boolean(def && (def.discrete || def.chartMode === 'dots' || def.chartMode === 'discrete_node'))
  }

  function shortTitleOf(def) {
    if (!def) return ''
    return def.shortTitle || def.title
  }

  function rangeCutoff(rangeKey) {
    var today = data().TODAY || '2026-11-28'
    var ms = Date.parse(today + 'T00:00:00')
    if (rangeKey === '3m') return ms - 92 * 86400000
    if (rangeKey === '6m') return ms - 183 * 86400000
    if (rangeKey === '1y') return ms - 366 * 86400000
    return 0
  }

  function labsFor(prof, key, rangeKey) {
    var cut = rangeCutoff(rangeKey || 'all')
    return filterPublicRecords(prof.labs).filter(function (l) {
      if (l.metricKey !== key || l.value == null || !isFinite(Number(l.value))) return false
      if (!cut || !l.date) return true
      return Date.parse(l.date + 'T00:00:00') >= cut
    }).sort(function (a, b) { return String(a.date || '').localeCompare(String(b.date || '')) })
  }

  function smoothPath(pts) {
    if (!pts.length) return ''
    if (pts.length === 1) return 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    var d = 'M' + pts[0].x.toFixed(1) + ',' + pts[0].y.toFixed(1)
    for (var i = 1; i < pts.length; i++) {
      var prev = pts[i - 1], cur = pts[i]
      var mx = ((prev.x + cur.x) / 2).toFixed(1)
      d += ' C' + mx + ',' + prev.y.toFixed(1) + ' ' + mx + ',' + cur.y.toFixed(1) + ' ' + cur.x.toFixed(1) + ',' + cur.y.toFixed(1)
    }
    return d
  }

  function swimColor(kind) {
    var map = {
      daily_rhgh_aqueous: '#2b6e46',
      weekly_peg_rhgh: '#1e5a8a',
      levothyroxine_replacement: '#6b4c9a',
      hydrocortisone_stress: '#c05621',
      nutritional_calcium_vitd: '#0f766e'
    }
    return map[kind] || '#4a6078'
  }

  function courseKindLabel(kind) {
    var map = {
      daily_rhgh_aqueous: '每日睡前短效重组人生长激素（rhGH 水剂/粉针）',
      weekly_peg_rhgh: '每周固定日长效聚乙二醇生长激素（PEG-rhGH）',
      levothyroxine_replacement: '左甲状腺素钠片（中枢性甲减晨起空腹替代）',
      hydrocortisone_stress: '氢化可的松片（肾上腺皮质轴发热/手术应激备用）',
      nutritional_calcium_vitd: '维生素 D3 + 膳食钙与运动睡眠促进方案',
      other: '其他内分泌随访干预记录'
    }
    return map[kind] || kind || '随访干预记录'
  }

  function showToast(msg) {
    var el = $('#toast')
    if (!el) return
    el.textContent = msg
    el.classList.add('show')
    clearTimeout(showToast._t)
    showToast._t = setTimeout(function () { el.classList.remove('show') }, 2600)
  }

  function postDraftToAgent(prompt) {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'pghd:agent-draft', prompt: prompt }, window.location.origin)
      showToast('已将脱敏复诊草稿发送到右侧 AI 会话（只填不自动发送）')
      return
    }
    var pane = $('#agent-pane'), inp = $('#agent-input')
    if (pane) pane.classList.remove('collapsed')
    if (inp) { inp.value = prompt; inp.focus() }
    showToast('脱敏草稿已填入 AI 演示坞输入框（不含私密记录）')
  }

  function buildVisitDraft(prof) {
    var gp = prof.pghdRecord || {}
    var lines = [
      '【小苗宝 PghdPal · 原发性生长激素缺乏症（PGHD）家长代记复诊客观摘要（已排除全部私密记录）】',
      '患儿：' + prof.name + (prof.ageYears != null ? '（' + prof.ageYears + '岁）' : ''),
      '档案标签：' + (prof.tag || '—'),
      'GH1/PROP1 基因报告原话：' + (gp.geneSymbolText || '未登记') + '；' + (gp.variantVerbatimText || ''),
      '垂体增强 MRI 记录原话：' + (gp.pituitaryMriText || '未登记'),
      '最新核心随访指标（生长追赶面与内分泌安全面并列）：'
    ]
    var keys = ['HEIGHT_CM', 'WEIGHT_KG', 'HEIGHT_SDS', 'GROWTH_VELOCITY_CM_YR', 'IGF1_NG_ML', 'IGF1_SDS', 'IGFBP3_UG_ML', 'GH_PEAK_DRUG1', 'GH_PEAK_DRUG2', 'RHGH_ADHERENCE_PCT', 'MISSED_DOSE_DAYS', 'INJECTION_SITE_LIPOATROPHY_GRADE', 'BONE_AGE_YEARS', 'BA_MINUS_CA_YEARS', 'BONE_AGE_MATURATION_GRADE', 'FT4_PMOL_L', 'TSH_MIU_L', 'MORNING_CORTISOL_NMOL_L', 'PITUITARY_AXIS_SCREEN_GRADE', 'FASTING_GLUCOSE_MMOL_L', 'HBA1C_PCT']
    for (var i = 0; i < keys.length; i++) {
      var d = defOf(keys[i])
      var rows = labsFor(prof, keys[i], 'all')
      var last = rows[rows.length - 1]
      if (d && last) lines.push('- ' + shortTitleOf(d) + '：' + fmtNum(last.value, d.decimals) + ' ' + d.unit + '（' + last.date + '）')
    }
    var openQ = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
    if (openQ.length) {
      lines.push('家长待问儿科内分泌/罕见病多学科门诊医生问题：')
      openQ.forEach(function (q, idx) { lines.push((idx + 1) + '. ' + q.content) })
    }
    lines.push('请帮我整理为简洁、有条理的儿科内分泌门诊复诊沟通用语（只并列事实，不预测最终成年身高、不给 rhGH 加减量或漏针补打建议）。')
    return lines.join('\n')
  }

  function badgeForMetric(def, latest) {
    if (!latest) return '<span class="tag">暂无记录</span>'
    var v = Number(latest.value)
    if (def.key === 'HEIGHT_CM') return '<span class="tag">' + fmtNum(v, 1) + ' cm</span>'
    if (def.key === 'WEIGHT_KG') return '<span class="tag">' + fmtNum(v, 2) + ' kg</span>'
    if (def.key === 'HEIGHT_SDS') return v >= -2.0 ? '<span class="tag ok">' + fmtNum(v, 2) + ' SD · 正常区间</span>' : '<span class="tag">' + fmtNum(v, 2) + ' SD · 追赶中</span>'
    if (def.key === 'GROWTH_VELOCITY_CM_YR') return v >= 7.0 ? '<span class="tag ok">GV ' + fmtNum(v, 1) + ' cm/yr</span>' : '<span class="tag">GV ' + fmtNum(v, 1) + ' cm/yr</span>'
    if (def.key === 'IGF1_SDS') return (v >= 0 && v <= 2.0) ? '<span class="tag ok">' + (v >= 0 ? '+' : '') + fmtNum(v, 2) + ' SD · 靶窗内</span>' : (v > 2.0 ? '<span class="tag">' + '+' + fmtNum(v, 2) + ' SD · 超+2.0待复核</span>' : '<span class="tag">' + fmtNum(v, 2) + ' SD</span>')
    if (def.key === 'GH_PEAK_DRUG1' || def.key === 'GH_PEAK_DRUG2') return '<span class="tag">峰值 ' + fmtNum(v, 2) + ' μg/L</span>'
    if (def.key === 'RHGH_ADHERENCE_PCT') return v >= 95 ? '<span class="tag ok">' + fmtNum(v, 0) + '% 照处方打卡</span>' : '<span class="tag">' + fmtNum(v, 0) + '% 已记录</span>'
    if (def.key === 'MISSED_DOSE_DAYS') return v <= 1 ? '<span class="tag ok">' + fmtNum(v, 0) + ' 天/月</span>' : '<span class="tag">' + fmtNum(v, 0) + ' 天/月</span>'
    if (def.key === 'INJECTION_SITE_LIPOATROPHY_GRADE') return v === 0 ? '<span class="tag ok">0 级 · 皮肤完好轮换规范</span>' : '<span class="tag">' + v + ' 级 · 避开硬结区</span>'
    if (def.key === 'BONE_AGE_MATURATION_GRADE') return v <= 1 ? '<span class="tag ok">' + v + ' 级 · 骨龄温和追赶</span>' : '<span class="tag">' + v + ' 级 · 关注关节/SCFE</span>'
    if (def.key === 'PITUITARY_AXIS_SCREEN_GRADE') return v === 0 ? '<span class="tag ok">0 级 · 其余垂体轴正常</span>' : '<span class="tag">' + v + ' 级 · 多轴替代随访中</span>'
    if (def.key === 'BA_MINUS_CA_YEARS') return '<span class="tag">BA-CA ' + fmtNum(v, 1) + ' 年</span>'
    return '<span class="tag">已记录</span>'
  }

  function metricCardHtml(prof, def) {
    var rows = labsFor(prof, def.key, 'all')
    var latest = rows[rows.length - 1]
    var prev = rows.length > 1 ? rows[rows.length - 2] : null
    var flipped = Boolean(state.flipped[def.key])
    var valText = latest ? fmtNum(latest.value, def.decimals) : '—'
    var deltaText = '仅 1 条记录'
    if (latest && prev && isFinite(latest.value) && isFinite(prev.value)) {
      var diff = Number(latest.value) - Number(prev.value)
      if (def.changeMode === 'pct' && Number(prev.value) !== 0) {
        var pct = (diff / Math.abs(Number(prev.value))) * 100
        deltaText = (diff >= 0 ? '+' : '') + pct.toFixed(1) + '% 较前次'
      } else {
        deltaText = (diff >= 0 ? '+' : '') + fmtNum(diff, def.decimals) + ' ' + def.unit + ' 较前次'
      }
    } else if (!latest) {
      deltaText = '暂无记录'
    }

    var spark = ''
    if (rows.length >= 2 && !isDiscrete(def)) {
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = Math.min.apply(null, vals), maxV = Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r, i) {
        return { x: 8 + (i / (rows.length - 1)) * 164, y: 34 - ((Number(r.value) - minV) / span) * 26 }
      })
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true"><path d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.2" pathLength="1"/></svg>'
    } else if (rows.length >= 1) {
      var dots = rows.map(function (r, i) {
        var x = rows.length === 1 ? 90 : 14 + (i / (rows.length - 1)) * 152
        return '<circle cx="' + x.toFixed(1) + '" cy="20" r="4.5" fill="' + esc(def.color) + '"/>'
      }).join('')
      spark = '<svg class="spark" viewBox="0 0 180 40" aria-hidden="true">' + dots + '</svg>'
    }

    var histHtml = rows.slice(-4).reverse().map(function (r) {
      return '<li><span>' + esc(r.date) + '</span><b>' + fmtNum(r.value, def.decimals) + ' ' + esc(def.unit) + '</b></li>'
    }).join('') || '<li class="muted">暂无历史测量</li>'

    return '<div class="flip-card' + (flipped ? ' flipped' : '') + '" data-flip="' + esc(def.key) + '">' +
      '<div class="flip-inner">' +
        '<div class="flip-face flip-front">' +
          '<div class="fc-head"><span class="fc-title">' + esc(shortTitleOf(def)) + '</span>' + badgeForMetric(def, latest) + '</div>' +
          '<div class="fc-val"><strong style="color:' + esc(def.color) + '">' + esc(valText) + '</strong><span>' + esc(def.unit) + '</span></div>' +
          spark +
          '<div class="fc-foot"><span>' + esc(deltaText) + '</span><span class="fc-hint">点击翻转看明细 ↻</span></div>' +
        '</div>' +
        '<div class="flip-face flip-back">' +
          '<div class="fc-head"><strong>' + esc(def.title) + '</strong><span class="fc-hint">↻ 返回</span></div>' +
          '<p class="fc-ref">' + esc(def.refText || def.note || '') + '</p>' +
          '<ul class="fc-hist">' + histHtml + '</ul>' +
        '</div>' +
      '</div>' +
    '</div>'
  }

  function renderDashboard(prof, sub) {
    var today = data().TODAY || '2026-11-28'
    var days = dayDiff(prof.anchorDate, today)
    var privCount = countPrivateRecords(prof)
    var gp = prof.pghdRecord || {}
    var hCm = labsFor(prof, 'HEIGHT_CM', 'all').pop()
    var hSds = labsFor(prof, 'HEIGHT_SDS', 'all').pop()
    var gv = labsFor(prof, 'GROWTH_VELOCITY_CM_YR', 'all').pop()
    var igf1Sds = labsFor(prof, 'IGF1_SDS', 'all').pop()
    var baDiff = labsFor(prof, 'BA_MINUS_CA_YEARS', 'all').pop()
    var siteGrade = labsFor(prof, 'INJECTION_SITE_LIPOATROPHY_GRADE', 'all').pop()

    if (sub === 'alerts') {
      var openPrep = filterPublicRecords(prof.visitPrep).filter(function (v) { return !v.answeredOn })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>多垂体轴安全红旗、骨骺滑脱（SCFE）警示与复诊提醒（本台无任何综合严重度总评）</h2><p>如出现持续剧烈头痛伴喷射性呕吐/视物重影（警惕良性颅高压 IIH）、持续髋/膝痛跛行（警惕股骨头骨骺滑脱 SCFE）或高热呕吐嗜睡（警惕肾上腺危象），请立即停针并急诊就医</p></div>' +
        '<button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div>' +
        '<div class="grid-3">' +
          '<div class="stat-box"><span>追赶生长面（站位身高与GV）</span><strong>' + (hCm ? fmtNum(hCm.value, 1) + ' cm (' + (hSds ? fmtNum(hSds.value, 2) + ' SD' : '—') + ')' : '—') + ' · GV ' + (gv ? fmtNum(gv.value, 1) + ' cm/yr' : '—') + '</strong><small>区分卧位身长与站位身高可比组，不跨方式连线</small></div>' +
          '<div class="stat-box"><span>内分泌安全靶窗（IGF-1 SDS）</span><strong>IGF-1 SDS ' + (igf1Sds ? (igf1Sds.value >= 0 ? '+' : '') + fmtNum(igf1Sds.value, 2) + ' SD' : '—') + '</strong><small>指南安全靶窗 0 ~ +2.0 SD；超靶窗仅提示复诊由医生评估</small></div>' +
          '<div class="stat-box"><span>骨龄差值与注射部位轮换</span><strong>BA-CA ' + (baDiff ? fmtNum(baDiff.value, 1) + ' 年' : '—') + ' · 部位 ' + (siteGrade ? fmtNum(siteGrade.value, 0) + ' 级' : '—') + '</strong><small>' + esc(gp.subtypeLabel || gp.geneSymbolText || '基因与垂体MRI已登记') + '</small></div>' +
        '</div>' +
        '<h3 class="sub-h3">家长待问儿科内分泌/罕见病多学科门诊清单（' + openPrep.length + ' 条）</h3>' +
        '<ul class="list">' + (openPrep.map(function (q) {
          return '<li><div><strong>' + esc(q.content) + '</strong><small>关联记录：' + esc(q.sourceRef || '家长整理') + ' · ' + esc(q.addedOn || '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无待问条目</li>') + '</ul>' +
      '</section>'
    }

    var dashKeys = (Array.isArray(prof.dashKeys) && prof.dashKeys.length) ? prof.dashKeys : ['HEIGHT_SDS', 'GROWTH_VELOCITY_CM_YR', 'IGF1_SDS', 'INJECTION_SITE_LIPOATROPHY_GRADE']
    var quickCards = dashKeys.map(function (k) {
      var d = defOf(k)
      return d ? metricCardHtml(prof, d) : ''
    }).join('')

    return '<section class="card hero-card">' +
      '<div class="hero-top">' +
        '<div>' +
          '<div class="hero-kicker">罕见病 R3 #64 原发性生长激素缺乏症（Primary Growth Hormone Deficiency，PGHD）· 家长代记本机优先工作台</div>' +
          '<h2 class="hero-title">' + esc(prof.name) + '</h2>' +
          '<p class="hero-sub">' + esc(prof.headline || prof.tag || '') + '</p>' +
        '</div>' +
        '<div class="hero-badges">' +
          '<span class="pill-info">' + esc(prof.anchorLabel || '确诊随访起点') + '：' + (days != null ? '第 ' + days + ' 天' : '—') + '</span>' +
          '<span class="pill-info">已隔离家长私密记录：' + privCount + ' 条</span>' +
        '</div>' +
      '</div>' +
      '<div class="grid-3">' +
        '<div class="stat-box"><span>追赶生长面（身高SDS与年化GV）</span><strong>' + (hCm ? fmtNum(hCm.value, 1) + ' cm (' + (hSds ? fmtNum(hSds.value, 2) + ' SD' : '—') + ')' : '—') + ' · GV ' + (gv ? fmtNum(gv.value, 1) + ' cm/yr' : '—') + '</strong><small>最近测量：' + (hCm ? esc(hCm.date) : '—') + ' · 固定晨起靠墙站位测量</small></div>' +
        '<div class="stat-box"><span>安全靶窗面（IGF-1 SDS与骨龄差值）</span><strong>IGF-1 SDS ' + (igf1Sds ? (igf1Sds.value >= 0 ? '+' : '') + fmtNum(igf1Sds.value, 2) + ' SD' : '—') + ' · BA-CA ' + (baDiff ? fmtNum(baDiff.value, 1) + ' 年' : '—') + '</strong><small>最近化验：' + (igf1Sds ? esc(igf1Sds.date) : '—') + ' · 安全靶窗 0 ~ +2.0 SD</small></div>' +
        '<div class="stat-box"><span>基因/垂体MRI与多轴协同状态</span><strong>' + esc(gp.geneSymbolText || 'GH1 / PROP1') + '</strong><small>双药激发 &lt;10 μg/L 基线 · 骨龄 / 甲状腺 / 皮质醇 / 血糖独立轨道</small></div>' +
      '</div>' +
      (prof.actionPlan ? '<div class="callout-plan"><strong>儿科内分泌门诊随访与注射护理计划（病历原话照录 · 剧烈头痛呕吐/视物重影或髋膝疼痛跛行请立即停针就医）</strong><p>' + esc(prof.actionPlan) + '</p></div>' : '') +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>核心随访状态卡（点击 3D 翻转看历史与说明）</h2><p>共覆盖 9 大 PGHD 家长代记随访分组（24 项指标）；进入「指标」页可查看全部 9 组</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="go-page" data-to="metrics">查看全部 9 组指标</button><button type="button" class="btn-primary" data-action="add-lab">＋ 登记化验/身高值</button></div></div>' +
      '<div class="flip-grid">' + quickCards + '</div>' +
    '</section>' +
    '<section class="card">' +
      '<div class="card-head"><div><h2>家长常用入口</h2><p>记录每日 rhGH / 每周 PEG-rhGH 注射轮换与漏针、查看多指标一图秀、核对骨龄与多垂体轴或整理复诊清单</p></div></div>' +
      '<div class="action-grid">' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="timeline"><strong>打开多指标一图秀</strong><span>5 刻度趋势曲线 + rhGH/PEG-rhGH/多轴替代泳道 + 注射部位/骨龄/垂体轴离散散点</span></button>' +
        '<button type="button" class="action-tile" data-action="add-treatment"><strong>＋ 记录 rhGH/PEG-rhGH 与多轴替代</strong><span>每日短效水剂、每周长效 PEG-rhGH、左甲状腺素钠、部位轮换与漏针记录</span></button>' +
        '<button type="button" class="action-tile" data-action="go-page" data-to="care"><strong>进入身高GV、骨龄BA-CA与垂体多轴</strong><span>卧位身长/站位身高拆组、左手腕骨龄、FT4/TSH/晨皮质醇与空腹血糖</span></button>' +
        '<button type="button" class="action-tile" data-action="draft-visit"><strong>生成儿科内分泌复诊沟通草稿</strong><span>脱敏客观记录一键填入 AI 面板，家长私密感受严格不进入上下文</span></button>' +
      '</div>' +
    '</section>'
  }

  function renderMetrics(prof, sub) {
    var defs = metricDefs()
    var groups = metricGroups()
    if (sub === 'table') {
      var rows = filterPublicRecords(prof.labs).slice().sort(function (a, b) { return String(b.date || '').localeCompare(String(a.date || '')) })
      return '<section class="card">' +
        '<div class="card-head"><div><h2>全部公开测量与家长观察明细（' + rows.length + ' 条）</h2><p>按日期倒序展示，可核对检测机构、测量方式（卧位身长/站位身高）、采血时点与方法学</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-lab">＋ 登记新测量</button></div>' +
        '<div class="table-wrap"><table class="data-table"><thead><tr><th>日期</th><th>指标</th><th>数值</th><th>随访阶段</th><th>方法/来源</th><th>备注</th></tr></thead><tbody>' +
        (rows.map(function (r) {
          var d = defOf(r.metricKey)
          return '<tr><td>' + esc(r.date || '—') + '</td><td><strong>' + esc(d ? shortTitleOf(d) : r.metricKey) + '</strong></td><td>' + fmtNum(r.value, d ? d.decimals : 1) + ' ' + esc(r.unit || (d ? d.unit : '')) + '</td><td>' + esc(r.carePhase || '—') + '</td><td>' + esc((r.method || '') + (r.org ? ' · ' + r.org : '')) + '</td><td>' + esc(r.note || '—') + '</td></tr>'
        }).join('') || '<tr><td colspan="6" class="muted">暂无测量记录</td></tr>') +
        '</tbody></table></div>' +
      '</section>'
    }

    var groupBlocks = groups.map(function (g) {
      var gDefs = defs.filter(function (d) { return d.category === g.key })
      if (!gDefs.length) return ''
      return '<section class="card">' +
        '<div class="card-head"><div><h2>' + esc(g.title) + '</h2><p>点击卡片任意位置 3D 翻转查看指标说明与近 4 次历史记录</p></div>' +
        '<button type="button" class="btn-ghost" data-action="add-lab" data-cat="' + esc(g.key) + '">＋ 登记本组指标</button></div>' +
        '<div class="flip-grid">' + gDefs.map(function (d) { return metricCardHtml(prof, d) }).join('') + '</div>' +
      '</section>'
    }).join('')

    return groupBlocks || '<section class="card"><p class="muted">未加载指标分组定义</p></section>'
  }

  function renderTimeline(prof, sub) {
    var defs = metricDefs()
    if (sub === 'discrete') {
      var discDefs = defs.filter(isDiscrete)
      return discDefs.map(function (d) {
        var rows = labsFor(prof, d.key, 'all')
        return '<section class="card">' +
          '<div class="card-head"><div><h2>' + esc(d.title) + '（离散散点轨 · 不连续插值）</h2><p>' + esc(d.refText || d.note || '') + '</p></div></div>' +
          '<ul class="list">' + (rows.map(function (r) {
            return '<li><div><strong>' + esc(r.date) + ' · ' + fmtNum(r.value, 0) + ' ' + esc(d.unit) + '</strong> ' + badgeForMetric(d, r) + '<small>' + esc(r.carePhase || '') + (r.note ? ' · ' + r.note : '') + (r.org ? ' · ' + r.org : '') + '</small></div></li>'
          }).join('') || '<li class="muted">暂无该离散分级记录</li>') + '</ul>' +
        '</section>'
      }).join('')
    }

    var series = state.sel.map(function (k) {
      var d = defOf(k)
      return d ? { def: d, rows: labsFor(prof, k, state.range) } : null
    }).filter(Boolean)

    var allDates = []
    series.forEach(function (s) { s.rows.forEach(function (r) { if (r.date && allDates.indexOf(r.date) < 0) allDates.push(r.date) }) })
    if (state.showEpisodes) {
      ;(prof.treatments || []).forEach(function (t) {
        if (t.startDate && allDates.indexOf(t.startDate) < 0) allDates.push(t.startDate)
        if (t.endDate && allDates.indexOf(t.endDate) < 0) allDates.push(t.endDate)
      })
    }
    allDates.sort()
    if (!allDates.length) allDates = [data().TODAY || '2026-11-28']

    var tMin = Date.parse(allDates[0] + 'T00:00:00')
    var tMax = Date.parse(allDates[allDates.length - 1] + 'T00:00:00')
    var tSpan = Math.max(86400000, tMax - tMin)
    var W = 840, H = 336
    var padL = 46, padR = 168, padT = 74, padB = 34
    var plotW = W - padL - padR
    var plotH = H - padT - padB

    function xOf(iso) {
      var t = Date.parse(iso + 'T00:00:00')
      if (!isFinite(t)) return padL
      return padL + ((t - tMin) / tSpan) * plotW
    }

    var swimHtml = ''
    if (state.showEpisodes) {
      var trs = prof.treatments || []
      swimHtml = '<g class="swimlanes">' + trs.map(function (t, idx) {
        var x1 = xOf(t.startDate)
        var x2 = t.endDate ? xOf(t.endDate) : (padL + plotW)
        var y = 14 + (idx % 3) * 18
        var color = swimColor(t.courseKind)
        if (Math.abs(x2 - x1) < 6) {
          return '<polygon points="' + x1.toFixed(1) + ',' + (y - 5) + ' ' + (x1 + 5).toFixed(1) + ',' + y + ' ' + x1.toFixed(1) + ',' + (y + 5) + ' ' + (x1 - 5).toFixed(1) + ',' + y + '" fill="' + color + '"/>' +
            '<line x1="' + x1.toFixed(1) + '" y1="' + padT + '" x2="' + x1.toFixed(1) + '" y2="' + (H - padB) + '" stroke="' + color + '" stroke-dasharray="3,3" opacity="0.35"/>' +
            '<text x="' + (x1 + 8).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
        }
        return '<rect x="' + x1.toFixed(1) + '" y="' + (y - 6) + '" width="' + Math.max(10, x2 - x1).toFixed(1) + '" height="12" rx="6" fill="' + color + '" opacity="0.20" stroke="' + color + '"/>' +
          '<text x="' + (x1 + 6).toFixed(1) + '" y="' + (y + 4) + '" font-size="10.5" fill="' + color + '">' + esc(t.title) + '</text>'
      }).join('') + '</g>'
    }

    var gridHtml = [0, 0.25, 0.5, 0.75, 1].map(function (frac) {
      var y = padT + (1 - frac) * plotH
      return '<line x1="' + padL + '" y1="' + y.toFixed(1) + '" x2="' + (W - padR) + '" y2="' + y.toFixed(1) + '" stroke="#d0e0e7" stroke-dasharray="2,3"/>'
    }).join('')

    var endCandidates = []
    var curvesBody = series.map(function (s) {
      var def = s.def, rows = s.rows
      if (!rows.length) return ''
      var disc = isDiscrete(def)
      var vals = rows.map(function (r) { return Number(r.value) })
      var minV = disc ? 0 : Math.min.apply(null, vals)
      var maxV = disc ? 3 : Math.max.apply(null, vals)
      var span = (maxV - minV) || 1
      var pts = rows.map(function (r) {
        var norm = (Number(r.value) - minV) / span
        return { x: xOf(r.date), y: padT + (1 - norm) * plotH, row: r }
      })
      var pathEl = ''
      if (!disc && pts.length >= 2) {
        pathEl = '<path class="curve-path" data-metric="' + esc(def.key) + '" d="' + smoothPath(pts) + '" fill="none" stroke="' + esc(def.color) + '" stroke-width="2.5" pathLength="1"/>'
      }
      var dotsEl = pts.map(function (pt, idx) {
        var r = disc ? 6 : 4.5
        return '<circle class="chart-dot" cx="' + pt.x.toFixed(1) + '" cy="' + pt.y.toFixed(1) + '" r="' + r + '" fill="' + esc(def.color) + '" stroke="#fff" stroke-width="1.5" data-pin-metric="' + esc(def.key) + '" data-pin-idx="' + idx + '"><title>' + esc(shortTitleOf(def) + ' ' + pt.row.date + ': ' + fmtNum(pt.row.value, def.decimals) + ' ' + def.unit) + '</title></circle>'
      }).join('')
      var lastPt = pts[pts.length - 1]
      if (lastPt) {
        endCandidates.push({
          x: W - padR + 8,
          y: Math.max(padT + 10, Math.min(H - padB - 6, lastPt.y)),
          color: def.color,
          text: shortTitleOf(def) + ' ' + fmtNum(lastPt.row.value, def.decimals) + def.unit
        })
      }
      return '<g data-series="' + esc(def.key) + '">' + pathEl + dotsEl + '</g>'
    }).join('')

    /* 右侧末端标签防重叠算法（最小间距 16px，padR=168 完整不裁切） */
    endCandidates.sort(function (a, b) { return a.y - b.y })
    for (var ei = 1; ei < endCandidates.length; ei++) {
      if (endCandidates[ei].y - endCandidates[ei - 1].y < 16) endCandidates[ei].y = endCandidates[ei - 1].y + 16
    }
    var maxEndY = H - padB - 4
    if (endCandidates.length && endCandidates[endCandidates.length - 1].y > maxEndY) {
      endCandidates[endCandidates.length - 1].y = maxEndY
      for (var ej = endCandidates.length - 2; ej >= 0; ej--) {
        if (endCandidates[ej + 1].y - endCandidates[ej].y < 16) endCandidates[ej].y = endCandidates[ej + 1].y - 16
      }
    }
    var endLabelsHtml = endCandidates.map(function (c) {
      return '<text x="' + c.x.toFixed(1) + '" y="' + c.y.toFixed(1) + '" font-size="10.5" font-weight="600" fill="' + esc(c.color) + '">' + esc(c.text) + '</text>'
    }).join('')

    /* 5 刻度 X 轴 */
    var tickFracs = [0, 0.25, 0.5, 0.75, 1]
    var axisHtml = tickFracs.map(function (f, i) {
      var ts = new Date(tMin + f * tSpan)
      var lbl = ts.getFullYear() + '.' + String(ts.getMonth() + 1).padStart(2, '0')
      var x = padL + f * plotW
      var anchor = i === 0 ? 'start' : (i === tickFracs.length - 1 ? 'end' : 'middle')
      return '<text x="' + x.toFixed(1) + '" y="' + (H - 10) + '" font-size="10.5" fill="#4e6975" text-anchor="' + anchor + '">' + esc(lbl) + '</text>'
    }).join('')

    var legendHtml = '<div class="chart-legend">' + series.map(function (s) {
      var d = s.def, rs = s.rows
      if (!rs.length) return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + '</b><em>暂无记录</em></span>'
      var vs = rs.map(function (r) { return Number(r.value) })
      var last = rs[rs.length - 1]
      var lo = fmtNum(Math.min.apply(null, vs), d.decimals), hi = fmtNum(Math.max.apply(null, vs), d.decimals)
      return '<span><i style="background:' + esc(d.color) + '"></i><b>' + esc(shortTitleOf(d)) + ' ' + esc(fmtNum(last.value, d.decimals)) + ' ' + esc(d.unit) + '</b><em>全期 ' + esc(lo) + '–' + esc(hi) + '（' + rs.length + '点' + (isDiscrete(d) ? ' · 离散散点' : '') + '）</em></span>'
    }).join('') + '</div>'

    var swimLegendHtml = (state.showEpisodes && (prof.treatments || []).length)
      ? '<div class="swim-legend">' + (prof.treatments || []).map(function (t) {
          return '<span><i style="background:' + swimColor(t.courseKind) + '"></i>' + esc(t.title) + '（' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + '）</span>'
        }).join('') + '</div>' : ''

    var checks = defs.map(function (d) {
      var checked = state.sel.indexOf(d.key) >= 0
      return '<label class="chk-pill' + (checked ? ' on' : '') + '">' +
        '<input type="checkbox" data-pick-metric="' + esc(d.key) + '"' + (checked ? ' checked' : '') + '>' +
        '<span class="dot" style="background:' + esc(d.color) + '"></span>' +
        '<span>' + esc(shortTitleOf(d)) + (isDiscrete(d) ? '（离散）' : '') + '</span>' +
      '</label>'
    }).join('')

    var pinBox = state.pinnedPoint
      ? '<div class="pin-box"><strong>已固定点位：' + esc(state.pinnedPoint.title) + '</strong> · ' + esc(state.pinnedPoint.date) + ' · <b>' + esc(state.pinnedPoint.value) + ' ' + esc(state.pinnedPoint.unit) + '</b>（' + esc(state.pinnedPoint.org || '门诊/家长代记') + '）<button type="button" class="btn-mini" data-action="go-page" data-to="records">查看原件</button></div>'
      : ''

    return '<section class="card">' +
      '<div class="card-head"><div><h2>多指标追赶生长、IGF-1 安全靶窗与骨龄随访一图秀</h2><p>5 刻度时间轴 + 顶部 3 泳道 rhGH/PEG-rhGH 与多轴替代历程；注射部位分级、骨龄骨骺分级与垂体多轴分级严格以离散散点（dots）渲染不连折线</p></div>' +
      '<div class="toolbar">' +
        '<select id="chart-range" aria-label="时间窗">' +
          '<option value="all"' + (state.range === 'all' ? ' selected' : '') + '>全部时间</option>' +
          '<option value="1y"' + (state.range === '1y' ? ' selected' : '') + '>近 1 年</option>' +
          '<option value="6m"' + (state.range === '6m' ? ' selected' : '') + '>近 6 个月</option>' +
          '<option value="3m"' + (state.range === '3m' ? ' selected' : '') + '>近 3 个月</option>' +
        '</select>' +
        '<label class="chk-pill' + (state.showEpisodes ? ' on' : '') + '"><input type="checkbox" id="toggle-episodes"' + (state.showEpisodes ? ' checked' : '') + '><span>显示 rhGH/替代泳道</span></label>' +
      '</div></div>' +
      '<div class="metric-picker">' + checks + '</div>' +
      legendHtml +
      '<div class="chart-wrap"><svg class="chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="原发性生长激素缺乏症多指标一图秀">' +
        swimHtml + gridHtml + curvesBody + endLabelsHtml + axisHtml +
      '</svg></div>' +
      '<p class="chart-note">↑ 连续曲线按该指标全期范围独立归一化（0–100%），只呈现同一时间轴上同时发生了什么，不代表因果关系；离散分级仅绘制圆点</p>' +
      pinBox +
      swimLegendHtml +
    '</section>'
  }

  function renderTreatment(prof, sub) {
    var gp = prof.pghdRecord || {}
    if (sub === 'genetic_profile') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>GH1 / GHRHR / PROP1 / POU1F1 基因检测档案、垂体 MRI 与遗传靶身高原话照录</h2><p>只抄录基因报告与垂体 3.0T MRI 影像报告原文，本台不做致病性重分类、不预测最终成年身高</p></div></div>' +
        '<div class="kv-grid">' +
          '<div class="kv-item"><span>基因与临床表型分类</span><strong>' + esc(gp.geneSymbolText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>亲代验证与遗传来源</span><strong>' + esc(gp.inheritanceOriginText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>代记家长与家庭护理分工</span><strong>' + esc(gp.caregiverProxyText || '未登记') + '</strong></div>' +
          '<div class="kv-item"><span>检测机构与报告日期</span><strong>' + esc((gp.reportOrg || '—') + ' · ' + (gp.specimenDate || '—')) + '</strong></div>' +
          '<div class="kv-item"><span>报告编号备注</span><strong>' + esc(gp.reportRef || '已隐去') + '</strong></div>' +
          '<div class="kv-item"><span>基因与MRI档案摘要标签</span><strong>' + esc(gp.subtypeLabel || '—') + '</strong></div>' +
        '</div>' +
        '<h3 class="sub-h3">基因变异位点与外显子/剪接位点报告原文</h3><p class="para">' + esc(gp.variantVerbatimText || '暂无记录') + '</p>' +
        '<h3 class="sub-h3">垂体动态增强 MRI（垂体前叶高径 / 垂体柄 PSIS / 神经垂体位置）报告原话</h3><p class="para">' + esc(gp.pituitaryMriText || '暂无记录') + '</p>' +
        '<h3 class="sub-h3">父母身高与遗传靶身高（MPH）病历记录原话</h3><p class="para">' + esc(gp.midParentalHeightText || '暂无记录') + '</p>' +
      '</section>'
    }

    if (sub === 'gh_provocation') {
      var list = prof.ghProvocationTests || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>双药物 GH 激发试验基线台账（精氨酸 / 可乐定 / 左旋多巴 / 胰岛素低血糖 ITT 峰值 &lt;10 μg/L 基线）</h2><p>完整抄录两种不同作用机制药物激发试验采血时间点与最高 GH 峰值（&lt;10.0 μg/L 为诊断基线，&lt;5.0 μg/L 为完全性缺乏），本台不做在线确诊</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-gh-provocation">＋ 登记双药 GH 激发试验</button></div>' +
        '<ul class="list">' + (list.map(function (m) {
          return '<li><div><strong>' + esc(m.testedOn) + ' · ' + esc(m.timepointLabel) + ' ｜ 【药物 1】' + esc(m.drug1Name || '药物1') + ' 峰值 ' + fmtNum(m.drug1PeakGhUgL, 2) + ' μg/L (' + esc(m.drug1PeakMin || 60) + ' min) ｜ 【药物 2】' + esc(m.drug2Name || '药物2') + ' 峰值 ' + fmtNum(m.drug2PeakGhUgL, 2) + ' μg/L (' + esc(m.drug2PeakMin || 90) + ' min)' + (m.nadirGlucoseMmolL != null ? ' ｜ 最低血糖 ' + fmtNum(m.nadirGlucoseMmolL, 2) + ' mmol/L' : '') + '</strong>' +
            '<p class="item-body">' + esc(m.provocationNote || '') + '</p>' +
            '<small>记录来源：' + esc(m.recorderOrg || '家长代记') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无双药物 GH 激发试验记录</li>') + '</ul>' +
      '</section>'
    }

    var trs = prof.treatments || []
    return '<section class="card">' +
      '<div class="card-head"><div><h2>每日 rhGH / 每周 PEG-rhGH 皮下注射轮换、漏针与垂体多轴替代历程（同步展示于一图秀泳道）</h2><p>照处方抄录起始日期、注射依从率、近 30 天漏针天数与注射部位轮换/脂肪萎缩分级，本台不计算剂量、严禁漏针后次日双倍补打</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-treatment">＋ 记录 rhGH/PEG-rhGH 与多轴替代</button></div>' +
      '<ul class="list">' + (trs.map(function (t) {
        return '<li><div><strong><span class="dot" style="background:' + swimColor(t.courseKind) + ';display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px;"></span>' + esc(t.title) + '</strong> <span class="tag">' + esc(t.statusText || '在用中') + '</span>' +
          '<p class="item-body">' + esc(t.regimenText || '') + '</p>' +
          '<small>' + esc(t.startDate || '') + (t.endDate ? ' 至 ' + esc(t.endDate) : ' 至今') + ' · ' + esc(courseKindLabel(t.courseKind)) + (t.adherencePct != null ? ' · 依从率 ' + t.adherencePct + '%' : '') + (t.missedDoseDays != null ? ' · 漏针 ' + t.missedDoseDays + ' 天/月' : '') + (t.injectionSiteLipoatrophyGrade != null ? ' · 注射部位分级 ' + t.injectionSiteLipoatrophyGrade + ' 级' : '') + (t.siteRotationNote ? ' · ' + esc(t.siteRotationNote) : '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无 rhGH/PEG-rhGH 注射与替代记录</li>') + '</ul>' +
      '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="add-treatment">＋ 记录 rhGH/PEG-rhGH 与多轴替代</button></div>' +
    '</section>'
  }

  function renderCare(prof, sub) {
    if (sub === 'bone_age_ortho') {
      var bas = filterPublicRecords(prof.boneAgeOrthoScreens)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>左手腕正位 X 线骨龄（BA、BA-CA）与股骨头骨骺滑脱（SCFE）/脊柱侧弯筛查轨道</h2><p>每 6–12 个月复查左手腕正位骨龄片；快速追赶生长期若出现持续髋痛、膝痛或步态跛行，必须立即停针并拍双髋正蛙位 X 线排除股骨头骨骺滑脱（SCFE）</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-bone-age-ortho">＋ 登记骨龄与骨骺筛查</button></div>' +
        '<ul class="list">' + (bas.map(function (o) {
          return '<li><div><strong>' + esc(o.screenedOn) + ' · 骨龄 BA ' + fmtNum(o.boneAgeYears, 1) + ' 岁（生活年龄 CA ' + fmtNum(o.chronologicalAgeYears, 1) + ' 岁 · BA-CA ' + fmtNum(o.baMinusCaYears, 1) + ' 年）· 骨骺分级 ' + esc(o.boneAgeMaturationGrade != null ? o.boneAgeMaturationGrade + ' 级' : '—') + '</strong>' +
            '<p class="item-body">判读方法与骨科/关节原文：' + esc(o.evalMethod || '') + ' — ' + esc(o.hipKneeScfeNote || '—') + '</p>' +
            '<small>下次安排：' + esc(o.nextDueNote || '—') + (o.org ? ' · ' + esc(o.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无左手腕骨龄与骨骺随访记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'pituitary_axis') {
      var pas = filterPublicRecords(prof.pituitaryAxisScreens)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>下丘脑-垂体多轴协同随访：甲状腺轴（FT4/TSH）、肾上腺皮质轴（晨 8:00 皮质醇）与糖代谢（FPG/HbA1c）</h2><p>rhGH 治疗可加速外周 T4 向 T3 转化及 11β-HSD1 代谢，可能暴露隐匿性中枢性甲减或皮质醇不足；PROP1/PSIS 患儿需严密备好发热应激氢化可的松预案</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-pituitary-axis">＋ 登记垂体多轴与血糖随访</button></div>' +
        '<ul class="list">' + (pas.map(function (c) {
          return '<li><div><strong>' + esc(c.screenedOn) + ' · FT4 ' + fmtNum(c.ft4PmolL, 1) + ' pmol/L · TSH ' + fmtNum(c.tshMiuL, 2) + ' mIU/L · 晨皮质醇 ' + fmtNum(c.morningCortisolNmolL, 0) + ' nmol/L · 空腹血糖 ' + fmtNum(c.fastingGlucoseMmolL, 2) + ' mmol/L · HbA1c ' + fmtNum(c.hba1cPct, 1) + '% · 多轴分级 ' + esc(c.pituitaryAxisScreenGrade != null ? c.pituitaryAxisScreenGrade + ' 级' : '—') + '</strong>' +
            '<p class="item-body">多轴替代与内分泌原文：' + esc(c.axisReplacementNote || '—') + '</p>' +
            '<small>下次复查安排：' + esc(c.nextDueNote || '—') + (c.org ? ' · ' + esc(c.org) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无垂体多轴联合随访记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'adverse_event') {
      var aes = filterPublicRecords(prof.adverseEventLogs)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>血清 IGF-1 SDS 安全靶窗（0 ~ +2.0 SD）与良性颅高压（IIH）/关节痛/局部反应安全台账</h2><p>客观记录 IGF-1 SDS 超靶窗、注射部位硬结或生长痛事件及门诊医生处置原文，本台不自行下调或停用处方</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-adverse-event">＋ 登记安全观察事件</button></div>' +
        '<ul class="list">' + (aes.map(function (n) {
          return '<li><div><strong>' + esc(n.loggedOn) + ' · IGF-1 ' + fmtNum(n.igf1NgMl, 1) + ' ng/mL（IGF-1 SDS ' + (n.igf1Sds >= 0 ? '+' : '') + fmtNum(n.igf1Sds, 2) + ' SD）· IGFBP-3 ' + fmtNum(n.igfbp3UgMl, 2) + ' μg/mL ｜ 头痛呕吐IIH警示：' + (n.iihHeadacheFlag ? '有' : '无') + ' · 髋膝痛SCFE警示：' + (n.scfeHipPainFlag ? '有' : '无') + '</strong>' +
            '<p class="item-body">观察与门诊处置原文：' + esc(n.eventVerbatimNote || '—') + '</p>' +
            '<small>记录机构：' + esc(n.org || '家长代记') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无安全观察事件记录</li>') + '</ul>' +
      '</section>'
    }

    var gas = filterPublicRecords(prof.growthAnthropometryLogs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>身高 SDS、年化生长速率 GV (cm/year) 与并置 IGF-1 SDS（区分卧位身长与站位身高可比组）</h2><p>2 岁前卧位量床身长与 2 岁后固定晨起靠墙站位身高分开标注可比组，同步记录年龄性别校正 Height SDS、BMI SDS 与年化生长速率 GV</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-growth-anthropometry">＋ 登记身高体重与生长速率</button></div>' +
      '<ul class="list">' + (gas.map(function (e) {
        return '<li><div><strong>' + esc(e.measuredOn) + ' · 【' + esc(e.heightMode) + '】' + fmtNum(e.heightCm, 1) + ' cm（Height SDS ' + fmtNum(e.heightSds, 2) + ' SD）· 体重 ' + fmtNum(e.weightKg, 2) + ' kg（BMI SDS ' + fmtNum(e.bmiSds, 2) + ' SD）· 年生长速率 GV ' + fmtNum(e.growthVelocityCmYr, 1) + ' cm/year' + (e.igf1PairedSds != null ? ' ｜ 并置 IGF-1 SDS ' + (e.igf1PairedSds >= 0 ? '+' : '') + fmtNum(e.igf1PairedSds, 2) + ' SD' : '') + '</strong>' +
          '<p class="item-body">测量姿势与追赶记录：' + esc(e.measurementPostureNote || '—') + '</p>' +
          '<small>测量来源：' + esc(e.org || '家长代记') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无身高与生长速率记录</li>') + '</ul>' +
    '</section>'
  }

  function renderTrials(prof, sub) {
    if (sub === 'saved') {
      var saved = prof.savedTrials || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>已收藏待问临床研究（' + saved.length + ' 项）</h2><p>登记状态一律未核实，仅供家长在儿科内分泌复诊时与主诊医生讨论</p></div></div>' +
        '<ul class="list">' + (saved.map(function (s) {
          return '<li><div><strong>' + esc(s.nctId) + '</strong> <span class="tag ok">' + esc(s.tierLabel) + '</span><small>' + esc(s.statusNote || '登记状态，未核实') + ' · 命中 ' + esc(s.matchedCount) + '/' + esc(s.checkedCount) + '（待确认 ' + esc(s.unknownCount) + '）</small></div></li>'
        }).join('') || '<li class="muted">暂无已收藏研究</li>') + '</ul>' +
      '</section>'
    }

    var TM = window.TRIAL_MATCH || window.PghdTrialMatch
    var records = state.trialRecords || data().TRIAL_SAMPLES || []
    var kw = (state.trialPrefs.keyword || '').trim().toLowerCase()
    var filtered = records.filter(function (r) {
      if (!kw) return true
      return JSON.stringify(r).toLowerCase().includes(kw)
    })

    var cardsHtml = filtered.map(function (r) {
      var sc = TM ? TM.score(r, state.trialPrefs) : { pct: null, tier: '需补充信息', items: [], reason: '' }
      var scoreText = sc.pct == null ? '待补' : (sc.pct + '%')
      var tierCls = sc.pct >= 75 ? 'ok' : (sc.pct === 0 ? 'warn' : '')
      var evHtml = (sc.items || []).map(function (it) {
        return '<li><b>' + esc(it.state) + '</b> <span>' + esc(it.label) + '</span><small>' + esc(it.got) + '</small></li>'
      }).join('')
      return '<div class="trial-card">' +
        '<div class="tc-main">' +
          '<div class="tc-head"><h3>' + esc(r.title || r.fullTitle) + '</h3><span class="tag">' + esc(r.nctId) + '</span>' + (r.hasChinaSite ? '<span class="tag ok">含中国/港澳台中心</span>' : '') + '</div>' +
          '<p class="tc-meta">' + esc((r.phases || (r.phase ? [r.phase] : [])).join('/') || '未注明分期') + ' · ' + esc(r.studyType || r.rawStudyType || '') + ' · ' + esc(r.overallStatus || r.statusNote || '登记状态，未核实') + '</p>' +
          '<p class="tc-sub">干预/观察方案：' + esc((r.interventions || []).join(' / ') || '—') + '</p>' +
          '<ul class="tc-ev">' + evHtml + '</ul>' +
          '<div class="tc-foot"><span>' + esc(sc.reason) + '</span><a class="btn-mini" href="' + esc(r.sourceUrl || r.url || '#') + '" target="_blank" rel="noopener noreferrer">官方登记页 ↗</a></div>' +
        '</div>' +
        '<div class="tc-score ' + tierCls + '"><small>登记字段符合度</small><strong>' + esc(scoreText) + '</strong><span>' + esc(sc.tier) + '</span><em>' + esc(sc.ok) + ' / ' + esc(sc.m) + ' 项对得上</em></div>' +
      '</div>'
    }).join('')

    return '<section class="card">' +
      '<div class="card-head"><div><h2>原发性生长激素缺乏症（PGHD）临床研究粗筛对照（快照共 ' + (state.trialSnapshotTotal || records.length) + ' 项）</h2><p>仅对照客观快照字段；健康志愿者/预防性疫苗试验一律硬排除（0%）；所有登记状态标注「未核实」</p></div></div>' +
      '<div class="toolbar wrap">' +
        '<select id="trial-type" aria-label="研究类型">' +
          '<option value="all"' + (state.trialPrefs.type === 'all' ? ' selected' : '') + '>全部类型</option>' +
          '<option value="interventional"' + (state.trialPrefs.type === 'interventional' ? ' selected' : '') + '>干预性研究</option>' +
          '<option value="observational"' + (state.trialPrefs.type === 'observational' ? ' selected' : '') + '>观察性/自然史研究</option>' +
        '</select>' +
        '<select id="trial-region" aria-label="地区偏好">' +
          '<option value="all"' + (state.trialPrefs.region === 'all' ? ' selected' : '') + '>全球多中心</option>' +
          '<option value="china"' + (state.trialPrefs.region === 'china' ? ' selected' : '') + '>优先含中国/港澳台中心</option>' +
        '</select>' +
        '<select id="trial-subtype" aria-label="研究方向偏好">' +
          '<option value="all"' + (state.trialPrefs.subtype === 'all' ? ' selected' : '') + '>全部 PGHD 研究方向</option>' +
          '<option value="pghd_weekly_lagh"' + (state.trialPrefs.subtype === 'pghd_weekly_lagh' ? ' selected' : '') + '>每周一次长效生长激素（PEG-rhGH / Somapacitan / Lonapegsomatropin）</option>' +
          '<option value="pghd_genetics_psis"' + (state.trialPrefs.subtype === 'pghd_genetics_psis' ? ' selected' : '') + '>GH1/PROP1 基因分型与垂体柄阻断（PSIS）多轴队列</option>' +
          '<option value="pghd_oral_secretagogue"' + (state.trialPrefs.subtype === 'pghd_oral_secretagogue' ? ' selected' : '') + '>口服小分子生长激素促泌素（LUM-201）</option>' +
        '</select>' +
        '<input type="search" id="trial-kw" value="' + esc(state.trialPrefs.keyword) + '" placeholder="筛选 NCT / PEG-rhGH / Somapacitan / PSIS / GH1 / PROP1…">' +
      '</div>' +
      '<div class="trial-list">' + (cardsHtml || '<p class="muted">没有匹配的研究快照</p>') + '</div>' +
    '</section>'
  }

  function renderRecords(prof, sub) {
    if (sub === 'meds') {
      var meds = filterPublicRecords(prof.meds)
      return '<section class="card">' +
        '<div class="card-head"><div><h2>家长照处方抄录的在用注射剂与口服替代药物台账</h2><p>固定标注「以处方为准」；本台不计算、不换算、不提示加量或减量</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-med">＋ 照处方抄录药物</button></div>' +
        '<ul class="list">' + (meds.map(function (m) {
          return '<li><div><strong>' + esc(m.name) + '</strong><p class="item-body">' + esc(m.schedule || '') + '</p><small>起始日期：' + esc(m.since || '—') + (m.note ? ' · ' + esc(m.note) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无在用药物记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'hospitals') {
      var hs = prof.hospitals || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>就诊医院与儿科内分泌/罕见病多学科（MDT）团队联络备忘</h2><p>记录儿科内分泌科、内分泌护理门诊、放射科骨龄室、小儿骨科与医学遗传科随访点</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-hospital">＋ 登记就诊医院</button></div>' +
        '<ul class="list">' + (hs.map(function (h) {
          return '<li><div><strong>' + esc(h.name) + '</strong><small>' + esc(h.dept || '') + (h.contact ? ' · ' + esc(h.contact) : '') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无医院记录</li>') + '</ul>' +
      '</section>'
    }

    if (sub === 'import') {
      return '<section class="card">' +
        '<div class="card-head"><div><h2>本机化验单与生长测量文本解析（候选核对入库）</h2><p>粘贴儿科内分泌化验单（血清 IGF-1、IGF-1 SDS、IGFBP-3、FT4、晨皮质醇、空腹血糖）或身高骨龄文本，在本机抽取 PGHD 核心指标候选（in_use=0），家长核对后再写入事实层</p></div></div>' +
        '<textarea id="local-import-text" rows="5" placeholder="示例：\n2026-11-28\n站位身高: 114.6 cm\n身高SDS: -1.42 SD\n年化生长速率: 9.0 cm/year\n血清IGF-1: 162.0 ng/mL\nIGF-1 SDS: 0.85 SD\n游离甲状腺素: 15.6 pmol/L"></textarea>' +
        '<div class="card-foot-actions"><button type="button" class="btn-primary" data-action="run-local-extract">本机抽取候选</button></div>' +
        (state.lastImportCandidates.length
          ? '<ul class="list">' + state.lastImportCandidates.map(function (c) {
              return '<li><div><strong>' + esc(c.metricCode) + ' = ' + esc(c.valueNum) + ' ' + esc(c.unitRaw || '') + '</strong><small>日期：' + esc(c.occurredAt || '未识别') + ' · 原文：' + esc(c.sourceText || '') + '</small></div></li>'
            }).join('') + '</ul>'
          : '') +
      '</section>'
    }

    var reps = filterPublicRecords(prof.reports)
    var docs = filterPublicRecords(prof.docs)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>核心检查报告原文摘录（' + reps.length + ' 份）</h2><p>双药 GH 激发试验、垂体 3.0T MRI、GH1/PROP1 基因报告、IGF-1 生化与左手腕骨龄 X 线关键原文摘录，与指标趋势同源互证</p></div>' +
      '<button type="button" class="btn-primary" data-action="add-doc">＋ 登记资料原件</button></div>' +
      '<ul class="list">' + (reps.map(function (r) {
        return '<li><div><strong>' + esc(r.title) + '</strong> <span class="tag ok">' + esc(r.sourceState || '原件已登记') + '</span><p class="item-body">' + esc(r.keyFinding || '') + '</p><small>' + esc(r.reportedOn || '') + ' · ' + esc(r.kind || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无报告摘要</li>') + '</ul>' +
      '<h3 class="sub-h3">已登记原件清单（' + docs.length + ' 件）</h3>' +
      '<ul class="list">' + (docs.map(function (d) {
        return '<li><div><strong>' + esc(d.name) + '</strong> <span class="tag">' + esc(d.state || '已登记') + '</span><small>' + esc(d.docType || '') + ' · ' + esc(d.docDate || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无原件登记</li>') + '</ul>' +
    '</section>'
  }

  function renderVisits(prof, sub) {
    if (sub === 'feelings') {
      var feels = prof.feelings || []
      return '<section class="card">' +
        '<div class="card-head"><div><h2>代记家长私密感受与夜间打针陪护情绪区（严格三出口隔离）</h2><p>本区记录缺省标记 is_private=1，绝对不会出现在看板摘要、复诊导出或 AI 对话上下文中</p></div>' +
        '<button type="button" class="btn-primary" data-action="add-feeling">＋ 写一条家长私密记录</button></div>' +
        '<ul class="list">' + (feels.map(function (f) {
          return '<li><div><strong>' + esc(f.topic || '家长私密随记') + '</strong> <span class="tag warn">🔒 私密隔离</span><p class="item-body">' + esc(f.body || '') + '</p><small>' + esc(f.notedOn || '') + ' · ' + esc(f.author || '代记家长') + '</small></div></li>'
        }).join('') || '<li class="muted">暂无私密记录</li>') + '</ul>' +
      '</section>'
    }

    var prep = filterPublicRecords(prof.visitPrep)
    return '<section class="card">' +
      '<div class="card-head"><div><h2>儿科内分泌与罕见病多学科复诊问题清单（' + prep.length + ' 条）</h2><p>由代记家长提前列好要带去门诊的骨龄片、电子注射笔记录与待问问题，一键生成脱敏复诊草稿</p></div>' +
      '<div class="toolbar"><button type="button" class="btn-ghost" data-action="add-visit-prep">＋ 新增待问问题</button><button type="button" class="btn-primary" data-action="draft-visit">送到 AI 整理</button></div></div>' +
      '<ul class="list">' + (prep.map(function (v) {
        return '<li><div><strong>' + esc(v.content) + '</strong> <span class="tag ' + (v.answeredOn ? 'ok' : '') + '">' + (v.answeredOn ? '已答复' : '待问') + '</span><small>来源：' + esc(v.sourceRef || '家长整理') + ' · ' + esc(v.addedOn || '') + '</small></div></li>'
      }).join('') || '<li class="muted">暂无复诊问题</li>') + '</ul>' +
    '</section>'
  }

  function openDialog(title, bodyHtml, onSubmit) {
    var dlg = $('#dialog'), t = $('#dialog-title'), b = $('#dialog-body'), form = $('#dialog-form')
    if (!dlg || !form) return
    t.textContent = title
    b.innerHTML = bodyHtml
    form.onsubmit = function (ev) {
      ev.preventDefault()
      var fd = new FormData(form)
      var obj = {}
      fd.forEach(function (v, k) { obj[k] = v })
      onSubmit(obj)
      dlg.close()
    }
    dlg.showModal()
  }

  function persistRecord(kind, payload, localApply) {
    var prof = currentProfile()
    localApply(prof)
    render()
    if (window.PGHD_LIVE_API) {
      fetch((window.PGHD_API_BASE || '') + '/api/records', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ kind: kind, profileKey: prof.id, payload: payload })
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status)
        showToast('已写入本机 SQLite 数据库')
      }).catch(function () {
        showToast('已在当前页面更新（离线演示态）')
      })
    } else {
      showToast('已保存至当前演示档案')
    }
  }

  function handleAction(act, el) {
    var prof = currentProfile()
    var today = data().TODAY || '2026-11-28'

    if (act === 'go-page') {
      var to = el.getAttribute('data-to')
      if (to) { state.page = to; render() }
      return
    }
    if (act === 'draft-visit') { postDraftToAgent(buildVisitDraft(prof)); return }

    if (act === 'create-subject') {
      openDialog('新建患儿档案（家长代记）',
        '<label class="fld"><span>患儿称呼/化名 *</span><input name="name" required placeholder="如：陈小芽"></label>' +
        '<label class="fld"><span>年龄（岁）</span><input name="ageYears" type="number" min="0" max="18" placeholder="如：5"></label>' +
        '<label class="fld"><span>基因/垂体MRI与代记家长标签</span><input name="tag" placeholder="如：5岁 · GH1 变异 · 妈妈代记"></label>' +
        '<label class="fld"><span>双药激发确诊或随访起点日期</span><input name="anchorDate" type="date" value="' + today + '"></label>',
        function (v) {
          var newId = 'pghd-' + Date.now().toString(36)
          var newProf = {
            id: newId, name: v.name.trim(), ageYears: v.ageYears ? Number(v.ageYears) : null, isDemo: false,
            tag: v.tag || '新建原发性生长激素缺乏症（PGHD）家长代记随访档案', headline: v.name.trim() + ' 的本机家长代记档案，可陆续录入 GH1/PROP1 基因与垂体 MRI 原文、双药 GH 激发峰值、rhGH/PEG-rhGH 注射轮换及身高 SDS/IGF-1 SDS/骨龄随访。',
            anchorDate: v.anchorDate || today, anchorLabel: '建档起点', dashKeys: ['HEIGHT_SDS', 'GROWTH_VELOCITY_CM_YR', 'IGF1_SDS', 'INJECTION_SITE_LIPOATROPHY_GRADE'],
            pghdRecord: {}, ghProvocationTests: [], treatments: [], labs: [], growthAnthropometryLogs: [], boneAgeOrthoScreens: [], pituitaryAxisScreens: [], adverseEventLogs: [], meds: [], visitPrep: [], feelings: [], reports: [], docs: [], hospitals: [], savedTrials: []
          }
          data().profiles.push(newProf)
          state.profileId = newId
          render()
          if (window.PGHD_LIVE_API) {
            fetch((window.PGHD_API_BASE || '') + '/api/subjects', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: newId, name: newProf.name, ageYears: newProf.ageYears, tag: newProf.tag, anchorDate: newProf.anchorDate })
            }).then(function () { showToast('新患儿档案已持久化至本机 SQLite') }).catch(function () {})
          } else { showToast('已新建患儿档案：' + newProf.name) }
        })
      return
    }

    if (act === 'add-lab') {
      var cat = el.getAttribute('data-cat') || ''
      var opts = metricDefs().filter(function (d) { return !cat || d.category === cat }).map(function (d) {
        return '<option value="' + esc(d.key) + '">' + esc(shortTitleOf(d)) + '（' + esc(d.unit) + '）</option>'
      }).join('')
      openDialog('登记化验或生长测量数值',
        '<label class="fld"><span>选择指标 *</span><select name="metricKey">' + opts + '</select></label>' +
        '<label class="fld"><span>日期 *</span><input name="date" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>测量/观察数值 *</span><input name="value" type="number" step="any" required placeholder="输入客观数值"></label>' +
        '<label class="fld"><span>随访阶段或测量方式（身高请注明站位或卧位；长效请注明注射后第几天采血）</span><input name="carePhase" placeholder="如：rhGH满6个月（站位身高） / 注射后第4天采血"></label>' +
        '<label class="fld"><span>检验机构/备注</span><input name="note" placeholder="选填"></label>',
        function (v) {
          var d = defOf(v.metricKey)
          var rec = { metricKey: v.metricKey, date: v.date || today, value: Number(v.value), unit: d ? d.unit : '', carePhase: v.carePhase || '随访期', method: '手工登记', org: '家长代记', note: v.note || '' }
          persistRecord('lab', rec, function (p) { p.labs = (p.labs || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-treatment') {
      openDialog('记录 rhGH/PEG-rhGH 注射轮换或多轴激素替代（同步显示于一图秀泳道）',
        '<label class="fld"><span>干预类别 *</span><select name="courseKind">' +
          '<option value="daily_rhgh_aqueous">每日睡前短效重组人生长激素（rhGH 水剂/粉针）</option>' +
          '<option value="weekly_peg_rhgh">每周固定日长效聚乙二醇生长激素（PEG-rhGH）</option>' +
          '<option value="levothyroxine_replacement">左甲状腺素钠片（中枢性甲减晨起空腹替代）</option>' +
          '<option value="hydrocortisone_stress">氢化可的松片（肾上腺皮质轴发热/手术应激备用）</option>' +
          '<option value="nutritional_calcium_vitd">维生素 D3 + 膳食钙与运动睡眠支持</option>' +
          '<option value="other">其他随访照护事件</option>' +
        '</select></label>' +
        '<label class="fld"><span>简短标题（用于泳道展示）*</span><input name="title" required placeholder="如：每日睡前短效rhGH水剂 / 每周六晚长效PEG-rhGH"></label>' +
        '<label class="fld"><span>处方医嘱原文抄录</span><textarea name="regimenText" rows="2" placeholder="照处方抄录频次与给药笔刻度（具体剂量以处方为准，漏针切勿次日双倍补打）"></textarea></label>' +
        '<label class="fld"><span>开始日期 *</span><input name="startDate" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>结束日期（在用中可留空）</span><input name="endDate" type="date"></label>' +
        '<label class="fld"><span>部位轮换（脐周四象限/大腿外侧）与皮下硬结备注</span><input name="siteRotationNote" placeholder="如：6区顺时针轮换规范，皮肤完好无硬结（0级）"></label>',
        function (v) {
          var rec = { courseKind: v.courseKind, title: v.title.trim(), regimenText: v.regimenText || '', startDate: v.startDate || today, endDate: v.endDate || null, siteRotationNote: v.siteRotationNote || '', statusText: v.endDate ? '已完成' : '在用中', org: '家长代记' }
          persistRecord('treatment', rec, function (p) { p.treatments = (p.treatments || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-gh-provocation') {
      openDialog('登记双药物 GH 激发试验基线记录（<10 μg/L 诊断基线）',
        '<label class="fld"><span>试验日期 *</span><input name="testedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>随访时点标签</span><input name="timepointLabel" value="确诊基线双药物 GH 激发试验"></label>' +
        '<label class="fld"><span>第一激发药物名称</span><input name="drug1Name" value="盐酸精氨酸静脉滴注"></label>' +
        '<label class="fld"><span>第一激发药物 GH 峰值 (μg/L)</span><input name="drug1PeakGhUgL" type="number" step="0.01" value="2.80"></label>' +
        '<label class="fld"><span>第二激发药物名称</span><input name="drug2Name" value="盐酸可乐定口服 / 胰岛素低血糖 ITT"></label>' +
        '<label class="fld"><span>第二激发药物 GH 峰值 (μg/L)</span><input name="drug2PeakGhUgL" type="number" step="0.01" value="3.40"></label>' +
        '<label class="fld"><span>试验期间最低血糖 (mmol/L，选填)</span><input name="nadirGlucoseMmolL" type="number" step="0.01"></label>' +
        '<label class="fld"><span>0/30/60/90/120 min 各时点采血数值与反应原文</span><input name="provocationNote"></label>',
        function (v) {
          var rec = {
            testedOn: v.testedOn || today,
            timepointLabel: v.timepointLabel || '双药物 GH 激发试验',
            drug1Name: v.drug1Name || '精氨酸激发',
            drug1PeakGhUgL: v.drug1PeakGhUgL !== '' ? Number(v.drug1PeakGhUgL) : null,
            drug1PeakMin: 60,
            drug2Name: v.drug2Name || '可乐定/ITT激发',
            drug2PeakGhUgL: v.drug2PeakGhUgL !== '' ? Number(v.drug2PeakGhUgL) : null,
            drug2PeakMin: 90,
            nadirGlucoseMmolL: v.nadirGlucoseMmolL !== '' ? Number(v.nadirGlucoseMmolL) : null,
            provocationNote: v.provocationNote || '',
            recorderOrg: '家长代记'
          }
          persistRecord('gh_provocation', rec, function (p) { p.ghProvocationTests = [rec].concat(p.ghProvocationTests || []) })
        })
      return
    }

    if (act === 'add-growth-anthropometry') {
      openDialog('登记身高（区分卧位身长/站位身高）、Height SDS 与年生长速率 GV',
        '<label class="fld"><span>测量日期 *</span><input name="measuredOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>测量方式（拆分可比组）*</span><select name="heightMode"><option value="站位身高（2岁后独立可比组）">站位身高（2岁后独立可比组）</option><option value="卧位身长（2岁前独立可比组）">卧位身长（2岁前独立可比组）</option></select></label>' +
        '<label class="fld"><span>身高或身长 (cm)</span><input name="heightCm" type="number" step="0.1"></label>' +
        '<label class="fld"><span>体重 (kg)</span><input name="weightKg" type="number" step="0.01"></label>' +
        '<label class="fld"><span>年龄性别校正身高 SDS (SD)</span><input name="heightSds" type="number" step="0.01"></label>' +
        '<label class="fld"><span>年龄性别校正 BMI SDS (SD)</span><input name="bmiSds" type="number" step="0.01"></label>' +
        '<label class="fld"><span>年化生长速率 GV (cm/year)</span><input name="growthVelocityCmYr" type="number" step="0.1"></label>' +
        '<label class="fld"><span>同期血清 IGF-1 SDS (SD，选填)</span><input name="igf1PairedSds" type="number" step="0.01"></label>' +
        '<label class="fld"><span>晨起固定时段与靠墙三点贴合测量备注</span><input name="measurementPostureNote"></label>',
        function (v) {
          var rec = { measuredOn: v.measuredOn || today, heightMode: v.heightMode, heightCm: v.heightCm !== '' ? Number(v.heightCm) : null, weightKg: v.weightKg !== '' ? Number(v.weightKg) : null, heightSds: v.heightSds !== '' ? Number(v.heightSds) : null, bmiSds: v.bmiSds !== '' ? Number(v.bmiSds) : null, growthVelocityCmYr: v.growthVelocityCmYr !== '' ? Number(v.growthVelocityCmYr) : null, igf1PairedSds: v.igf1PairedSds !== '' ? Number(v.igf1PairedSds) : null, measurementPostureNote: v.measurementPostureNote || '', org: '家长代记' }
          persistRecord('growth_anthropometry', rec, function (p) { p.growthAnthropometryLogs = [rec].concat(p.growthAnthropometryLogs || []) })
        })
      return
    }

    if (act === 'add-bone-age-ortho') {
      openDialog('登记左手腕正位 X 线骨龄（BA、BA-CA）与髋膝骨骺筛查',
        '<label class="fld"><span>检查日期 *</span><input name="screenedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>骨龄判读标准</span><input name="evalMethod" value="左手腕正位 X 线（GP 图谱法 / TW3 法）"></label>' +
        '<label class="fld"><span>左手腕骨龄 BA (岁)</span><input name="boneAgeYears" type="number" step="0.1"></label>' +
        '<label class="fld"><span>同期实际生活年龄 CA (岁)</span><input name="chronologicalAgeYears" type="number" step="0.1"></label>' +
        '<label class="fld"><span>骨龄与生活年龄差值 BA - CA (年)</span><input name="baMinusCaYears" type="number" step="0.1"></label>' +
        '<label class="fld"><span>骨龄追赶与骨骺警示分级（0–3 级）</span><input name="boneAgeMaturationGrade" type="number" min="0" max="3" value="1"></label>' +
        '<label class="fld"><span>髋/膝关节疼痛跛行排查（SCFE 筛查）与脊柱原文</span><input name="hipKneeScfeNote"></label>' +
        '<label class="fld"><span>下次复查时间备注</span><input name="nextDueNote"></label>',
        function (v) {
          var rec = { screenedOn: v.screenedOn || today, evalMethod: v.evalMethod || 'GP图谱法', boneAgeYears: v.boneAgeYears !== '' ? Number(v.boneAgeYears) : null, chronologicalAgeYears: v.chronologicalAgeYears !== '' ? Number(v.chronologicalAgeYears) : null, baMinusCaYears: v.baMinusCaYears !== '' ? Number(v.baMinusCaYears) : null, boneAgeMaturationGrade: v.boneAgeMaturationGrade !== '' ? Number(v.boneAgeMaturationGrade) : 1, hipKneeScfeNote: v.hipKneeScfeNote || '', nextDueNote: v.nextDueNote || '', org: '家长代记' }
          persistRecord('bone_age_ortho', rec, function (p) { p.boneAgeOrthoScreens = [rec].concat(p.boneAgeOrthoScreens || []) })
        })
      return
    }

    if (act === 'add-pituitary-axis') {
      openDialog('登记甲状腺轴（FT4/TSH）、晨皮质醇与空腹血糖随访',
        '<label class="fld"><span>检查日期 *</span><input name="screenedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>游离甲状腺素 FT4 (pmol/L)</span><input name="ft4PmolL" type="number" step="0.1"></label>' +
        '<label class="fld"><span>促甲状腺激素 TSH (mIU/L)</span><input name="tshMiuL" type="number" step="0.01"></label>' +
        '<label class="fld"><span>晨 8:00 血清皮质醇 (nmol/L)</span><input name="morningCortisolNmolL" type="number" step="1"></label>' +
        '<label class="fld"><span>空腹静脉血糖 FPG (mmol/L)</span><input name="fastingGlucoseMmolL" type="number" step="0.01"></label>' +
        '<label class="fld"><span>糖化血红蛋白 HbA1c (%)</span><input name="hba1cPct" type="number" step="0.1"></label>' +
        '<label class="fld"><span>垂体多轴联合随访分级（0–3 级）</span><input name="pituitaryAxisScreenGrade" type="number" min="0" max="3" value="0"></label>' +
        '<label class="fld"><span>左甲状腺素替代与肾上腺应激预案备注</span><input name="axisReplacementNote"></label>',
        function (v) {
          var rec = { screenedOn: v.screenedOn || today, ft4PmolL: v.ft4PmolL !== '' ? Number(v.ft4PmolL) : null, tshMiuL: v.tshMiuL !== '' ? Number(v.tshMiuL) : null, morningCortisolNmolL: v.morningCortisolNmolL !== '' ? Number(v.morningCortisolNmolL) : null, fastingGlucoseMmolL: v.fastingGlucoseMmolL !== '' ? Number(v.fastingGlucoseMmolL) : null, hba1cPct: v.hba1cPct !== '' ? Number(v.hba1cPct) : null, pituitaryAxisScreenGrade: v.pituitaryAxisScreenGrade !== '' ? Number(v.pituitaryAxisScreenGrade) : 0, axisReplacementNote: v.axisReplacementNote || '', org: '家长代记' }
          persistRecord('pituitary_axis', rec, function (p) { p.pituitaryAxisScreens = [rec].concat(p.pituitaryAxisScreens || []) })
        })
      return
    }

    if (act === 'add-adverse-event') {
      openDialog('登记 IGF-1 靶窗与良性颅高压/关节痛/局部反应安全记录',
        '<label class="fld"><span>日期 *</span><input name="loggedOn" type="date" value="' + today + '" required></label>' +
        '<label class="fld"><span>血清 IGF-1 (ng/mL)</span><input name="igf1NgMl" type="number" step="0.1"></label>' +
        '<label class="fld"><span>血清 IGF-1 SDS (SD)</span><input name="igf1Sds" type="number" step="0.01"></label>' +
        '<label class="fld"><span>血清 IGFBP-3 (μg/mL)</span><input name="igfbp3UgMl" type="number" step="0.01"></label>' +
        '<label class="fld"><span>观察与儿科内分泌门诊处置原文</span><input name="eventVerbatimNote"></label>',
        function (v) {
          var rec = { loggedOn: v.loggedOn || today, eventCategory: 'safety_check', igf1NgMl: v.igf1NgMl !== '' ? Number(v.igf1NgMl) : null, igf1Sds: v.igf1Sds !== '' ? Number(v.igf1Sds) : null, igfbp3UgMl: v.igfbp3UgMl !== '' ? Number(v.igfbp3UgMl) : null, iihHeadacheFlag: false, scfeHipPainFlag: false, eventVerbatimNote: v.eventVerbatimNote || '', org: '家长代记' }
          persistRecord('adverse_event', rec, function (p) { p.adverseEventLogs = [rec].concat(p.adverseEventLogs || []) })
        })
      return
    }

    if (act === 'add-visit-prep') {
      openDialog('新增家长复诊待问问题',
        '<label class="fld"><span>问题内容 *</span><textarea name="content" rows="3" required placeholder="输入下次复诊想问儿科内分泌/罕见病多学科医生的问题"></textarea></label>' +
        '<label class="fld"><span>关联记录</span><input name="sourceRef" placeholder="如：IGF-1 SDS安全靶窗 / 左手腕骨龄BA-CA / 注射部位轮换"></label>',
        function (v) {
          var rec = { kind: 'question', content: v.content.trim(), sourceRef: v.sourceRef || '家长整理', addedOn: today, answeredOn: null, selectedForExport: true }
          persistRecord('visit_prep', rec, function (p) { p.visitPrep = (p.visitPrep || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-feeling') {
      openDialog('写一条家长私密感受（严格三出口隔离）',
        '<label class="fld"><span>主题</span><input name="topic" placeholder="如：睡前哄娃打针或学校排队身高的心情"></label>' +
        '<label class="fld"><span>内容 *</span><textarea name="body" rows="3" required></textarea></label>',
        function (v) {
          var rec = { kind: 'feel', notedOn: today, topic: v.topic || '家长私密随记', body: v.body.trim(), author: '代记家长', private: true }
          persistRecord('feeling', rec, function (p) { p.feelings = [rec].concat(p.feelings || []) })
        })
      return
    }

    if (act === 'add-med') {
      openDialog('照处方抄录在用注射剂或口服替代药物',
        '<label class="fld"><span>药物名称 *</span><input name="name" required placeholder="如：重组人生长激素注射液 / 聚乙二醇重组人生长激素 / 左甲状腺素钠片"></label>' +
        '<label class="fld"><span>处方医嘱原文（以处方为准）</span><input name="schedule" placeholder="如：每晚睡前皮下注射 1 次（以处方为准）"></label>' +
        '<label class="fld"><span>开具科室/备注</span><input name="note"></label>',
        function (v) {
          var rec = { name: v.name.trim(), schedule: v.schedule || '以处方为准', since: today, note: v.note || '' }
          persistRecord('med', rec, function (p) { p.meds = (p.meds || []).concat([rec]) })
        })
      return
    }

    if (act === 'add-doc') {
      openDialog('登记资料原件',
        '<label class="fld"><span>文件名称 *</span><input name="name" required placeholder="如：2026-11-28_血清IGF1_SDS与左手腕骨龄报告.pdf"></label>' +
        '<label class="fld"><span>资料类型</span><input name="docType" value="检查报告原件"></label>',
        function (v) {
          var rec = { name: v.name.trim(), docType: v.docType || '检查报告原件', docDate: today, state: '已登记' }
          persistRecord('doc', rec, function (p) { p.docs = [rec].concat(p.docs || []) })
        })
      return
    }

    if (act === 'add-hospital') {
      openDialog('登记就诊医院与专科门诊',
        '<label class="fld"><span>医院名称 *</span><input name="name" required></label>' +
        '<label class="fld"><span>科室</span><input name="dept" placeholder="如：儿科内分泌遗传代谢科 / 罕见病多学科门诊"></label>' +
        '<label class="fld"><span>门诊时间/联络备忘</span><input name="contact"></label>',
        function (v) {
          var rec = { name: v.name.trim(), dept: v.dept || '', contact: v.contact || '' }
          prof.hospitals = (prof.hospitals || []).concat([rec])
          render()
          if (window.PGHD_LIVE_API) {
            fetch((window.PGHD_API_BASE || '') + '/api/hospitals', {
              method: 'POST', headers: { 'content-type': 'application/json' },
              body: JSON.stringify({ profileKey: prof.id, name: rec.name, dept: rec.dept, contact: rec.contact })
            }).catch(function () {})
          }
          showToast('已登记就诊医院')
        })
      return
    }

    if (act === 'run-local-extract') {
      var txt = ($('#local-import-text') && $('#local-import-text').value) || ''
      if (!txt.trim()) { showToast('请先粘贴报告文本'); return }
      var found = []
      var lines = txt.split(/\r?\n/)
      var curDate = today
      lines.forEach(function (line) {
        var dm = line.match(/(\d{4}-\d{2}-\d{2})/)
        if (dm) curDate = dm[1]
        metricDefs().forEach(function (d) {
          var m = line.match(new RegExp('(?:' + d.key + '|' + shortTitleOf(d).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')\\s*[:：\\s]\\s*([+-]?\\d+(?:\\.\\d+)?)', 'i'))
          if (m) found.push({ metricCode: d.key, valueNum: Number(m[1]), unitRaw: d.unit, occurredAt: curDate, sourceText: line.trim() })
        })
      })
      state.lastImportCandidates = found
      render()
      showToast(found.length ? '本机抽取 ' + found.length + ' 条候选' : '未识别出原发性生长激素缺乏症核心指标')
    }
  }

  function render() {
    var prof = currentProfile()
    var sel = $('#profile-select')
    if (sel) {
      sel.innerHTML = (data().profiles || []).map(function (p) {
        return '<option value="' + esc(p.id) + '"' + (p.id === prof.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'
      }).join('')
    }
    var meta = $('#profile-meta')
    if (meta) meta.textContent = prof.tag || ''

    var nav = $('#nav')
    if (nav) {
      nav.innerHTML = NAV_ITEMS.map(function (item) {
        return '<button type="button" class="nav-btn' + (state.page === item.key ? ' active' : '') + '" data-nav="' + item.key + '"><span>' + esc(item.label) + '</span><small>' + esc(item.sub) + '</small></button>'
      }).join('')
    }

    var curNav = NAV_ITEMS[0]
    for (var i = 0; i < NAV_ITEMS.length; i++) if (NAV_ITEMS[i].key === state.page) curNav = NAV_ITEMS[i]
    if ($('#page-title')) $('#page-title').textContent = curNav.label
    if ($('#page-sub')) $('#page-sub').textContent = curNav.sub

    var curSub = state.sub[curNav.key] || curNav.subs[0].key
    var subtabs = $('#subtabs')
    if (subtabs) {
      subtabs.innerHTML = curNav.subs.map(function (s) {
        return '<button type="button" role="tab" class="subtab' + (curSub === s.key ? ' active' : '') + '" aria-selected="' + (curSub === s.key ? 'true' : 'false') + '" data-sub="' + s.key + '">' + esc(s.label) + '</button>'
      }).join('')
    }

    var main = $('#main')
    if (main) {
      if (state.page === 'dashboard') main.innerHTML = renderDashboard(prof, curSub)
      else if (state.page === 'metrics') main.innerHTML = renderMetrics(prof, curSub)
      else if (state.page === 'timeline') main.innerHTML = renderTimeline(prof, curSub)
      else if (state.page === 'treatment') main.innerHTML = renderTreatment(prof, curSub)
      else if (state.page === 'care') main.innerHTML = renderCare(prof, curSub)
      else if (state.page === 'trials') main.innerHTML = renderTrials(prof, curSub)
      else if (state.page === 'records') main.innerHTML = renderRecords(prof, curSub)
      else if (state.page === 'visits') main.innerHTML = renderVisits(prof, curSub)
    }
  }

  function bindEvents() {
    document.addEventListener('click', function (ev) {
      var navBtn = ev.target.closest('[data-nav]')
      if (navBtn) { state.page = navBtn.getAttribute('data-nav'); render(); return }

      var subBtn = ev.target.closest('[data-sub]')
      if (subBtn) { state.sub[state.page] = subBtn.getAttribute('data-sub'); render(); return }

      var flipCard = ev.target.closest('[data-flip]')
      if (flipCard) {
        var k = flipCard.getAttribute('data-flip')
        state.flipped[k] = !state.flipped[k]
        flipCard.classList.toggle('flipped', state.flipped[k])
        return
      }

      var dot = ev.target.closest('[data-pin-metric]')
      if (dot) {
        var mk = dot.getAttribute('data-pin-metric'), idx = Number(dot.getAttribute('data-pin-idx'))
        var def = defOf(mk), rows = labsFor(currentProfile(), mk, state.range)
        if (def && rows[idx]) {
          state.pinnedPoint = { title: shortTitleOf(def), date: rows[idx].date, value: fmtNum(rows[idx].value, def.decimals), unit: def.unit, org: rows[idx].org }
          render()
        }
        return
      }

      var actBtn = ev.target.closest('[data-action]')
      if (actBtn) { handleAction(actBtn.getAttribute('data-action'), actBtn); return }
    })

    document.addEventListener('change', function (ev) {
      var t = ev.target
      if (t.id === 'profile-select') {
        state.profileId = t.value
        var prof = currentProfile()
        state.sel = (prof.dashKeys && prof.dashKeys.length) ? prof.dashKeys.slice() : ['HEIGHT_SDS', 'GROWTH_VELOCITY_CM_YR', 'IGF1_SDS', 'INJECTION_SITE_LIPOATROPHY_GRADE']
        state.pinnedPoint = null
        render()
      } else if (t.id === 'chart-range') {
        state.range = t.value; render()
      } else if (t.id === 'toggle-episodes') {
        state.showEpisodes = t.checked; render()
      } else if (t.hasAttribute('data-pick-metric')) {
        var k = t.getAttribute('data-pick-metric')
        var idx = state.sel.indexOf(k)
        if (t.checked && idx < 0) state.sel.push(k)
        if (!t.checked && idx >= 0) state.sel.splice(idx, 1)
        render()
      } else if (t.id === 'trial-type') { state.trialPrefs.type = t.value; render()
      } else if (t.id === 'trial-region') { state.trialPrefs.region = t.value; render()
      } else if (t.id === 'trial-subtype') { state.trialPrefs.subtype = t.value; render() }
    })

    document.addEventListener('input', function (ev) {
      if (ev.target.id === 'trial-kw') { state.trialPrefs.keyword = ev.target.value; render() }
    })

    if ($('#btn-theme')) $('#btn-theme').onclick = function () {
      state.themeIdx = (state.themeIdx + 1) % THEMES.length
      document.documentElement.setAttribute('data-theme', THEMES[state.themeIdx])
    }
    if ($('#btn-font')) $('#btn-font').onclick = function () {
      state.largeFont = !state.largeFont
      document.body.classList.toggle('large', state.largeFont)
    }
    if ($('#btn-menu')) $('#btn-menu').onclick = function () {
      var sb = $('#sidebar'); if (sb) sb.classList.toggle('open')
    }
    if ($('#agent-toggle')) $('#agent-toggle').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.toggle('collapsed')
    }
    if ($('#btn-agent-close')) $('#btn-agent-close').onclick = function () {
      var p = $('#agent-pane'); if (p) p.classList.add('collapsed')
    }
    if ($('#btn-agent-send')) $('#btn-agent-send').onclick = function () {
      var inp = $('#agent-input'), body = $('#agent-body')
      if (!inp || !body || !inp.value.trim()) return
      var txt = inp.value.trim()
      body.innerHTML += '<div class="agent-msg user">' + esc(txt) + '</div>' +
        '<div class="agent-msg bot">（演示模式）已收到脱敏复诊草稿；在 DSH Desktop 宿主态中，右侧将直接承接原生 AI 对话引擎。</div>'
      inp.value = ''
      body.scrollTop = body.scrollHeight
    }
    if ($('#dialog-close')) $('#dialog-close').onclick = function () { $('#dialog').close() }
    if ($('#dialog-cancel')) $('#dialog-cancel').onclick = function () { $('#dialog').close() }
  }

  window.PGHD_APP = {
    info: APP_INFO,
    state: state,
    render: render
  }

  document.addEventListener('DOMContentLoaded', function () {
    bindEvents()
    render()
  })
})()


/* ── 开发版/宿主态数据源（scripts/migrate-public.mjs 注入点；原型无此块）── */
;(function () {
  var apiBase = "__API_BASE__"
  if (location.protocol === 'file:') return
  if (window.parent !== window) {
    var dieIds = ['agent-pane', 'agent-splitter', 'agent-toggle']
    for (var i = 0; i < dieIds.length; i++) {
      var dead = document.getElementById(dieIds[i])
      if (dead && dead.parentNode) dead.parentNode.removeChild(dead)
    }
  }
  window.PGHD_API_BASE = apiBase
  fetch(apiBase + '/api/bootstrap').then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status)
    return r.json()
  }).then(function (b) {
    if (!b || !Array.isArray(b.profiles) || !b.profiles.length || b.TODAY == null) throw new Error('bootstrap 形状不符')
    window.PGHD_LIVE_API = true
    window.DEMO_DATA.TODAY = b.TODAY
    window.DEMO_DATA.profiles = b.profiles
    if (Array.isArray(b.METRIC_DEFS) && b.METRIC_DEFS.length) window.DEMO_DATA.METRIC_DEFS = b.METRIC_DEFS
    if (Array.isArray(b.METRIC_GROUPS) && b.METRIC_GROUPS.length) window.DEMO_DATA.METRIC_GROUPS = b.METRIC_GROUPS
    var app = window.PGHD_APP
    if (app && app.render) {
      app.state.profileId = b.profiles[0].id
      app.render()
    }
  }).catch(function (e) {
    console.warn('[pghdpal] bootstrap 不可用，继续使用演示数据：', String((e && e.message) || e))
  })
  fetch(apiBase + '/api/trials').then(function (r) {
    return r.ok ? r.json() : null
  }).then(function (t) {
    if (t && Array.isArray(t.records) && t.records.length && window.PGHD_APP) {
      window.PGHD_APP.state.trialRecords = t.records
      if (t.total) window.PGHD_APP.state.trialSnapshotTotal = t.total
      if (window.PGHD_APP.state.page === 'trials') window.PGHD_APP.render()
    }
  }).catch(function () {})
})()
