/* 原发性生长激素缺乏症（MLD · 小苗宝 PghdPal · 罕见病 #49）规范化数据模型（schema.sql / 0001_initial）
 *
 * 家族四条契约：
 *   1. 看法恒不为结论（viewpoints 只是患者/照护者视角记录，无 is_conclusion 列）；
 *   2. 显式 null ≠ 0：未知日期、缺失测量值一律 NULL，不用空串或 0 冒充；
 *   3. 更正只新增版本，不覆盖（事实表带 ver 与 superseded_by，历史行保留）；
 *   4. 事实四层不合并（原始文件 / 导入候选 / 核对事实 / 指标观测分表存放）。
 *
 * MLD 数据层红线（0 判读列）：
 *   A. 全库不设任何判读类、分级/分期推算类、危险度类或入选资格类列名；
 *   B. ARSA/PSAP 基因变异原话、伪缺陷等位基因排除原话、头颅 MRI Loes 评分与 GMFC-MLD 原话均照录病历，工作台绝不推算；
 *   C. ARSA 酶活性、尿硫苷脂比值、MRI Loes 评分、GMFC-MLD、正中神经 MCV、胆囊壁/息肉径、嵌合率/VCN 与痉挛吞咽自评仅存客观数值与参考区间，不作自动判定；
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
  meta          TEXT,            -- 侧栏第二行（如 ARSA 复合杂合 · 早发青少年型 MLD · 基因治疗随访）
  headline      TEXT,            -- 看板顶部客观事实摘要
  anchor_date   TEXT,            -- 基因治疗回输或异基因移植锚点（YYYY-MM-DD，无则 NULL）
  anchor_label  TEXT,            -- 如「自体 HSC 基因治疗回输起点」「异基因造血干细胞移植回输起点」
  action_plan   TEXT,            -- 医生行动计划【原话照录】，界面不生成；无则 NULL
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
  category      TEXT NOT NULL,   -- enzyme_metabolite / brain_motor / nerve_gallbladder / therapy_symptom
  unit          TEXT NOT NULL,
  decimals      INTEGER NOT NULL DEFAULT 1,
  chart_mode    TEXT NOT NULL DEFAULT 'curve', -- curve（数值平滑曲线） / discrete_node（分类自评只画节点不连线）
  change_mode   TEXT NOT NULL DEFAULT 'pct',   -- pct（生化/传导百分比） / abs（评分/分级/厚度/自评绝对差值）
  color         TEXT NOT NULL,
  ctcae_term    TEXT,            -- 关联不良事件/监测条目，无则 NULL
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

/* 生化酶学、影像评分、神经传导、胆囊超声与嵌合监测时序：可比组 = care_phase + method + org + unit */
CREATE TABLE IF NOT EXISTS lab_results (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  metric_key    TEXT NOT NULL REFERENCES metric_defs(key),
  measured_on   TEXT,            -- YYYY-MM-DD，未知则 NULL
  care_phase    TEXT,            -- 确诊基线期 / 基因治疗回输后 / Allo-HSCT移植后 / 长期随访期
  value         REAL,            -- 数值型测量值
  value_text    TEXT,            -- 补充文本，与 value 可并存或二选一
  unit          TEXT,
  ref_low       REAL,            -- 本张检验/评估单自带参考下限
  ref_high      REAL,            -- 本张检验/评估单自带参考上限
  method        TEXT,            -- 外周血白细胞荧光底物法 / LC-MS/MS尿硫苷脂 / 3.0T头颅MRI-Loes / 临床GMFC-MLD / 肌电图MCV / 腹部超声 / STR嵌合检测 / 自评记录
  org           TEXT,            -- 检验/影像机构或「本人自录」
  report_id     TEXT,
  is_private    INTEGER NOT NULL DEFAULT 0,
  note          TEXT,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* ---------- 三、MLD 专属临床实体（7） ---------- */

/* 1. ARSA / PSAP 基因型、伪缺陷排除与基线生化原话照录 */
CREATE TABLE IF NOT EXISTS mld_genetics (
  id                        INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key               TEXT NOT NULL REFERENCES subjects(profile_key),
  report_date               TEXT,            -- 基因/酶学确诊报告日期
  gene_symbol               TEXT NOT NULL,   -- ARSA / PSAP
  variant_text              TEXT NOT NULL,   -- 变异位点原话（如 c.465+1G>A / c.1283C>T p.Pro426Leu 复合杂合）
  zygosity_text             TEXT,            -- 复合杂合 / 纯合（附家系验证原话）
  pseudodeficiency_note     TEXT,            -- ARSA 伪缺陷等位基因排查原话（工作台绝不推算）
  clinical_subtype_text     TEXT,            -- 病历原话（早发青少年型 / 成人型 / 晚发婴儿型，仅照录）
  baseline_arsa_text        TEXT,            -- 基线白细胞 ARSA 酶活性原话
  baseline_sulfatide_text   TEXT,            -- 基线尿硫苷脂排泄原话
  testing_org               TEXT,
  report_ref                TEXT,
  is_private                INTEGER NOT NULL DEFAULT 0,
  ver                       INTEGER NOT NULL DEFAULT 1,
  superseded_by             INTEGER,
  created_on                TEXT
);

/* 2. 头颅 MRI 白质脱髓鞘与 Loes 评分随访评估记录 */
CREATE TABLE IF NOT EXISTS mri_loes_assessments (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on           TEXT NOT NULL,
  timepoint_label       TEXT NOT NULL,   -- baseline / post_gt_6m / post_gt_12m / post_hsct_12m / post_hsct_24m / followup
  loes_score_val        REAL,            -- Loes 评分数值（0–34 分）
  wm_regions_text       TEXT,            -- 脑室周围白质、胼胝体压部/膝部、内囊后肢及脑干受累描述原话
  tigroid_pattern_text  TEXT,            -- 虎纹征/豹纹征与皮层萎缩描述原话
  gmfc_at_scan          INTEGER,         -- 检查同期病历记录的 GMFC-MLD 分级（0–6）
  mri_note_verbatim     TEXT,            -- 神经影像科报告原话照录（不自动判定）
  scan_org              TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER,
  created_on            TEXT
);

/* 3. 基因治疗、异基因移植、解痉及支持治疗历程 */
CREATE TABLE IF NOT EXISTS treatment_courses (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key      TEXT NOT NULL REFERENCES subjects(profile_key),
  course_kind      TEXT NOT NULL,     -- hsc_gene_therapy / allo_hsct / intrathecal_ert / spasticity_med / gallbladder_care / rehab_program / other
  title            TEXT NOT NULL,     -- 简短标签（用于一图秀泳道，如 自体HSC基因治疗 / 白消安预处理 / Allo-HSCT移植 / 口服巴氯芬解痉）
  regimen_text     TEXT,              -- 完整方案原话（如 Atidarsagene autotemcel 自体 CD34+ 细胞回输；白消安清髓预处理）
  start_date       TEXT NOT NULL,
  end_date         TEXT,              -- NULL 表示进行中
  session_count    INTEGER,           -- 输注/康复总次数（无则 NULL）
  cycle_count      INTEGER,           -- 随访周期数（无则 NULL）
  cumulative_note  TEXT,              -- 细胞剂量、预处理或给药要点备注
  status_text      TEXT,              -- 已完成 / 进行中 / 计划中 / 维持随访中
  org              TEXT,
  note             TEXT,
  is_private       INTEGER NOT NULL DEFAULT 0,
  ver              INTEGER NOT NULL DEFAULT 1,
  superseded_by    INTEGER,
  created_on       TEXT
);

/* 4. GMFC-MLD 运动能力、痉挛与吞咽安全日志 */
CREATE TABLE IF NOT EXISTS motor_spasticity_logs (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on             TEXT NOT NULL,
  symptom_level         INTEGER,         -- 肌张力痉挛与吞咽困扰自评（0–4 离散节点）
  gmfc_level_val        INTEGER,         -- 门诊或照护记录的 GMFC-MLD 参考级别（0–6）
  spasticity_detail     TEXT,            -- 下肢剪刀步、踝阵挛、肌张力增高或疼痛痉挛描述
  swallow_aspiration    TEXT,            -- 饮水呛咳、进食耗时、稠化剂使用及防误吸体位备注
  seizure_alert_flag    INTEGER DEFAULT 0, -- 是否出现惊厥发作或呼吸困难/误吸发热急诊提示（0 否 / 1 是）
  med_adherence_note    TEXT,            -- 巴氯芬 / 替扎尼定 / 抗惊厥药按时服药备注
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* 5. 周围神经电生理（MCV）与胆囊超声监测日志 */
CREATE TABLE IF NOT EXISTS nerve_gallbladder_logs (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on           TEXT NOT NULL,
  median_mcv_ms         REAL,            -- 正中神经运动传导速度（m/s）
  peroneal_mcv_ms       REAL,            -- 腓总神经运动传导速度（m/s）
  gb_wall_polyp_mm      REAL,            -- 胆囊壁厚度或最大息肉直径（mm）
  gb_ultrasound_text    TEXT,            -- 胆囊乳头状瘤/息肉、胆泥、胆囊壁增厚超声原话
  abdominal_pain_flag   INTEGER DEFAULT 0, -- 是否出现右上腹痛、呕吐或消化道出血预警（0 否 / 1 是）
  org                   TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* 6. 基因治疗 VCN / 供者嵌合与移植后安全随访日志 */
CREATE TABLE IF NOT EXISTS engraftment_safety_logs (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  assessed_on           TEXT NOT NULL,
  therapy_modality_text TEXT,            -- 自体 HSC 基因治疗（Atidarsagene autotemcel） / 异基因 HSCT
  chimerism_pct         REAL,            -- 供者嵌合率（%）或基因修饰细胞比例（%）
  vcn_per_genome        REAL,            -- 载体拷贝数 VCN（copies/dg，非基因治疗则 NULL）
  arsa_activity_val     REAL,            -- 同期外周血白细胞 ARSA 酶活性（nmol/h/mg）
  gvhd_infection_flag   INTEGER DEFAULT 0, -- 是否出现发热感染、GVHD 表现或血象延迟恢复（0 否 / 1 是）
  clinical_note         TEXT,            -- 移植科/基因治疗中心医生原话备注
  org                   TEXT,
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* 7. 康复训练、营养摄入与家庭照护日志 */
CREATE TABLE IF NOT EXISTS rehab_nutrition_logs (
  id                    INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key           TEXT NOT NULL REFERENCES subjects(profile_key),
  logged_on             TEXT NOT NULL,
  pt_ot_note            TEXT,            -- 物理/作业治疗、关节牵伸与矫形器（AFO）佩戴时长
  speech_swallow_note   TEXT,            -- 言语沟通辅具、吞咽训练或喂养方式记录
  nutrition_weight_note TEXT,            -- 体重变化、热卡补充及胃造瘘/鼻饲评估备注
  sleep_comfort_note    TEXT,            -- 夜间肌痉挛、体位翻身与压疮预防记录
  caregiver_note        TEXT,            -- 家长/照护者轮班与喘息支持备注
  note                  TEXT,
  is_private            INTEGER NOT NULL DEFAULT 0,
  ver                   INTEGER NOT NULL DEFAULT 1,
  superseded_by         INTEGER
);

/* ---------- 四、私密感受、复诊准备与临床试验（4） ---------- */

/* 私密与心理感受日志（缺省 is_private=1，强隔离） */
CREATE TABLE IF NOT EXISTS feelings_logs (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  kind          TEXT NOT NULL,   -- feel / mri_anxiety / caregiver_burnout / family
  noted_on      TEXT NOT NULL,
  topic         TEXT,            -- 复查 MRI 前焦虑 / 运动退步担忧 / 照护疲惫 / 家庭沟通
  body          TEXT NOT NULL,
  author        TEXT,            -- 本人 / 家长 / 家属
  is_private    INTEGER NOT NULL DEFAULT 1,
  ver           INTEGER NOT NULL DEFAULT 1,
  superseded_by INTEGER
);

/* 复诊准备条目与问题清单 */
CREATE TABLE IF NOT EXISTS visit_prep_items (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key         TEXT NOT NULL REFERENCES subjects(profile_key),
  item_kind           TEXT NOT NULL, -- question / checklist / reminder
  content             TEXT NOT NULL,
  source_ref          TEXT,          -- 来源说明（如 ARSA 酶活性 / MRI Loes 评分 / 胆囊息肉径）
  selected_for_export INTEGER NOT NULL DEFAULT 1,
  added_on            TEXT,
  answered_on         TEXT,          -- NULL = 待问
  is_private          INTEGER NOT NULL DEFAULT 0,
  ver                 INTEGER NOT NULL DEFAULT 1,
  superseded_by       INTEGER
);

/* 临床试验匹配线索与本地收藏（pct 只在展示层计算） */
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
  evidence_json     TEXT,          -- JSON 数组：逐条判据三态证据链
  status_note       TEXT NOT NULL DEFAULT '登记状态，未核实',
  is_saved          INTEGER NOT NULL DEFAULT 0,
  user_track_state  TEXT,          -- 在跟 / 准备问 / 已归档
  saved_on          TEXT,
  note              TEXT,
  UNIQUE (profile_key, nct_id)
);

/* 患者/照护者看法（恒不为结论） */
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

/* ---------- 五、资料档案、用药、医院与导入闭环（8） ---------- */

CREATE TABLE IF NOT EXISTS reports (
  id            INTEGER PRIMARY KEY AUTOINCREMENT,
  profile_key   TEXT NOT NULL REFERENCES subjects(profile_key),
  report_key    TEXT,
  title         TEXT NOT NULL,
  kind          TEXT,            -- 基因与ARSA酶学报告 / 头颅MRI与Loes评估 / 肌电图与胆囊超声 / 移植与基因治疗随访小结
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
  schedule_text TEXT,            -- 处方医嘱原文照录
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
  in_use        INTEGER NOT NULL DEFAULT 0, -- 核对采用才置 1；未采用不进事实层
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
CREATE INDEX IF NOT EXISTS idx_mld_genetics_profile ON mld_genetics(profile_key, report_date);
CREATE INDEX IF NOT EXISTS idx_mri_loes_profile ON mri_loes_assessments(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_treatments_profile ON treatment_courses(profile_key, start_date);
CREATE INDEX IF NOT EXISTS idx_motor_spasticity_profile ON motor_spasticity_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_nerve_gb_profile ON nerve_gallbladder_logs(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_engraftment_profile ON engraftment_safety_logs(profile_key, assessed_on);
CREATE INDEX IF NOT EXISTS idx_rehab_nutrition_profile ON rehab_nutrition_logs(profile_key, logged_on);
CREATE INDEX IF NOT EXISTS idx_feelings_profile ON feelings_logs(profile_key, noted_on, is_private);
CREATE INDEX IF NOT EXISTS idx_visits_profile ON visit_prep_items(profile_key, added_on);
CREATE INDEX IF NOT EXISTS idx_trials_profile ON trials_matches(profile_key, is_saved);
