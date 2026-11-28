# DEV-PLAN · 小苗宝 PghdPal（原发性生长激素缺乏症 R3 #64 家长代记工作台 · Issue #157 续建）

> **阶段定位**：M0 已有脚手架接管续建 → M1–M7 生产级工作台全量落地
> **上游继承**：保留既有 G1 草案（[BRIEF.md](./BRIEF.md)、[SPEC.md](./SPEC.md)、[SCHEMA.md](./SCHEMA.md)）与 `prototypes/v0.1/` 风格令牌及疾病概要规范（[36-DISEASE-PRIMER.md](./36-DISEASE-PRIMER.md)）。
> **生产基线**：对齐 `alagille-workbench` / `vte-workbench` 架构（25 张 SQLite 表 · 9 大指标分组 24 项指标 · 双患儿家长代记 Demo 画像 · `npm test` 16/16 + `npm run check` 25/25）。

---

## 1. 核心工程标识与边界约定

| 标识项 | 约定值 | 说明 |
|---|---|---|
| `API_PREFIX` | `'pghd'` | `/api/pghd/*` 全部后端路由前缀 |
| `PLUGIN_ID` | `'pghd-main'` | DSH 插件注册主 ID（`dsh/index.js`） |
| `DB_FILE` | `'pghd_workbench.sqlite'` | 本地 SQLite 数据库文件名 |
| `window.PGHD_APP` | 全局命名空间 | 前端单页应用挂载对象 |
| 品牌名称 | **小苗宝 PghdPal** | 面向原发性生长激素缺乏症（PGHD · 罕见病 R3 #64）患儿家长代记主体 |

### 家长代记视角与三层信息边界
1. **代记主体（Caregiver-Proxy）**：患儿不直接操作界面，由家长（如林妈妈、张爸爸）代记每日/每周注射、生长测量、化验与骨龄影像原文。
2. **只做第 ① 层（记录）与第 ② 层（解释），零第 ③ 层（判断）**：
   - **`GH1` / `GHRHR` / `PROP1` / `POU1F1` 基因与垂体 MRI**：仅抄录基因报告原文与垂体 MRI 客观所见（垂体高度、垂体柄阻断综合征 PSIS 等），不做致病性重分类。
   - **双药物 GH 激发试验基线**：仅记录两种激发药物采血峰值（`<10 μg/L` 基线参考），不做确诊裁定。
   - **rhGH 每日 / PEG-rhGH 每周注射轮换与漏针**：照处方抄录制剂与剂量，记录注射部位轮换与脂肪萎缩分级，不做补针或调量建议。
   - **年化生长速率 GV 与身高 SDS**：区分卧位身长与站位身高，记录身高 SDS 与 GV（cm/year）。
   - **IGF-1 SDS 与 IGFBP-3 安全靶窗**：追踪 `0 ~ +2.0 SDS` 靶窗，超靶窗仅提醒复诊由医生评估。
   - **左手腕骨龄 BA-CA 与甲状腺/皮质醇/血糖联合随访**：多轴独立记录，不设综合严重度总评。

---

## 2. 9 大指标分组与 24 项指标规格（`METRIC_GROUPS` + `METRIC_DEFS`）

全站指标卡（3D 翻面卡）与一图秀（多指标时间轴）共享同一份 `METRIC_GROUPS` 与 `METRIC_DEFS`：

| 组别 Key | 组名 | 包含指标 Key（共 24 项，含 3 项 `chartMode: 'dots'`） | 临床与家长代记说明 |
|---|---|---|---|
| `growth_velocity_sds` | 1. 身高体重与年化生长速率 | `HEIGHT_CM` (cm, curve)、`WEIGHT_KG` (kg, curve)、`HEIGHT_SDS` (SD, curve)、`GROWTH_VELOCITY_CM_YR` (cm/year, curve) | 区分卧位/站位测量，追踪身高 SDS 与年化生长速率 GV |
| `igf1_safety_window` | 2. 血清 IGF-1 SDS 与 IGFBP-3 安全靶窗 | `IGF1_NG_ML` (ng/mL, curve)、`IGF1_SDS` (SD, curve)、`IGFBP3_UG_ML` (μg/mL, curve) | 监测 IGF-1 SDS 安全靶窗（`0 ~ +2.0 SD`）与 IGFBP-3 |
| `gh_provocation_baseline` | 3. 双药物 GH 激发试验基线 | `GH_PEAK_DRUG1` (μg/L, curve)、`GH_PEAK_DRUG2` (μg/L, curve) | 两种不同机制激发药物 GH 峰值（`<10 μg/L` 基线） |
| `rhgh_adherence_site` | 4. rhGH/PEG-rhGH 注射依从性与轮换 | `RHGH_ADHERENCE_PCT` (%, curve)、`MISSED_DOSE_DAYS` (天/月, curve)、`INJECTION_SITE_LIPOATROPHY_GRADE` (级 0–3, **`dots`**) | 每日 rhGH 或每周 PEG-rhGH 依从率、漏针天数与部位脂肪萎缩分级 |
| `bone_age_epiphysis` | 5. 左手腕骨龄（BA-CA）与骨骺随访 | `BONE_AGE_YEARS` (岁, curve)、`BA_MINUS_CA_YEARS` (年, curve)、`BONE_AGE_MATURATION_GRADE` (级 0–3, **`dots`**) | 左手腕正位骨龄、BA-CA 差值与骨骺滑脱（SCFE）警示分级 |
| `thyroid_adrenal_axis` | 6. 甲状腺与肾上腺皮质多轴随访 | `FT4_PMOL_L` (pmol/L, curve)、`TSH_MIU_L` (mIU/L, curve)、`MORNING_CORTISOL_NMOL_L` (nmol/L, curve)、`PITUITARY_AXIS_SCREEN_GRADE` (级 0–3, **`dots`**) | 中枢性甲减（FT4/TSH）、晨 8:00 皮质醇与垂体多轴警示分级 |
| `glucose_metabolic_safety` | 7. 糖代谢与胰岛素抵抗安全监测 | `FASTING_GLUCOSE_MMOL_L` (mmol/L, curve)、`HBA1C_PCT` (%, curve) | rhGH 治疗期间空腹血糖与 HbA1c 安全监测 |
| `bmi_body_composition` | 8. 体重指数与营养体格 | `BMI_SDS` (SD, curve) | 体重指数年龄别 SDS 追踪 |
| `sleep_qol_caregiver` | 9. 夜间睡眠与家长照护负担 | `CHILD_SLEEP_HOURS` (小时/夜, curve)、`PARENT_CARE_BURDEN_SCORE` (分 0–10, curve) | 患儿夜间连续睡眠时长与家长照护负荷事实记录 |

> **3 项强制 `chartMode: 'dots'` 离散散点指标**：
> 1. `INJECTION_SITE_LIPOATROPHY_GRADE`：0=皮肤完好轮换规范 · 1=轻度红斑/针眼压痛 · 2=局部硬结或轻度脂肪萎缩 · 3=明显脂肪萎缩凹陷/感染征象
> 2. `BONE_AGE_MATURATION_GRADE`：0=骨龄落后稳定无痛 · 1=骨龄正常追赶无不适 · 2=追赶偏快或偶发膝/髋不适 · 3=持续髋痛/跛行（警惕 SCFE）或骨骺近闭合
> 3. `PITUITARY_AXIS_SCREEN_GRADE`：0=单纯 GH 轴受累且甲功/皮质醇正常 · 1=单轴边缘偏低待复查 · 2=合并中枢性甲减/肾上腺轴替代稳定 · 3=乏力/低血糖/头痛呕吐/视力视野改变红旗

---

## 3. 25 张 SQLite 表结构规划（0 主观判断列）

严格遵循 `vte-workbench` / `alagille-workbench` 25 表范式与 `docs/SCHEMA.md` 规范，**绝不设立任何第 ③ 层主观判断列**：

1. `subjects` — 患儿档案主表（化名、出生年月、确诊日期、代记家长称谓、`matched_gene_raw`、遗传靶身高 MPH）
2. `section_titles` — 看板/页签自定义标题配置
3. `metric_defs` — 指标目录定义表（与 `METRIC_DEFS` 同步）
4. `metric_group_titles` — 9 大指标分组目录表
5. `lab_results` — 化验结果主表（IGF-1、IGF-1 SDS、IGFBP-3、FT4、TSH、Cortisol、FPG、HbA1c）
6. `pghd_genetic_mri_profiles` — `GH1`/`GHRHR`/`PROP1`/`POU1F1` 基因与垂体 MRI 档案表（基因位点原文、垂体高度 mm、PSIS 描述）
7. `gh_provocation_tests` — 双药物 GH 激发试验记录表（药物名称、采血时间点、GH 峰值、伴随低血糖/血压反应）
8. `rhgh_injection_logs` — 每日 rhGH / 每周 PEG-rhGH 皮下注射轮换与漏针日志表（制剂、剂量、轮换象限、脂肪萎缩分级）
9. `growth_anthropometry_logs` — 身高/身长（区分 `height_mode`）、体重、Height SDS、BMI SDS 与年化生长速率 GV 记录表
10. `bone_age_ortho_screens` — 左手腕骨龄（BA、BA-CA、读片方法）与骨骺/脊柱侧弯独立随访表
11. `pituitary_axis_screens` — 甲状腺轴、肾上腺皮质轴（ACTH/皮质醇）、性腺轴与糖代谢多轴联合随访表
12. `adverse_event_logs` — rhGH 治疗期间安全事件客观记录表（良性颅高压头痛/呕吐、髋膝痛/跛行、注射部位硬结）
13. `feelings_logs` — 家长每日照护感受与患儿夜间睡眠时长事实记录表
14. `visit_prep_items` — 复诊准备清单表（携带骨龄片/冷链注射笔、待问医生问题、上次门诊原文摘要）
15. `trials_matches` — PGHD 临床试验与长效制剂拓展试验匹配追踪表
16. `viewpoints` — 临床指南与科普观点卡片表（中华医学会儿科学分会共识、GRS 共识、ESPE 指南）
17. `reports` — 复诊前一键整理报告快照表
18. `hospitals` — 儿科内分泌/罕见病就诊医院与主诊团队台账表
19. `documents` — 本地激发试验单、基因报告、垂体 MRI/骨龄 X 线原始文件索引表
20. `meds` — 照处方抄录的在用药物台账表（rhGH 水剂/PEG-rhGH、左甲状腺素钠、氢化可的松等）
21. `profile_facts` — 患儿结构化基线事实键值表
22. `import_batches` — 文档解析导入批次表
23. `import_candidates` — 解析候选事实表
24. `import_conflicts` — 导入冲突待家长核对表
25. `app_setting` — 应用设置表（主题、字号、减少动效、当前激活患儿 ID）

---

## 4. 双患儿家长代记 Demo 画像规格

| 维度 | 画像 A：**林小苗**（6 岁 2 个月女童 · `GH1` 孤立性 GHD · 每日 rhGH 追赶生长） | 画像 B：**张小树**（9 岁 8 个月男童 · `PROP1`/PSIS 多垂体激素缺乏 · 每周 PEG-rhGH + 多轴替代） |
|---|---|---|
| **患儿基本信息** | 女，6 岁 2 个月（确诊 1 年 6 个月），代记者：林妈妈 | 男，9 岁 8 个月（确诊 3 年 4 个月），代记者：张爸爸 |
| **基因与垂体 MRI** | `GH1` 17q23.3 杂合剪接位点变异（IGHD II 型，母源遗传）；垂体 MRI 示垂体前叶发育不良（高径 2.6 mm），垂体柄正常 | `PROP1` 5q35.3 复合杂合变异；垂体 MRI 示垂体柄阻断综合征（PSIS）伴垂体前叶变扁、神经垂体异位 |
| **双药物 GH 激发基线** | 精氨酸激发峰值 `2.8 μg/L` · 可乐定激发峰值 `3.4 μg/L`（完全性 GHD） | 精氨酸激发峰值 `1.6 μg/L` · 胰岛素低血糖（ITT）峰值 `1.9 μg/L`（完全性 GHD） |
| **rhGH 处方与轮换** | 每日睡前短效 rhGH 水剂（`0.03 mg/kg/d`），脐周四象限与大腿外侧轮换；第 2 访次因重复注射右脐旁出现轻度硬结（2 级），规范轮换后恢复 0 级 | 每周六晚长效 PEG-rhGH（`0.2 mg/kg/w`）+ 左甲状腺素钠每日晨服 + 氢化可的松备用应急；依从率 `96%` |
| **身高 SDS 与 GV 追赶** | 身高 `101.2 → 110.4 cm`，Height SDS `-2.85 → -1.72 SD`，GV 由基线 `3.6` 升至 `10.8 → 9.2 cm/year` | 身高 `121.5 → 128.6 cm`，Height SDS `-2.10 → -1.35 SD`，GV 稳定在 `7.8–8.6 cm/year` |
| **IGF-1 SDS 安全靶窗** | IGF-1 SDS 由 `-1.95` 稳步升至 `+0.85 SD`（处于 `0 ~ +2.0 SD` 安全靶窗内） | 第 3 访次 IGF-1 SDS 曾短暂升至 `+2.15 SD`（触发超靶窗复核提示），经医生微调处方后回落至 `+1.28 SD` |
| **骨龄与多轴联合随访** | `BA - CA` 由 `-2.1` 追赶至 `-1.4 年`；FT4、TSH、晨皮质醇、空腹血糖均正常（`PITUITARY_AXIS_SCREEN_GRADE = 0`） | `BA - CA` 由 `-2.4` 追赶至 `-1.6 年`；合并中枢性甲减替代稳定（`PITUITARY_AXIS_SCREEN_GRADE = 2`）；第 4 访次偶发轻度膝部生长痛（`BONE_AGE_MATURATION_GRADE = 2`），X 线排除骨骺滑脱后缓解 |

---

## 5. M1–M7 实施与验收里程碑

- **M1–M2（基线与数据库契约）**：完成 `schema/`（25 张表，0 主观判断列）、`lib/db.mjs`、`lib/layout.js`、`lib/version.js` 与 `lib/client.js` 编译链路。
- **M3–M4（后端 API 与多患儿种子）**：`dsh/index.js` 注册 `/pghd` 与 `/api/pghd/*`，预置林小苗、张小树 5 点纵向随访种子数据与 `TRIAL_MATCH`。
- **M5–M6（前端全套与一图秀）**：迁移完整 `public/`（看板、5 核心页签、3D 翻转指标卡、一图秀 9 组 24 项指标含 3 项 `dots`、疾病概要四段同源弹窗），挂载 `window.PGHD_APP`。
- **M7（全量测试与视觉验收）**：`npm test`（16/16 PASS）、`npm run check`（首两项语法与 CSS 类双门禁 + 25/25 PASS）、`scripts/capture-shots.mjs` 生成 3 张实渲截图并经 Auditor 肉眼审阅后交付。
