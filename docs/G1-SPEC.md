# 小苗宝 PghdPal · 原发性生长激素缺乏症（PGHD）家长代记工作台医学与工程规格（G1-SPEC）

> **工作台定位**：罕见病 R3 #64 原发性生长激素缺乏症（Primary Growth Hormone Deficiency，PGHD，`pghd-workbench`，**小苗宝 PghdPal** · Issue #157 续建）
> **诚实声明**：**0 患者/家属访谈 · 0 临床审核**。本工作台所含中华医学会儿科学分会内分泌遗传代谢学组《基因重组人生长激素儿科临床规范应用的建议》、Growth Hormone Research Society（GRS）儿童及青少年 GHD 诊治共识、ESPE/PES 儿科内分泌临床实践指南（`GH1`/`GHRHR`/`PROP1`/`POU1F1` 基因与垂体 MRI 基线、双药物 GH 激发试验峰值 `<10 μg/L` 诊断基线、每日 rhGH / 每周 PEG-rhGH 皮下注射轮换与漏针追踪、年化生长速率 GV cm/year 与身高 SDS、血清 IGF-1 SDS 与 IGFBP-3 安全靶窗、左手腕骨龄 BA-CA 与甲状腺/皮质醇/血糖联合随访），**仅用于患儿家长代记居家注射护理、化验与骨龄归档及复诊沟通准备**。
> **患者安全红线**：**如患儿在 rhGH 治疗期间出现持续剧烈头痛伴喷射性呕吐、视物重影或视野缺损（警惕良性颅内高压 IIH），或突发持续髋部/膝部疼痛、跛行（警惕股骨头骨骺滑脱 SCFE），或合并多垂体激素缺乏（MPHD）患儿出现高热/呕吐/嗜睡/低血糖抽搐（警惕肾上腺危象），请立即停用本次生长激素注射并前往急诊科或儿科内分泌专科就诊！本工具不提供在线诊断、不替代双药物激发试验确诊、不自动计算或调整 rhGH/PEG-rhGH 处方剂量，亦不裁定骨骺是否闭合。**

---

## 1. 硬性工程与命名空间契约（供 `@pghd-builder` 与 `@pghd-auditor` 对齐）

- `API_PREFIX = 'pghd'`
- `PLUGIN_ID = 'pghd-main'`
- `DB_FILE = 'pghd_workbench.sqlite'`
- 前端全局命名空间：`window.PGHD_APP`
- 临床试验粗筛全局导出：`globalThis.TRIAL_MATCH`（同时兼容 `TRIAL_MATCH.score(facts, prefs)` 与 `TRIAL_MATCH.score(TRIAL_MATCH.items(facts, prefs))`）
- 路由入口：`dsh/index.js` 注册 `'/pghd'` 与 `'/api/pghd'`，`src/client.js` 中 `UI_ENTRY = '/pghd/'`（并同步编译 `lib/client.js` 与 `lib/version.js`）
- 门禁首两项：`package.json` 的 `check` 首两项必为 `node scripts/check-frontend-syntax.mjs . && node scripts/check-css-classes.mjs .`
- 数据库规范：25 张标准 SQLite 表，**0 主观判断列**（严禁在任何表出现 `diagnosis`、`riskLevel`、`risk_level`、`severity`、`severityLevel`、`judgment`、`conclusion`、`verdict`、`overall`、`score` 等第 ③ 层主观判断列）。

---

## 2. 家长代记视角与六大临床业务边界（「做什么」与「明确不做」）

原发性生长激素缺乏症（PGHD）核心表现为患儿身材矮小（身高低于同年龄、同性别正常儿童第 3 百分位或 `-2.0 SDS` 以下）、年化生长速率减慢（`GV < 4–5 cm/year`）及骨龄明显落后。由于核心用户为患儿家长（**家长代记主体 Caregiver-Proxy**），本工作台严格遵守**三层信息边界**：只做第 ① 层（客观事实记录）与第 ② 层（医学背景解释），**零第 ③ 层（主观诊断与调量决策）**。

| 核心维度 | 家长代记客观记录与核对范围（做什么） | 患者安全边界与明确不做（红线） |
|---|---|---|
| **1. `GH1`/`GHRHR`/`PROP1`/`POU1F1` 基因与垂体 MRI 档案** | • 原样抄录基因检测报告（基因名称、变异位点 HGVS、杂合/纯合、遗传来源及亲代验证状态）；<br>• 原样抄录头颅/垂体增强 MRI 客观影像描述（垂体前叶高度 mm、垂体柄是否完整/阻断 PSIS、神经垂体位置、Rathke 囊肿或鞍区占位排除情况） | • **不做致病性重分类，不根据基因位点推断最终成年身高或预后**；<br>• 发现 `PROP1`/`POU1F1` 或垂体柄阻断综合征（PSIS）时，仅在界面提示「需按医嘱定期联合监测甲状腺与肾上腺皮质轴」 |
| **2. 双药物 GH 激发试验峰值 `<10 μg/L` 基线** | • 完整记录两次不同作用机制药物（如精氨酸 + 可乐定、左旋多巴、胰岛素低血糖 ITT）激发试验的日期、采血时间点（0/30/60/90/120 min）、**GH 峰值（μg/L）** 及试验中低血糖/嗜睡反应；<br>• 展示指南背景口径：双药峰值均 `<10 μg/L` 为诊断基线（`<5 μg/L` 为完全性，`5–10 μg/L` 为部分性） | • **不在线判定「是否确诊 GHD」或「是否符合 rhGH 医保/用药指征」**；<br>• 激发试验报告仅作结构化基线归档，供复诊时向儿科内分泌医生展示 |
| **3. rhGH 每日 / PEG-rhGH 每周皮下注射轮换与漏针** | • 照处方抄录制剂类型（每日睡前短效 rhGH 水剂/粉针 vs 每周固定日长效 PEG-rhGH）、处方剂量（`IU/d` 或 `mg/kg/w`）与注射器批号；<br>• 逐日/逐周打卡**注射部位轮换**（脐周四象限、大腿前外侧、上臂三角肌下缘、臀部外上象限），记录**漏针天数**及 **`INJECTION_SITE_LIPOATROPHY_GRADE`（0–3 级离散点）** 硬结/脂肪萎缩观察 | • **严禁指导家长漏针后「次日双倍补打」或自行加减剂量**；<br>• 发生 2–3 级脂肪萎缩或持续红肿硬结时，仅提示「避开该部位并拍照留存，复诊告知医生或专科护士」 |
| **4. 年化生长速率 GV (cm/year) 与身高 SDS** | • 区分 **2 岁前卧位身长**与 **2 岁后站位身高**测量方式（固定晨起时段、靠墙立位测量），自动记录身高 `HEIGHT_CM`、体重 `WEIGHT_KG`、**年化生长速率 `GROWTH_VELOCITY_CM_YR`（cm/year）** 与 **身高 `HEIGHT_SDS`**；<br>• 记录父母身高计算的遗传靶身高（MPH）参考范围 | • **不预测患儿未来最终成年身高，不承诺追赶幅度**；<br>• 仅客观计算相邻两次有效测量间隔折算的年化生长速率（间隔建议 `≥3 个月` 以减少测量误差） |
| **5. 血清 IGF-1 SDS 与 IGFBP-3 安全靶窗** | • 同屏追踪 **血清 `IGF1_NG_ML`**、**年龄性别校正 `IGF1_SDS`** 与 **`IGFBP3_UG_ML`**；<br>• 标注临床常规安全靶窗参考线（`IGF-1 SDS` 维持在 **`0 ~ +2.0 SDS`**，若连续 `>+2.0 SDS` 标记橙色复核提示） | • **不自行下调或停用 rhGH**；<br>• 当 `IGF-1 SDS > +2.0 SDS` 时，提示家长携带近 3 个月注射剂量与化验单提前复诊由内分泌医生评估 |
| **6. 左手腕骨龄 BA-CA 与甲状腺/皮质醇/血糖联合随访** | • 记录左手正位腕关节 X 线片骨龄 **`BONE_AGE_YEARS`（BA）**、**`BA_MINUS_CA_YEARS`（BA - CA）** 及 **`BONE_AGE_MATURATION_GRADE`（0–3 级离散点）**；<br>• 同步追踪 **`FT4`、`TSH`、晨 8:00 `MORNING_CORTISOL_NMOL_L`、空腹血糖 `FASTING_GLUCOSE_MMOL_L`、`HbA1c`** 及 **`PITUITARY_AXIS_SCREEN_GRADE`（0–3 级离散点）** | • **不自行判断骨骺是否闭合或是否需要加用 GnRHa 抑制发育**；<br>• 出现 `BONE_AGE_MATURATION_GRADE = 3`（髋痛/跛行）或 `PITUITARY_AXIS_SCREEN_GRADE = 3`（头痛呕吐/低血糖）时首屏弹出急诊红旗指引 |

---

## 3. 九大随访指标分组架构（共 24 项指标，含 3 项 `chartMode: 'dots'` 离散散点）

> **工程映射说明（供 `@pghd-builder` 实现 `METRIC_GROUPS` 与 `METRIC_DEFS`）**：
> - Builder 必须在 `prototypes/v0.1/demo-data.js`、`public/app.js` 与 `lib/db.mjs` 中完整实现下方 **9 大分组（24 项指标）**。
> - 下方明确定义 3 项 **`chartMode: 'dots'`** 离散分级指标：
>   1. **组 4 `INJECTION_SITE_LIPOATROPHY_GRADE`**（注射部位脂肪萎缩与硬结轮换分级，0–3 级）
>   2. **组 5 `BONE_AGE_MATURATION_GRADE`**（骨龄追赶与骨骺/关节警示分级，0–3 级）
>   3. **组 6 `PITUITARY_AXIS_SCREEN_GRADE`**（垂体多轴联合随访与警示分级，0–3 级）

### 3.1 九大随访指标分组总览表

| 分组序号 | 分组 Key (`category`) | 分组中文名称 (`catTitle`) | 核心指标键 (`key`) | 指标中文名 (`title`) | 英文缩写 | 单位 | 参考范围 / 临床客观阈值说明 | 图表模式 (`chartMode`) |
|---:|---|---|---|---|---|---|---|---|
| **组 1** | `growth_velocity_sds` | 身高体重与年化生长速率 | `HEIGHT_CM`<br>`WEIGHT_KG`<br>`HEIGHT_SDS`<br>`GROWTH_VELOCITY_CM_YR` | 身高/身长（区分卧位/站位）<br>体重<br>身高年龄别 SDS<br>年化生长速率（GV） | Height<br>Weight<br>Height SDS<br>GV | `cm`<br>`kg`<br>`SD`<br>`cm/year` | **Height SDS**：正常 `-2.0 ~ +2.0 SD`（PGHD 基线常 `<-2.0 SD`）；**GV**：治疗前常 `<4–5 cm/year`，rhGH 治疗第 1 年追赶期常达 `8–12 cm/year` | `curve` |
| **组 2** | `igf1_safety_window` | 血清 IGF-1 SDS 与 IGFBP-3 安全靶窗 | `IGF1_NG_ML`<br>`IGF1_SDS`<br>`IGFBP3_UG_ML` | 血清胰岛素样生长因子-1<br>血清 IGF-1 年龄性别校正 SDS<br>血清 IGFBP-3 | IGF-1<br>IGF-1 SDS<br>IGFBP-3 | `ng/mL`<br>`SD`<br>`μg/mL` | **IGF-1 SDS**：安全靶窗 `0 ~ +2.0 SD`（`>+2.0 SD` 提示需复诊评估是否过量）；**IGFBP-3**：随年龄性别参考区间变化，辅助评估 GH 轴敏感性 | `curve` |
| **组 3** | `gh_provocation_baseline` | 双药物 GH 激发试验基线 | `GH_PEAK_DRUG1`<br>`GH_PEAK_DRUG2` | 第一激发药物 GH 峰值<br>第二激发药物 GH 峰值 | GH Peak 1<br>GH Peak 2 | `μg/L`<br>`μg/L` | 双药激发峰值均 **`<10.0 μg/L`** 为 GHD 诊断基线（`<5.0 μg/L` 为完全性 GHD，`5.0–9.9 μg/L` 为部分性 GHD） | `curve` |
| **组 4** | `rhgh_adherence_site` | rhGH/PEG-rhGH 注射依从性与轮换 | `RHGH_ADHERENCE_PCT`<br>`MISSED_DOSE_DAYS`<br>`INJECTION_SITE_LIPOATROPHY_GRADE` | 生长激素注射依从率<br>近 30 天漏针天数<br>注射部位脂肪萎缩与硬结分级 | Adherence<br>Missed Days<br>Site Grade | `%`<br>`天/月`<br>`级` (0–3) | **依从率**：目标 `≥90%`（漏针 `>3 天/月` 影响年化生长速率）；**`INJECTION_SITE_LIPOATROPHY_GRADE`（离散 0–3 级）**：`0 级`=皮肤完好轮换规范 · `1 级`=偶有轻度红斑/针眼压痛 · `2 级`=局部硬结或轻度脂肪萎缩需避开该象限 · `3 级`=明显脂肪萎缩凹陷/持续红肿感染征象 | `curve`（`RHGH_ADHERENCE_PCT` / `MISSED_DOSE_DAYS`）<br>**`dots`（`INJECTION_SITE_LIPOATROPHY_GRADE`）** |
| **组 5** | `bone_age_epiphysis` | 左手腕骨龄（BA-CA）与骨骺随访 | `BONE_AGE_YEARS`<br>`BA_MINUS_CA_YEARS`<br>`BONE_AGE_MATURATION_GRADE` | 左手腕正位 X 线骨龄（BA）<br>骨龄与生活年龄差值（BA - CA）<br>骨龄追赶与骨骺警示分级 | Bone Age<br>BA - CA<br>BA Grade | `岁`<br>`年`<br>`级` (0–3) | **BA - CA**：PGHD 基线常落后 `-1.5 ~ -3.0 年`；**`BONE_AGE_MATURATION_GRADE`（离散 0–3 级）**：`0 级`=骨龄落后稳定且无关节痛 · `1 级`=骨龄正常追赶无不适 · `2 级`=骨龄追赶偏快或偶发生长痛/轻度脊柱不对称 · `3 级`=持续髋痛/膝痛/跛行（警惕股骨头骨骺滑脱 SCFE）或骨骺接近闭合 | `curve`（`BONE_AGE_YEARS` / `BA_MINUS_CA_YEARS`）<br>**`dots`（`BONE_AGE_MATURATION_GRADE`）** |
| **组 6** | `thyroid_adrenal_axis` | 甲状腺与肾上腺皮质多轴随访 | `FT4_PMOL_L`<br>`TSH_MIU_L`<br>`MORNING_CORTISOL_NMOL_L`<br>`PITUITARY_AXIS_SCREEN_GRADE` | 血清游离甲状腺素（FT4）<br>血清促甲状腺激素（TSH）<br>晨 8:00 血清皮质醇<br>垂体多轴联合随访警示分级 | FT4<br>TSH<br>Cortisol<br>Axis Grade | `pmol/L`<br>`mIU/L`<br>`nmol/L`<br>`级` (0–3) | **FT4**：正常约 `12.0–22.0 pmol/L`（rhGH 可加速 T4 向 T3 转化，易暴露隐匿性中枢性甲减）；**晨 8:00 皮质醇**：正常 `138–635 nmol/L`；**`PITUITARY_AXIS_SCREEN_GRADE`（离散 0–3 级）**：`0 级`=单纯 GH 轴受累且甲功/皮质醇正常 · `1 级`=单轴边缘偏低待复查 · `2 级`=合并中枢性甲减/肾上腺轴替代中且稳定 · `3 级`=乏力/低血糖/头痛呕吐/视力视野改变红旗 | `curve`（`FT4_PMOL_L` / `TSH_MIU_L` / `MORNING_CORTISOL_NMOL_L`）<br>**`dots`（`PITUITARY_AXIS_SCREEN_GRADE`）** |
| **组 7** | `glucose_metabolic_safety` | 糖代谢与胰岛素抵抗安全监测 | `FASTING_GLUCOSE_MMOL_L`<br>`HBA1C_PCT` | 空腹血糖（FPG）<br>糖化血红蛋白（HbA1c） | FPG<br>HbA1c | `mmol/L`<br>`%` | **空腹血糖**：正常 `3.9–6.1 mmol/L`（rhGH 具拮抗胰岛素效应）；**HbA1c**：正常 `<5.7%`（`≥5.7%` 需提示内分泌医生评估糖耐量） | `curve` |
| **组 8** | `bmi_body_composition` | 体重指数与营养体格 | `BMI_SDS` | 体重指数年龄别 SDS | BMI SDS | `SD` | **BMI SDS**：正常 `-2.0 ~ +2.0 SD`（监测中心性脂肪分布改善与营养均衡） | `curve` |
| **组 9** | `sleep_qol_caregiver` | 夜间睡眠与家长照护负担 | `CHILD_SLEEP_HOURS`<br>`PARENT_CARE_BURDEN_SCORE` | 患儿夜间连续睡眠时长<br>家长每日照护负荷记录 | Child Sleep<br>Care Burden | `小时/夜`<br>`分` (0–10) | **患儿睡眠**：学龄前/学龄期儿童建议 `9–11 小时/夜`；**照护负荷**：`0–10 分` 仅记录家长每日注射与往返复诊精力消耗事实 | `curve` |
