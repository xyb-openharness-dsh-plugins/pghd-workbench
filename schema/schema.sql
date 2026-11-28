/* 原发性生长激素缺乏症（Primary Growth Hormone Deficiency，PGHD · 小苗宝 PghdPal · 罕见病 R3 #64）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是家长代记与科普视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * 原发性生长激素缺乏症（PGHD）数据层红线（0 主观判断列）：
 *   A. 全库不设任何主观判断类、综合评分推算类或入选资格类列名；
 *   B. GH1 / GHRHR / PROP1 / POU1F1 基因检测位点、垂体增强 MRI（垂体前叶高径、垂体柄阻断综合征 PSIS、神经垂体异位）及双药物 GH 激发试验峰值（<10 μg/L 基线）仅原话照录，工作台绝不推算；
 *   C. 9 大分组 24 项核心指标（含 INJECTION_SITE_LIPOATROPHY_GRADE / BONE_AGE_MATURATION_GRADE / PITUITARY_AXIS_SCREEN_GRADE 离散散点）仅存客观测量值与报告自带参考区间；
 *   D. 临床试验匹配仅存核对项数（matched_count / checked_count / unknown_count），pct 读时计算；
 *   E. 私密记录三出口隔离：所有含隐私敏感风险的表均设 is_private（feelings_logs 缺省为 1），
 *      读模型看板摘要 / 复诊导出 / AI 上下文三出口共用同一 filterPublicRecords() 强制排除 is_private=1。
 */

PRAGMA foreign_keys = ON;

/* ---------- 一、档案与页面目录（4） ---------- */

CREATE TABLE IF NOT EXISTS subjects (
  profile_key   TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  age_years     INTEGER,
  meta          TEXT,            -- 侧栏第二行（如 6岁2个月 · GH1 杂合剪接变异 · 每日rhGH水剂 · 林妈妈代记）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- PGHD 确诊或 rhGH/PEG-rhGH 随访锚点（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「双药激发确诊与rhGH随访起点」「PSIS多轴替代与PEG-rhGH随访起点」
  action_plan   TEXT,            -- 儿科内分泌医生随访与护理计划【原话照录】，界面不生成；无则 NULL
  dash_keys     TEXT,            -- JSON 数组：看板快捷卡键序
  created_on    TEXT,
  is_demo       INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS section_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  key         TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, key)
);

CREATE TABLE IF NOT EXISTS metric_defs (
  key           TEXT PRIMARY KEY,
  title         TEXT NOT NULL,
  category      TEXT NOT NULL,   -- 9大随访分组 key
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（连续曲线） / dots（离散散点，不连折线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct / abs
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联儿科内分泌共识 / GRS / ESPE 条目，无则 NULL
  note          TEXT,
  ord           INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS metric_group_titles (
  profile_key TEXT NOT NULL REFERENCES subjects(profile_key),
  category    TEXT NOT NULL,
  title       TEXT NOT NULL,
  ord         INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (profile_key, category)
);

/* ---------- 二、核心化验与监测指标（1） ---------- */

CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 双药激发基线 / rhGH第3个月 / rhGH第6个月 / rhGH满12个月 / 近期复查
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本
  unit          TEXT,
  ref_low       REAL,            -- 报告自带参考下限
  ref_high      REAL,            -- 报告自带参考上限
  method        TEXT,            -- 化学发光法 / 儿保站位身高仪 / 左手腕正位X线 / 家长注射轮换打卡
  org           TEXT,            -- 检验/影像机构或「家长代记」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、原发性生长激素缺乏症（PGHD）家长代记专属临床实体（7） ---------- */

/* 1. GH1 / GHRHR / PROP1 / POU1F1 基因档案、垂体 MRI 与遗传靶身高病历原话照录 */
CREATE TABLE IF NOT EXISTS pghd_genetic_mri_profiles (
  id                      INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key             TEXT NOT NULL REFERENCES subjects(profile_key),
  specimen_date           TEXT,            -- 基因检测或垂体 MRI 报告日期
  gene_symbol_text        TEXT NOT NULL,   -- GH1 / GHRHR / PROP1 / POU1F1 报告原文
  variant_verbatim_text   TEXT NOT NULL,   -- 变异位点、外显子/剪接位点与氨基酸改变报告原文（工作台绝不重分类）
  inheritance_origin_text TEXT,            -- 母源/父源/复合杂合/新生变异验证原文
  pituitary_mri_text      TEXT,            -- 垂体增强 MRI（垂体前叶高径 mm、垂体柄阻断 PSIS、神经垂体位置）报告原话照录
  mid_parental_height_text TEXT,           -- 父母身高与遗传靶身高（MPH）病历记录原话
  caregiver_proxy_text    TEXT,            -- 代记家长称谓与家庭护理分工原话
  report_org              TEXT,
  report_ref              TEXT,
  is_private              INTEGER NOT NULL DEFAULT 0,
  ver                     INTEGER NOT NULL DEFAULT 1,
  superseded_by           INTEGER,
  created_on              TEXT
);

/* 2. 双药物 GH 激发试验基线记录（精氨酸 / 可乐定 / 左旋多巴 / 胰岛素低血糖 ITT 峰值 <10 μg/L 基线） */
CREATE TABLE IF NOT EXISTS gh_provocation_tests (
  id                   INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key          TEXT NOT NULL REFERENCES subjects(profile_key),
  tested_on            TEXT NOT NULL,
  timepoint_label      TEXT NOT NULL,   -- baseline_confirm / retest_transition
  drug1_name           TEXT,            -- 第一激发药物名称（如 精氨酸静脉滴注）
  drug1_peak_gh_ug_l   REAL,            -- 第一激发药物 GH 峰值（μg/L）
  drug1_peak_min       INTEGER,         -- 第一药物达峰采血时间点（30/60/90/120 min）
  drug2_name           TEXT,            -- 第二激发药物名称（如 可乐定口服 / 胰岛素低血糖 ITT）
  drug2_peak_gh_ug_l   REAL,            -- 第二激发药物 GH 峰值（μg/L）
  drug2_peak_min       INTEGER,         -- 第二药物达峰采血时间点（30/60/90/120 min）
  nadir_glucose_mmol_l REAL,            -- 试验期间最低血糖（mmol/L，用于 ITT 激发安全记录）
  provocation_note     TEXT,            -- 各时间点（0/30/60/90/120 min）采血数值与试验反应病历原话
  recorder_org         TEXT,
  note                 TEXT,
  is_private           INTEGER NOT NULL DEFAULT 0,
  ver                  INTEGER NOT NULL DEFAULT 1,
  superseded_by        INTEGER,
  created_on           TEXT
);

/* 3. 每日 rhGH / 每周 PEG-rhGH 皮下注射轮换、漏针与多轴激素替代历程（同步一图秀泳道） */
CREATE TABLE IF NOT EXISTS rhgh_injection_logs (
  id                              INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key                     TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind                     TEXT NOT NULL,     -- daily_rhgh_aqueous / weekly_peg_rhgh / levothyroxine_replacement / hydrocortisone_stress / nutritional_calcium_vitd / other
  title                           TEXT NOT NULL,     -- 简短标签（用于一图秀泳道）
  regimen_text                    TEXT,              -- 照处方抄录的完整医嘱原话（不换算剂量、不给补打或加减量建议）
  start_date                      TEXT NOT NULL,
  end_date                        TEXT,              -- NULL 表示在用中
  adherence_pct                   REAL,              -- 家长代记周期注射依从率（%）
  missed_dose_days                INTEGER,           -- 近 30 天漏针天数（天/月）
  injection_site_lipoatrophy_grade INTEGER,          -- 注射部位脂肪萎缩与硬结分级（0–3 离散节点）
  site_rotation_note              TEXT,              -- 脐周四象限/大腿前外侧/上臂/臀部轮换与冷链保存记录原话
  status_text                     TEXT,              -- 在用中 / 已完成 / 处方复核调整
  org                             TEXT,
  note                            TEXT,
  is_private                      INTEGER NOT NULL DEFAULT 0,
  ver                             INTEGER NOT NULL DEFAULT 1,
  superseded_by                   INTEGER,
  created_on                      TEXT
);

/* 4. 身高/身长（区分卧位与站位可比组）、体重、Height SDS、BMI SDS 与年化生长速率 GV 记录 */
CREATE TABLE IF NOT EXISTS growth_anthropometry_logs (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  measured_on            TEXT NOT NULL,
  height_mode            TEXT NOT NULL,   -- 站位身高（2岁后独立可比组） / 卧位身长（2岁前独立可比组）
  height_cm              REAL,            -- 身高或身长（cm）
  weight_kg              REAL,            -- 体重（kg）
  height_sds             REAL,            -- 年龄性别校正身高标准差积分（Height SDS）
  bmi_sds                REAL,            -- 年龄性别校正 BMI 标准差积分（BMI SDS）
  growth_velocity_cm_yr  REAL,            -- 年化生长速率 GV（cm/year）
  igf1_paired_sds        REAL,            -- 同期并置血清 IGF-1 SDS（仅并列展示，不作自动调量）
  measurement_posture_note TEXT,          -- 晨起固定时段、靠墙三点贴合测量与追赶曲线记录原话
  org                    TEXT,
  note                   TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER
);

/* 5. 左手腕正位 X 线骨龄（BA、BA-CA）与骨骺滑脱（SCFE）/脊柱正侧位独立随访轨道 */
CREATE TABLE IF NOT EXISTS bone_age_ortho_screens (
  id                        INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key               TEXT NOT NULL REFERENCES subjects(profile_key),
  screened_on               TEXT NOT NULL,
  eval_method               TEXT NOT NULL,   -- GP图谱法 / TW3计分法 / 中华05骨龄标准
  bone_age_years            REAL,            -- 左手腕骨龄 BA（岁）
  chronological_age_years   REAL,            -- 同期生活年龄 CA（岁）
  ba_minus_ca_years         REAL,            -- 骨龄与生活年龄差值 BA - CA（年）
  bone_age_maturation_grade INTEGER,         -- 骨龄追赶与骨骺警示分级（0–3 离散节点）
  hip_knee_scfe_note        TEXT,            -- 髋/膝关节疼痛、跛行排查（股骨头骨骺滑脱 SCFE 筛查）与脊柱对称性原话
  next_due_note             TEXT,            -- 下次骨龄复查安排原话
  org                       TEXT,
  note                      TEXT,
  is_private                INTEGER NOT NULL DEFAULT 0,
  ver                       INTEGER NOT NULL DEFAULT 1,
  superseded_by             INTEGER
);

/* 6. 甲状腺轴（FT4/TSH）、肾上腺皮质轴（晨皮质醇）、糖代谢（FPG/HbA1c）与垂体多轴联合随访轨道 */
CREATE TABLE IF NOT EXISTS pituitary_axis_screens (
  id                          INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key                 TEXT NOT NULL REFERENCES subjects(profile_key),
  screened_on                 TEXT NOT NULL,
  ft4_pmol_l                  REAL,            -- 血清游离甲状腺素 FT4（pmol/L）
  tsh_miu_l                   REAL,            -- 血清促甲状腺激素 TSH（mIU/L）
  morning_cortisol_nmol_l     REAL,            -- 晨 8:00 血清皮质醇（nmol/L）
  fasting_glucose_mmol_l      REAL,            -- 空腹血糖 FPG（mmol/L）
  hba1c_pct                   REAL,            -- 糖化血红蛋白 HbA1c（%）
  pituitary_axis_screen_grade INTEGER,         -- 垂体多轴联合随访警示分级（0–3 离散节点）
  axis_replacement_note       TEXT,            -- 中枢性甲减左甲状腺素钠替代、肾上腺轴应急预案与糖代谢报告原话
  next_due_note               TEXT,            -- 下次内分泌多轴复查计划原话
  org                         TEXT,
  note                        TEXT,
  is_private                  INTEGER NOT NULL DEFAULT 0,
  ver                         INTEGER NOT NULL DEFAULT 1,
  superseded_by               INTEGER
);

/* 7. rhGH 治疗期间安全观察与不良事件客观记录台账（良性颅高压 IIH / 关节痛 / 局部反应） */
CREATE TABLE IF NOT EXISTS adverse_event_logs (
  id                     INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key            TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on              TEXT NOT NULL,
  event_category         TEXT,            -- site_reaction / growth_joint_pain / iih_headache_screen / igf1_above_window / metabolic_screen
  igf1_ng_ml             REAL,            -- 同期血清 IGF-1（ng/mL）
  igf1_sds               REAL,            -- 同期血清 IGF-1 SDS（SD）
  igfbp3_ug_ml           REAL,            -- 同期血清 IGFBP-3（μg/mL）
  iih_headache_flag      INTEGER DEFAULT 0, -- 是否出现剧烈头痛/呕吐/视物模糊警示（0 否 / 1 是）
  scfe_hip_pain_flag     INTEGER DEFAULT 0, -- 是否出现持续髋痛/膝痛/跛行警示（0 否 / 1 是）
  event_verbatim_note    TEXT,            -- 症状观察与内分泌门诊处置医嘱原话照录
  org                    TEXT,
  note                   TEXT,
  is_private             INTEGER NOT NULL DEFAULT 0,
  ver                    INTEGER NOT NULL DEFAULT 1,
  superseded_by          INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床试验（4） ---------- */

CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / injection_anxiety / school_height_peer / family
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 睡前打针哄娃疲惫 / 学校排队身高焦虑 / 垂体多轴随访心情
  body          TEXT NOT NULL,
  author        TEXT,            -- 代记家长（林妈妈 / 张爸爸）
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 IGF-1 SDS 安全靶窗 / 左手腕骨龄片 / 注射部位轮换核对）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

CREATE TABLE IF NOT EXISTS trials_matches (
  id                INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key       TEXT NOT NULL REFERENCES subjects(profile_key),
  nct_id            TEXT NOT NULL,
  record_id         TEXT NOT NULL,
  snapshot_date     TEXT NOT NULL,
  tier_label        TEXT NOT NULL, -- 字段都对得上 / 部分对得上 / 需补充信息 / 硬性条件不满足
  matched_count     INTEGER NOT NULL DEFAULT 0,
  checked_count     INTEGER NOT NULL DEFAULT 0,
  unknown_count     INTEGER NOT NULL DEFAULT 0,
  evidence_json     TEXT,
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

CREATE TABLE IF NOT EXISTS viewpoints (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  scope         TEXT,
  body          TEXT NOT NULL,
  author        TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 五、资料档案、用药、医院与导入闭环（9） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 双药GH激发试验报告 / 基因与垂体MRI报告 / IGF-1与甲功皮质醇生化 / 左手腕骨龄X线报告
  reported_on   TEXT,
  source_state  TEXT,            -- 原件已登记 / 官方入口 / 未取得原件 / 仅题录
  key_finding   TEXT,            -- 报告原话摘录
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS hospitals (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  dept          TEXT,
  contact       TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS documents (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  doc_type      TEXT,
  doc_date      TEXT,
  state         TEXT,            -- 已登记 / 已核对 / 待核对
  file_path     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  created_on    TEXT
);

CREATE TABLE IF NOT EXISTS meds (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  name          TEXT NOT NULL,
  schedule_text TEXT,            -- 处方医嘱原文照录（以处方为准）
  since_on      TEXT,
  note          TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

CREATE TABLE IF NOT EXISTS profile_facts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  fact_key      TEXT NOT NULL,
  fact_value    TEXT NOT NULL,
  fact_date     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER,
  UNIQUE (profile_key, fact_key, ver)
);

CREATE TABLE IF NOT EXISTS import_batches (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  imported_on   TEXT,
  source_desc   TEXT,
  status        TEXT             -- pending / partial / done / failed
);

CREATE TABLE IF NOT EXISTS import_candidates (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  target_table  TEXT NOT NULL,
  payload       TEXT NOT NULL,
  in_use        INTEGER NOT NULL DEFAULT 0,
  is_private    INTEGER NOT NULL DEFAULT 0,
  review_note   TEXT
);

CREATE TABLE IF NOT EXISTS import_conflicts (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  batch_id      INTEGER NOT NULL REFERENCES import_batches(id),
  candidate_id  INTEGER REFERENCES import_candidates(id),
  conflict_kind TEXT,            -- duplicate / unit_mismatch / method_mismatch
  detail        TEXT,
  resolved_on   TEXT
);

CREATE TABLE IF NOT EXISTS app_setting (
  key        TEXT PRIMARY KEY,
  value      TEXT,
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

/* ---------- 六、查询索引 ---------- */

CREATE INDEX IF NOT EXISTS idx_lab_profile_metric ON lab_results(profile_key, metric_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_pghd_genetic_mri_profile ON pghd_genetic_mri_profiles(profile_key, specimen_date);
CREATE INDEX IF NOT EXISTS idx_gh_provocation_profile ON gh_provocation_tests(profile_key, tested_on);
CREATE INDEX IF NOT EXISTS idx_rhgh_injection_profile ON rhgh_injection_logs(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_growth_anthropometry_profile ON growth_anthropometry_logs(profile_key, measured_on);
CREATE INDEX IF NOT EXISTS idx_bone_age_ortho_profile ON bone_age_ortho_screens(profile_key, screened_on);
CREATE INDEX IF NOT EXISTS idx_pituitary_axis_profile ON pituitary_axis_screens(profile_key, screened_on);
CREATE INDEX IF NOT EXISTS idx_adverse_event_profile ON adverse_event_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
